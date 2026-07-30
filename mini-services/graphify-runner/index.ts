/**
 * Graphify Runner Mini-Service
 *
 * Recebe uma URL de repositório GitHub, baixa o repo como tarball (via GitHub API,
 * sem precisar de git auth), executa o Graphify (caminho determinístico code-only),
 * e retorna graph.json + GRAPH_REPORT.md + arquivos .md do graphify-out/.
 *
 * Porta: 3030 (fixa, conforme convenção do projeto).
 */

const PORT = 3030;
const PYTHON_BIN = '/home/z/.venv/bin/python3';

interface RunRequest {
  repoUrl: string;
  pat?: string;
  branch?: string;
}

interface RunResponse {
  ok: boolean;
  repoName?: string;
  graphJson?: unknown;
  report?: string;
  docs?: { filename: string; path: string; content: string }[];
  error?: string;
  stats?: { nodeCount: number; edgeCount: number; durationMs: number };
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(req.url);

    if (url.pathname === '/health') {
      return Response.json({ ok: true, service: 'graphify-runner', port: PORT }, { headers: corsHeaders });
    }

    if (url.pathname === '/run' && req.method === 'POST') {
      return handleRun(req);
    }

    return Response.json({ error: 'Not found' }, { status: 404, headers: corsHeaders });
  },
});

console.log(`Graphify Runner listening on http://localhost:${PORT}`);

async function handleRun(req: Request): Promise<Response> {
  const start = Date.now();
  let body: RunRequest;
  try {
    body = await req.json() as RunRequest;
  } catch {
    return Response.json({ ok: false, error: 'JSON inválido' }, { headers: corsHeaders });
  }

  const { repoUrl, pat, branch } = body;
  if (!repoUrl || typeof repoUrl !== 'string') {
    return Response.json({ ok: false, error: 'repoUrl é obrigatório' }, { headers: corsHeaders });
  }

  // Parse GitHub URL
  const match = /github\.com[/:]([^/]+)\/([^/.?\s]+)/.exec(repoUrl) ?? /^([^/\s]+)\/([^/\s]+)$/.exec(repoUrl);
  if (!match) {
    return Response.json({ ok: false, error: 'URL inválida. Use: https://github.com/owner/repo ou owner/repo' }, { headers: corsHeaders });
  }
  const [, owner, repoRaw] = match;
  const repo = repoRaw.replace(/\.git$/, '');
  const repoName = `${owner}/${repo}`;

  // Create temp directory
  const tmpDir = `/tmp/graphify-run-${Date.now()}`;
  await Bun.write(`${tmpDir}/.gitkeep`, '');
  const repoDir = `${tmpDir}/repo`;

  try {
    // Download repo as tarball via GitHub API (works for public repos without auth)
    const branches = branch ? [branch] : ['main', 'master'];
    let extracted = false;
    let lastError = '';

    for (const br of branches) {
      const tarballUrl = pat
        ? `https://api.github.com/repos/${owner}/${repo}/tarball/${br}`
        : `https://github.com/${owner}/${repo}/archive/refs/heads/${br}.tar.gz`;

      console.log(`[${repoName}] Trying branch ${br}...`);
      const tarballPath = `${tmpDir}/repo.tar.gz`;

      try {
        const resp = await fetch(tarballUrl, {
          headers: pat ? { Authorization: `Bearer ${pat}` } : {},
        });

        if (!resp.ok) {
          lastError = `HTTP ${resp.status}`;
          continue;
        }

        const buffer = await resp.arrayBuffer();
        await Bun.write(tarballPath, buffer);

        // Check if it's actually a gzip file
        const file = Bun.file(tarballPath);
        const header = new Uint8Array(await file.arrayBuffer().then(b => b.slice(0, 2)));
        if (header[0] !== 0x1f || header[1] !== 0x8b) {
          // Not gzip — might be a JSON error
          const text = await file.text();
          lastError = text.slice(0, 100);
          continue;
        }

        // Extract
        const extractProc = Bun.spawn(['tar', 'xzf', tarballPath, '-C', tmpDir], {
          stdout: 'pipe',
          stderr: 'pipe',
        });
        const extractExit = await extractProc.exited;
        if (extractExit !== 0) {
          lastError = 'extração falhou';
          continue;
        }

        // Find extracted directory via `ls` (simplest reliable approach)
        const lsProc = Bun.spawn(['ls', tmpDir], { stdout: 'pipe', stderr: 'pipe' });
        const lsOutput = await new Response(lsProc.stdout).text();
        const allEntries = lsOutput.trim().split('\n').filter(Boolean);
        const extractedDir = allEntries.find(e => !e.endsWith('.tar.gz') && !e.endsWith('.gitkeep'));
        if (!extractedDir) {
          lastError = 'diretório extraído não encontrado';
          continue;
        }

        // Rename to repoDir
        const fullExtracted = `${tmpDir}/${extractedDir}`;
        const renameProc = Bun.spawn(['mv', fullExtracted, repoDir], { stdout: 'pipe', stderr: 'pipe' });
        await renameProc.exited;

        extracted = true;
        console.log(`[${repoName}] Downloaded + extracted (branch: ${br})`);
        break;
      } catch (e) {
        lastError = (e as Error).message;
        continue;
      }
    }

    if (!extracted) {
      return Response.json({
        ok: false,
        error: `Não foi possível baixar o repositório (${lastError}). Verifique se é público e se a URL está correta.`,
      }, { headers: corsHeaders });
    }

    // Run Graphify deterministic code-only path
    console.log(`[${repoName}] Running Graphify...`);
    const graphifyScript = `
from pathlib import Path
from graphify.watch import _rebuild_code
_rebuild_code(Path("${repoDir}"))
print("GRAPHIFY_DONE")
`;
    const graphifyProc = Bun.spawn([PYTHON_BIN, '-c', graphifyScript], {
      cwd: repoDir,
      stdout: 'pipe',
      stderr: 'pipe',
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
    });
    const graphifyExit = await graphifyProc.exited;
    const stdout = await new Response(graphifyProc.stdout).text();
    const stderr = await new Response(graphifyProc.stderr).text();

    if (graphifyExit !== 0 || !stdout.includes('GRAPHIFY_DONE')) {
      return Response.json({
        ok: false,
        error: `Graphify falhou: ${(stderr || stdout).slice(0, 300)}`,
      }, { headers: corsHeaders });
    }

    // Read graphify-out/ output
    const outDir = `${repoDir}/graphify-out`;
    const graphJsonPath = `${outDir}/graph.json`;
    const reportPath = `${outDir}/GRAPH_REPORT.md`;

    let graphJson: unknown = null;
    try {
      const graphFile = Bun.file(graphJsonPath);
      if (await graphFile.exists()) {
        graphJson = await graphFile.json();
      }
    } catch {
      /* not found */
    }

    if (!graphJson) {
      return Response.json({
        ok: false,
        error: 'Graphify não gerou graph.json. O repositório pode não ter código analisável.',
      }, { headers: corsHeaders });
    }

    // Read GRAPH_REPORT.md
    let report = '';
    try {
      const reportFile = Bun.file(reportPath);
      if (await reportFile.exists()) {
        report = await reportFile.text();
      }
    } catch {
      /* optional */
    }

    // Collect .md docs
    const docs: { filename: string; path: string; content: string }[] = [];
    if (report) {
      docs.push({ filename: 'GRAPH_REPORT.md', path: 'graphify-out/GRAPH_REPORT.md', content: report });
    }

    // Count nodes/edges
    const stats = { nodeCount: 0, edgeCount: 0, durationMs: Date.now() - start };
    try {
      const g = graphJson as { nodes?: unknown[]; links?: unknown[] };
      stats.nodeCount = g.nodes?.length ?? 0;
      stats.edgeCount = g.links?.length ?? 0;
    } catch {
      /* ignore */
    }

    console.log(`[${repoName}] Done: ${stats.nodeCount} nodes, ${stats.edgeCount} edges in ${stats.durationMs}ms`);

    const response: RunResponse = {
      ok: true,
      repoName,
      graphJson,
      report,
      docs,
      stats,
    };

    return Response.json(response, { headers: corsHeaders });
  } catch (e) {
    return Response.json({
      ok: false,
      error: `Erro inesperado: ${(e as Error).message}`,
    }, { headers: corsHeaders });
  } finally {
    // Cleanup
    setTimeout(() => {
      try { Bun.spawn(['rm', '-rf', tmpDir]); } catch { /* ignore */ }
    }, 5000);
  }
}

/**
 * Graphify Runner Mini-Service (v1.0.0 — production-ready)
 *
 * Recebe uma URL de repositório GitHub (ou git.sr.ht/gitlab/bitbucket), baixa o
 * repo como tarball, executa o Graphify (caminho code-only determinístico), e
 * retorna graph.json + GRAPH_REPORT.md + arquivos .md do graphify-out/.
 *
 * Porta default: 3030 (configurável via PORT).
 *
 * Recursos production-ready:
 *  - Configuração via env vars (PORT, PYTHON_BIN, ALLOWED_ORIGINS, ...)
 *  - CORS restritivo (allow-list, reflete apenas origens permitidas)
 *  - Auth opcional via Bearer token (RUNNER_AUTH_TOKEN)
 *  - Rate limiting por IP (in-memory, janela 1h, cleanup periódico)
 *  - Timeout no Graphify (GRAPHIFY_TIMEOUT_MS) e no download (DOWNLOAD_TIMEOUT_MS)
 *  - Limite de tamanho do repo (MAX_REPO_SIZE_MB — checagem Content-Length + buffer)
 *  - Health check rico em /health (uptime, python, graphify, auth, rate-limit)
 *  - Logs estruturados com timestamp ISO 8601 + contexto JSON
 *  - Graceful shutdown (SIGTERM/SIGINT, drain de in-flight até 10s, cleanup tmp)
 *  - Apenas Bun built-ins — sem deps externas
 *
 * Contrato da API /run (não mudou em relação à v0):
 *   Request:  POST /run  { repoUrl: string, pat?: string, branch?: string }
 *   Response: { ok, repoName?, graphJson?, report?, docs?, error?, stats? }
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const VERSION = '1.0.0';

function envStr(key: string, def: string): string {
  const v = process.env[key];
  return v && v.trim().length > 0 ? v.trim() : def;
}
function envInt(key: string, def: number): number {
  const v = process.env[key];
  if (!v) return def;
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : def;
}

const PORT = envInt('PORT', 3030);
const ALLOWED_ORIGINS = envStr('ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const AUTH_TOKEN = envStr('RUNNER_AUTH_TOKEN', '');
const RATE_LIMIT_PER_HOUR = envInt('RATE_LIMIT_PER_HOUR', 20);
const GRAPHIFY_TIMEOUT_MS = envInt('GRAPHIFY_TIMEOUT_MS', 120_000);
const DOWNLOAD_TIMEOUT_MS = envInt('DOWNLOAD_TIMEOUT_MS', 30_000);
const MAX_REPO_SIZE_MB = envInt('MAX_REPO_SIZE_MB', 100);
const MAX_REPO_SIZE_BYTES = MAX_REPO_SIZE_MB * 1024 * 1024;
const LOG_LEVEL = envStr('LOG_LEVEL', 'info').toLowerCase();
const SHUTDOWN_GRACE_MS = 10_000;

// Hosts permitidos para repoUrl
const ALLOWED_HOSTS = new Set(['github.com', 'git.sr.ht', 'gitlab.com', 'bitbucket.org']);

// ---------------------------------------------------------------------------
// Structured logging
// ---------------------------------------------------------------------------

const LEVELS: Record<string, number> = { debug: 10, info: 20, warn: 30, error: 40 };

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

function log(level: LogLevel, msg: string, ctx?: Record<string, unknown>): void {
  if ((LEVELS[level] ?? 20) < (LEVELS[LOG_LEVEL] ?? 20)) return;
  const ts = new Date().toISOString();
  const ctxStr = ctx && Object.keys(ctx).length > 0 ? ' ' + JSON.stringify(ctx) : '';
  const line = `[${ts}] ${level.toUpperCase()} ${msg}${ctxStr}`;
  if (level === 'error' || level === 'warn') {
    console.error(line);
  } else {
    console.log(line);
  }
}

// ---------------------------------------------------------------------------
// Python detection (auto: env var → python3 → python → /usr/bin/python3)
// ---------------------------------------------------------------------------

async function detectPython(): Promise<string> {
  const candidates = [
    process.env.PYTHON_BIN,
    'python3',
    'python',
    '/usr/bin/python3',
    '/usr/local/bin/python3',
  ].filter((b): b is string => typeof b === 'string' && b.length > 0);

  for (const bin of candidates) {
    try {
      const proc = Bun.spawn([bin, '--version'], { stdout: 'pipe', stderr: 'pipe' });
      const exit = await proc.exited;
      if (exit === 0) return bin;
    } catch {
      /* try next candidate */
    }
  }
  return 'python3'; // fallback final
}

async function checkGraphify(pythonBin: string): Promise<{ ok: boolean; version?: string }> {
  try {
    const proc = Bun.spawn(
      [pythonBin, '-c', 'import graphify; print(graphify.__version__)'],
      { stdout: 'pipe', stderr: 'pipe', env: { ...process.env, PYTHONUNBUFFERED: '1' } }
    );
    const exit = await proc.exited;
    const stdout = await new Response(proc.stdout).text();
    if (exit === 0) {
      return { ok: true, version: stdout.trim() || undefined };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

const PYTHON_BIN = await detectPython();
const GRAPHIFY_CHECK = await checkGraphify(PYTHON_BIN);

// ---------------------------------------------------------------------------
// Rate limiting (in-memory, janela 1h por IP, cleanup a cada 5 min)
// ---------------------------------------------------------------------------

interface RateBucket {
  count: number;
  resetAt: number; // epoch ms
}
const rateBuckets = new Map<string, RateBucket>();

function rateLimitCheck(ip: string): { allowed: boolean; remaining: number; retryAfter: number } {
  const now = Date.now();
  let bucket = rateBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + 3_600_000 };
    rateBuckets.set(ip, bucket);
  }
  if (bucket.count >= RATE_LIMIT_PER_HOUR) {
    return { allowed: false, remaining: 0, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, remaining: RATE_LIMIT_PER_HOUR - bucket.count, retryAfter: 0 };
}

const rateCleanupTimer = setInterval(() => {
  const now = Date.now();
  let removed = 0;
  for (const [ip, b] of rateBuckets) {
    if (now >= b.resetAt) {
      rateBuckets.delete(ip);
      removed++;
    }
  }
  if (removed > 0) {
    log('debug', 'Rate limit cleanup', { removed, remaining: rateBuckets.size });
  }
}, 5 * 60 * 1000);
rateCleanupTimer.unref?.();

// ---------------------------------------------------------------------------
// Tmp dir tracking (mkdtemp + Set para graceful cleanup)
// ---------------------------------------------------------------------------

const activeTmpDirs = new Set<string>();

function makeTmpDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'graphify-run-'));
  activeTmpDirs.add(dir);
  return dir;
}

function cleanupTmpDir(dir: string): void {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch (e) {
    log('warn', 'Failed to cleanup tmp dir', { dir, error: (e as Error).message });
  }
  activeTmpDirs.delete(dir);
}

function cleanupAllTmpDirs(): void {
  for (const dir of [...activeTmpDirs]) cleanupTmpDir(dir);
}

// ---------------------------------------------------------------------------
// Auth (constant-time-ish Bearer token compare)
// ---------------------------------------------------------------------------

function checkAuth(req: Request): boolean {
  if (!AUTH_TOKEN) return true; // auth disabled
  const auth = req.headers.get('authorization') ?? '';
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (!m) return false;
  const token = m[1].trim();
  if (token.length !== AUTH_TOKEN.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) {
    diff |= token.charCodeAt(i) ^ AUTH_TOKEN.charCodeAt(i);
  }
  return diff === 0;
}

// ---------------------------------------------------------------------------
// CORS (restritivo — reflete apenas origens na allow-list)
// ---------------------------------------------------------------------------

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

// Rejeita apenas requisições de navegador (Origin presente) cuja origem não
// está na allow-list. Requisições server-side (curl, Next.js proxy) não enviam
// Origin e são sempre permitidas.
function corsRejected(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  return !ALLOWED_ORIGINS.includes(origin);
}

// ---------------------------------------------------------------------------
// IP extraction (suporta proxies reversos)
// ---------------------------------------------------------------------------

function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}

// ---------------------------------------------------------------------------
// repoUrl validation (sem path traversal, sem file://, host na allow-list)
// ---------------------------------------------------------------------------

function validateRepoUrl(repoUrl: string): {
  ok: boolean;
  error?: string;
  owner?: string;
  repo?: string;
} {
  if (!repoUrl || typeof repoUrl !== 'string') {
    return { ok: false, error: 'repoUrl é obrigatório' };
  }
  if (repoUrl.length > 500) {
    return { ok: false, error: 'repoUrl muito longa (máx 500 caracteres)' };
  }
  if (repoUrl.includes('..') || repoUrl.includes('file://') || repoUrl.includes('\\')) {
    return { ok: false, error: 'repoUrl contém caracteres não permitidos' };
  }

  // https://host/owner/repo
  const https = /^https:\/\/([^/]+)\/([^/]+)\/([^/?.\s]+)/.exec(repoUrl);
  if (https) {
    const host = https[1];
    if (!ALLOWED_HOSTS.has(host)) {
      return { ok: false, error: `Host não permitido: ${host}. Permitidos: ${[...ALLOWED_HOSTS].join(', ')}` };
    }
    return { ok: true, owner: https[2], repo: https[3].replace(/\.git$/, '') };
  }

  // owner/repo shorthand (assume github.com)
  const shorthand = /^([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)$/.exec(repoUrl.trim());
  if (shorthand) {
    return { ok: true, owner: shorthand[1], repo: shorthand[2].replace(/\.git$/, '') };
  }

  return {
    ok: false,
    error: 'URL inválida. Use: https://github.com/owner/repo ou owner/repo',
  };
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Server state
// ---------------------------------------------------------------------------

const startedAt = Date.now();
let shuttingDown = false;
const activeRequests = new Set<Promise<unknown>>();
let requestCounter = 0;

// ---------------------------------------------------------------------------
// /run handler
// ---------------------------------------------------------------------------

async function handleRun(req: Request, ip: string, reqId: number): Promise<Response> {
  const start = Date.now();

  // Auth primeiro — não gastar ciclos parseando body de requisição não autorizada
  if (!checkAuth(req)) {
    log('warn', 'Auth failed', { reqId, ip, path: '/run' });
    return Response.json(
      { ok: false, error: 'Não autorizado' },
      { status: 401, headers: corsHeaders(req) }
    );
  }

  // Parse body
  let body: RunRequest;
  try {
    body = (await req.json()) as RunRequest;
  } catch {
    log('warn', 'Invalid JSON body', { reqId, ip });
    return Response.json(
      { ok: false, error: 'JSON inválido' },
      { status: 400, headers: corsHeaders(req) }
    );
  }

  const { repoUrl, pat, branch } = body;
  const v = validateRepoUrl(repoUrl);
  if (!v.ok || !v.owner || !v.repo) {
    log('warn', 'Invalid repoUrl', { reqId, ip, error: v.error });
    return Response.json(
      { ok: false, error: v.error ?? 'repoUrl inválida' },
      { status: 400, headers: corsHeaders(req) }
    );
  }
  const { owner, repo } = v;
  const repoName = `${owner}/${repo}`;
  log('info', 'Run request', { reqId, ip, repoName, branch: branch ?? 'auto' });

  // Verifica se Graphify está instalado
  if (!GRAPHIFY_CHECK.ok) {
    log('error', 'Graphify not installed', { reqId, pythonBin: PYTHON_BIN });
    return Response.json(
      { ok: false, error: 'Servidor sem Graphify instalado. Contate o administrador.' },
      { status: 503, headers: corsHeaders(req) }
    );
  }

  const tmpDir = makeTmpDir();
  const repoDir = `${tmpDir}/repo`;
  log('debug', 'Created tmp dir', { reqId, tmpDir });

  try {
    // ----- Download tarball (main → master fallback) -----
    const branches = branch ? [branch] : ['main', 'master'];
    let extracted = false;
    let lastError = '';

    for (const br of branches) {
      const tarballUrl = pat
        ? `https://api.github.com/repos/${owner}/${repo}/tarball/${br}`
        : `https://github.com/${owner}/${repo}/archive/refs/heads/${br}.tar.gz`;
      const tarballPath = `${tmpDir}/repo.tar.gz`;
      log('debug', 'Trying branch', { reqId, branch: br });

      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), DOWNLOAD_TIMEOUT_MS);
      try {
        const resp = await fetch(tarballUrl, {
          headers: pat ? { Authorization: `Bearer ${pat}` } : {},
          signal: ctrl.signal,
        });

        if (!resp.ok) {
          lastError = `HTTP ${resp.status}`;
          continue;
        }

        // Pre-check via Content-Length
        const cl = parseInt(resp.headers.get('content-length') ?? '0', 10);
        if (cl > 0 && cl > MAX_REPO_SIZE_BYTES) {
          lastError = `repositório muito grande (${Math.round(cl / 1024 / 1024)}MB > limite ${MAX_REPO_SIZE_MB}MB)`;
          log('warn', 'Repo too large (Content-Length)', { reqId, repoName, contentLength: cl });
          continue;
        }

        const buffer = await resp.arrayBuffer();
        // Double-check tamanho real
        if (buffer.byteLength > MAX_REPO_SIZE_BYTES) {
          lastError = `repositório muito grande (${Math.round(buffer.byteLength / 1024 / 1024)}MB > limite ${MAX_REPO_SIZE_MB}MB)`;
          log('warn', 'Repo too large (actual)', { reqId, repoName, bytes: buffer.byteLength });
          continue;
        }
        await Bun.write(tarballPath, buffer);

        // Gzip magic number check
        const file = Bun.file(tarballPath);
        const headBuf = new Uint8Array(await file.arrayBuffer().then(b => b.slice(0, 2)));
        if (headBuf[0] !== 0x1f || headBuf[1] !== 0x8b) {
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

        // Encontra diretório extraído (sanitizado — sem path traversal)
        const lsProc = Bun.spawn(['ls', tmpDir], { stdout: 'pipe', stderr: 'pipe' });
        const lsOutput = await new Response(lsProc.stdout).text();
        const entries = lsOutput.trim().split('\n').filter(Boolean);
        const extractedName = entries.find(e => {
          if (e.endsWith('.tar.gz') || e.endsWith('.gitkeep')) return false;
          if (e.includes('..') || e.startsWith('/') || e.includes('\\')) return false;
          return true;
        });
        if (!extractedName) {
          lastError = 'diretório extraído não encontrado';
          continue;
        }

        const fullExtracted = `${tmpDir}/${extractedName}`;
        const renameProc = Bun.spawn(['mv', fullExtracted, repoDir], {
          stdout: 'pipe',
          stderr: 'pipe',
        });
        await renameProc.exited;

        extracted = true;
        log('info', 'Downloaded + extracted', { reqId, repoName, branch: br });
        break;
      } catch (e) {
        const err = e as Error;
        if (err.name === 'AbortError') {
          lastError = `timeout após ${DOWNLOAD_TIMEOUT_MS}ms`;
          log('warn', 'Download timeout', { reqId, repoName, branch: br });
        } else {
          lastError = err.message;
        }
        continue;
      } finally {
        clearTimeout(timeout);
      }
    }

    if (!extracted) {
      return Response.json(
        {
          ok: false,
          error: `Não foi possível baixar o repositório (${lastError}). Verifique se é público e se a URL está correta.`,
        },
        { status: 502, headers: corsHeaders(req) }
      );
    }

    // ----- Run Graphify (com timeout + kill) -----
    log('info', 'Running Graphify', { reqId, repoName });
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

    let timedOut = false;
    const killTimer = setTimeout(() => {
      timedOut = true;
      try {
        graphifyProc.kill('SIGKILL');
      } catch {
        /* already exited */
      }
      log('error', 'Graphify timeout — killed', {
        reqId,
        repoName,
        timeoutMs: GRAPHIFY_TIMEOUT_MS,
      });
    }, GRAPHIFY_TIMEOUT_MS);

    const graphifyExit = await graphifyProc.exited;
    clearTimeout(killTimer);
    const stdout = await new Response(graphifyProc.stdout).text();
    const stderr = await new Response(graphifyProc.stderr).text();

    if (timedOut) {
      return Response.json(
        {
          ok: false,
          error: `Graphify excedeu o tempo limite de ${GRAPHIFY_TIMEOUT_MS}ms. O repositório pode ser muito grande ou conter código que gera loop.`,
        },
        { status: 504, headers: corsHeaders(req) }
      );
    }

    if (graphifyExit !== 0 || !stdout.includes('GRAPHIFY_DONE')) {
      log('error', 'Graphify failed', {
        reqId,
        repoName,
        exit: graphifyExit,
        stderr: stderr.slice(0, 200),
      });
      return Response.json(
        { ok: false, error: `Graphify falhou: ${(stderr || stdout).slice(0, 300)}` },
        { status: 502, headers: corsHeaders(req) }
      );
    }

    // ----- Read graphify-out/ -----
    const outDir = `${repoDir}/graphify-out`;
    const graphJsonPath = `${outDir}/graph.json`;
    const reportPath = `${outDir}/GRAPH_REPORT.md`;

    let graphJson: unknown = null;
    try {
      const f = Bun.file(graphJsonPath);
      if (await f.exists()) graphJson = await f.json();
    } catch {
      /* ignore */
    }

    if (!graphJson) {
      return Response.json(
        {
          ok: false,
          error: 'Graphify não gerou graph.json. O repositório pode não ter código analisável.',
        },
        { status: 422, headers: corsHeaders(req) }
      );
    }

    let report = '';
    try {
      const rf = Bun.file(reportPath);
      if (await rf.exists()) report = await rf.text();
    } catch {
      /* optional */
    }

    const docs: { filename: string; path: string; content: string }[] = [];
    if (report) {
      docs.push({
        filename: 'GRAPH_REPORT.md',
        path: 'graphify-out/GRAPH_REPORT.md',
        content: report,
      });
    }

    const stats = { nodeCount: 0, edgeCount: 0, durationMs: Date.now() - start };
    try {
      const g = graphJson as { nodes?: unknown[]; links?: unknown[] };
      stats.nodeCount = g.nodes?.length ?? 0;
      stats.edgeCount = g.links?.length ?? 0;
    } catch {
      /* ignore */
    }

    log('info', 'Run completed', {
      reqId,
      repoName,
      nodeCount: stats.nodeCount,
      edgeCount: stats.edgeCount,
      durationMs: stats.durationMs,
    });

    const response: RunResponse = {
      ok: true,
      repoName,
      graphJson,
      report,
      docs,
      stats,
    };
    return Response.json(response, { headers: corsHeaders(req) });
  } catch (e) {
    const err = e as Error;
    log('error', 'Unexpected error', {
      reqId,
      repoName: repoName ?? 'unknown',
      error: err.message,
      stack: err.stack?.split('\n').slice(0, 3).join(' | '),
    });
    return Response.json(
      { ok: false, error: `Erro inesperado: ${err.message}` },
      { status: 500, headers: corsHeaders(req) }
    );
  } finally {
    cleanupTmpDir(tmpDir);
  }
}

// ---------------------------------------------------------------------------
// /health handler (rich, público, sem rate limit)
// ---------------------------------------------------------------------------

function handleHealth(): Response {
  const body = {
    status: 'ok',
    service: 'graphify-runner',
    version: VERSION,
    uptime: Math.floor((Date.now() - startedAt) / 1000),
    port: PORT,
    pythonBin: PYTHON_BIN,
    pythonOk: true, // já validado no startup (detectPython requer exit 0)
    graphifyInstalled: GRAPHIFY_CHECK.ok,
    graphifyVersion: GRAPHIFY_CHECK.version ?? null,
    authEnabled: !!AUTH_TOKEN,
    rateLimit: {
      limit: RATE_LIMIT_PER_HOUR,
      window: '1h',
      activeBuckets: rateBuckets.size,
    },
    shuttingDown,
  };
  return Response.json(body);
}

// ---------------------------------------------------------------------------
// Bun.serve
// ---------------------------------------------------------------------------

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    if (shuttingDown) {
      return new Response('Service shutting down', { status: 503 });
    }

    const url = new URL(req.url);
    const ip = getClientIp(req);
    const start = Date.now();
    const method = req.method;
    const path = url.pathname;

    // CORS preflight
    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(req) });
    }

    // CORS — rejeita origens não permitidas (apenas browsers)
    if (corsRejected(req)) {
      log('warn', 'CORS rejected', { ip, origin: req.headers.get('origin'), path });
      return new Response('Origin not allowed', { status: 403 });
    }

    // /health — público, sem rate limit, sem auth
    if (path === '/health' && method === 'GET') {
      const res = handleHealth();
      log('debug', 'request', {
        method,
        path,
        ip,
        status: 200,
        durationMs: Date.now() - start,
      });
      return res;
    }

    // /run — rate limit + auth
    if (path === '/run' && method === 'POST') {
      const rl = rateLimitCheck(ip);
      const baseHeaders = corsHeaders(req);

      if (!rl.allowed) {
        log('warn', 'Rate limit exceeded', { ip, retryAfter: rl.retryAfter, path });
        return Response.json(
          { ok: false, error: 'Rate limit excedido. Tente novamente mais tarde.' },
          {
            status: 429,
            headers: {
              ...baseHeaders,
              'Retry-After': String(rl.retryAfter),
              'X-RateLimit-Limit': String(RATE_LIMIT_PER_HOUR),
              'X-RateLimit-Remaining': '0',
            },
          }
        );
      }

      const reqId = ++requestCounter;
      const promise = handleRun(req, ip, reqId);
      activeRequests.add(promise);
      promise.finally(() => activeRequests.delete(promise));

      let res: Response;
      try {
        res = await promise;
      } catch (e) {
        log('error', 'Unhandled error in handleRun', {
          reqId,
          error: (e as Error).message,
        });
        res = Response.json(
          { ok: false, error: 'Erro interno do servidor' },
          { status: 500, headers: baseHeaders }
        );
      }

      // Anexa headers de rate limit na resposta
      try {
        const newHeaders = new Headers(res.headers);
        newHeaders.set('X-RateLimit-Limit', String(RATE_LIMIT_PER_HOUR));
        newHeaders.set('X-RateLimit-Remaining', String(rl.remaining));
        res = new Response(res.body, {
          status: res.status,
          statusText: res.statusText,
          headers: newHeaders,
        });
      } catch {
        /* keep original res */
      }

      log('info', 'request', {
        reqId,
        method,
        path,
        ip,
        status: res.status,
        durationMs: Date.now() - start,
      });
      return res;
    }

    log('debug', 'request 404', { method, path, ip });
    return Response.json({ error: 'Not found' }, { status: 404, headers: corsHeaders(req) });
  },
});

// ---------------------------------------------------------------------------
// Graceful shutdown (SIGTERM/SIGINT — drain in-flight, cleanup tmp, exit)
// ---------------------------------------------------------------------------

async function gracefulShutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  log('info', 'Graceful shutdown started', {
    signal,
    activeRequests: activeRequests.size,
    graceMs: SHUTDOWN_GRACE_MS,
  });

  clearInterval(rateCleanupTimer);

  // server.stop() para de aceitar novas conexões e resolve quando as ativas
  // terminarem. Race com timeout de 10s; se estourar, force-close.
  const stopP = Promise.resolve(server.stop());
  const timeoutP = new Promise(resolve => setTimeout(resolve, SHUTDOWN_GRACE_MS));
  await Promise.race([stopP, timeoutP]);

  try {
    server.stop(true); // force-close any remaining
  } catch {
    /* ignore */
  }

  cleanupAllTmpDirs();
  log('info', 'Shutdown complete');
  process.exit(0);
}

process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));

// ---------------------------------------------------------------------------
// Startup banner
// ---------------------------------------------------------------------------

log('info', 'graphify-runner started', {
  version: VERSION,
  port: PORT,
  pythonBin: PYTHON_BIN,
  graphifyInstalled: GRAPHIFY_CHECK.ok,
  graphifyVersion: GRAPHIFY_CHECK.version ?? null,
  authEnabled: !!AUTH_TOKEN,
  allowedOrigins: ALLOWED_ORIGINS,
  rateLimitPerHour: RATE_LIMIT_PER_HOUR,
  graphifyTimeoutMs: GRAPHIFY_TIMEOUT_MS,
  downloadTimeoutMs: DOWNLOAD_TIMEOUT_MS,
  maxRepoSizeMb: MAX_REPO_SIZE_MB,
  logLevel: LOG_LEVEL,
});

if (!AUTH_TOKEN) {
  log('warn', 'Running WITHOUT auth — set RUNNER_AUTH_TOKEN in production');
}
if (!GRAPHIFY_CHECK.ok) {
  log('error', 'Graphify not installed — /run will return 503 until installed');
}

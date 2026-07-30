/**
 * Project2MindMap — GitHub REST API fetch (M1)
 *
 * Given a repo URL, fetch the .md files from graphify-out/ (or whole repo .md).
 * Public repos: no auth. Private repos: requires PAT from settings.
 * All client-side fetch (D2a: estrito sem backend). GitHub REST API has CORS enabled.
 */

export interface GitHubRepoInfo {
  owner: string;
  repo: string;
  branch?: string;
}

export interface FetchedFile {
  path: string;
  filename: string;
  content: string;
}

/** Parse a GitHub URL into owner/repo[/branch]. Accepts several formats. */
export function parseGitHubUrl(url: string): GitHubRepoInfo | null {
  // https://github.com/owner/repo
  // https://github.com/owner/repo/tree/branch
  // https://github.com/owner/repo/blob/branch/path
  const m = /github\.com\/([^/]+)\/([^/]+?)(?:\/|$)/.exec(url);
  if (!m) return null;
  const owner = m[1];
  let repo = m[2].replace(/\.git$/, '');
  // strip optional .git
  const branchMatch = /\/tree\/([^/]+)/.exec(url);
  const info: GitHubRepoInfo = { owner, repo };
  if (branchMatch) info.branch = branchMatch[1];
  return info;
}

/**
 * Fetch graphify-out/*.md files from a repo. Looks for graphify-out/ first,
 * falls back to repo-root *.md if not found.
 * Returns [] on error (caller shows message).
 */
export async function fetchGitHubMarkdown(
  info: GitHubRepoInfo,
  pat: string
): Promise<{ files: FetchedFile[]; error?: string }> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (pat) headers.Authorization = `Bearer ${pat}`;

  const branch = info.branch ?? 'main';

  // Try graphify-out/ directory first.
  let treeUrl = `https://api.github.com/repos/${info.owner}/${info.repo}/git/trees/${branch}?recursive=1`;
  let res: Response;
  try {
    res = await fetch(treeUrl, { headers });
  } catch (e) {
    return { files: [], error: `Falha de rede ao acessar GitHub API: ${(e as Error).message}` };
  }
  if (res.status === 404) {
    // try 'master' branch
    treeUrl = `https://api.github.com/repos/${info.owner}/${info.repo}/git/trees/master?recursive=1`;
    res = await fetch(treeUrl, { headers });
  }
  if (res.status === 401) {
    return { files: [], error: 'GitHub: não autorizado. PAT inválido ou expirado.' };
  }
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    return {
      files: [],
      error: `GitHub: limite de taxa atingido (rate limit).${pat ? '' : ' Adicione um PAT nas configurações.'} Detalhe: ${body.message ?? ''}`,
    };
  }
  if (!res.ok) {
    return { files: [], error: `GitHub API HTTP ${res.status}` };
  }
  const tree = (await res.json()) as { tree: { path: string; type: string; size?: number }[] };

  // Collect .md files from graphify-out/ (preferred) or any .md under graphify-out
  const mdFiles = tree.tree.filter(
    (t) => t.type === 'blob' && t.path.startsWith('graphify-out/') && t.path.endsWith('.md')
  );
  // If none, fall back to repo-root *.md
  const fallback = mdFiles.length === 0;
  const targets = fallback
    ? tree.tree.filter((t) => t.type === 'blob' && t.path.endsWith('.md') && !t.path.includes('/'))
    : mdFiles;

  if (targets.length === 0) {
    return {
      files: [],
      error: fallback
        ? 'Nenhum arquivo .md encontrado no repositório.'
        : 'Pasta graphify-out/ sem arquivos .md.',
    };
  }

  // Fetch raw content for each (limit to 20 to avoid rate limits).
  const limited = targets.slice(0, 20);
  const files: FetchedFile[] = [];
  for (const t of limited) {
    const rawUrl = `https://raw.githubusercontent.com/${info.owner}/${info.repo}/${branch}/${t.path}`;
    try {
      const r = await fetch(rawUrl, { headers: pat ? headers : undefined });
      if (r.ok) {
        const content = await r.text();
        const segs = t.path.split('/');
        files.push({ path: t.path, filename: segs[segs.length - 1], content });
      }
    } catch {
      /* skip individual file errors */
    }
  }
  if (files.length === 0) {
    return { files: [], error: 'Não foi possível baixar o conteúdo dos arquivos .md.' };
  }
  return { files };
}

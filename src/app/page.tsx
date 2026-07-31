'use client';

import { useCallback, useState, useEffect, useRef } from 'react';
import { parseGraphJson, parseReport } from '@/lib/parser';
import { useStore } from '@/lib/store';
import type { GraphDoc } from '@/lib/types';
import { getCachedSummaries, getCachedEdits, putCachedEdits, graphHash } from '@/lib/db';
import { DiagnosticPanel } from '@/components/diagnostics/diagnostic-panel';
import { StatsDashboard } from '@/components/diagnostics/stats-dashboard';
import { DiffPanel } from '@/components/mindmap/diff-panel';
import { ImportDropzone } from '@/components/import/import-dropzone';
import { GitHubImport } from '@/components/import/github-import';
import { AutoGenerateCard } from '@/components/import/auto-generate-card';
import { SettingsSheet } from '@/components/settings/settings-sheet';
import { MindMapCanvas } from '@/components/mindmap/mindmap-canvas';
import { ShortcutHelpOverlay, useShortcutHelp } from '@/components/mindmap/shortcut-help';
import { ProjectsDrawer } from '@/components/mindmap/projects-drawer';
import { ThemeToggle } from '@/components/mindmap/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Brain, Settings, Sparkles, Trash2, Network, FileJson, Keyboard, FolderOpen, BarChart3, GitCompare } from 'lucide-react';
import { toast } from 'sonner';
import type { FetchedFile } from '@/lib/github';

const SAMPLES = [
  { id: 'build_v0.9.30', label: 'Graphify v0.9.30 (build corpus)', nodes: 22, hasReport: true },
  { id: 'mixed_corpus', label: 'Mixed corpus (legacy, INFERRED)', nodes: 22, hasReport: true },
  { id: 'httpx', label: 'httpx (144 nós, INFERRED)', nodes: 144, hasReport: true },
  { id: 'karpathy', label: 'Karpathy repos (177 nós)', nodes: 246, hasReport: true },
];

interface CollectedFile {
  name: string;
  path: string;
  content: string;
}

export default function Home() {
  const graph = useStore((s) => s.graph);
  const lastParse = useStore((s) => s.lastParse);
  const summariesCount = useStore((s) => s.summaries.size);
  const editCountVal = useStore((s) => {
    const e = s.edits;
    return (
      Object.keys(e.addedNodes).length +
      Object.keys(e.renamed).length +
      e.deleted.size +
      e.addedEdges.length +
      e.deletedEdges.size
    );
  });
  const setGraph = useStore((s) => s.setGraph);
  const setGraphWithDiff = useStore((s) => s.setGraphWithDiff);
  const clearGraph = useStore((s) => s.clearGraph);
  const setSettingsOpen = useStore((s) => s.setSettingsOpen);
  const setSummary = useStore((s) => s.setSummary);
  const setEdits = useStore((s) => s.setEdits);
  const edits = useStore((s) => s.edits);
  const editsRef = useRef(edits);
  editsRef.current = edits;
  const [loading, setLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'mapa' | 'diag' | 'stats' | 'diff'>('mapa');
  const graphDiff = useStore((s) => s.graphDiff);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const shortcutHelp = useShortcutHelp();

  /** Load cached summaries + edits from IndexedDB into the store (if any). */
  const loadCachedData = useCallback(
    async (g: NonNullable<typeof graph>) => {
      try {
        const hash = graphHash(g);
        // Load summaries
        const cachedSummaries = await getCachedSummaries(hash);
        for (const [id, s] of cachedSummaries) setSummary(id, s);
        // Load edits (if any)
        const cachedEdits = await getCachedEdits(hash);
        if (cachedEdits) {
          setEdits(cachedEdits);
        }
      } catch {
        /* IndexedDB unavailable — ignore */
      }
    },
    [setSummary, setEdits]
  );

  /** Debounced save of edits to IndexedDB. */
  useEffect(() => {
    if (!graph) return;
    const hash = graphHash(graph);
    const hasEdits =
      Object.keys(edits.addedNodes).length > 0 ||
      Object.keys(edits.renamed).length > 0 ||
      edits.deleted.size > 0 ||
      edits.addedEdges.length > 0 ||
      edits.deletedEdges.size > 0;
    if (!hasEdits) return;
    const t = setTimeout(() => {
      putCachedEdits(hash, editsRef.current).catch(() => {});
    }, 800); // debounce 800ms
    return () => clearTimeout(t);
  }, [graph, edits]);

  /** Import collected files (graph.json + optional .md). */
  const handleFiles = useCallback(
    (files: CollectedFile[]) => {
      setLoading('arquivos');
      try {
        // find graph.json (by name or by being the only .json)
        const jsonFile =
          files.find((f) => f.name === 'graph.json') ??
          files.find((f) => f.path.endsWith('graph.json')) ??
          files.find((f) => f.name.endsWith('.json'));
        if (!jsonFile) {
          toast.error('graph.json não encontrado', {
            description: 'Selecione a pasta graphify-out/ ou o arquivo graph.json.',
          });
          setGraph({
            ok: false,
            error: 'graph.json não encontrado entre os arquivos enviados.',
            warnings: [],
            stats: emptyStats(),
          });
          return;
        }
        let raw: unknown;
        try {
          raw = JSON.parse(jsonFile.content);
        } catch {
          setGraph({
            ok: false,
            error: `"${jsonFile.name}" não é JSON válido.`,
            warnings: [],
            stats: emptyStats(),
          });
          return;
        }
        // collect .md docs
        const docs: GraphDoc[] = files
          .filter((f) => f.name.endsWith('.md'))
          .map((f) => ({ filename: f.name, path: f.path, content: f.content }));

        // derive repo name from folder path if available
        const repoName = inferRepoName(jsonFile.path) ?? jsonFile.name.replace(/\.json$/i, '');

        const result = parseGraphJson(raw, repoName);
        if (result.ok && result.graph) {
          if (docs.length > 0) {
            result.graph.docs = docs;
            const report = docs.find((d) => d.filename === 'GRAPH_REPORT.md');
            if (report) result.graph.report = parseReport(report.content);
          }
        }
        setGraph(result, repoName);
        if (result.ok && result.graph) {
          loadCachedData(result.graph);
          toast.success('Grafo importado', {
            description: `${Object.keys(result.graph?.nodes ?? {}).length} nós · ${docs.length} docs .md`,
          });
          setActiveTab('mapa');
        }
      } finally {
        setLoading(null);
      }
    },
    [setGraph, loadCachedData]
  );

  /** GitHub: after fetching .md, also try to fetch graph.json from graphify-out/. */
  const handleGithubFiles = useCallback(
    (files: FetchedFile[], repoName: string) => {
      (async () => {
        setLoading('GitHub');
        try {
          const settings = useStore.getState().settings;
          const headers: Record<string, string> = {};
          if (settings.githubPat) headers.Authorization = `Bearer ${settings.githubPat}`;
          // Try raw graph.json from graphify-out/ on common branches.
          const tryUrls = [
            `https://raw.githubusercontent.com/${repoName}/main/graphify-out/graph.json`,
            `https://raw.githubusercontent.com/${repoName}/master/graphify-out/graph.json`,
          ];
          let graphJson: string | null = null;
          for (const u of tryUrls) {
            try {
              const r = await fetch(u, { headers });
              if (r.ok) {
                graphJson = await r.text();
                break;
              }
            } catch {
              /* try next */
            }
          }
          if (!graphJson) {
            toast.warning('graph.json não encontrado no repo', {
              description:
                'Baixei os .md, mas graphify-out/graph.json não existe. Importe o graph.json manualmente.',
            });
            return;
          }
          const collected: CollectedFile[] = [
            { name: 'graph.json', path: 'graphify-out/graph.json', content: graphJson },
            ...files.map((f) => ({ name: f.filename, path: f.path, content: f.content })),
          ];
          handleFiles(collected);
        } finally {
          setLoading(null);
        }
      })();
    },
    [handleFiles]
  );

  const loadSample = useCallback(
    async (sampleId: string) => {
      setLoading(sampleId);
      try {
        const res = await fetch(`/samples/${sampleId}.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = await res.json();
        const docs: GraphDoc[] = [];
        try {
          const repRes = await fetch(`/samples/${sampleId}_report.md`);
          if (repRes.ok) {
            const repText = await repRes.text();
            docs.push({
              filename: 'GRAPH_REPORT.md',
              path: 'graphify-out/GRAPH_REPORT.md',
              content: repText,
            });
          }
        } catch {
          /* optional */
        }
        const result = parseGraphJson(raw, sampleId);
        if (result.ok && result.graph) {
          if (docs.length > 0) {
            result.graph.docs = docs;
            result.graph.report = parseReport(docs[0].content);
          }
        }
        setGraphWithDiff(result, sampleId);
        if (result.ok && result.graph) {
          loadCachedData(result.graph);
          setActiveTab('mapa');
        }
      } finally {
        setLoading(null);
      }
    },
    [setGraph, loadCachedData]
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Brain className="h-5 w-5" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-semibold text-sm">Project2MindMap</span>
              <span className="text-[10px] text-muted-foreground">
                Graphify → mapas mentais editáveis
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {graph && (
              <Button variant="ghost" size="sm" onClick={() => setProjectsOpen(true)} title="Projetos salvos">
                <FolderOpen className="h-4 w-4" />
              </Button>
            )}
            {graph && (
              <Button variant="ghost" size="sm" onClick={() => shortcutHelp.setOpen(true)} title="Atalhos (?)">
                <Keyboard className="h-4 w-4" />
              </Button>
            )}
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={() => setSettingsOpen(true)}>
              <Settings className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Configurações</span>
            </Button>
            {graph && (
              <Button variant="ghost" size="sm" onClick={clearGraph}>
                <Trash2 className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Limpar</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-6">
        {!graph ? (
          <div className="mx-auto max-w-4xl space-y-6">
            {/* Hero */}
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-transparent to-transparent overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Sparkles className="h-5 w-5 text-primary" />
                      Converta grafos do Graphify em mapas mentais
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1.5 max-w-xl">
                      Importe <code className="text-foreground">graphify-out/</code> e transforme o
                      grafo de código em um mapa mental editável, com explicações em linguagem leiga
                      e assistência de IA.
                    </p>
                  </div>
                  <div className="hidden sm:flex flex-col items-end gap-1 shrink-0">
                    <kbd className="inline-flex h-6 select-none items-center gap-0.5 rounded border bg-muted px-2 font-mono text-[10px] font-medium">
                      ?
                    </kbd>
                    <span className="text-[10px] text-muted-foreground">atalhos</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { icon: '🌳', label: 'Árvore editável', desc: 'BFS + cross-links' },
                    { icon: '✨', label: 'Resumos leigos', desc: 'IA + cache' },
                    { icon: '🔍', label: 'RAG sem alucinar', desc: 'documentos + web' },
                    { icon: '📤', label: 'Export', desc: 'JSON/OPML/SVG/PNG' },
                  ].map((f, i) => (
                    <div key={i} className="rounded-lg border bg-card/50 p-2.5 text-center">
                      <div className="text-lg mb-0.5">{f.icon}</div>
                      <div className="text-xs font-medium">{f.label}</div>
                      <div className="text-[10px] text-muted-foreground">{f.desc}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <AutoGenerateCard />

            <ImportDropzone onFiles={handleFiles} loading={loading} />

            <GitHubImport onImported={handleGithubFiles} />

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileJson className="h-4 w-4" />
                  Amostras reais (graph.json gerado pelo Graphify)
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                {SAMPLES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => loadSample(s.id)}
                    disabled={!!loading}
                    className="group flex items-center justify-between rounded-lg border p-3 text-left transition-all hover:border-primary/40 hover:shadow-sm disabled:opacity-50"
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-medium group-hover:text-primary transition-colors">{s.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {s.nodes} nós {s.hasReport ? '· com GRAPH_REPORT.md' : ''}
                      </span>
                    </div>
                    <Network className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </button>
                ))}
              </CardContent>
            </Card>

            {lastParse && !lastParse.ok && (
              <Card className="border-destructive">
                <CardContent className="pt-4 text-sm text-destructive">
                  <strong>Erro ao importar:</strong> {lastParse.error}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <div className="h-[calc(100vh-7rem)]">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'mapa' | 'diag' | 'stats' | 'diff')}>
              <TabsList className="mb-2">
                <TabsTrigger value="mapa" className="gap-1.5">
                  <Network className="h-3.5 w-3.5" />
                  Mapa mental
                </TabsTrigger>
                <TabsTrigger value="diff" className="gap-1.5">
                  <GitCompare className="h-3.5 w-3.5" />
                  Diff
                  {graphDiff && (graphDiff.summary.added + graphDiff.summary.removed + graphDiff.summary.changed) > 0 && (
                    <span className="ml-1 rounded bg-primary/20 px-1 text-[9px] font-mono">
                      +{graphDiff.summary.added} -{graphDiff.summary.removed} ~{graphDiff.summary.changed}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="stats" className="gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5" />
                  Estatísticas
                </TabsTrigger>
                <TabsTrigger value="diag" className="gap-1.5">
                  <FileJson className="h-3.5 w-3.5" />
                  Diagnóstico
                </TabsTrigger>
              </TabsList>
              <TabsContent value="mapa" className="mt-0" style={{ height: 'calc(100vh - 10rem)' }}>
                <div className="h-full w-full rounded-lg border overflow-hidden">
                  <MindMapCanvas />
                </div>
              </TabsContent>
              <TabsContent value="diff" className="mt-0">
                <DiffPanel diff={graphDiff} />
              </TabsContent>
              <TabsContent value="stats" className="mt-0">
                <StatsDashboard />
              </TabsContent>
              <TabsContent value="diag" className="mt-0">
                <DiagnosticPanel />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      <footer className="mt-auto border-t bg-background/80 backdrop-blur">
        <div className="container mx-auto px-4 py-3 text-xs text-muted-foreground flex items-center justify-between">
          <span>
            Project2MindMap · Completo (M1-M8) · editor + IA + export/import
          </span>
          {graph && (
            <span className="font-mono flex items-center gap-3">
              <span>
                {Object.keys(graph.nodes).length} nós · {graph.edges.length} arestas ·{' '}
                {graph.edges.filter((e) => e.proveniencia === 'INFERRED').length} INFERRED
              </span>
              {summariesCount > 0 && (
                <span className="text-primary">✦ {summariesCount} resumos</span>
              )}
              {editCountVal > 0 && (
                <span className="text-amber-600 dark:text-amber-400">✎ {editCountVal} edições</span>
              )}
            </span>
          )}
        </div>
      </footer>

      <SettingsSheet />
      <ShortcutHelpOverlay open={shortcutHelp.open} onOpenChange={shortcutHelp.setOpen} />
      <ProjectsDrawer open={projectsOpen} onOpenChange={setProjectsOpen} />
    </div>
  );
}

function inferRepoName(path: string): string | null {
  // graphify-out/graph.json → "graphify-out"
  const segs = path.split('/').filter(Boolean);
  if (segs.length >= 2 && segs[segs.length - 1] === 'graph.json') {
    return segs[segs.length - 2];
  }
  return null;
}

function emptyStats() {
  return {
    nodeCount: 0,
    edgeCount: 0,
    hyperedgeCount: 0,
    communityCount: 0,
    provenanceCounts: { EXTRACTED: 0, INFERRED: 0, AMBIGUOUS: 0 } as Record<string, number>,
    relationCounts: {} as Record<string, number>,
    fileTypeCounts: {} as Record<string, number>,
    topNodesByDegree: [],
    orphanNodeCount: 0,
    schemaVariant: 'unknown' as const,
  };
}

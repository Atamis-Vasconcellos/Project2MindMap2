'use client';

import { useCallback, useState } from 'react';
import { parseGraphJson, parseReport } from '@/lib/parser';
import { useStore } from '@/lib/store';
import type { GraphDoc } from '@/lib/types';
import { getCachedSummaries, graphHash } from '@/lib/db';
import { DiagnosticPanel } from '@/components/diagnostics/diagnostic-panel';
import { ImportDropzone } from '@/components/import/import-dropzone';
import { GitHubImport } from '@/components/import/github-import';
import { SettingsSheet } from '@/components/settings/settings-sheet';
import { MindMapCanvas } from '@/components/mindmap/mindmap-canvas';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Brain, Settings, Sparkles, Trash2, Network, FileJson } from 'lucide-react';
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
  const clearGraph = useStore((s) => s.clearGraph);
  const setSettingsOpen = useStore((s) => s.setSettingsOpen);
  const setSummary = useStore((s) => s.setSummary);
  const [loading, setLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'mapa' | 'diag'>('mapa');

  /** Load cached summaries from IndexedDB into the store (if any). */
  const loadCachedSummaries = useCallback(
    async (g: NonNullable<typeof graph>) => {
      try {
        const hash = graphHash(g);
        const cached = await getCachedSummaries(hash);
        for (const [id, s] of cached) setSummary(id, s);
      } catch {
        /* IndexedDB unavailable — ignore */
      }
    },
    [setSummary]
  );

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
          loadCachedSummaries(result.graph);
          toast.success('Grafo importado', {
            description: `${Object.keys(result.graph?.nodes ?? {}).length} nós · ${docs.length} docs .md`,
          });
          setActiveTab('mapa');
        }
      } finally {
        setLoading(null);
      }
    },
    [setGraph, loadCachedSummaries]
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
        setGraph(result, sampleId);
        if (result.ok && result.graph) {
          loadCachedSummaries(result.graph);
          setActiveTab('mapa');
        }
      } finally {
        setLoading(null);
      }
    },
    [setGraph, loadCachedSummaries]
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
            <Button variant="ghost" size="sm" onClick={() => setSettingsOpen(true)}>
              <Settings className="h-4 w-4 mr-1" /> Configurações
            </Button>
            {graph && (
              <Button variant="ghost" size="sm" onClick={clearGraph}>
                <Trash2 className="h-4 w-4 mr-1" /> Limpar
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-6">
        {!graph ? (
          <div className="mx-auto max-w-4xl space-y-6">
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Importe a saída do Graphify
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Arraste a pasta <code className="text-foreground">graphify-out/</code> (com{' '}
                  <code className="text-foreground">graph.json</code> +{' '}
                  <code className="text-foreground">.md</code>) ou escolha uma amostra real.
                </p>
              </CardHeader>
            </Card>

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
                    className="flex items-center justify-between rounded-lg border p-3 text-left transition-colors hover:bg-accent disabled:opacity-50"
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{s.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {s.nodes} nós {s.hasReport ? '· com GRAPH_REPORT.md' : ''}
                      </span>
                    </div>
                    <Network className="h-4 w-4 text-muted-foreground" />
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
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'mapa' | 'diag')}>
              <TabsList className="mb-2">
                <TabsTrigger value="mapa" className="gap-1.5">
                  <Network className="h-3.5 w-3.5" />
                  Mapa mental
                </TabsTrigger>
                <TabsTrigger value="diag" className="gap-1.5">
                  <FileJson className="h-3.5 w-3.5" />
                  Diagnóstico
                </TabsTrigger>
              </TabsList>
              <TabsContent value="mapa" className="h-[calc(100vh-10rem)] mt-0">
                <div className="h-full rounded-lg border">
                  <MindMapCanvas />
                </div>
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
            Project2MindMap · Etapa 5/6 · M6 menu de contexto (RAG/internet/expandir/código/proveniência)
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

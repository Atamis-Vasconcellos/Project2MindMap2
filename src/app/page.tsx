'use client';

import { useCallback, useRef, useState } from 'react';
import { parseGraphJson, parseReport } from '@/lib/parser';
import { useStore } from '@/lib/store';
import type { GraphDoc } from '@/lib/types';
import { DiagnosticPanel } from '@/components/diagnostics/diagnostic-panel';
import { ImportDropzone } from '@/components/import/import-dropzone';
import { SettingsSheet } from '@/components/settings/settings-sheet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Github, FileJson, Settings, Sparkles, Trash2 } from 'lucide-react';

const SAMPLES = [
  { id: 'build_v0.9.30', label: 'Graphify v0.9.30 (build corpus)', nodes: 22, hasReport: true },
  { id: 'mixed_corpus', label: 'Mixed corpus (legacy, INFERRED)', nodes: 22, hasReport: true },
  { id: 'httpx', label: 'httpx (144 nodes, INFERRED)', nodes: 144, hasReport: true },
  { id: 'karpathy', label: 'Karpathy repos (177 nodes)', nodes: 177, hasReport: true },
];

export default function Home() {
  const graph = useStore((s) => s.graph);
  const lastParse = useStore((s) => s.lastParse);
  const setGraph = useStore((s) => s.setGraph);
  const clearGraph = useStore((s) => s.clearGraph);
  const setSettingsOpen = useStore((s) => s.setSettingsOpen);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setLoading(file.name);
      try {
        const text = await file.text();
        let raw: unknown;
        try {
          raw = JSON.parse(text);
        } catch {
          setGraph({
            ok: false,
            error: `Arquivo "${file.name}" não é JSON válido.`,
            warnings: [],
            stats: emptyStats(),
          });
          return;
        }
        const repoName = file.name.replace(/\.json$/i, '');
        setGraph(parseGraphJson(raw, repoName), repoName);
      } finally {
        setLoading(null);
      }
    },
    [setGraph]
  );

  const loadSample = useCallback(
    async (sampleId: string) => {
      setLoading(sampleId);
      try {
        const res = await fetch(`/samples/${sampleId}.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = await res.json();
        // also try to load the matching report
        const docs: GraphDoc[] = [];
        try {
          const repRes = await fetch(`/samples/${sampleId}_report.md`);
          if (repRes.ok) {
            const repText = await repRes.text();
            docs.push({ filename: 'GRAPH_REPORT.md', path: 'graphify-out/GRAPH_REPORT.md', content: repText });
          }
        } catch {
          /* report optional */
        }
        const result = parseGraphJson(raw, sampleId);
        if (result.ok && result.graph) {
          if (docs.length > 0) result.graph.docs = docs;
          if (docs[0]) result.graph.report = parseReport(docs[0].content);
        }
        setGraph(result, sampleId);
      } finally {
        setLoading(null);
      }
    },
    [setGraph]
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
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

      {/* Main */}
      <main className="flex-1 container mx-auto px-4 py-6">
        {!graph ? (
          <div className="mx-auto max-w-4xl space-y-6">
            {/* Hero */}
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Importe a saída do Graphify
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Arraste o <code className="text-foreground">graph.json</code> (de{' '}
                  <code className="text-foreground">graphify-out/</code>) ou escolha uma amostra
                  real para validar o parser.
                </p>
              </CardHeader>
            </Card>

            {/* Dropzone */}
            <ImportDropzone onFile={handleFile} loading={loading} />

            {/* Samples */}
            <Card>
              <CardHeader>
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
                    <Github className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
              </CardContent>
            </Card>

            {/* About */}
            <Card className="bg-muted/30">
              <CardContent className="pt-4 text-xs text-muted-foreground space-y-1">
                <p>
                  <strong>Etapa 1 (M2):</strong> parser defensivo lê o graph.json real do Graphify e o
                  modelo interno preserva comunidades, degree e proveniência.
                </p>
                <p>
                  Schema travado em ETAPA 0: top-level NetworkX <code>node_link_data</code>, arestas em{' '}
                  <code>links</code>, proveniência em <code>confidence</code> (EXTRACTED|INFERRED|AMBIGUOUS),
                  degree não vem no JSON (computado).
                </p>
              </CardContent>
            </Card>

            {/* Error */}
            {lastParse && !lastParse.ok && (
              <Card className="border-destructive">
                <CardContent className="pt-4 text-sm text-destructive">
                  <strong>Erro ao importar:</strong> {lastParse.error}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <DiagnosticPanel />
        )}
      </main>

      {/* Footer (sticky) */}
      <footer className="mt-auto border-t bg-background/80 backdrop-blur">
        <div className="container mx-auto px-4 py-3 text-xs text-muted-foreground flex items-center justify-between">
          <span>
            Project2MindMap · Etapa 1/6 · M2 parser validado contra graph.json reais do Graphify v0.9.30
          </span>
          {graph && (
            <span className="font-mono">
              {Object.keys(graph.nodes).length} nós · {graph.edges.length} arestas
            </span>
          )}
        </div>
      </footer>

      <SettingsSheet />
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = '';
        }}
      />
    </div>
  );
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

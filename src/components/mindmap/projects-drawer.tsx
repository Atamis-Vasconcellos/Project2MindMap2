'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FolderOpen, Trash2, Clock, Network, FileJson } from 'lucide-react';
import { useStore } from '@/lib/store';
import { listProjects, deleteProject, saveProject, type P2MMProject } from '@/lib/db';
import { parseReport } from '@/lib/parser';
import { getCachedSummaries, getCachedEdits, graphHash } from '@/lib/db';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function ProjectsDrawer({ open, onOpenChange }: Props) {
  const [projects, setProjects] = useState<P2MMProject[]>([]);
  const [loading, setLoading] = useState(false);
  const graph = useStore((s) => s.graph);
  const setGraph = useStore((s) => s.setGraph);
  const setSummary = useStore((s) => s.setSummary);
  const setEdits = useStore((s) => s.setEdits);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listProjects();
      setProjects(list);
    } catch {
      /* IDB unavailable */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  const loadProject = useCallback(
    async (p: P2MMProject) => {
      // The stored graph is already in internal MindGraph format — no re-parse needed.
      // Restore docs/report.
      if (p.graph.docs) {
        const report = p.graph.docs.find((d) => d.filename === 'GRAPH_REPORT.md');
        if (report) p.graph.report = parseReport(report.content);
      }
      // Construct a ParseResult directly from the stored graph.
      const stats = {
        nodeCount: Object.keys(p.graph.nodes).length,
        edgeCount: p.graph.edges.length,
        hyperedgeCount: p.graph.hyperedges?.length ?? 0,
        communityCount: new Set(Object.values(p.graph.nodes).map((n) => n.community)).size,
        provenanceCounts: { EXTRACTED: 0, INFERRED: 0, AMBIGUOUS: 0 },
        relationCounts: {},
        fileTypeCounts: {},
        topNodesByDegree: [],
        orphanNodeCount: 0,
        schemaVariant: 'unknown' as const,
      };
      const result = { ok: true as const, graph: p.graph, warnings: [] as string[], stats };
      setGraph(result, p.name);
      // Load cached summaries + edits.
      try {
        const hash = graphHash(p.graph);
        const cachedSummaries = await getCachedSummaries(hash);
        for (const [id, s] of cachedSummaries) setSummary(id, s);
        const cachedEdits = await getCachedEdits(hash);
        if (cachedEdits) setEdits(cachedEdits);
      } catch {
        /* ignore */
      }
      toast.success('Projeto carregado', { description: p.name });
      onOpenChange(false);
    },
    [setGraph, setSummary, setEdits, onOpenChange]
  );

  const removeProject = useCallback(
    async (id: string, name: string) => {
      await deleteProject(id);
      toast.success('Projeto removido', { description: name });
      refresh();
    },
    [refresh]
  );

  const saveCurrent = useCallback(async () => {
    if (!graph) return;
    const id = graph.meta.repoName ?? `projeto-${Date.now()}`;
    const project: P2MMProject = {
      id,
      name: id,
      graph,
      viewState: {
        hierarchyMode: useStore.getState().hierarchyMode,
        rootMode: useStore.getState().rootMode,
        layoutDirection: useStore.getState().layoutDirection,
        customRootId: useStore.getState().customRootId,
        topK: useStore.getState().topK,
      },
      updatedAt: Date.now(),
    };
    await saveProject(project);
    toast.success('Projeto salvo', { description: id });
    refresh();
  }, [graph, refresh]);

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    const now = Date.now();
    const diff = now - ts;
    if (diff < 60000) return 'agora';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}min atrás`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h atrás`;
    return d.toLocaleDateString('pt-BR');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4" />
            Projetos salvos
          </SheetTitle>
          <SheetDescription>
            Projetos persistidos no navegador (IndexedDB). Carregue ou remova.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-3">
          {/* Save current */}
          {graph && (
            <Button onClick={saveCurrent} className="w-full" size="sm">
              <FolderOpen className="h-4 w-4 mr-1" />
              Salvar projeto atual
            </Button>
          )}

          {loading ? (
            <p className="text-center text-sm text-muted-foreground py-8">Carregando...</p>
          ) : projects.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-40" />
              Nenhum projeto salvo ainda.
              <br />
              Carregue um graph.json e clique em "Salvar projeto atual".
            </div>
          ) : (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-2">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="group flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/50"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 shrink-0">
                      <Network className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="outline" className="text-[9px] font-mono gap-1">
                          <FileJson className="h-2.5 w-2.5" />
                          {Object.keys(p.graph.nodes).length} nós
                        </Badge>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                          <Clock className="h-2.5 w-2.5" />
                          {formatDate(p.updatedAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => loadProject(p)}
                      >
                        Abrir
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                        onClick={() => removeProject(p.id, p.name)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

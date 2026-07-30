'use client';

import { useEffect, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  FileCode,
  FileText,
  Network,
  Sparkles,
  Loader2,
  AlertTriangle,
  ExternalLink,
  GitBranch,
  Hash,
  RefreshCw,
  X,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { generateSummary, explainTerm } from '@/lib/summaries';
import { graphHash, putCachedSummary } from '@/lib/db';
import type { Provenance } from '@/lib/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const PROV_STYLE: Record<Provenance, string> = {
  EXTRACTED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  INFERRED: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  AMBIGUOUS: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

export function NodeDetailDrawer() {
  const nodeId = useStore((s) => s.selectedNodeId);
  const graph = useStore((s) => s.graph);
  const summaries = useStore((s) => s.summaries);
  const settings = useStore((s) => s.settings);
  const setSummary = useStore((s) => s.setSummary);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const [generating, setGenerating] = useState(false);

  const node = nodeId && graph ? graph.nodes[nodeId] : null;
  const summary = nodeId ? summaries.get(nodeId) : undefined;

  // Auto-generate summary when a real node is selected and none exists.
  useEffect(() => {
    if (!node || !graph || summary || generating) return;
    if (nodeId && nodeId.startsWith('__')) return; // synthetic node
    let cancelled = false;
    setGenerating(true);
    (async () => {
      try {
        const s = await generateSummary(graph, nodeId, settings);
        if (cancelled) return;
        setSummary(nodeId, s);
        const hash = graphHash(graph);
        await putCachedSummary(hash, s).catch(() => {});
      } catch (e) {
        toast.error('Erro ao gerar resumo', { description: (e as Error).message });
      } finally {
        if (!cancelled) setGenerating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [node, nodeId, graph, summary, generating, settings, setSummary]);

  const connections = node && graph
    ? graph.edges.filter((e) => e.from === node.id || e.to === node.id)
    : [];

  if (!node || !graph) return null;

  const isSynthetic = nodeId?.startsWith('__');

  const regenerate = async () => {
    if (!graph || !nodeId) return;
    setGenerating(true);
    try {
      const s = await generateSummary(graph, nodeId, settings);
      setSummary(nodeId, s);
      const hash = graphHash(graph);
      await putCachedSummary(hash, s).catch(() => {});
      toast.success('Resumo regenerado');
    } catch (e) {
      toast.error('Erro', { description: (e as Error).message });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Sheet open={!!nodeId} onOpenChange={(o) => !o && setSelectedNode(null)}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <div className="flex items-start justify-between gap-2 pr-6">
            <div className="flex items-center gap-2 min-w-0">
              {node.tipo === 'document' || node.tipo === 'paper' ? (
                <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
              ) : (
                <FileCode className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <SheetTitle className="text-base break-words">{node.label}</SheetTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 shrink-0 absolute right-4 top-4"
              onClick={() => setSelectedNode(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <SheetDescription className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="font-mono text-[10px]">
              {node.tipo}
            </Badge>
            {node.community >= 0 && (
              <Badge variant="outline" className="font-mono text-[10px]">
                com {node.community}
              </Badge>
            )}
            {node.degree > 0 && (
              <Badge variant="outline" className="font-mono text-[10px] gap-1">
                <Network className="h-3 w-3" />
                {node.degree} conexões
              </Badge>
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {/* Summary section */}
          {!isSynthetic && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" />
                  Resumo (linguagem leiga)
                </h3>
                {summary && (
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px]" onClick={regenerate} disabled={generating}>
                    <RefreshCw className={cn('h-3 w-3 mr-1', generating && 'animate-spin')} />
                    Regenerar
                  </Button>
                )}
              </div>
              {generating ? (
                <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Gerando resumo{settings.llmApiKey ? ' via LLM' : ' (modo demo)'}...
                </div>
              ) : summary ? (
                <div className="space-y-2">
                  <p className="text-sm leading-relaxed">{summary.text}</p>
                  {summary.flaggedUncertain && (
                    <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-[11px] text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                      <span>
                        Este nó tem conexões <strong>INFERIDAS</strong> ou <strong>AMBIGUAS</strong> —
                        não apresente como fato sem revisar.
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="secondary"
                      className={cn(
                        'text-[9px] font-mono',
                        summary.source === 'llm'
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {summary.source === 'llm' ? 'LLM' : 'DEMO'}
                    </Badge>
                    {summary.terms.length > 0 && (
                      <TooltipProvider delayDuration={200}>
                        <div className="flex flex-wrap gap-1">
                          {summary.terms.map((t) => (
                            <Tooltip key={t}>
                              <TooltipTrigger asChild>
                                <Badge
                                  variant="outline"
                                  className="text-[9px] font-mono cursor-help"
                                >
                                  {t}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs text-xs">
                                {explainTerm(t)}
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </TooltipProvider>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Aguardando geração...</p>
              )}
            </section>
          )}

          {/* Source location */}
          {node.fonte.arquivo && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                <ExternalLink className="h-3 w-3" />
                Origem no código
              </h3>
              <div className="rounded-lg border bg-muted/30 p-2.5 font-mono text-[11px]">
                <div className="flex items-center gap-1.5">
                  <FileCode className="h-3 w-3 text-muted-foreground" />
                  <span className="truncate">{node.fonte.arquivo}</span>
                </div>
                {node.fonte.linha && (
                  <div className="mt-1 flex items-center gap-1.5 text-muted-foreground">
                    <Hash className="h-3 w-3" />
                    linha {node.fonte.linha}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Connections */}
          {!isSynthetic && connections.length > 0 && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                <GitBranch className="h-3 w-3" />
                Conexões ({connections.length})
              </h3>
              <ScrollArea className="max-h-64 rounded-lg border">
                <div className="divide-y">
                  {connections.slice(0, 30).map((e, i) => {
                    const isFrom = e.from === node.id;
                    const otherId = isFrom ? e.to : e.from;
                    const other = graph.nodes[otherId];
                    const dir = isFrom ? '→' : '←';
                    return (
                      <div key={i} className="flex items-center gap-2 p-2 text-xs hover:bg-accent/50">
                        <span className="font-mono text-muted-foreground">{dir}</span>
                        <Badge variant="outline" className="font-mono text-[9px]">
                          {e.relacao}
                        </Badge>
                        <span className="truncate flex-1">{other?.label ?? otherId}</span>
                        <Badge
                          variant="outline"
                          className={cn('text-[9px] font-mono', PROV_STYLE[e.proveniencia])}
                        >
                          {e.proveniencia}
                        </Badge>
                      </div>
                    );
                  })}
                  {connections.length > 30 && (
                    <div className="p-2 text-center text-[10px] text-muted-foreground">
                      +{connections.length - 30} conexões
                    </div>
                  )}
                </div>
              </ScrollArea>
            </section>
          )}

          {/* Community info */}
          {node.community >= 0 && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Comunidade
              </h3>
              <div className="rounded-lg border bg-muted/30 p-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {node.community}
                  </Badge>
                  {node.communityName && (
                    <span className="font-medium">{node.communityName}</span>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

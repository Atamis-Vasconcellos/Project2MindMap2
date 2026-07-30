'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Sparkles, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useStore } from '@/lib/store';
import { generateSummary } from '@/lib/summaries';
import { graphHash, getCachedSummaries, putCachedSummary } from '@/lib/db';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Node ids to summarize. If null, summarize all real (non-synthetic) nodes. */
  nodeIds?: string[] | null;
}

export function BatchSummariesDialog({ open, onOpenChange, nodeIds }: Props) {
  const graph = useStore((s) => s.graph);
  const settings = useStore((s) => s.settings);
  const summaries = useStore((s) => s.summaries);
  const setSummary = useStore((s) => s.setSummary);
  const summaryProgress = useStore((s) => s.summaryProgress);
  const setSummaryProgress = useStore((s) => s.setSummaryProgress);
  const [running, setRunning] = useState(false);

  const targetIds =
    nodeIds ??
    (graph
      ? Object.values(graph.nodes)
          .filter((n) => !n.id.startsWith('__'))
          .map((n) => n.id)
      : []);

  const cachedCount = targetIds.filter((id) => summaries.has(id)).length;
  const pendingCount = targetIds.length - cachedCount;

  const runBatch = async () => {
    if (!graph) return;
    setRunning(true);
    setSummaryProgress({ done: 0, total: pendingCount, running: true });
    // Load cache from IndexedDB first.
    const hash = graphHash(graph);
    let cached: Map<string, import('@/lib/summaries').NodeSummary>;
    try {
      cached = await getCachedSummaries(hash);
    } catch {
      cached = new Map();
    }
    // Sync cached into store.
    for (const [id, s] of cached) {
      if (summaries.has(id)) continue;
      setSummary(id, s);
    }

    let done = 0;
    const pending = targetIds.filter(
      (id) => !summaries.has(id) && !cached.has(id)
    );
    // Concurrency = 3
    const concurrency = 3;
    let cursor = 0;
    const worker = async () => {
      while (cursor < pending.length) {
        const id = pending[cursor++];
        try {
          const s = await generateSummary(graph, id, settings);
          setSummary(id, s);
          await putCachedSummary(hash, s).catch(() => {});
        } catch {
          /* skip */
        }
        done++;
        setSummaryProgress({ done, total: pending.length, running: true });
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, worker));
    setSummaryProgress({ done: pending.length, total: pending.length, running: false });
    setRunning(false);
    toast.success(`${pending.length} resumos gerados`, {
      description: settings.llmApiKey ? 'via LLM' : 'modo demo (sem chave configurada)',
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !running && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Gerar resumos leigos em lote
          </DialogTitle>
          <DialogDescription>
            Gera uma explicação de 1-2 frases (sem jargão) para cada nó do grafo.
            {settings.llmApiKey
              ? ' Usará o LLM configurado.'
              : ' Sem chave LLM: usa modo demo (heurística local).'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border p-2">
              <p className="text-[10px] uppercase text-muted-foreground">Total</p>
              <p className="text-lg font-semibold tabular-nums">{targetIds.length}</p>
            </div>
            <div className="rounded-lg border p-2">
              <p className="text-[10px] uppercase text-muted-foreground">Em cache</p>
              <p className="text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {cachedCount}
              </p>
            </div>
            <div className="rounded-lg border p-2">
              <p className="text-[10px] uppercase text-muted-foreground">Pendentes</p>
              <p className="text-lg font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {pendingCount}
              </p>
            </div>
          </div>

          {summaryProgress && summaryProgress.total > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  {running && <Loader2 className="h-3 w-3 animate-spin" />}
                  {summaryProgress.running ? 'Gerando...' : 'Concluído'}
                </span>
                <span className="font-mono tabular-nums">
                  {summaryProgress.done}/{summaryProgress.total}
                </span>
              </div>
              <Progress
                value={(summaryProgress.done / summaryProgress.total) * 100}
                className="h-1.5"
              />
            </div>
          )}

          {!settings.llmApiKey && (
            <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 text-[11px] text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-3 w-3 mt-0.5 shrink-0" />
              <span>
                Sem chave LLM nas configurações. Os resumos serão gerados em <strong>modo demo</strong>{' '}
                (heurística local baseada no contexto do nó). Para resumos de qualidade, configure uma
                chave OpenAI-compatível.
              </span>
            </div>
          )}

          {cachedCount === targetIds.length && targetIds.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 text-[11px] text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              <span>Todos os resumos já estão em cache. Nenhuma ação necessária.</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={running}>
            Fechar
          </Button>
          <Button onClick={runBatch} disabled={running || pendingCount === 0}>
            {running ? (
              <>
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-1" />
                Gerar {pendingCount} resumo{pendingCount !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

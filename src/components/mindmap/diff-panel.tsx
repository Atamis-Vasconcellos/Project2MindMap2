'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Plus, Minus, RefreshCw, ArrowRight, FileCode } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { GraphDiff } from '@/lib/diff';

interface Props {
  diff: GraphDiff | null;
}

export function DiffPanel({ diff }: Props) {
  if (!diff) {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-6 text-center text-sm text-muted-foreground">
          Nenhum diff disponível. Gere o mapa novamente após um commit para ver as mudanças.
        </CardContent>
      </Card>
    );
  }

  const { summary } = diff;
  const hasChanges = summary.added > 0 || summary.removed > 0 || summary.changed > 0;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-center">
          <Plus className="h-4 w-4 text-emerald-600 mx-auto mb-1" />
          <p className="text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            +{summary.added}
          </p>
          <p className="text-[10px] uppercase text-muted-foreground">Adicionados</p>
        </div>
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-center">
          <Minus className="h-4 w-4 text-rose-600 mx-auto mb-1" />
          <p className="text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
            -{summary.removed}
          </p>
          <p className="text-[10px] uppercase text-muted-foreground">Removidos</p>
        </div>
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-center">
          <RefreshCw className="h-4 w-4 text-amber-600 mx-auto mb-1" />
          <p className="text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            ~{summary.changed}
          </p>
          <p className="text-[10px] uppercase text-muted-foreground">Alterados</p>
        </div>
      </div>

      {!hasChanges && (
        <Card className="border-dashed">
          <CardContent className="pt-6 text-center text-sm text-muted-foreground">
            Nenhuma mudança detectada desde a última geração.
          </CardContent>
        </Card>
      )}

      {/* Added nodes */}
      {diff.addedNodes.length > 0 && (
        <Card className="border-emerald-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <Plus className="h-4 w-4" />
              Funcionalidades adicionadas ({diff.addedNodes.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              <div className="space-y-1.5">
                {diff.addedNodes.map((n) => (
                  <div key={n.id} className="flex items-center gap-2 rounded-md border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1.5 text-xs">
                    <FileCode className="h-3 w-3 text-emerald-600 shrink-0" />
                    <span className="truncate font-medium flex-1">{n.label}</span>
                    <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                      deg {n.degree}
                    </Badge>
                    {n.fonte.arquivo && (
                      <span className="text-[10px] text-muted-foreground font-mono truncate max-w-32" title={n.fonte.arquivo}>
                        {n.fonte.arquivo}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Removed nodes */}
      {diff.removedNodes.length > 0 && (
        <Card className="border-rose-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <Minus className="h-4 w-4" />
              Funcionalidades removidas ({diff.removedNodes.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              <div className="space-y-1.5">
                {diff.removedNodes.map((n) => (
                  <div key={n.id} className="flex items-center gap-2 rounded-md border border-rose-500/20 bg-rose-500/5 px-2.5 py-1.5 text-xs line-through opacity-70">
                    <FileCode className="h-3 w-3 text-rose-600 shrink-0" />
                    <span className="truncate font-medium flex-1">{n.label}</span>
                    <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                      deg {n.degree}
                    </Badge>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Changed nodes */}
      {diff.changedNodes.length > 0 && (
        <Card className="border-amber-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <RefreshCw className="h-4 w-4" />
              Funcionalidades alteradas ({diff.changedNodes.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              <div className="space-y-1.5">
                {diff.changedNodes.map((c) => (
                  <div key={c.node.id} className="rounded-md border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-xs">
                    <div className="flex items-center gap-2 mb-1">
                      <FileCode className="h-3 w-3 text-amber-600 shrink-0" />
                      <span className="truncate font-medium flex-1">{c.node.label}</span>
                    </div>
                    <div className="pl-5 space-y-0.5">
                      {c.changes.map((ch, i) => (
                        <div key={i} className="text-[10px] text-muted-foreground flex items-start gap-1">
                          <ArrowRight className="h-2.5 w-2.5 mt-0.5 shrink-0" />
                          <span>{ch}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

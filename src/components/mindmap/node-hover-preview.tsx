'use client';

import { useState, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { FileCode, FileText, Network, Sparkles, AlertTriangle } from 'lucide-react';
import { useStore } from '@/lib/store';
import { applyEdits } from '@/lib/edit-layer';
import type { Provenance } from '@/lib/types';
import { cn } from '@/lib/utils';

const PROV_BADGE: Record<Provenance, string> = {
  EXTRACTED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  INFERRED: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  AMBIGUOUS: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
};

interface HoverState {
  visible: boolean;
  x: number;
  y: number;
  nodeId: string | null;
}

export function useNodeHoverPreview() {
  const [hover, setHover] = useState<HoverState>({ visible: false, x: 0, y: 0, nodeId: null });

  const show = useCallback((x: number, y: number, nodeId: string) => {
    setHover({ visible: true, x, y, nodeId });
  }, []);

  const hide = useCallback(() => {
    setHover((h) => ({ ...h, visible: false }));
  }, []);

  return { hover, show, hide };
}

export function NodeHoverPreview({ hover }: { hover: HoverState }) {
  const graph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);
  const summaries = useStore((s) => s.summaries);

  if (!hover.visible || !hover.nodeId || !graph) return null;

  const effective = applyEdits(graph, edits);
  const node = effective.nodes[hover.nodeId];
  if (!node || hover.nodeId.startsWith('__')) return null;

  const summary = summaries.get(hover.nodeId);
  const edges = effective.edges.filter((e) => e.from === hover.nodeId || e.to === hover.nodeId);
  const worstProv = edges.find(
    (e) => e.proveniencia === 'AMBIGUOUS'
  )?.proveniencia ??
    edges.find((e) => e.proveniencia === 'INFERRED')?.proveniencia ??
    edges.find((e) => e.proveniencia === 'EXTRACTED')?.proveniencia;

  // Position: above-right of cursor, clamped to viewport
  const left = Math.min(hover.x + 12, window.innerWidth - 280);
  const top = Math.max(10, hover.y - 10);

  return (
    <div
      className="fixed z-[60] pointer-events-none"
      style={{ left, top }}
    >
      <Card className="w-64 p-3 shadow-lg border-border/80 backdrop-blur bg-popover/95">
        {/* Header */}
        <div className="flex items-start gap-2 mb-1.5">
          {node.tipo === 'document' || node.tipo === 'paper' ? (
            <FileText className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
          ) : (
            <FileCode className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{node.label}</p>
            <div className="flex items-center gap-1 mt-0.5 flex-wrap">
              <Badge variant="outline" className="text-[8px] font-mono h-3.5">
                {node.tipo}
              </Badge>
              {node.community >= 0 && (
                <Badge variant="outline" className="text-[8px] font-mono h-3.5">
                  com {node.community}
                </Badge>
              )}
              {node.degree > 0 && (
                <Badge variant="outline" className="text-[8px] font-mono h-3.5 gap-0.5">
                  <Network className="h-2 w-2" />
                  {node.degree}
                </Badge>
              )}
              {worstProv && (
                <Badge
                  variant="outline"
                  className={cn('text-[8px] font-mono h-3.5', PROV_BADGE[worstProv])}
                >
                  {worstProv.slice(0, 3)}
                </Badge>
              )}
            </div>
          </div>
          {summary && (
            <Sparkles className="h-3 w-3 text-primary shrink-0 mt-0.5" />
          )}
        </div>

        {/* Summary preview */}
        {summary ? (
          <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-3">
            {summary.text}
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground italic">
            Sem resumo. Clique para gerar.
          </p>
        )}

        {/* Uncertainty warning */}
        {summary?.flaggedUncertain && (
          <div className="flex items-center gap-1 mt-1.5 text-[10px] text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-2.5 w-2.5" />
            Conexões inferidas
          </div>
        )}

        {/* Source */}
        {node.fonte.arquivo && (
          <div className="mt-1.5 pt-1.5 border-t text-[10px] text-muted-foreground font-mono truncate">
            {node.fonte.arquivo}
            {node.fonte.linha ? ` · ${node.fonte.linha}` : ''}
          </div>
        )}
      </Card>
    </div>
  );
}

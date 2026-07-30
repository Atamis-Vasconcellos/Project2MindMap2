'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { GitBranch, ArrowRight, FileCode, X } from 'lucide-react';
import { useStore } from '@/lib/store';
import { applyEdits } from '@/lib/edit-layer';
import type { Provenance } from '@/lib/types';
import { cn } from '@/lib/utils';

const PROV_STYLE: Record<Provenance, string> = {
  EXTRACTED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  INFERRED: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  AMBIGUOUS: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

interface EdgeDetail {
  visible: boolean;
  x: number;
  y: number;
  fromId: string;
  toId: string;
  relation: string;
  provenance: Provenance;
  sourceFile?: string;
  sourceLocation?: string;
}

export function useEdgeDetail() {
  const [detail, setDetail] = useState<EdgeDetail>({
    visible: false,
    x: 0,
    y: 0,
    fromId: '',
    toId: '',
    relation: '',
    provenance: 'EXTRACTED',
  });

  const show = useCallback(
    (x: number, y: number, edgeData: { fromId: string; toId: string; relation: string; provenance: Provenance; sourceFile?: string; sourceLocation?: string }) => {
      setDetail({ visible: true, x, y, ...edgeData });
    },
    []
  );

  const hide = useCallback(() => setDetail((d) => ({ ...d, visible: false })), []);

  return { detail, show, hide };
}

export function EdgeDetailPopover({ detail, onClose }: { detail: EdgeDetail; onClose: () => void }) {
  const graph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!detail.visible) return;
    const onClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const t = setTimeout(() => document.addEventListener('mousedown', onClick), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener('mousedown', onClick);
    };
  }, [detail.visible, onClose]);

  if (!detail.visible || !graph) return null;

  const effective = applyEdits(graph, edits);
  const fromNode = effective.nodes[detail.fromId];
  const toNode = effective.nodes[detail.toId];
  if (!fromNode || !toNode) return null;

  const left = Math.min(detail.x + 12, window.innerWidth - 300);
  const top = Math.max(10, detail.y - 10);

  return (
    <div
      ref={popoverRef}
      className="fixed z-[60]"
      style={{ left, top }}
    >
      <Card className="w-72 p-3 shadow-lg border-border/80 backdrop-blur bg-popover/95">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-1.5 mb-2 pr-6">
          <GitBranch className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Conexão
          </span>
        </div>

        {/* From → To */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <FileCode className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="text-sm truncate flex-1">{fromNode.label}</span>
          </div>
          <div className="flex items-center gap-2 pl-1">
            <ArrowRight className="h-3 w-3 text-primary shrink-0" />
            <Badge variant="outline" className="text-[9px] font-mono">
              {detail.relation}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <FileCode className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="text-sm truncate flex-1">{toNode.label}</span>
          </div>
        </div>

        {/* Provenance */}
        <div className="mt-2 pt-2 border-t">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-muted-foreground">Proveniência:</span>
            <Badge
              variant="outline"
              className={cn('text-[9px] font-mono', PROV_STYLE[detail.provenance])}
            >
              {detail.provenance}
            </Badge>
          </div>
          {detail.sourceFile && (
            <div className="mt-1 text-[10px] text-muted-foreground font-mono truncate">
              {detail.sourceFile}
              {detail.sourceLocation ? ` · ${detail.sourceLocation}` : ''}
            </div>
          )}
        </div>

        {/* Community info */}
        <div className="mt-2 pt-2 border-t flex items-center gap-2 text-[10px] text-muted-foreground">
          <span>Comunidades:</span>
          <Badge variant="secondary" className="text-[9px] font-mono">
            {fromNode.community >= 0 ? fromNode.community : '—'}
          </Badge>
          <span>→</span>
          <Badge variant="secondary" className="text-[9px] font-mono">
            {toNode.community >= 0 ? toNode.community : '—'}
          </Badge>
          {fromNode.community !== toNode.community && fromNode.community >= 0 && toNode.community >= 0 && (
            <span className="text-amber-600 dark:text-amber-400">inter-comunidade</span>
          )}
        </div>
      </Card>
    </div>
  );
}

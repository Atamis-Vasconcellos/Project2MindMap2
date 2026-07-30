'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { applyEdits } from '@/lib/edit-layer';
import { useMemo } from 'react';

const PROV_ITEMS = [
  { label: 'EXTRACTED', desc: 'extraído do AST', cls: 'border-solid', color: 'bg-foreground/60' },
  { label: 'INFERRED', desc: 'inferido por LLM', cls: 'border-dashed', color: 'bg-amber-500' },
  { label: 'AMBIGUOUS', desc: 'incerto', cls: 'border-dotted', color: 'bg-rose-500' },
];

const COMM_COLORS = [
  'bg-amber-400',
  'bg-emerald-400',
  'bg-sky-400',
  'bg-violet-400',
  'bg-rose-400',
  'bg-teal-400',
  'bg-orange-400',
  'bg-fuchsia-400',
];

export function ProvenanceLegend() {
  const graph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);

  const communities = useMemo(() => {
    if (!graph) return [];
    const effective = applyEdits(graph, edits);
    const map = new Map<number, string>();
    for (const n of Object.values(effective.nodes)) {
      if (n.community >= 0 && !map.has(n.community)) {
        map.set(n.community, n.communityName ?? `Comunidade ${n.community}`);
      }
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]).slice(0, 8);
  }, [graph, edits]);

  return (
    <Card className="absolute bottom-3 left-3 z-10 p-2.5 text-[10px] shadow-md backdrop-blur bg-card/90 max-w-48">
      <p className="mb-1.5 font-semibold uppercase tracking-wide text-muted-foreground">
        Proveniência
      </p>
      <div className="space-y-1">
        {PROV_ITEMS.map((it) => (
          <div key={it.label} className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className={cn('h-0 w-6 border-t-2', it.cls, it.color)} />
            </div>
            <span className="font-mono font-medium">{it.label}</span>
            <span className="text-muted-foreground">{it.desc}</span>
          </div>
        ))}
      </div>

      {communities.length > 0 && (
        <>
          <p className="mt-2 mb-1.5 font-semibold uppercase tracking-wide text-muted-foreground">
            Comunidades
          </p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
            {communities.map(([cid, name], idx) => (
              <div key={cid} className="flex items-center gap-1.5">
                <span className={cn('h-2 w-2 rounded-full shrink-0', COMM_COLORS[cid % COMM_COLORS.length])} />
                <span className="font-mono text-muted-foreground shrink-0">{cid}</span>
                <span className="truncate text-muted-foreground">{name}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

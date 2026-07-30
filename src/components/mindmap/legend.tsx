'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const ITEMS = [
  { label: 'EXTRACTED', desc: 'extraído do AST', cls: 'border-solid', color: 'bg-foreground/60' },
  { label: 'INFERRED', desc: 'inferido por LLM', cls: 'border-dashed', color: 'bg-amber-500' },
  { label: 'AMBIGUOUS', desc: 'incerto', cls: 'border-dotted', color: 'bg-rose-500' },
];

export function ProvenanceLegend() {
  return (
    <Card className="absolute bottom-3 left-3 z-10 p-2.5 text-[10px] shadow-md backdrop-blur bg-card/90">
      <p className="mb-1.5 font-semibold uppercase tracking-wide text-muted-foreground">
        Proveniência
      </p>
      <div className="space-y-1">
        {ITEMS.map((it) => (
          <div key={it.label} className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className={cn('h-0 w-6 border-t-2', it.cls, it.color)} />
            </div>
            <span className="font-mono font-medium">{it.label}</span>
            <span className="text-muted-foreground">{it.desc}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

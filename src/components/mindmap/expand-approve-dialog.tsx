'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Split, Check } from 'lucide-react';
import type { ProposedSubNode } from '@/lib/expand';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  proposals: ProposedSubNode[];
  loading: boolean;
  onApprove: (approved: ProposedSubNode[]) => void;
}

export function ExpandApproveDialog({ open, onOpenChange, proposals, loading, onApprove }: Props) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [prevProposals, setPrevProposals] = useState<ProposedSubNode[] | null>(null);

  // Reset selection when proposals change (render-time check, not effect).
  if (proposals !== prevProposals) {
    setPrevProposals(proposals);
    setSelected(new Set(proposals.map((_, i) => i)));
  }

  const toggle = (i: number) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const approved = proposals.filter((_, i) => selected.has(i));

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Split className="h-4 w-4 text-primary" />
            Expandir nó — aprovar sub-nós
          </DialogTitle>
          <DialogDescription>
            Revise os sub-temas propostos. Desmarque os que não deseja adicionar.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-64">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Propor sub-nós...
            </div>
          ) : proposals.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum sub-nó proposto.
            </p>
          ) : (
            <div className="space-y-1.5">
              {proposals.map((p, i) => (
                <label
                  key={i}
                  className="flex items-start gap-2.5 rounded-md border p-2.5 cursor-pointer hover:bg-accent/50 transition-colors"
                >
                  <Checkbox
                    checked={selected.has(i)}
                    onCheckedChange={() => toggle(i)}
                    className="mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.label}</p>
                    {p.rationale && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.rationale}</p>
                    )}
                  </div>
                </label>
              ))}
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="gap-2">
          <Badge variant="outline" className="mr-auto">
            {approved.length} selecionado{approved.length !== 1 ? 's' : ''}
          </Badge>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => onApprove(approved)} disabled={approved.length === 0}>
            <Check className="h-4 w-4 mr-1" />
            Adicionar {approved.length} sub-nó{approved.length !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

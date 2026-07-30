'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, FileCode, FileText, CornerDownLeft } from 'lucide-react';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function SearchOverlay({ open, onOpenChange }: Props) {
  const graph = useStore((s) => s.graph);
  const summaries = useStore((s) => s.summaries);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onOpenChange]);

  const results = useMemo(() => {
    if (!graph || !query.trim()) return [];
    const q = query.toLowerCase();
    return Object.values(graph.nodes)
      .filter((n) => n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q))
      .slice(0, 50)
      .map((n) => ({
        node: n,
        score:
          (n.label.toLowerCase().startsWith(q) ? 100 : 0) +
          (n.label.toLowerCase().includes(q) ? 50 : 0) +
          n.degree,
      }))
      .sort((a, b) => b.score - a.score);
  }, [graph, query]);

  const selectResult = (id: string) => {
    setSelectedNode(id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[20vh] translate-y-0 p-0 sm:max-w-lg gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Buscar nós</DialogTitle>
          <DialogDescription>Procure nós por nome ou id</DialogDescription>
        </DialogHeader>
        {open && (
          <SearchOverlayBody
            query={query}
            setQuery={setQuery}
            activeIndex={activeIndex}
            setActiveIndex={setActiveIndex}
            results={results}
            summaries={summaries}
            onSelect={selectResult}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface BodyProps {
  query: string;
  setQuery: (q: string) => void;
  activeIndex: number;
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>;
  results: { node: import('@/lib/types').MindNode; score: number }[];
  summaries: Map<string, unknown>;
  onSelect: (id: string) => void;
}

function SearchOverlayBody({
  query,
  setQuery,
  activeIndex,
  setActiveIndex,
  results,
  summaries,
  onSelect,
}: BodyProps) {
  return (
    <>
      <div className="flex items-center gap-2 border-b px-3 py-2.5">
        <Search className="h-4 w-4 text-muted-foreground shrink-0" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === 'Enter' && results[activeIndex]) {
              onSelect(results[activeIndex].node.id);
            }
          }}
          placeholder="Buscar nó por nome..."
          className="border-0 focus-visible:ring-0 px-0 h-7"
        />
        <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
          ESC
        </kbd>
      </div>
      <ScrollArea className="max-h-80">
        {results.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            {query.trim() ? 'Nenhum resultado' : 'Digite para buscar nós do grafo'}
          </div>
        ) : (
          <div className="divide-y">
            {results.map((r, i) => (
              <button
                key={r.node.id}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => onSelect(r.node.id)}
                className={cn(
                  'flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors',
                  i === activeIndex ? 'bg-accent' : 'hover:bg-accent/50'
                )}
              >
                {r.node.tipo === 'document' || r.node.tipo === 'paper' ? (
                  <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                ) : (
                  <FileCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                )}
                <span className="truncate flex-1">{r.node.label}</span>
                {summaries.has(r.node.id) && (
                  <span className="text-[10px] text-primary">✦</span>
                )}
                <Badge variant="outline" className="font-mono text-[9px] shrink-0">
                  deg {r.node.degree}
                </Badge>
                {i === activeIndex && (
                  <CornerDownLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                )}
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
      {results.length > 0 && (
        <div className="border-t px-3 py-1.5 text-[10px] text-muted-foreground">
          {results.length} resultado{results.length !== 1 ? 's' : ''} · ↑↓ navegar · Enter abrir
        </div>
      )}
    </>
  );
}

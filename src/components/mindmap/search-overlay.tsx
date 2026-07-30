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
  const openDrawer = useStore((s) => s.openDrawer);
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
      .map((n) => {
        const summary = summaries.get(n.id);
        const labelMatch = n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q);
        const summaryMatch = summary?.text.toLowerCase().includes(q) ?? false;
        return {
          node: n,
          summary,
          score:
            (n.label.toLowerCase().startsWith(q) ? 100 : 0) +
            (labelMatch ? 50 : 0) +
            (summaryMatch ? 30 : 0) +
            n.degree,
          labelMatch,
          summaryMatch,
        };
      })
      .filter((r) => r.labelMatch || r.summaryMatch)
      .slice(0, 50)
      .sort((a, b) => b.score - a.score);
  }, [graph, query, summaries]);

  const selectResult = (id: string) => {
    openDrawer(id);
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
  results: {
    node: import('@/lib/types').MindNode;
    summary?: import('@/lib/summaries').NodeSummary;
    score: number;
    labelMatch: boolean;
    summaryMatch: boolean;
  }[];
  summaries: Map<string, unknown>;
  onSelect: (id: string) => void;
}

/** Extract a snippet around the query match, truncating with ellipsis. */
function highlightSnippet(text: string, query: string): string {
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query.toLowerCase());
  if (idx < 0) return text.slice(0, 80) + (text.length > 80 ? '…' : '');
  const start = Math.max(0, idx - 30);
  const end = Math.min(text.length, idx + query.length + 50);
  return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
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
          placeholder="Buscar nó por nome ou resumo..."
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
                  'flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm transition-colors',
                  i === activeIndex ? 'bg-accent' : 'hover:bg-accent/50'
                )}
              >
                {r.node.tipo === 'document' || r.node.tipo === 'paper' ? (
                  <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                ) : (
                  <FileCode className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-medium">{r.node.label}</span>
                    {r.summaryMatch && (
                      <Badge variant="secondary" className="text-[8px] h-3.5 shrink-0">
                        resumo
                      </Badge>
                    )}
                  </div>
                  {r.summaryMatch && r.summary && (
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                      {highlightSnippet(r.summary.text, query)}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="font-mono text-[9px] shrink-0 mt-0.5">
                  deg {r.node.degree}
                </Badge>
                {i === activeIndex && (
                  <CornerDownLeft className="h-3 w-3 text-muted-foreground shrink-0 mt-1" />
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

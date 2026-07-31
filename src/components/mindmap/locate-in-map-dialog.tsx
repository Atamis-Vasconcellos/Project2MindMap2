'use client';

import { useState, useCallback, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Search,
  MapPin,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  FileCode,
  Loader2,
  Crosshair,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { applyEdits } from '@/lib/edit-layer';
import { buildTreeView } from '@/lib/tree-engine';
import { locateInMap, getAncestorsToExpand, type LocateResult } from '@/lib/locate';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function LocateInMapDialog({ open, onOpenChange }: Props) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<LocateResult | null>(null);
  const [searching, setSearching] = useState(false);

  const rawGraph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);
  const summaries = useStore((s) => s.summaries);
  const collapsed = useStore((s) => s.collapsed);
  const setCustomRoot = useStore((s) => s.setCustomRoot);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const openDrawer = useStore((s) => s.openDrawer);

  const graph = useMemo(() => {
    if (!rawGraph) return null;
    return applyEdits(rawGraph, edits);
  }, [rawGraph, edits]);

  const tree = useMemo(() => {
    if (!graph) return null;
    return buildTreeView(graph, 'communities', 'synthetic', null);
  }, [graph]);

  const handleSearch = useCallback(() => {
    if (!graph || !tree || !query.trim()) return;
    setSearching(true);
    setTimeout(() => {
      const r = locateInMap(query.trim(), graph, tree, summaries);
      setResult(r);
      setSearching(false);
      if (!r) {
        toast.info('Nenhum resultado', { description: `Não encontrei "${query}" no mapa.` });
      }
    }, 100);
  }, [graph, tree, query, summaries]);

  const handleLocate = useCallback(() => {
    if (!result || !tree) return;
    // Expand all ancestors to make the node visible
    const ancestors = getAncestorsToExpand(result.nodeId, tree);
    // Remove ancestors from collapsed set
    const newCollapsed = new Set(collapsed);
    for (const id of ancestors) {
      newCollapsed.delete(id);
    }
    // Update the store — we need to set collapsed directly
    useStore.setState({ collapsed: newCollapsed });
    // Select the node
    setSelectedNode(result.nodeId);
    // Dispatch fit-selection event
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('p2mm:fitSelection', { detail: result.nodeId }));
    }, 200);
    toast.success('Localizado no mapa', {
      description: result.node.label,
    });
    onOpenChange(false);
  }, [result, tree, collapsed, setSelectedNode, onOpenChange]);

  const handleEnter = useCallback(() => {
    if (result) {
      handleLocate();
    } else {
      handleSearch();
    }
  }, [result, handleSearch, handleLocate]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            Localizar no mapa
          </DialogTitle>
          <DialogDescription>
            Busque por funcionalidade, nome de função, ou arquivo. O app mostra
            onde está no mapa mental e o que vem antes e depois.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setResult(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleEnter()}
            placeholder="Ex: exportar arquivo, validar entrada, build_from_json..."
            className="text-sm"
          />
          <Button onClick={handleSearch} disabled={searching || !query.trim()} size="sm">
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>

        {result && (
          <ScrollArea className="max-h-[50vh]">
            <div className="space-y-3 pt-2">
              {/* Found node */}
              <div className="rounded-lg border-2 border-primary/40 bg-primary/5 p-3">
                <div className="flex items-start gap-2">
                  <FileCode className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{result.node.label}</p>
                    <div className="flex items-center gap-1 mt-1 flex-wrap">
                      <Badge variant="secondary" className="text-[9px]">
                        {result.reason}
                      </Badge>
                      <Badge variant="outline" className="text-[9px] font-mono">
                        deg {result.node.degree}
                      </Badge>
                      {result.node.community >= 0 && (
                        <Badge variant="outline" className="text-[9px] font-mono">
                          com {result.node.community}
                        </Badge>
                      )}
                    </div>
                    {result.node.fonte.arquivo && (
                      <p className="text-[10px] text-muted-foreground font-mono mt-1 truncate">
                        {result.node.fonte.arquivo}
                        {result.node.fonte.linha ? ` · ${result.node.fonte.linha}` : ''}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* What comes before */}
              {result.before.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <ArrowUp className="h-3 w-3" />
                    O que vem antes ({result.before.length})
                  </div>
                  <div className="space-y-1">
                    {result.before.map((label, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 rounded-md border bg-muted/30 px-2 py-1.5 text-xs"
                      >
                        <span className="text-muted-foreground font-mono text-[9px] w-4">
                          {i + 1}
                        </span>
                        <span className="truncate">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Siblings */}
              {result.siblings.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <ArrowRight className="h-3 w-3" />
                    No mesmo nível ({result.siblings.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {result.siblings.slice(0, 10).map((id) => {
                      const sib = graph?.nodes[id];
                      return (
                        <Badge key={id} variant="outline" className="text-[10px] truncate max-w-32">
                          {sib?.label ?? id}
                        </Badge>
                      );
                    })}
                    {result.siblings.length > 10 && (
                      <span className="text-[10px] text-muted-foreground">
                        +{result.siblings.length - 10}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* What comes after */}
              {result.after.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <ArrowDown className="h-3 w-3" />
                    O que vem depois ({result.after.length})
                  </div>
                  <div className="space-y-1">
                    {result.after.map((label, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 rounded-md border bg-muted/30 px-2 py-1.5 text-xs"
                      >
                        <span className="text-muted-foreground font-mono text-[9px] w-4">
                          {i + 1}
                        </span>
                        <span className="truncate">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Separator />

              {/* Action buttons */}
              <div className="flex gap-2">
                <Button onClick={handleLocate} className="flex-1" size="sm">
                  <Crosshair className="h-4 w-4 mr-1" />
                  Mostrar no mapa
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    openDrawer(result.nodeId);
                    onOpenChange(false);
                  }}
                >
                  Ver detalhes
                </Button>
              </div>
            </div>
          </ScrollArea>
        )}

        {!result && !searching && query.trim() && (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            <MapPin className="h-6 w-6 mx-auto mb-2 opacity-40" />
            Pressione Enter ou clique na lupa para buscar.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

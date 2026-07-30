'use client';

import { useStore } from '@/lib/store';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Users, FolderTree, GitBranch, ArrowRight, ArrowDown, Expand, Shrink } from 'lucide-react';

export function Toolbar() {
  const hierarchyMode = useStore((s) => s.hierarchyMode);
  const rootMode = useStore((s) => s.rootMode);
  const layoutDirection = useStore((s) => s.layoutDirection);
  const topK = useStore((s) => s.topK);
  const setHierarchyMode = useStore((s) => s.setHierarchyMode);
  const setRootMode = useStore((s) => s.setRootMode);
  const setLayoutDirection = useStore((s) => s.setLayoutDirection);
  const setTopK = useStore((s) => s.setTopK);
  const graph = useStore((s) => s.graph);
  const collapsed = useStore((s) => s.collapsed);
  const toggleCollapse = useStore((s) => s.toggleCollapse);

  if (!graph) return null;

  // Expand/collapse all communities
  const communityIds: string[] = [];
  for (const cid of new Set(Object.values(graph.nodes).map((n) => n.community).filter((c) => c >= 0))) {
    communityIds.push(`__comm:${cid}__`);
  }
  const allCollapsed = communityIds.length > 0 && communityIds.every((id) => collapsed.has(id));

  const toggleAll = () => {
    for (const id of communityIds) {
      const wantCollapsed = !allCollapsed;
      if (wantCollapsed && !collapsed.has(id)) toggleCollapse(id);
      if (!wantCollapsed && collapsed.has(id)) toggleCollapse(id);
    }
  };

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card/80 p-2 backdrop-blur">
        {/* Hierarchy mode */}
        <div className="flex items-center gap-1.5">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Modo</Label>
          <ToggleGroup
            type="single"
            value={hierarchyMode}
            onValueChange={(v) => v && setHierarchyMode(v as typeof hierarchyMode)}
            size="sm"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem value="communities" aria-label="Comunidades">
                  <Users className="h-3.5 w-3.5" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>Comunidades (padrão)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem value="modules" aria-label="Módulos">
                  <FolderTree className="h-3.5 w-3.5" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>Módulos (caminho de arquivo)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem value="bfs" aria-label="BFS">
                  <GitBranch className="h-3.5 w-3.5" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>BFS a partir de raiz</TooltipContent>
            </Tooltip>
          </ToggleGroup>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* Root mode (only for communities/modules) */}
        {hierarchyMode !== 'bfs' && (
          <div className="flex items-center gap-1.5">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Raiz</Label>
            <ToggleGroup
              type="single"
              value={rootMode}
              onValueChange={(v) => v && setRootMode(v as typeof rootMode)}
              size="sm"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToggleGroupItem value="synthetic" aria-label="Raiz sintética">
                    Sintética
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent>Raiz única = nome do repo</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToggleGroupItem value="forest" aria-label="Floresta">
                    Floresta
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent>Uma árvore por comunidade</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToggleGroupItem value="real" aria-label="Raiz real">
                    Real
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent>Maior degree global</TooltipContent>
              </Tooltip>
            </ToggleGroup>
          </div>
        )}

        <Separator orientation="vertical" className="h-6" />

        {/* Layout direction */}
        <div className="flex items-center gap-1.5">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Layout</Label>
          <ToggleGroup
            type="single"
            value={layoutDirection}
            onValueChange={(v) => v && setLayoutDirection(v as typeof layoutDirection)}
            size="sm"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem value="LR" aria-label="Esquerda para direita">
                  <ArrowRight className="h-3.5 w-3.5" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>Crescimento à direita (LR)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem value="TB" aria-label="Topo para baixo">
                  <ArrowDown className="h-3.5 w-3.5" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>Crescimento para baixo (TB)</TooltipContent>
            </Tooltip>
          </ToggleGroup>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* top-K */}
        <div className="flex items-center gap-1.5">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Top-K</Label>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => setTopK(topK - 1)}
            >
              −
            </Button>
            <span className="w-6 text-center text-xs font-mono tabular-nums">{topK}</span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => setTopK(topK + 1)}
            >
              +
            </Button>
          </div>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* Expand/collapse all */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={toggleAll} className="h-7">
              {allCollapsed ? <Expand className="h-3.5 w-3.5 mr-1" /> : <Shrink className="h-3.5 w-3.5 mr-1" />}
              {allCollapsed ? 'Expandir tudo' : 'Colapsar tudo'}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Colapsar/expandir todas as comunidades</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

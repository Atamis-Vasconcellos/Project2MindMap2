'use client';

import { useState } from 'react';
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
import { Users, FolderTree, GitBranch, ArrowRight, ArrowDown, Expand, Shrink, Sparkles, Search, X, Check, Pencil, Undo2, Redo2, Plus, Trash2, Download, Crosshair, MapPin } from 'lucide-react';
import { BatchSummariesDialog } from './batch-summaries';
import { SearchOverlay } from './search-overlay';
import { ExportImportDialog } from './export-import-dialog';
import { LocateInMapDialog } from './locate-in-map-dialog';
import { editCount, hasEdits } from '@/lib/edit-layer';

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
  const summaries = useStore((s) => s.summaries);
  const editMode = useStore((s) => s.editMode);
  const setEditMode = useStore((s) => s.setEditMode);
  const edits = useStore((s) => s.edits);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const clearEdits = useStore((s) => s.clearEdits);
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const addChildNode = useStore((s) => s.addChildNode);
  const addSiblingNode = useStore((s) => s.addSiblingNode);
  const deleteNode = useStore((s) => s.deleteNode);
  const [batchOpen, setBatchOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [locateOpen, setLocateOpen] = useState(false);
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

        {/* Fit selection */}
        {selectedNodeId && !selectedNodeId.startsWith('__') && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Dispatch a custom event that the canvas listens for
                  window.dispatchEvent(new CustomEvent('p2mm:fitSelection', { detail: selectedNodeId }));
                }}
                className="h-7"
              >
                <Crosshair className="h-3.5 w-3.5 mr-1" />
                Focar
              </Button>
            </TooltipTrigger>
            <TooltipContent>Focar no nó selecionado + vizinhos</TooltipContent>
          </Tooltip>
        )}

        <Separator orientation="vertical" className="h-6" />

        {/* Locate in map */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="default"
              size="sm"
              onClick={() => setLocateOpen(true)}
              className="h-7 gap-1.5"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Localizar</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Localizar funcionalidade no mapa (mostra o que vem antes/depois)</TooltipContent>
        </Tooltip>

        {/* Search */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={() => setSearchOpen(true)} className="h-7 gap-1.5">
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Buscar</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Buscar nós por nome/label (Ctrl+K)</TooltipContent>
        </Tooltip>

        {/* Generate summaries */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={summaries.size > 0 ? 'default' : 'outline'}
              size="sm"
              onClick={() => setBatchOpen(true)}
              className="h-7 gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Resumos</span>
              {summaries.size > 0 && (
                <span className="ml-0.5 rounded bg-background/30 px-1 text-[9px] font-mono tabular-nums">
                  {summaries.size}
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Gerar resumos leigos em lote (M4)</TooltipContent>
        </Tooltip>

        {/* Export/Import */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExportOpen(true)}
              className="h-7 gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Exportar</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Exportar/Importar (JSON/OPML/SVG/PNG/Mermaid/Markdown)</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="h-6" />

        {/* Edit mode toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={editMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setEditMode(!editMode)}
              className="h-7 gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{editMode ? 'Editando' : 'Editar'}</span>
              {hasEdits(edits) && (
                <span className="ml-0.5 rounded bg-background/30 px-1 text-[9px] font-mono tabular-nums">
                  {editCount(edits)}
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Modo edição (Tab=fIlho, Enter=irmão, Del=remover, F2=renomear)</TooltipContent>
        </Tooltip>

        {/* Undo/Redo — only in edit mode */}
        {editMode && (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm" onClick={undo} className="h-7 w-7 p-0">
                  <Undo2 className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Desfazer (Ctrl+Z)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm" onClick={redo} className="h-7 w-7 p-0">
                  <Redo2 className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refazer (Ctrl+Y)</TooltipContent>
            </Tooltip>
            {hasEdits(edits) && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={clearEdits} className="h-7 text-[11px]">
                    Limpar edições
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Descartar todas as edições</TooltipContent>
              </Tooltip>
            )}
          </>
        )}
      </div>

      {/* Edit-mode action bar (floating, bottom-right) */}
      {editMode && selectedNodeId && !selectedNodeId.startsWith('__') && (
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-lg border bg-card/90 p-1.5 shadow-md backdrop-blur">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => {
                  const id = addChildNode(selectedNodeId, '');
                  if (id) useStore.getState().setSelectedNode(id);
                }}
              >
                <Plus className="h-3 w-3" /> Filho
              </Button>
            </TooltipTrigger>
            <TooltipContent>Adicionar nó filho (Tab)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => {
                  const id = addSiblingNode(selectedNodeId, '');
                  if (id) useStore.getState().setSelectedNode(id);
                }}
              >
                <Plus className="h-3 w-3" /> Irmão
              </Button>
            </TooltipTrigger>
            <TooltipContent>Adicionar nó irmão (Enter)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs text-destructive"
                onClick={() => {
                  deleteNode(selectedNodeId);
                  useStore.getState().setSelectedNode(null);
                }}
              >
                <Trash2 className="h-3 w-3" /> Remover
              </Button>
            </TooltipTrigger>
            <TooltipContent>Remover nó (Delete)</TooltipContent>
          </Tooltip>
        </div>
      )}

      <BatchSummariesDialog open={batchOpen} onOpenChange={setBatchOpen} />
      <SearchOverlay open={searchOpen} onOpenChange={setSearchOpen} />
      <ExportImportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <LocateInMapDialog open={locateOpen} onOpenChange={setLocateOpen} />
    </TooltipProvider>
  );
}

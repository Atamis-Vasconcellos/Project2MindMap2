'use client';

import { useCallback, useState, useEffect, useRef } from 'react';
import {
  FileText,
  Globe,
  Split,
  Code2,
  GitBranch,
  Sparkles,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { applyEdits } from '@/lib/edit-layer';
import {
  buildRagIndex,
  searchRag,
  generateRagAnswer,
  generateRagAnswerDemo,
  type RagPassage,
} from '@/lib/rag';
import { searchTavily, synthesizeTavily, synthesizeTavilyDemo } from '@/lib/tavily';
import { proposeSubNodes, type ProposedSubNode } from '@/lib/expand';
import { ContextResultDialog } from './context-result-dialog';
import { ExpandApproveDialog } from './expand-approve-dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface MenuState {
  open: boolean;
  x: number;
  y: number;
  nodeId: string | null;
}

interface ResultDialogState {
  open: boolean;
  title: string;
  content: string;
  passages?: RagPassage[];
  links?: string[];
  loading?: boolean;
}

interface ExpandDialogState {
  open: boolean;
  proposals: ProposedSubNode[];
  nodeId: string | null;
  loading: boolean;
}

export function useNodeContextMenu() {
  const [menu, setMenu] = useState<MenuState>({ open: false, x: 0, y: 0, nodeId: null });
  const [resultDialog, setResultDialog] = useState<ResultDialogState>({
    open: false,
    title: '',
    content: '',
  });
  const [expandDialog, setExpandDialog] = useState<ExpandDialogState>({
    open: false,
    proposals: [],
    nodeId: null,
    loading: false,
  });

  const graph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);
  const settings = useStore((s) => s.settings);
  const addChildNode = useStore((s) => s.addChildNode);
  const openDrawer = useStore((s) => s.openDrawer);
  const setSelectedNode = useStore((s) => s.setSelectedNode);

  const effectiveGraph = graph ? applyEdits(graph, edits) : null;

  const openMenu = useCallback((x: number, y: number, nodeId: string) => {
    setMenu({ open: true, x, y, nodeId });
  }, []);

  const closeMenu = useCallback(() => setMenu((m) => ({ ...m, open: false })), []);

  // M6.1 — Mais detalhes: documentos (RAG, no hallucination)
  const handleRagDetails = useCallback(async () => {
    closeMenu();
    if (!effectiveGraph || !menu.nodeId) return;
    const node = effectiveGraph.nodes[menu.nodeId];
    if (!node) return;
    setResultDialog({
      open: true,
      title: `Detalhes — documentos: ${node.label}`,
      content: '',
      loading: true,
    });
    try {
      const { index, passages } = buildRagIndex(effectiveGraph);
      const results = searchRag(index, passages, node.label, 8);
      const hasKey = settings.llmApiKey.trim().length > 0;
      const answer = hasKey
        ? await generateRagAnswer(node.label, results, settings)
        : generateRagAnswerDemo(node.label, results);
      setResultDialog({
        open: true,
        title: `Detalhes — documentos: ${node.label}`,
        content: answer,
        passages: results,
      });
    } catch (e) {
      setResultDialog({
        open: true,
        title: `Detalhes — documentos: ${node.label}`,
        content: `Erro: ${(e as Error).message}`,
      });
    }
  }, [effectiveGraph, menu.nodeId, settings, closeMenu]);

  // M6.2 — Mais detalhes: internet (Tavily + LLM)
  const handleInternetDetails = useCallback(async () => {
    closeMenu();
    if (!effectiveGraph || !menu.nodeId) return;
    const node = effectiveGraph.nodes[menu.nodeId];
    if (!node) return;
    setResultDialog({
      open: true,
      title: `Detalhes — internet: ${node.label}`,
      content: '',
      loading: true,
    });
    try {
      const query = `${node.label} ${effectiveGraph.meta.repoName ?? ''} programação`;
      const tavilyRes = await searchTavily(query, settings, 5);
      if (tavilyRes.error) {
        setResultDialog({
          open: true,
          title: `Detalhes — internet: ${node.label}`,
          content: tavilyRes.error,
        });
        return;
      }
      const hasKey = settings.llmApiKey.trim().length > 0;
      const answer = hasKey
        ? await synthesizeTavily(query, tavilyRes.results, settings)
        : synthesizeTavilyDemo(query, tavilyRes.results);
      setResultDialog({
        open: true,
        title: `Detalhes — internet: ${node.label}`,
        content: answer,
        links: tavilyRes.results.map((r) => r.url),
      });
    } catch (e) {
      setResultDialog({
        open: true,
        title: `Detalhes — internet: ${node.label}`,
        content: `Erro: ${(e as Error).message}`,
      });
    }
  }, [effectiveGraph, menu.nodeId, settings, closeMenu]);

  // M6.3 — Expandir nó
  const handleExpandNode = useCallback(async () => {
    closeMenu();
    if (!effectiveGraph || !menu.nodeId) return;
    setExpandDialog({ open: true, proposals: [], nodeId: menu.nodeId, loading: true });
    try {
      const result = await proposeSubNodes(effectiveGraph, menu.nodeId, settings);
      setExpandDialog({
        open: true,
        proposals: result.subNodes,
        nodeId: menu.nodeId,
        loading: false,
      });
    } catch (e) {
      toast.error('Erro ao propor sub-nós', { description: (e as Error).message });
      setExpandDialog({ open: false, proposals: [], nodeId: null, loading: false });
    }
  }, [effectiveGraph, menu.nodeId, settings, closeMenu]);

  // M6.4 — Ver no código
  const handleViewInCode = useCallback(() => {
    closeMenu();
    if (!effectiveGraph || !menu.nodeId) return;
    const node = effectiveGraph.nodes[menu.nodeId];
    if (!node) return;
    openDrawer(menu.nodeId);
    if (node.fonte.arquivo) {
      toast.info('Origem no código', {
        description: `${node.fonte.arquivo}${node.fonte.linha ? ` · linha ${node.fonte.linha}` : ''}`,
      });
    } else {
      toast.info('Sem origem no código', { description: 'Este nó não tem arquivo de origem.' });
    }
  }, [effectiveGraph, menu.nodeId, openDrawer, closeMenu]);

  // M6.5 — Proveniência
  const handleProvenance = useCallback(() => {
    closeMenu();
    if (!effectiveGraph || !menu.nodeId) return;
    openDrawer(menu.nodeId);
  }, [effectiveGraph, menu.nodeId, openDrawer, closeMenu]);

  const handleApproveSubNodes = useCallback(
    (approved: ProposedSubNode[]) => {
      if (!expandDialog.nodeId) return;
      for (const sn of approved) {
        addChildNode(expandDialog.nodeId, sn.label);
      }
      toast.success(`${approved.length} sub-nós adicionados`, {
        description: approved.map((s) => s.label).join(', '),
      });
      setExpandDialog({ open: false, proposals: [], nodeId: null, loading: false });
    },
    [addChildNode, expandDialog.nodeId]
  );

  const closeResultDialog = () => setResultDialog((s) => ({ ...s, open: false }));
  const closeExpandDialog = () => setExpandDialog({ open: false, proposals: [], nodeId: null, loading: false });

  const isRealNode = menu.nodeId && !menu.nodeId.startsWith('__') && effectiveGraph?.nodes[menu.nodeId];
  const nodeLabel = isRealNode ? effectiveGraph!.nodes[menu.nodeId!].label : '';

  return {
    menu,
    openMenu,
    closeMenu,
    resultDialog,
    expandDialog,
    closeResultDialog,
    closeExpandDialog,
    handleRagDetails,
    handleInternetDetails,
    handleExpandNode,
    handleViewInCode,
    handleProvenance,
    handleApproveSubNodes,
    isRealNode,
    nodeLabel,
  };
}

/** The context menu UI (custom positioned menu + result/expand dialogs). */
export function NodeContextMenuUI({
  ctx,
}: {
  ctx: ReturnType<typeof useNodeContextMenu>;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!ctx.menu.open) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        ctx.closeMenu();
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ctx.closeMenu();
    };
    // Delay to avoid the opening click immediately closing.
    const t = setTimeout(() => {
      document.addEventListener('mousedown', onClick);
      document.addEventListener('keydown', onEsc);
    }, 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [ctx.menu.open, ctx.closeMenu]);

  const items = [
    { icon: FileText, label: 'Mais detalhes — documentos', action: ctx.handleRagDetails },
    { icon: Globe, label: 'Mais detalhes — internet', action: ctx.handleInternetDetails },
    { icon: Split, label: 'Expandir nó', action: ctx.handleExpandNode },
    null, // separator
    { icon: Code2, label: 'Ver no código', action: ctx.handleViewInCode },
    { icon: GitBranch, label: 'Proveniência', action: ctx.handleProvenance },
    null,
    {
      icon: Sparkles,
      label: 'Selecionar nó',
      action: () => {
        ctx.closeMenu();
        if (ctx.menu.nodeId) useStore.getState().setSelectedNode(ctx.menu.nodeId);
      },
    },
  ];

  return (
    <>
      {ctx.menu.open && (
        <div
          ref={menuRef}
          className="fixed z-50 min-w-56 rounded-lg border bg-popover p-1 shadow-md"
          style={{ left: ctx.menu.x, top: ctx.menu.y }}
        >
          <div className="px-2 py-1.5 text-xs text-muted-foreground truncate border-b mb-1">
            {ctx.isRealNode ? ctx.nodeLabel : 'Nó'}
          </div>
          {items.map((item, i) =>
            item === null ? (
              <div key={i} className="h-px bg-border my-1" />
            ) : (
              <button
                key={i}
                disabled={!ctx.isRealNode}
                onClick={() => item.action()}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent transition-colors disabled:opacity-40 disabled:pointer-events-none text-left"
              >
                <item.icon className="h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
              </button>
            )
          )}
        </div>
      )}

      <ContextResultDialog
        open={ctx.resultDialog.open}
        onOpenChange={(o) => !o && ctx.closeResultDialog()}
        title={ctx.resultDialog.title}
        content={ctx.resultDialog.content}
        passages={ctx.resultDialog.passages}
        links={ctx.resultDialog.links}
        loading={ctx.resultDialog.loading}
      />
      <ExpandApproveDialog
        open={ctx.expandDialog.open}
        onOpenChange={(o) => !o && ctx.closeExpandDialog()}
        proposals={ctx.expandDialog.proposals}
        loading={ctx.expandDialog.loading}
        onApprove={ctx.handleApproveSubNodes}
      />
    </>
  );
}

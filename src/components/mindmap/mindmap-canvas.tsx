'use client';

import { useCallback, useEffect, useMemo } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type NodeMouseHandler,
  BackgroundVariant,
  ConnectionMode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { useStore } from '@/lib/store';
import { buildTreeView, selectVisibleTree, expandMoreNode } from '@/lib/tree-engine';
import { layoutTree, buildFlowNodes, buildFlowEdges } from '@/lib/layout';
import { applyEdits } from '@/lib/edit-layer';
import { MindNodeView, type MindNodeData } from './mind-node';
import { Toolbar } from './toolbar';
import { ProvenanceLegend } from './legend';
import { NodeDetailDrawer } from './node-detail-drawer';
import { useNodeContextMenu, NodeContextMenuUI } from './node-context-menu';
import { useNodeHoverPreview, NodeHoverPreview } from './node-hover-preview';
import { useEdgeDetail, EdgeDetailPopover } from './edge-detail-popover';
import { useTheme } from 'next-themes';

const nodeTypes = { mind: MindNodeView };

function CanvasInner() {
  const rawGraph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);
  const editMode = useStore((s) => s.editMode);
  const hierarchyMode = useStore((s) => s.hierarchyMode);
  const rootMode = useStore((s) => s.rootMode);
  const layoutDirection = useStore((s) => s.layoutDirection);
  const customRootId = useStore((s) => s.customRootId);
  const collapsed = useStore((s) => s.collapsed);
  const topK = useStore((s) => s.topK);
  const summaries = useStore((s) => s.summaries);
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const toggleCollapse = useStore((s) => s.toggleCollapse);
  const expandMore = useStore((s) => s.expandMore);
  const reroot = useStore((s) => s.reroot);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const openDrawer = useStore((s) => s.openDrawer);
  const addChildNode = useStore((s) => s.addChildNode);
  const addSiblingNode = useStore((s) => s.addSiblingNode);
  const renameNode = useStore((s) => s.renameNode);
  const deleteNode = useStore((s) => s.deleteNode);
  const reparentNode = useStore((s) => s.reparentNode);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const { resolvedTheme } = useTheme();

  // Effective graph = M2 + edit layer applied (does NOT mutate M2).
  const graph = useMemo(() => {
    if (!rawGraph) return null;
    return applyEdits(rawGraph, edits);
  }, [rawGraph, edits]);

  // Build the full tree view (pure derivation from effective graph + view-state).
  const tree = useMemo(() => {
    if (!graph) return null;
    return buildTreeView(graph, hierarchyMode, rootMode, customRootId);
  }, [graph, hierarchyMode, rootMode, customRootId]);

  // Apply progressive disclosure (top-K + collapsed).
  const visible = useMemo(() => {
    if (!graph || !tree) return null;
    return selectVisibleTree(tree, graph, topK, collapsed);
  }, [tree, graph, topK, collapsed]);

  // Dagre layout on tree edges only.
  const positions = useMemo(() => {
    if (!visible || !tree) return new Map<string, { x: number; y: number }>();
    return layoutTree(visible, tree, layoutDirection);
  }, [visible, tree, layoutDirection]);

  // Convert to React Flow nodes/edges.
  const flowNodes = useMemo(() => {
    if (!graph || !visible || !tree) return [];
    return buildFlowNodes(visible, tree, graph, positions, summaries);
  }, [graph, visible, tree, positions, summaries]);

  const flowEdges = useMemo(() => {
    if (!graph || !visible || !tree) return [];
    return buildFlowEdges(visible, tree, graph);
  }, [graph, visible, tree]);

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  // Sync derived nodes/edges into React Flow state when they change.
  const { fitView } = useReactFlow();
  useEffect(() => {
    setNodes(flowNodes);
  }, [flowNodes, setNodes]);
  useEffect(() => {
    setEdges(flowEdges);
  }, [flowEdges, setEdges]);
  // Re-fit view when the tree structure changes (mode/root/collapse).
  useEffect(() => {
    const t = setTimeout(() => fitView({ padding: 0.15, maxZoom: 1.2, duration: 300 }), 50);
    return () => clearTimeout(t);
  }, [hierarchyMode, rootMode, customRootId, layoutDirection, fitView]);

  // Click: expand/collapse community & "more" nodes; select real nodes.
  // In edit mode: single click selects (for shortcuts). In view mode: opens drawer.
  const onNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      const d = node.data as MindNodeData;
      if (d.kind === 'more') {
        const parentId = expandMoreNode(node.id);
        if (parentId) expandMore(parentId);
        return;
      }
      if (d.kind === 'community' || d.kind === 'orphans') {
        toggleCollapse(node.id);
        return;
      }
      // real node → edit mode: select only; view mode: open drawer
      if (d.kind === 'real') {
        if (editMode) {
          setSelectedNode(node.id);
        } else {
          openDrawer(node.id);
        }
      }
    },
    [toggleCollapse, expandMore, setSelectedNode, openDrawer, editMode]
  );

  // Double-click a real node → re-root (view mode) or edit (edit mode handles it in node).
  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_, node) => {
      const d = node.data as MindNodeData;
      // In edit mode, the node handles its own double-click for inline edit.
      if (editMode) return;
      if (d.kind === 'real') {
        reroot(node.id);
      }
    },
    [reroot, editMode]
  );

  // Right-click → context menu (M6).
  const ctxMenu = useNodeContextMenu();
  const onNodeContextMenu: NodeMouseHandler = useCallback(
    (e, node) => {
      e.preventDefault();
      const d = node.data as MindNodeData;
      if (d.kind !== 'real') return;
      ctxMenu.openMenu(e.clientX, e.clientY, node.id);
    },
    [ctxMenu]
  );

  // Hover preview: show mini tooltip with summary on node hover.
  const hoverPreview = useNodeHoverPreview();
  const onNodeMouseEnter: NodeMouseHandler = useCallback(
    (e, node) => {
      const d = node.data as MindNodeData;
      if (d.kind !== 'real') return;
      hoverPreview.show(e.clientX, e.clientY, node.id);
    },
    [hoverPreview]
  );
  const onNodeMouseLeave: NodeMouseHandler = useCallback(() => {
    hoverPreview.hide();
  }, [hoverPreview]);

  // Edge click → edge detail popover.
  const edgeDetail = useEdgeDetail();
  const onEdgeClick = useCallback<import('@xyflow/react').EdgeMouseHandler>(
    (e, edge) => {
      e.stopPropagation();
      const data = edge.data as {
        kind?: string;
        relation?: string;
        provenance?: import('@/lib/types').Provenance;
      } | undefined;
      if (!data || data.kind !== 'cross') return;
      // Extract relation from edge id (format: cross:from->to:relation)
      const relation = data.relation ?? edge.id.split(':').pop() ?? '';
      edgeDetail.show(e.clientX, e.clientY, {
        fromId: edge.source,
        toId: edge.target,
        relation,
        provenance: data.provenance ?? 'EXTRACTED',
      });
    },
    [edgeDetail]
  );

  // Drag-and-drop re-parenting (edit mode only): when a node is dropped near
  // another real node, re-parent it. Uses React Flow's getIntersectingNodes.
  const onNodeDragStop: NodeMouseHandler = useCallback(
    (e, draggedNode) => {
      if (!editMode || !graph) return;
      const d = draggedNode.data as MindNodeData;
      if (d.kind !== 'real') return;
      // Find the node being dragged over via DOM hit-test.
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const nodeEl = el?.closest('.react-flow__node') as HTMLElement | null;
      if (!nodeEl) return;
      const targetId = nodeEl.getAttribute('data-id');
      if (!targetId || targetId === draggedNode.id) return;
      // Only re-parent onto real nodes (not communities/more).
      const target = graph.nodes[targetId];
      if (!target || targetId.startsWith('__')) return;
      reparentNode(draggedNode.id, targetId);
    },
    [editMode, graph, reparentNode]
  );

  // Keyboard shortcuts (M5): only when editMode is on.
  useEffect(() => {
    if (!editMode || !graph) return;
    const handler = (e: KeyboardEvent) => {
      // Don't intercept when typing in an input/textarea.
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) return;

      // Ctrl+Z / Cmd+Z = undo; Ctrl+Shift+Z or Ctrl+Y = redo (work without selection)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      if (((e.ctrlKey || e.metaKey) && e.key === 'y') || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Z')) {
        e.preventDefault();
        redo();
        return;
      }

      // The following shortcuts require a real node selection.
      if (!selectedNodeId || selectedNodeId.startsWith('__')) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        const id = addChildNode(selectedNodeId, '');
        if (id) setSelectedNode(id);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const id = addSiblingNode(selectedNodeId, '');
        if (id) setSelectedNode(id);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteNode(selectedNodeId);
        setSelectedNode(null);
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        // Trigger inline rename via custom event
        window.dispatchEvent(new CustomEvent('p2mm:rename', { detail: selectedNodeId }));
        return;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [editMode, graph, selectedNodeId, addChildNode, addSiblingNode, deleteNode, setSelectedNode, undo, redo]);

  // Arrow key navigation between nodes (works in both edit and view modes).
  useEffect(() => {
    if (!graph || !tree) return;
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) return;
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      if (!selectedNodeId) return;

      e.preventDefault();
      const parentId = tree.parent.get(selectedNodeId);
      const children = tree.children.get(selectedNodeId) ?? [];
      const realChildren = children.filter((id) => !id.startsWith('__'));

      let targetId: string | null = null;

      if (layoutDirection === 'LR') {
        // Left arrow = go to parent; Right arrow = go to first child; Up/Down = siblings
        if (e.key === 'ArrowLeft' && parentId && !parentId.startsWith('__root__')) {
          targetId = parentId;
        } else if (e.key === 'ArrowRight' && realChildren.length > 0) {
          targetId = realChildren[0];
        } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && parentId) {
          const siblings = (tree.children.get(parentId) ?? []).filter(
            (id) => !id.startsWith('__') && id !== selectedNodeId
          );
          const idx = siblings.indexOf(selectedNodeId);
          if (idx >= 0) {
            if (e.key === 'ArrowUp' && idx > 0) targetId = siblings[idx - 1];
            else if (e.key === 'ArrowDown' && idx < siblings.length - 1) targetId = siblings[idx + 1];
          }
        }
      } else {
        // TB layout: Up = parent, Down = first child, Left/Right = siblings
        if (e.key === 'ArrowUp' && parentId && !parentId.startsWith('__root__')) {
          targetId = parentId;
        } else if (e.key === 'ArrowDown' && realChildren.length > 0) {
          targetId = realChildren[0];
        } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && parentId) {
          const siblings = (tree.children.get(parentId) ?? []).filter(
            (id) => !id.startsWith('__') && id !== selectedNodeId
          );
          const idx = siblings.indexOf(selectedNodeId);
          if (idx >= 0) {
            if (e.key === 'ArrowLeft' && idx > 0) targetId = siblings[idx - 1];
            else if (e.key === 'ArrowRight' && idx < siblings.length - 1) targetId = siblings[idx + 1];
          }
        }
      }

      if (targetId) {
        setSelectedNode(targetId);
        // Scroll the target node into view
        setTimeout(() => {
          const el = document.querySelector(`[data-id="${targetId}"]`) as HTMLElement | null;
          el?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        }, 50);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [graph, tree, selectedNodeId, layoutDirection, setSelectedNode]);

  // Fit selection: focus view on selected node + its neighbors.
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<string>;
      const nodeId = ce.detail;
      if (!nodeId) return;
      // Find the node + its connected node ids
      const neighborIds = new Set<string>([nodeId]);
      for (const edge of graph?.edges ?? []) {
        if (edge.from === nodeId) neighborIds.add(edge.to);
        else if (edge.to === nodeId) neighborIds.add(edge.from);
      }
      // Also include tree children + parent
      const children = tree?.children.get(nodeId) ?? [];
      for (const c of children) neighborIds.add(c);
      const parent = tree?.parent.get(nodeId);
      if (parent) neighborIds.add(parent);
      // Collect React Flow node positions for these ids
      const targetNodes = nodes.filter((n) => neighborIds.has(n.id));
      if (targetNodes.length === 0) return;
      // Compute bounding box
      const xs = targetNodes.map((n) => n.position.x);
      const ys = targetNodes.map((n) => n.position.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs) + 220;
      const maxY = Math.max(...ys) + 56;
      // Fit view to this bounding box
      fitView({
        nodes: targetNodes.map((n) => ({ id: n.id })),
        padding: 0.3,
        maxZoom: 1.5,
        duration: 400,
      });
    };
    window.addEventListener('p2mm:fitSelection', handler as EventListener);
    return () => window.removeEventListener('p2mm:fitSelection', handler as EventListener);
  }, [graph, tree, nodes, fitView]);

  if (!graph || !tree || !visible) return null;

  const isDark = resolvedTheme === 'dark';
  const minimapColor = (n: typeof nodes[number]) => {
    const d = n.data as MindNodeData;
    if (d.kind === 'repo-root') return isDark ? '#6366f1' : '#818cf8';
    if (d.kind === 'community') return isDark ? '#10b981' : '#34d399';
    if (d.kind === 'more') return isDark ? '#6b7280' : '#9ca3af';
    return isDark ? '#3b82f6' : '#60a5fa';
  };

  // Highlight selected node
  const nodesWithSelection = nodes.map((n) =>
    n.id === selectedNodeId ? { ...n, selected: true } : { ...n, selected: false }
  );

  return (
    <div className="relative w-full" style={{ height: '100%', minHeight: '500px' }}>
      <div className="absolute top-0 left-0 right-0 z-10 p-2 bg-card/80 backdrop-blur">
        <Toolbar />
      </div>
      <div className="absolute inset-0" style={{ top: '52px' }}>
        <ReactFlow
          nodes={nodesWithSelection}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          onNodeDoubleClick={onNodeDoubleClick}
          onNodeContextMenu={onNodeContextMenu}
          onNodeMouseEnter={onNodeMouseEnter}
          onNodeMouseLeave={onNodeMouseLeave}
          onEdgeClick={onEdgeClick}
          onNodeDragStop={onNodeDragStop}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15, maxZoom: 1.2 }}
          minZoom={0.1}
          maxZoom={2.5}
          connectionMode={ConnectionMode.Loose}
          proOptions={{ hideAttribution: true }}
          className="bg-muted/20"
          style={{ height: '100%', width: '100%' }}
        >
          <Background variant={BackgroundVariant.Dots} gap={16} size={1} className="opacity-40" />
          <Controls className="!bg-card !border !shadow-md" showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={minimapColor}
            className="!bg-card !border !shadow-md rounded-md"
            maskColor={isDark ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)'}
          />
          <ProvenanceLegend />
        </ReactFlow>
      </div>
      <NodeDetailDrawer />
      <NodeContextMenuUI ctx={ctxMenu} />
      <NodeHoverPreview hover={hoverPreview.hover} />
      <EdgeDetailPopover detail={edgeDetail.detail} onClose={edgeDetail.hide} />
    </div>
  );
}

export function MindMapCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}

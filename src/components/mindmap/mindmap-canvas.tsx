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
import { MindNodeView, type MindNodeData } from './mind-node';
import { Toolbar } from './toolbar';
import { ProvenanceLegend } from './legend';
import { NodeDetailDrawer } from './node-detail-drawer';
import { useTheme } from 'next-themes';

const nodeTypes = { mind: MindNodeView };

function CanvasInner() {
  const graph = useStore((s) => s.graph);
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
  const { resolvedTheme } = useTheme();

  // Build the full tree view (pure derivation from M2 + view-state).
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

  // Click: expand/collapse community & "more" nodes; open drawer for real nodes.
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
      // real node → open detail drawer
      if (d.kind === 'real') {
        setSelectedNode(node.id);
      }
    },
    [toggleCollapse, expandMore, setSelectedNode]
  );

  // Double-click a real node → re-root the tree there (re-BFS).
  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_, node) => {
      const d = node.data as MindNodeData;
      if (d.kind === 'real') {
        reroot(node.id);
      }
    },
    [reroot]
  );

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
    <div className="relative flex h-full w-full flex-col">
      <div className="p-2">
        <Toolbar />
      </div>
      <div className="relative flex-1">
        <ReactFlow
          nodes={nodesWithSelection}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          onNodeDoubleClick={onNodeDoubleClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15, maxZoom: 1.2 }}
          minZoom={0.1}
          maxZoom={2.5}
          connectionMode={ConnectionMode.Loose}
          proOptions={{ hideAttribution: true }}
          className="bg-muted/20"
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

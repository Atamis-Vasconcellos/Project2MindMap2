'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { ChevronRight, ChevronDown, FileCode, FileText, Network, Users, MoreHorizontal, FolderX, Boxes, Sparkles, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Provenance } from '@/lib/types';
import { useStore } from '@/lib/store';

export interface MindNodeData {
  label: string;
  kind: 'repo-root' | 'community' | 'more' | 'orphans' | 'real';
  community?: number;
  tipo?: string;
  degree?: number;
  provenance?: Provenance;
  collapsed?: boolean;
  isCollapsed?: boolean;
  hasSummary?: boolean;
  isUserNode?: boolean;
  childCount?: number;
  [key: string]: unknown;
}

const PROV_BADGE: Record<Provenance, { label: string; cls: string }> = {
  EXTRACTED: { label: 'EX', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  INFERRED: { label: 'INF', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  AMBIGUOUS: { label: 'AMB', cls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400' },
};

const COMM_COLORS = [
  'border-l-amber-400',
  'border-l-emerald-400',
  'border-l-sky-400',
  'border-l-violet-400',
  'border-l-rose-400',
  'border-l-teal-400',
  'border-l-orange-400',
  'border-l-fuchsia-400',
];

function kindIcon(kind: MindNodeData['kind']) {
  switch (kind) {
    case 'repo-root':
      return <Boxes className="h-3.5 w-3.5 text-primary" />;
    case 'community':
      return <Users className="h-3.5 w-3.5 text-primary" />;
    case 'orphans':
      return <FolderX className="h-3.5 w-3.5 text-muted-foreground" />;
    case 'more':
      return <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground" />;
    case 'real':
      return null;
  }
}

function MindNodeComponent({ data, selected, id }: NodeProps) {
  const d = data as MindNodeData;
  const editMode = useStore((s) => s.editMode);
  const renameNode = useStore((s) => s.renameNode);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(d.label);
  const inputRef = useRef<HTMLInputElement>(null);

  // Listen for rename events (F2 shortcut).
  useEffect(() => {
    if (!editMode) return;
    const handler = (e: Event) => {
      const ce = e as CustomEvent<string>;
      if (ce.detail === id) {
        setEditValue(d.label);
        setEditing(true);
        setTimeout(() => inputRef.current?.focus(), 0);
      }
    };
    window.addEventListener('p2mm:rename', handler);
    return () => window.removeEventListener('p2mm:rename', handler);
  }, [editMode, id, d.label]);

  // Double-click in edit mode → start editing.
  const onDoubleClick = (e: React.MouseEvent) => {
    if (!editMode || d.kind !== 'real') return;
    e.stopPropagation();
    setEditValue(d.label);
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const commitEdit = () => {
    setEditing(false);
    const v = editValue.trim();
    if (v && v !== d.label) renameNode(id, v);
  };

  const commColor =
    d.community !== undefined && d.community >= 0
      ? COMM_COLORS[d.community % COMM_COLORS.length]
      : 'border-l-transparent';

  return (
    <div
      onDoubleClick={onDoubleClick}
      className={cn(
        'group relative flex items-center gap-2 rounded-md border border-l-4 bg-card px-2.5 py-1.5 shadow-sm transition-all',
        'hover:shadow-md hover:border-primary/40',
        selected && 'ring-2 ring-primary/50 shadow-md',
        commColor,
        d.kind === 'more' && 'border-dashed bg-muted/40',
        d.kind === 'repo-root' && 'bg-primary/10 border-primary',
        d.isUserNode && 'ring-1 ring-primary/30 bg-primary/5',
        editMode && d.kind === 'real' && 'cursor-text'
      )}
      style={{ width: 200 }}
    >
      {d.isCollapsed ? (
        <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
      ) : d.collapsed ? (
        <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
      ) : null}

      {kindIcon(d.kind) ??
        (d.tipo === 'document' || d.tipo === 'paper' ? (
          <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        ) : d.tipo === 'rationale' ? (
          <FileText className="h-3.5 w-3.5 text-amber-500/70 shrink-0" />
        ) : (
          <FileCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        ))}

      {editing ? (
        <input
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitEdit();
            } else if (e.key === 'Escape') {
              setEditing(false);
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className="flex-1 bg-transparent text-xs outline-none border-b border-primary"
          style={{ minWidth: 0 }}
        />
      ) : (
        <span
          className={cn(
            'flex-1 truncate text-xs',
            d.kind === 'repo-root' && 'font-semibold',
            d.kind === 'community' && 'font-medium',
            d.kind === 'more' && 'text-muted-foreground italic',
            d.kind === 'real' && 'font-normal'
          )}
          title={d.label}
        >
          {d.label}
        </span>
      )}

      {/* Edit-mode pencil hint */}
      {editMode && d.kind === 'real' && !editing && (
        <Pencil className="h-2.5 w-2.5 text-muted-foreground/50 opacity-0 group-hover:opacity-100 shrink-0" />
      )}

      {d.provenance && (
        <span
          className={cn(
            'rounded px-1 py-0.5 text-[8px] font-mono font-semibold leading-none',
            PROV_BADGE[d.provenance].cls
          )}
          title={`Proveniência: ${d.provenance}`}
        >
          {PROV_BADGE[d.provenance].label}
        </span>
      )}

      {d.hasSummary && d.kind === 'real' && (
        <Sparkles className="h-3 w-3 text-primary shrink-0" title="Resumo leigo disponível — clique para ver" />
      )}

      {d.kind === 'real' && d.degree !== undefined && d.degree > 0 && (
        <span className="rounded bg-muted px-1 py-0.5 text-[8px] font-mono leading-none text-muted-foreground">
          {d.degree}
        </span>
      )}

      {/* Child count badge for community/orphans nodes */}
      {d.childCount !== undefined && d.childCount > 0 && (d.kind === 'community' || d.kind === 'orphans') && (
        <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[8px] font-mono font-semibold leading-none text-primary">
          {d.childCount}
        </span>
      )}

      {d.kind === 'real' && (d.degree ?? 0) >= 8 && (
        <Network className="h-3 w-3 text-primary/60 shrink-0" />
      )}

      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !bg-muted-foreground/40" />
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !bg-muted-foreground/40" />
    </div>
  );
}

export const MindNodeView = memo(MindNodeComponent);

'use client';

import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Keyboard, Search, Pencil, Undo2, Redo2, Plus, Trash2, GitBranch, FileText, Globe, Split, Code2 } from 'lucide-react';

interface ShortcutGroup {
  title: string;
  shortcuts: { keys: string; desc: string; icon?: typeof Search }[];
}

const GROUPS: ShortcutGroup[] = [
  {
    title: 'Geral',
    shortcuts: [
      { keys: 'Ctrl+K', desc: 'Buscar nós por nome', icon: Search },
      { keys: '?', desc: 'Mostrar esta ajuda', icon: Keyboard },
      { keys: 'Esc', desc: 'Fechar dialog/menu/drawer' },
    ],
  },
  {
    title: 'Navegação',
    shortcuts: [
      { keys: '↑ ↓ ← →', desc: 'Navegar entre nós (pai/filho/irmão)', icon: Keyboard },
      { keys: 'Click', desc: 'Selecionar nó / abrir detalhes' },
      { keys: 'Duplo-click', desc: 'Re-enraizar árvore no nó (modo visualização)' },
      { keys: 'Click direito', desc: 'Menu de contexto (5 ações)' },
      { keys: 'Click comunidade', desc: 'Expandir/colapsar comunidade' },
      { keys: 'Click "… +N"', desc: 'Expandir nós ocultos' },
    ],
  },
  {
    title: 'Edição (modo edição ativo)',
    shortcuts: [
      { keys: 'Tab', desc: 'Adicionar nó filho', icon: Plus },
      { keys: 'Enter', desc: 'Adicionar nó irmão', icon: Plus },
      { keys: 'Delete / Backspace', desc: 'Remover nó selecionado', icon: Trash2 },
      { keys: 'F2', desc: 'Renomear nó selecionado', icon: Pencil },
      { keys: 'Ctrl+Z', desc: 'Desfazer', icon: Undo2 },
      { keys: 'Ctrl+Y / Ctrl+Shift+Z', desc: 'Refazer', icon: Redo2 },
    ],
  },
  {
    title: 'Menu de contexto (botão direito)',
    shortcuts: [
      { keys: 'Mais detalhes — documentos', desc: 'RAG sobre graph.json + .md (sem alucinar)', icon: FileText },
      { keys: 'Mais detalhes — internet', desc: 'Busca Tavily + síntese LLM', icon: Globe },
      { keys: 'Expandir nó', desc: 'LLM propõe sub-nós (approva antes)', icon: Split },
      { keys: 'Ver no código', desc: 'Mostrar arquivo + linha de origem', icon: Code2 },
      { keys: 'Proveniência', desc: 'Listar conexões com tags EXTRACTED/INFERRED/AMBIGUOUS', icon: GitBranch },
    ],
  },
];

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function ShortcutHelpOverlay({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-primary" />
            Atalhos de teclado
          </DialogTitle>
          <DialogDescription>
            Todas as ações disponíveis no Project2MindMap
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-4">
            {GROUPS.map((group, gi) => (
              <div key={gi} className="space-y-2">
                {gi > 0 && <Separator />}
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.title}
                </h3>
                <div className="space-y-1.5">
                  {group.shortcuts.map((sc, i) => {
                    const Icon = sc.icon;
                    return (
                      <div
                        key={i}
                        className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent/50 transition-colors"
                      >
                        {Icon ? (
                          <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        ) : (
                          <div className="w-3.5 shrink-0" />
                        )}
                        <span className="flex-1 text-sm text-muted-foreground">{sc.desc}</span>
                        <kbd className="inline-flex h-5 select-none items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-foreground">
                          {sc.keys}
                        </kbd>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

/** Hook that listens for the '?' key to toggle the help overlay. */
export function useShortcutHelp() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) return;
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
  return { open, setOpen };
}

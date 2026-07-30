'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Loader2, FileText, Globe, ExternalLink } from 'lucide-react';
import type { RagPassage } from '@/lib/rag';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  content: string;
  passages?: RagPassage[];
  links?: string[];
  loading?: boolean;
}

export function ContextResultDialog({ open, onOpenChange, title, content, passages, links, loading }: Props) {
  const isInternet = title.includes('internet');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {isInternet ? <Globe className="h-4 w-4 text-primary" /> : <FileText className="h-4 w-4 text-primary" />}
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">Resultado da busca</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Buscando...
            </div>
          ) : (
            <div className="space-y-3">
              {/* Answer */}
              <div className="rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-wrap">
                {content}
              </div>

              {/* Sources (RAG passages) */}
              {passages && passages.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Fontes ({passages.length} passagens)
                    </p>
                    {passages.map((p, i) => (
                      <div key={i} className="rounded-md border p-2 text-xs">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Badge variant="secondary" className="text-[9px] font-mono">
                            [{i + 1}]
                          </Badge>
                          <span className="font-mono font-medium text-muted-foreground">{p.source}</span>
                          {p.heading && (
                            <span className="truncate text-muted-foreground">— {p.heading}</span>
                          )}
                        </div>
                        <p className="line-clamp-3 text-muted-foreground">{p.text}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Links (internet) */}
              {links && links.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Links ({links.length})
                    </p>
                    {links.map((url, i) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-md border p-2 text-xs hover:bg-accent transition-colors"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0 text-primary" />
                        <span className="truncate font-mono">{url}</span>
                      </a>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

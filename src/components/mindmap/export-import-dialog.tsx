'use client';

import { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Download,
  Upload,
  FileJson,
  FileText,
  FileCode,
  GitBranch,
  Image as ImageIcon,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import {
  exportJSON,
  exportOPML,
  exportMarkdown,
  exportMermaid,
  FORMAT_INFO,
  type ExportFormat,
} from '@/lib/export';
import { importAuto } from '@/lib/import';
import { toPng, toSvg } from 'html-to-image';
import { saveAs } from 'file-saver';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { ParseResult } from '@/lib/types';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function ExportImportDialog({ open, onOpenChange }: Props) {
  const graph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);
  const summaries = useStore((s) => s.summaries);
  const setGraph = useStore((s) => s.setGraph);
  const setSummary = useStore((s) => s.setSummary);
  const [tab, setTab] = useState<'export' | 'import'>('export');
  const [preview, setPreview] = useState<{ format: ExportFormat; content: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [exportingImage, setExportingImage] = useState(false);

  const repoName = graph?.meta.repoName ?? 'projeto';

  const doExport = useCallback(
    (format: ExportFormat) => {
      if (!graph) return;
      let content = '';
      switch (format) {
        case 'json':
          content = exportJSON(graph, edits, summaries);
          break;
        case 'opml':
          content = exportOPML(graph, edits, summaries);
          break;
        case 'markdown':
          content = exportMarkdown(graph, edits, summaries);
          break;
        case 'mermaid':
          content = exportMermaid(graph, edits);
          break;
      }
      setPreview({ format, content });
    },
    [graph, edits, summaries]
  );

  const downloadFile = useCallback(
    (content: string, format: ExportFormat) => {
      const info = FORMAT_INFO[format];
      const blob = new Blob([content], { type: info.mime });
      saveAs(blob, `${repoName}.${info.ext}`);
      toast.success(`Exportado como ${info.label}`, { description: `${repoName}.${info.ext}` });
    },
    [repoName]
  );

  const downloadPng = useCallback(async () => {
    const flowEl = document.querySelector('.react-flow') as HTMLElement;
    if (!flowEl) {
      toast.error('Canvas não encontrado');
      return;
    }
    setExportingImage(true);
    try {
      const dataUrl = await toPng(flowEl, {
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        filter: (node) => {
          // Exclude controls/minimap from export
          const el = node as HTMLElement;
          return !el?.classList?.contains('react-flow__controls') &&
                 !el?.classList?.contains('react-flow__minimap');
        },
      });
      saveAs(dataUrl, `${repoName}.png`);
      toast.success('PNG exportado', { description: `${repoName}.png` });
    } catch (e) {
      toast.error('Erro ao exportar PNG', { description: (e as Error).message });
    } finally {
      setExportingImage(false);
    }
  }, [repoName]);

  const downloadSvg = useCallback(async () => {
    const flowEl = document.querySelector('.react-flow') as HTMLElement;
    if (!flowEl) {
      toast.error('Canvas não encontrado');
      return;
    }
    setExportingImage(true);
    try {
      const dataUrl = await toSvg(flowEl, {
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        filter: (node) => {
          const el = node as HTMLElement;
          return !el?.classList?.contains('react-flow__controls') &&
                 !el?.classList?.contains('react-flow__minimap');
        },
      });
      saveAs(dataUrl, `${repoName}.svg`);
      toast.success('SVG exportado', { description: `${repoName}.svg` });
    } catch (e) {
      toast.error('Erro ao exportar SVG', { description: (e as Error).message });
    } finally {
      setExportingImage(false);
    }
  }, [repoName]);

  const copyToClipboard = useCallback(async () => {
    if (!preview) return;
    try {
      await navigator.clipboard.writeText(preview.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Copiado para a área de transferência');
    } catch {
      toast.error('Falha ao copiar');
    }
  }, [preview]);

  const handleImport = useCallback(
    async (file: File) => {
      const text = await file.text();
      const result = importAuto(text, file.name);
      if (!result.ok || !result.graph) {
        toast.error('Erro ao importar', { description: result.error });
        return;
      }
      // Set graph via parser result wrapper.
      const parseResult: ParseResult = {
        ok: true,
        graph: result.graph,
        warnings: [],
        stats: {
          nodeCount: Object.keys(result.graph.nodes).length,
          edgeCount: result.graph.edges.length,
          hyperedgeCount: 0,
          communityCount: new Set(Object.values(result.graph.nodes).map((n) => n.community)).size,
          provenanceCounts: { EXTRACTED: 0, INFERRED: 0, AMBIGUOUS: 0 },
          relationCounts: {},
          fileTypeCounts: {},
          topNodesByDegree: [],
          orphanNodeCount: 0,
          schemaVariant: 'unknown',
        },
      };
      setGraph(parseResult, result.graph.meta.repoName);
      // Restore summaries.
      if (result.summaries) {
        for (const [id, s] of result.summaries) setSummary(id, s);
      }
      toast.success('Importado com sucesso', {
        description: `${Object.keys(result.graph.nodes).length} nós · ${file.name}`,
      });
      onOpenChange(false);
    },
    [setGraph, setSummary, onOpenChange]
  );

  if (!graph) return null;

  const exportFormats: ExportFormat[] = ['json', 'opml', 'markdown', 'mermaid'];
  const formatIcons: Record<ExportFormat, typeof FileJson> = {
    json: FileJson,
    opml: FileCode,
    markdown: FileText,
    mermaid: GitBranch,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Exportar / Importar
          </DialogTitle>
          <DialogDescription>
            Exporte o mapa mental em vários formatos ou importe de volta (JSON/OPML round-trip).
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as 'export' | 'import')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="export" className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              Exportar
            </TabsTrigger>
            <TabsTrigger value="import" className="gap-1.5">
              <Upload className="h-3.5 w-3.5" />
              Importar
            </TabsTrigger>
          </TabsList>

          {/* Export tab */}
          <TabsContent value="export" className="space-y-3 mt-3">
            {/* Text formats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {exportFormats.map((fmt) => {
                const info = FORMAT_INFO[fmt];
    const Icon = formatIcons[fmt];
                const isActive = preview?.format === fmt;
                return (
                  <button
                    key={fmt}
                    onClick={() => doExport(fmt)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-all hover:bg-accent',
                      isActive && 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    )}
                  >
                    <Icon className="h-5 w-5 text-primary" />
                    <span className="text-xs font-medium">{info.label}</span>
                    {info.roundTrip && (
                      <Badge variant="secondary" className="text-[8px] h-3.5">
                        round-trip
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Image formats */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={downloadPng}
                disabled={exportingImage}
                className="flex items-center gap-2 rounded-lg border p-3 text-sm hover:bg-accent transition-colors disabled:opacity-50"
              >
                {exportingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4 text-primary" />
                )}
                <span>PNG</span>
                <span className="text-[10px] text-muted-foreground ml-auto">imagem</span>
              </button>
              <button
                onClick={downloadSvg}
                disabled={exportingImage}
                className="flex items-center gap-2 rounded-lg border p-3 text-sm hover:bg-accent transition-colors disabled:opacity-50"
              >
                {exportingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileCode className="h-4 w-4 text-primary" />
                )}
                <span>SVG</span>
                <span className="text-[10px] text-muted-foreground ml-auto">vetorial</span>
              </button>
            </div>

            {/* Preview */}
            {preview && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {FORMAT_INFO[preview.format].label}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {FORMAT_INFO[preview.format].desc}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" className="h-7" onClick={copyToClipboard}>
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      className="h-7"
                      onClick={() => downloadFile(preview.content, preview.format)}
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Baixar
                    </Button>
                  </div>
                </div>
                <ScrollArea className="h-48 rounded-lg border bg-muted/30">
                  <pre className="p-3 text-[10px] font-mono whitespace-pre-wrap break-all">
                    {preview.content.slice(0, 5000)}
                    {preview.content.length > 5000 && '\n... (truncado)'}
                  </pre>
                </ScrollArea>
              </div>
            )}

            {!preview && (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Selecione um formato acima para pré-visualizar
              </div>
            )}
          </TabsContent>

          {/* Import tab */}
          <TabsContent value="import" className="space-y-3 mt-3">
            <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
              <p className="text-sm">
                Importe um mapa mental exportado anteriormente. Formatos suportados:
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="gap-1">
                  <FileJson className="h-3 w-3" />
                  JSON (round-trip completo)
                </Badge>
                <Badge variant="outline" className="gap-1">
                  <FileCode className="h-3 w-3" />
                  OPML (round-trip com atributos)
                </Badge>
              </div>
            </div>

            <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 cursor-pointer hover:border-primary/50 hover:bg-accent/50 transition-colors">
              <input
                type="file"
                accept=".json,.opml,.xml"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImport(f);
                  e.target.value = '';
                }}
              />
              <Upload className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">Selecione um arquivo .json ou .opml</p>
              <p className="text-xs text-muted-foreground">O formato é detectado automaticamente</p>
            </label>

            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] text-amber-700 dark:text-amber-400">
              <strong>Atenção:</strong> a importação substitui o projeto atual. Exporte antes se
              quiser preservar o estado atual.
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

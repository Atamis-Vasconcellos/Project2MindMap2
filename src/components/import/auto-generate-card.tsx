'use client';

import { useState } from 'react';
import { Github, Loader2, Sparkles, Zap, Eye, EyeOff, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useStore } from '@/lib/store';
import { parseGraphJson, parseReport } from '@/lib/parser';
import type { GraphDoc } from '@/lib/types';
import { toast } from 'sonner';

export function AutoGenerateCard() {
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const setGraph = useStore((s) => s.setGraph);
  const setGraphWithDiff = useStore((s) => s.setGraphWithDiff);
  const graphDiff = useStore((s) => s.graphDiff);
  const settings = useStore((s) => s.settings);

  const handleGenerate = async () => {
    if (!url.trim()) {
      toast.error('Informe a URL do repositório');
      return;
    }
    setLoading(true);
    setProgress('Baixando repositório...');
    try {
      // Use inline token if provided, otherwise fall back to settings PAT
      const pat = token.trim() || settings.githubPat || undefined;

      const res = await fetch('/api/graphify-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoUrl: url.trim(),
          pat,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      setProgress('Executando Graphify...');
      const data = await res.json();

      if (!data.ok) {
        toast.error('Erro ao gerar', { description: data.error });
        return;
      }

      setProgress('Processando grafo...');

      // Parse the graph.json returned by the service
      const result = parseGraphJson(data.graphJson, data.repoName);
      if (!result.ok || !result.graph) {
        toast.error('Erro ao processar grafo', { description: result.error });
        return;
      }

      // Attach docs/report
      if (data.docs && data.docs.length > 0) {
        const docs: GraphDoc[] = data.docs.map((d: { filename: string; path: string; content: string }) => ({
          filename: d.filename,
          path: d.path,
          content: d.content,
        }));
        result.graph.docs = docs;
        const report = docs.find((d) => d.filename === 'GRAPH_REPORT.md');
        if (report) result.graph.report = parseReport(report.content);
      }

      setGraphWithDiff(result, data.repoName);

      // Clear the token field after successful generation (security)
      setToken('');

      const diffSummary = graphDiff
        ? ` · +${graphDiff.summary.added} -${graphDiff.summary.removed} ~${graphDiff.summary.changed}`
        : '';
      toast.success('Mapa mental gerado!', {
        description: `${data.stats.nodeCount} nós · ${data.stats.edgeCount} arestas · ${(data.stats.durationMs / 1000).toFixed(1)}s${diffSummary}`,
      });
    } catch (e) {
      toast.error('Erro', { description: (e as Error).message });
    } finally {
      setLoading(false);
      setProgress('');
    }
  };

  const examples = [
    { label: 'pallets/click', url: 'https://github.com/pallets/click' },
    { label: 'octocat/Hello-World', url: 'https://github.com/octocat/Hello-World' },
  ];

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/5 via-transparent to-transparent">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Zap className="h-4 w-4 text-primary" />
          Gerar mapa mental automaticamente
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Indique um repositório GitHub. O app baixa o código, executa o Graphify
          automaticamente e gera o mapa mental — sem precisar instalar nada.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Repo URL */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">URL do repositório</Label>
          <div className="flex gap-2">
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              className="font-mono text-xs"
              onKeyDown={(e) => e.key === 'Enter' && !loading && handleGenerate()}
              disabled={loading}
            />
            <Button onClick={handleGenerate} disabled={loading || !url.trim()} size="sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span className="ml-1 hidden sm:inline">{loading ? 'Gerando...' : 'Gerar'}</span>
            </Button>
          </div>
        </div>

        {/* Token (optional, for private repos) */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1">
            <Lock className="h-3 w-3" />
            Token de acesso (opcional — para repositórios privados)
          </Label>
          <div className="relative">
            <Input
              type={showToken ? 'text' : 'password'}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_… (não será armazenado em resultados)"
              className="font-mono text-xs pr-9"
              disabled={loading}
              autoComplete="off"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-1 top-1 h-7 w-7 p-0"
              onClick={() => setShowToken((v) => !v)}
              tabIndex={-1}
            >
              {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">
            O token é usado apenas para baixar o repositório e nunca aparece em resultados, logs ou armazenamento.
          </p>
        </div>

        {loading && progress && (
          <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-2.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {progress}
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-muted-foreground">Exemplos:</span>
          {examples.map((ex) => (
            <button
              key={ex.url}
              onClick={() => setUrl(ex.url)}
              disabled={loading}
              className="text-[11px] text-primary hover:underline disabled:opacity-50"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

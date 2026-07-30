'use client';

import { useState } from 'react';
import { Github, Loader2, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStore } from '@/lib/store';
import { parseGraphJson, parseReport } from '@/lib/parser';
import { parseGitHubUrl, fetchGitHubMarkdown, type FetchedFile } from '@/lib/github';
import type { GraphDoc } from '@/lib/types';
import { toast } from 'sonner';

interface Props {
  onImported: (files: FetchedFile[], repoName: string) => void;
}

export function GitHubImport({ onImported }: Props) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const settings = useStore((s) => s.settings);

  const handleFetch = async () => {
    const info = parseGitHubUrl(url.trim());
    if (!info) {
      toast.error('URL inválida', { description: 'Ex: https://github.com/owner/repo' });
      return;
    }
    setLoading(true);
    try {
      const { files, error } = await fetchGitHubMarkdown(info, settings.githubPat);
      if (error) {
        toast.error('Erro ao buscar no GitHub', { description: error });
        return;
      }
      const repoName = `${info.owner}/${info.repo}`;
      toast.success(`${files.length} arquivos .md baixados`, {
        description: repoName,
      });
      onImported(files, repoName);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Github className="h-4 w-4" />
          Buscar .md de um repositório GitHub
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex gap-2">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/owner/repo"
            className="font-mono text-xs"
            onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
          />
          <Button onClick={handleFetch} disabled={loading || !url.trim()} size="sm">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span className="ml-1 hidden sm:inline">Buscar</span>
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Baixa os <code>.md</code> de <code>graphify-out/</code> (ou raiz do repo). Público não
          exige PAT; privado exige PAT nas configurações.
        </p>
      </CardContent>
    </Card>
  );
}

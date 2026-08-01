'use client';

import { useStore } from '@/lib/store';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ExternalLink, Eye, EyeOff, Info, ServerCog } from 'lucide-react';
import { useState } from 'react';

export function SettingsSheet() {
  const open = useStore((s) => s.settingsOpen);
  const setOpen = useStore((s) => s.setSettingsOpen);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const [showPat, setShowPat] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Configurações</SheetTitle>
          <SheetDescription>
            Apenas preferências locais. Chaves sensíveis ficam no servidor.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 mt-6">
          {/* Server-side AI keys info */}
          <Alert>
            <ServerCog className="h-4 w-4" />
            <AlertTitle>IA no servidor</AlertTitle>
            <AlertDescription>
              As chaves de <strong>LLM</strong> e <strong>Tavily</strong> são
              configuradas no servidor (variáveis de ambiente{' '}
              <code className="font-mono text-[10px]">LLM_API_KEY</code>,{' '}
              <code className="font-mono text-[10px]">TAVILY_API_KEY</code>).
              O modo demo é usado automaticamente quando não há chaves
              configuradas — resumos, RAG, expansão e busca web continuam
              funcionando em modo degradado.
            </AlertDescription>
          </Alert>

          {/* GitHub PAT */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              GitHub PAT (opcional — M1)
            </Label>
            <div className="space-y-1.5">
              <Label htmlFor="gh-pat" className="text-xs">
                Personal Access Token
              </Label>
              <div className="relative">
                <Input
                  id="gh-pat"
                  type={showPat ? 'text' : 'password'}
                  value={settings.githubPat}
                  onChange={(e) => setSettings({ githubPat: e.target.value })}
                  placeholder="ghp_…"
                  className="font-mono text-xs pr-9"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1 h-7 w-7 p-0"
                  onClick={() => setShowPat((v) => !v)}
                >
                  {showPat ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Para buscar .md de repositórios privados. Públicos não exigem.
              Fica salvo apenas neste navegador (localStorage).
            </p>
          </section>

          <div className="rounded-lg border bg-muted/40 p-3 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5 mb-1">
              <Info className="h-3 w-3" />
              <strong>Privacidade</strong>
            </div>
            Sua chave GitHub PAT nunca é enviada ao servidor de IA — ela é usada
            apenas para buscar .md diretamente da API do GitHub a partir do seu
            navegador. As chamadas de LLM/Tavily passam pelas rotas{' '}
            <code className="font-mono text-[10px]">/api/ai/*</code>, onde as
            chaves são lidas das variáveis de ambiente do servidor.
          </div>

          <div className="rounded-lg border bg-muted/40 p-3 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5 mb-1">
              <ExternalLink className="h-3 w-3" />
              <strong>Referência</strong>
            </div>
            Graphify: <code>github.com/Graphify-Labs/graphify</code>. Veja{' '}
            <code className="font-mono text-[10px]">.env.example</code> na raiz
            do projeto para a lista de variáveis de ambiente do servidor.
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

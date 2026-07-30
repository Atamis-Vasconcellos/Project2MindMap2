'use client';

import { useStore } from '@/lib/store';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ExternalLink, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export function SettingsSheet() {
  const open = useStore((s) => s.settingsOpen);
  const setOpen = useStore((s) => s.setSettingsOpen);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const [showLlm, setShowLlm] = useState(false);
  const [showTavily, setShowTavily] = useState(false);
  const [showPat, setShowPat] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Configurações</SheetTitle>
          <SheetDescription>
            Tudo client-side. Chaves ficam só no seu navegador (localStorage).
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 mt-6">
          {/* LLM */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              LLM (OpenAI-compatível)
            </Label>
            <div className="space-y-1.5">
              <Label htmlFor="llm-base" className="text-xs">
                Base URL
              </Label>
              <Input
                id="llm-base"
                value={settings.llmBaseUrl}
                onChange={(e) => setSettings({ llmBaseUrl: e.target.value })}
                placeholder="https://api.openai.com/v1"
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="llm-model" className="text-xs">
                Modelo
              </Label>
              <Input
                id="llm-model"
                value={settings.llmModel}
                onChange={(e) => setSettings({ llmModel: e.target.value })}
                placeholder="gpt-4o-mini"
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="llm-key" className="text-xs">
                Chave da API
              </Label>
              <div className="relative">
                <Input
                  id="llm-key"
                  type={showLlm ? 'text' : 'password'}
                  value={settings.llmApiKey}
                  onChange={(e) => setSettings({ llmApiKey: e.target.value })}
                  placeholder="sk-…"
                  className="font-mono text-xs pr-9"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1 h-7 w-7 p-0"
                  onClick={() => setShowLlm((v) => !v)}
                >
                  {showLlm ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Necessário para M4 (resumos leigos) e M6 (explicar/simplificar/expandir).
            </p>
          </section>

          {/* Tavily */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              Tavily (busca web — M6.2)
            </Label>
            <div className="space-y-1.5">
              <Label htmlFor="tavily-key" className="text-xs">
                Chave Tavily
              </Label>
              <div className="relative">
                <Input
                  id="tavily-key"
                  type={showTavily ? 'text' : 'password'}
                  value={settings.tavilyApiKey}
                  onChange={(e) => setSettings({ tavilyApiKey: e.target.value })}
                  placeholder="tvly-…"
                  className="font-mono text-xs pr-9"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1 h-7 w-7 p-0"
                  onClick={() => setShowTavily((v) => !v)}
                >
                  {showTavily ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Se a Tavily bloquear por CORS, a ação M6.2 mostrará mensagem clara. Sem proxy.
            </p>
          </section>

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
            </p>
          </section>

          <div className="rounded-lg border bg-muted/40 p-3 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5 mb-1">
              <ExternalLink className="h-3 w-3" />
              <strong>Referência</strong>
            </div>
            Graphify: <code>github.com/Graphify-Labs/graphify</code>. Etapa 1 valida apenas o parser —
            LLM/Tavily/GitHub são exercitados nas etapas 3 e 5.
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

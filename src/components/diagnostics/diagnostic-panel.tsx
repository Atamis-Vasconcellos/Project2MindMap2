'use client';

import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle, CheckCircle2, GitBranch, Network, Users } from 'lucide-react';
import type { Provenance } from '@/lib/types';

const PROV_COLORS: Record<Provenance, string> = {
  EXTRACTED: 'bg-emerald-500',
  INFERRED: 'bg-amber-500',
  AMBIGUOUS: 'bg-rose-500',
};

export function DiagnosticPanel() {
  const graph = useStore((s) => s.graph)!;
  const lastParse = useStore((s) => s.lastParse)!;
  const stats = lastParse.stats;

  const totalEdges = stats.edgeCount || 1;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Header card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Network className="h-5 w-5 text-primary" />
                Diagnóstico do graph.json
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                <span className="font-mono">{graph.meta.repoName ?? '—'}</span> · schema{' '}
                <Badge variant="secondary" className="ml-1 font-mono text-[10px]">
                  {stats.schemaVariant}
                </Badge>
              </p>
            </div>
            <Badge variant="outline" className="gap-1">
              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
              Parser OK
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="Nós" value={stats.nodeCount} icon={<Network className="h-4 w-4" />} />
            <Stat label="Arestas" value={stats.edgeCount} icon={<GitBranch className="h-4 w-4" />} />
            <Stat
              label="Comunidades"
              value={stats.communityCount}
              icon={<Users className="h-4 w-4" />}
            />
            <Stat
              label="Hyperedges"
              value={stats.hyperedgeCount}
              icon={<GitBranch className="h-4 w-4" />}
            />
          </div>
        </CardContent>
      </Card>

      {/* Provenance distribution */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Proveniência (campo `confidence`)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(['EXTRACTED', 'INFERRED', 'AMBIGUOUS'] as Provenance[]).map((p) => {
            const count = stats.provenanceCounts[p] ?? 0;
            const pct = Math.round((count / totalEdges) * 100);
            return (
              <div key={p} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${PROV_COLORS[p]}`} />
                    <span className="font-mono text-xs">{p}</span>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {count} ({pct}%)
                  </span>
                </div>
                <Progress value={pct} className="h-1.5" />
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground pt-1">
            EXTRACTED = extraído do AST · INFERRED = inferido por LLM · AMBIGUOUS = incerto. Sinalizado
            nas explicações leigas (M4) e no layout (M7).
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Relations enum */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Tipos de relação (`relation`)</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              <div className="space-y-1.5">
                {Object.entries(stats.relationCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([rel, count]) => (
                    <div key={rel} className="flex items-center justify-between text-xs">
                      <span className="font-mono">{rel}</span>
                      <Badge variant="secondary" className="font-mono">
                        {count}
                      </Badge>
                    </div>
                  ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* File types */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Tipos de nó (`file_type`)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {Object.entries(stats.fileTypeCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([ft, count]) => (
                  <div key={ft} className="flex items-center justify-between text-xs">
                    <span className="font-mono">{ft}</span>
                    <Badge variant="secondary" className="font-mono">
                      {count}
                    </Badge>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top nodes by degree (god nodes) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            God nodes (maior degree — computado, não vem no JSON)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {stats.topNodesByDegree.map((n, i) => (
              <div
                key={n.id}
                className="flex items-center gap-3 rounded-md border px-3 py-1.5 text-xs"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary font-mono font-semibold">
                  {i + 1}
                </span>
                <span className="font-medium truncate flex-1">{n.label}</span>
                <Badge variant="outline" className="font-mono">
                  com {n.community}
                </Badge>
                <Badge className="font-mono">deg {n.degree}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Warnings */}
      {lastParse.warnings.length > 0 && (
        <Card className="border-amber-500/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              Avisos defensivos ({lastParse.warnings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-40">
              <ul className="space-y-1 text-xs text-muted-foreground">
                {lastParse.warnings.map((w, i) => (
                  <li key={i} className="font-mono">
                    • {w}
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Round-trip check */}
      <Card className="bg-muted/30">
        <CardContent className="pt-4 text-xs text-muted-foreground">
          <strong className="text-foreground">Validação M2:</strong> modelo interno preserva
          comunidades ({stats.communityCount}), degree (top god node: {stats.topNodesByDegree[0]?.degree ?? 0}{' '}
          arestas) e proveniência ({stats.provenanceCounts.EXTRACTED} EXTRACTED,{' '}
          {stats.provenanceCounts.INFERRED} INFERRED, {stats.provenanceCounts.AMBIGUOUS} AMBIGUOUS).
          Orphan nodes (degree 0): {stats.orphanNodeCount}.
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[11px] uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Users, GitBranch, Network, TrendingUp, BarChart3 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { applyEdits } from '@/lib/edit-layer';
import type { Provenance } from '@/lib/types';

const PROV_COLORS: Record<Provenance, string> = {
  EXTRACTED: '#10b981',
  INFERRED: '#f59e0b',
  AMBIGUOUS: '#f43f5e',
};

const COMM_COLORS = [
  '#f59e0b',
  '#10b981',
  '#0ea5e9',
  '#8b5cf6',
  '#f43f5e',
  '#14b8a6',
  '#fb923c',
  '#d946ef',
];

export function StatsDashboard() {
  const rawGraph = useStore((s) => s.graph);
  const edits = useStore((s) => s.edits);

  const graph = useMemo(() => {
    if (!rawGraph) return null;
    return applyEdits(rawGraph, edits);
  }, [rawGraph, edits]);

  const stats = useMemo(() => {
    if (!graph) return null;
    const nodes = Object.values(graph.nodes);
    const communities = new Map<number, { id: number; count: number; name?: string }>();
    const provCounts: Record<Provenance, number> = { EXTRACTED: 0, INFERRED: 0, AMBIGUOUS: 0 };
    const relationCounts: Record<string, number> = {};
    const degreeBuckets = { '0': 0, '1-2': 0, '3-5': 0, '6-10': 0, '10+': 0 };

    for (const n of nodes) {
      if (n.community >= 0) {
        const c = communities.get(n.community) ?? { id: n.community, count: 0, name: n.communityName };
        c.count++;
        communities.set(n.community, c);
      }
      const deg = n.degree;
      if (deg === 0) degreeBuckets['0']++;
      else if (deg <= 2) degreeBuckets['1-2']++;
      else if (deg <= 5) degreeBuckets['3-5']++;
      else if (deg <= 10) degreeBuckets['6-10']++;
      else degreeBuckets['10+']++;
    }
    for (const e of graph.edges) {
      provCounts[e.proveniencia]++;
      relationCounts[e.relacao] = (relationCounts[e.relacao] ?? 0) + 1;
    }

    const communityData = [...communities.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((c) => ({ name: c.name ?? `Com ${c.id}`, value: c.count, id: c.id }));

    const provData = (Object.entries(provCounts) as [Provenance, number][])
      .filter(([, v]) => v > 0)
      .map(([k, v]) => ({ name: k, value: v }));

    const degreeData = Object.entries(degreeBuckets).map(([range, count]) => ({
      range,
      count,
    }));

    const relationData = Object.entries(relationCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([rel, count]) => ({ rel, count }));

    return {
      nodeCount: nodes.length,
      edgeCount: graph.edges.length,
      communityCount: communities.size,
      communityData,
      provData,
      degreeData,
      relationData,
      avgDegree: nodes.length > 0 ? (graph.edges.length / nodes.length).toFixed(1) : '0',
      maxDegree: Math.max(0, ...nodes.map((n) => n.degree)),
    };
  }, [graph]);

  if (!graph || !stats) return null;

  return (
    <div className="space-y-4">
      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={<Network className="h-4 w-4" />} label="Nós" value={stats.nodeCount} />
        <StatCard icon={<GitBranch className="h-4 w-4" />} label="Arestas" value={stats.edgeCount} />
        <StatCard icon={<Users className="h-4 w-4" />} label="Comunidades" value={stats.communityCount} />
        <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Degree máx" value={stats.maxDegree} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Community distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="h-3.5 w-3.5" />
              Distribuição por comunidade (top 10)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.communityData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-30} textAnchor="end" height={50} interval={0} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ fontSize: 11, borderRadius: 6 }}
                  formatter={(v: number) => [`${v} nós`, 'Comunidade']}
                />
                <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                  {stats.communityData.map((entry, idx) => (
                    <Cell key={idx} fill={COMM_COLORS[entry.id % COMM_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Provenance pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitBranch className="h-3.5 w-3.5" />
              Proveniência das arestas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={stats.provData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  innerRadius={40}
                  label={({ name, value }: { name: string; value: number }) => `${name}: ${value}`}
                  labelLine={false}
                  fontSize={10}
                >
                  {stats.provData.map((entry) => (
                    <Cell key={entry.name} fill={PROV_COLORS[entry.name as Provenance]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Degree histogram */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-3.5 w-3.5" />
              Histograma de degree
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.degreeData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ fontSize: 11, borderRadius: 6 }}
                  formatter={(v: number) => [`${v} nós`, 'Frequência']}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Relation types */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitBranch className="h-3.5 w-3.5" />
              Tipos de relação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.relationData} layout="vertical" margin={{ top: 5, right: 10, left: 20, bottom: 5 }}>
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="rel" type="category" tick={{ fontSize: 9 }} width={70} />
                <Tooltip
                  contentStyle={{ fontSize: 11, borderRadius: 6 }}
                  formatter={(v: number) => [`${v} arestas`, 'Relação']}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) {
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

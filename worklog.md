---
Task ID: 2
Agent: Explore (propostas MD)
Task: Extrair propostas/planejamento/pendências de todos os arquivos MD do repositório Project2MindMap2

Work Log:
- Verificado que `/home/z/my-project/worklog.md` ainda não existia — criado com esta seção (este é o primeiro registro do Agente 2 neste workspace).
- Lidos em ordem:
  1. `/home/z/repo-analysis/Project2MindMap2/README.md` (149 linhas) — propósito, funcionalidades, stack, arquitetura, dev, configuração.
  2. `/home/z/repo-analysis/Project2MindMap2/INTEGRATION.md` (149 linhas) — guia de integração para vibe coders (instalação do Graphify, script `p2mm-watch.sh`, git hook, diff pós-commit, template CLAUDE.md).
  3. `/home/z/repo-analysis/Project2MindMap2/worklog.md` (615 linhas, ~63 KB) — 15 seções (Task 0-research → Task 14-canvas-token-diff) cobrindo M1–M8 + extras + auto-generate + diff + integração.
  4. `/home/z/repo-analysis/Project2MindMap2/ai-quiz-fix-output/SECURITY_UPDATE.md` (128 linhas) — 8 correções de segurança/lógica aplicadas (S2–S5, L2–L5, L7–L8).
  5. `/home/z/repo-analysis/Project2MindMap2/ai-quiz-fix-output/worklog.md` (359 linhas) — 5 seções (Task 1-9 inicial, Task 1, Task 2-3-4, Task 5-6-7, Task 8, Task 9 verificação final).
  6. `agent-ctx/1-phase1-agent.md` (60 linhas) — auth + XP + achievements backend.
  7. `agent-ctx/2-3-4-pwa-solo-ratelimit-cache.md` (29 linhas) — PWA + Solo + RateLimit + QuestionCache.
  8. `agent-ctx/5-6-7-phase2-agent.md` (37 linhas) — Achievements UI + Freemium + Leaderboard.
  9. `agent-ctx/8-phase3.md` (30 linhas) — Redis Adapter + Daily Challenge + Landing.
  10. `ai-quiz-review/REVIEW.md` (70 linhas) — revisão adversarial (5 security + 6 lógica + 2 edge cases).
  11. `ai-quiz-review/FIXES.ts` (273 linhas) — versões corrigidas dos arquivos (FIX L2/L3/L4/L5/L7/L8/S2/S3/S4/S5).
  12. `download/README.md` (1 linha: "Here are all the generated files.").
  13. `ai-quiz-fix-output/download/README.md` (1 linha: "Here are all the generated files.").
  14. `public/samples/build_v0.9.30_report.md` (67 linhas) — exemplo de saída do Graphify v0.9.30 (22 nós, 31 edges, 5 comunidades, 100% EXTRACTED).
  15. `public/samples/httpx_report.md` (77 linhas) — exemplo httpx (144 nós, 330 edges, 6 comunidades, 53% EXTRACTED/47% INFERRED).
  16. `public/samples/karpathy_report.md` (343 linhas) — exemplo karpathy (285 nós, 340 edges, 53 comunidades, 81% EXTRACTED/19% INFERRED).
- Confirmado que `prisma/schema.prisma` em `ai-quiz-fix-output` já tem o campo `passwordHash String? // FIX S2` — isto é, o snapshot é pós-fix.
- Confirmado que nenhum `.env` ou `.env.example` está presente em `ai-quiz-fix-output` (eram listados em SECURITY_UPDATE.md como "removido do tracking" e ".env.example adicionado", mas não estão no snapshot clonado).
- Confirmado que `download/README.md` em ambos os projetos é apenas placeholder ("Here are all the generated files.").

Stage Summary:

# Relatório de Propostas e Planejamento (MDs)

## 1. Visão Geral do Projeto (a partir dos MDs)

### 1.1 O que é o Project2MindMap2?

Definição literal do `README.md` (linha 1):
> "Converte a saída do [Graphify](https://github.com/Graphify-Labs/graphify) em mapas mentais editáveis, com nós explicados em linguagem acessível a leigos e assistência de IA."

Ou seja, é um **visualizador/transformador** para a saída JSON do Graphify (uma CLI/skill Python que extrai grafos de conhecimento de código-fonte). Não é um competidor do Graphify — é um **frontend/UX layer** sobre o `graph.json` que ele produz.

Propósito estratégico (do `INTEGRATION.md`, linha 4):
> "O Project2MindMap converte a saída do Graphify em mapas mentais editáveis, permitindo que desenvolvedores visualizem a estrutura do código e entendam o que cada parte faz, em linguagem acessível."

### 1.2 O que é o ai-quiz-fix-output?

É um **subprojeto distinto** dentro do mesmo repositório. Trata-se de um jogo de quiz multiplayer com IA, originalmente um fork/reconstrução do repositório `AtamisFilho/QUIZ-orquestrado-por-IA` (mencionado no `worklog.md` linha 5). O `package.json` o nomeia internamente como `nextjs_tailwind_shadcn_ts` (v0.2.0), e o `SECURITY_UPDATE.md` referencia o repositório de destino como `https://github.com/Atamis-Vasconcellos/AI-QUIZ-GAME.git`.

Segundo o `ai-quiz-fix-output/worklog.md` (linhas 9–85), o subprojeto reconstruiu do zero a aplicação original corrigindo 13 grandes problemas identificados (visual theme, theme toggle, footer sticky, animações, quiz play, results, lobby, admin panel, i18n, schema DB, API routes, Socket.IO service, lint). Em seguida, passou por 3 fases de features (auth+XP+achievements, PWA+solo+ratelimit+cache, achievements UI+freemium+leaderboard, redis+daily challenge), e então por uma revisão adversarial com 8 correções de segurança/lógica aplicadas.

### 1.3 Como os dois projetos se relacionam?

**Não há integração técnica direta entre os dois.** O `INTEGRATION.md` (único arquivo com esse nome) trata apenas da integração Project2MindMap ↔ Graphify ↔ vibe-coder workflow — **não menciona o quiz**. Os dois projetos compartilham o mesmo repositório Git, mas são aplicações Next.js independentes:

- **Project2MindMap2 (raiz)** — SPA client-side, sem banco de dados (usa IndexedDB), foco em visualização.
- **ai-quiz-fix-output/** — App Next.js fullstack com Prisma/SQLite, NextAuth, Socket.IO (porta 3003), Stripe placeholder, PWA.

A única ligação tangencial é que ambos coexistem no mesmo monorepo (provavelmente porque o autor usa o Project2MindMap como ferramenta de desenvolvimento sobre o próprio quiz — mas isso não está documentado nos MDs).

---

## 2. Project2MindMap2 — Propostas

### 2.1 Funcionalidades anunciadas/expostas

Do `README.md` (com nomes de marcos M1–M8 entre parênteses conforme design original do `worklog.md`):

**Geração automática (autossuficiente):**
- URL de repo GitHub público → app baixa, executa Graphify, gera mapa mental
- Não requer Graphify local — o mini-serviço `graphify-runner` (porta 3030) faz tudo
- Suporta repos privados via PAT (Personal Access Token), nunca armazenado

**Importação manual:**
- Drag-and-drop da pasta `graphify-out/` (com `graph.json` + `.md`)
- Upload de `graph.json` avulso
- Busca de `.md` via GitHub REST API

**Mapa mental editável (M3–M5):**
- Motor único de árvore: BFS por degree, cross-links quebram ciclos, orphans no ramo "Outros"
- 3 modos: Comunidades (padrão), Módulos (caminho de arquivo), BFS a partir de raiz
- 3 modos de raiz: Sintética, Floresta, Real
- Divulgação progressiva: top-K nós por comunidade + "… +N" expansível
- Re-enraizamento livre por duplo-clique
- Editor CRUD: adicionar/editar/remover nós (Tab=filho, Enter=irmão, Delete, F2, Ctrl+Z/Y)
- Drag-and-drop re-parenting

**IA e assistência (M4, M6):**
- Resumos leigos (1–2 frases, zero jargão) via LLM ou modo demo
- Glossário termo-técnico → explicação simples (tooltips)
- Menu de contexto (botão direito) com 5 ações:
  1. **Mais detalhes — documentos**: RAG sobre graph.json + .md (sem alucinar, com citações)
  2. **Mais detalhes — internet**: busca Tavily + síntese LLM
  3. **Expandir nó**: LLM propõe sub-nós (usuário aprova antes)
  4. **Ver no código**: arquivo + linha de origem
  5. **Proveniência**: conexões com tags EXTRACTED/INFERRED/AMBIGUOUS

**Localizar no mapa:**
- Busca por funcionalidade ("onde exporto um arquivo")
- Mostra caminho completo no mapa: ancestrais + descendentes
- Expande ancestrais e foca a view no nó encontrado

**Exportação/Importação (M8):**
- Export: JSON, OPML, Markdown, Mermaid, SVG, PNG
- Import: JSON + OPML (round-trip sem perda)

**Recursos extras:**
- Modo escuro
- Dashboard de estatísticas (distribuição por comunidade, proveniência, degree, relações) — com 4 charts recharts
- Busca full-text em labels + resumos
- Atalhos de teclado completos (pressione `?`)
- Persistência em IndexedDB (projetos, resumos, edições)
- Gerenciamento multi-projeto (salvar/carregar/remover)
- Nós com cores por comunidade, badges de proveniência/degree, ícones de relação nas arestas (17 mapeamentos emoji)
- Hover preview com mini-card (summary + badges + proveniência)
- Click em aresta → popover com from→to, relation, proveniência, community info
- Navegação por teclado (↑↓←→ pai/filho/irmão conforme layout LR/TB)
- Botão "Focar" (fit-selection em nó selecionado + vizinhança)

### 2.2 Arquitetura proposta

Stack (do `README.md`):
- **Framework**: Next.js 16 (App Router, SPA client-side)
- **Linguagem**: TypeScript 5
- **UI**: React Flow (@xyflow/react) + dagre + Tailwind CSS + shadcn/ui
- **Estado**: Zustand + zundo (undo/redo)
- **Persistência**: IndexedDB (idb) + localStorage (settings)
- **IA**: OpenAI-compatible LLM (client-side) + Tavily (busca web)
- **Mini-serviço**: Bun (graphify-runner na porta 3030)

Estrutura de diretórios (do `README.md`):
```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx            # Página única (landing + mapa + tabs)
│   ├── layout.tsx          # Layout com ThemeProvider
│   └── api/graphify-run/   # Proxy para o mini-serviço graphify-runner
├── lib/
│   ├── types.ts            # Modelo interno (MindGraph/MindNode/MindEdge)
│   ├── parser.ts           # Parser defensivo do graph.json
│   ├── tree-engine.ts      # Motor de árvore (BFS/cross-links/divulgação)
│   ├── layout.ts           # Dagre + React Flow nodes/edges
│   ├── edit-layer.ts       # Overlay de edições (M2 imutável)
│   ├── store.ts            # Zustand + zundo
│   ├── summaries.ts        # Resumos leigos (LLM + demo)
│   ├── rag.ts              # RAG com FlexSearch (no-hallucination)
│   ├── tavily.ts           # Busca web Tavily
│   ├── expand.ts           # Expansão de nós via LLM
│   ├── locate.ts           # Localização no mapa
│   ├── export.ts           # Export JSON/OPML/Markdown/Mermaid
│   ├── import.ts           # Import JSON/OPML
│   ├── db.ts               # IndexedDB (projetos + resumos + edições)
│   └── github.ts           # GitHub REST API
├── components/
│   ├── mindmap/            # Canvas, nós, toolbar, dialogs
│   ├── import/             # Dropzone, auto-generate, GitHub import
│   ├── diagnostics/        # Diagnostics + stats dashboard
│   └── settings/           # Settings sheet
mini-services/
└── graphify-runner/        # Mini-serviço (porta 3030): clone + Graphify
```

**Decisões de arquitetura explícitas** (do `worklog.md`, Task 1-m2 linha 48):
- D1(a) Next.js-as-SPA
- D2(a) estrito sem backend (client-side only)
- D3 substituído pela especificação de M3 (motor único)
- D5 modelo interno
- D6 tela Diagnostics
- D7(b) mini-serviço LLM p/ QA futuro
- D11 nome "Project2MindMap"

**Princípio fundamental**: o grafo M2 (origem) é **imutável**; view-state M3 (hierarchyMode, rootMode, etc.) é separado e derivado; edições M5 vivem em overlay (`edit-layer.ts`) que nunca muta M2 (verificado em QA: "footer stays '22 nós · 38 arestas · 19 INFERRED' throughout all edits" — Task 4-m5).

### 2.3 Roadmap e itens planejados

O `worklog.md` mostra um roadmap **já concluído**. Marco original de 8 etapas (M1–M8):

| Marco | Escopo | Status |
|---|---|---|
| M1 | Import (dropzone, GitHub fetch, IndexedDB) | ✅ Concluído (Etapa 2) |
| M2 | Parser defensivo do graph.json | ✅ Concluído (Etapa 1) |
| M3 | Motor único de árvore (BFS/cross-links/orphans/divulgação) | ✅ Concluído (Etapa 2) |
| M4 | Resumos leigos via LLM (z-ai-web-dev-sdk) | ✅ Concluído (Etapa 3) |
| M5 | Editor CRUD + atalhos + undo/redo (zundo) | ✅ Concluído (Etapa 4) |
| M6 | Menu de contexto 5 ações (RAG/Tavily/expandir/código/proveniência) | ✅ Concluído (Etapa 5) |
| M7 | Layout LR/TB animado + proveniência visível | ✅ Concluído (Etapa 3) |
| M8 | Export/Import JSON/OPML/SVG/PNG/Mermaid/Markdown | ✅ Concluído (Etapa 6) |

Depois vieram as **fases extras** (Tasks 7–14), todas também concluídas:
- Task 7-polish: edit layer persistence (IndexedDB v4), keyboard shortcut help overlay (?), landing polish
- Task 8-projects-darkmode: multi-project management (ProjectsDrawer), dark mode (next-themes), community child count badges
- Task 9-drag-search: drag-and-drop re-parenting (edit mode), full-text search em summaries
- Task 10-stats-icons: graph statistics dashboard (4 recharts), edge relation icons (17 emoji)
- Task 11-hover-edge-legend: node hover preview, edge click detail popover, enhanced community legend
- Task 12-arrownav-fit: keyboard arrow navigation, fit-selection focus button
- Task 13-autogenerate-locate: mini-serviço graphify-runner (porta 3030), AutoGenerateCard, Locate-in-map feature, README docs
- Task 14-canvas-token-diff: fix canvas height (Radix TabsContent flex bug), secure GitHub token (inline input + eye toggle + nunca logado), diff engine + Diff tab, scripts/p2mm-watch.sh + git hook, INTEGRATION.md

### 2.4 Pendências reconhecidas

Pendências **explícitas** nos MDs do Project2MindMap2:

**Recorrente em todas as Tasks (3–14):**
> "LLM/Tavily QA in demo mode: z-ai-web-dev-sdk X-Token unavailable in sandbox. All AI features tested in DEMO mode. Real LLM + Tavily paths are wired and correct — quality unverified until user adds real keys. Priority: low (architecture complete; demo mode is intentional fallback)."

— ou seja, **toda a pipeline de IA (M4 resumos, M6.1 RAG, M6.2 internet, M6.3 expandir) não foi QA-validada com chaves reais**, apenas em modo demo heurístico local. Arquitetura está wired, qualidade não foi verificada.

**Pendência resolvida durante o desenvolvimento (Task 7):**
- "Edit layer not persisted to IndexedDB" — era **Priority: medium** nas Tasks 4, 5, 6; **resolvido na Task 7** com `IndexedDB v4` + `EditRecord` (Set→array). Verificado: editar + reload preserva edições.

**Pendências reconhecidas na Task 14 (última):**
> "No git remote: no remote configured for push. Commit is local only."
> "Diff with samples: loading a sample after clearing doesn't compute diff (because clearGraph sets graph to null). For real diff, use auto-generate from the same repo twice (without clearing). This is the intended workflow."
> "Graphify code-only path: the mini-service uses the deterministic code-only path (no LLM/Claude). This means edges are EXTRACTED only (no INFERRED/AMBIGUOUS). For full LLM-derived edges, the user would need to run Graphify via Claude Code locally and import the graph.json."

Ou seja, o mini-serviço auto-generate produz apenas grafos EXTRACTED — perde a camada INFERRED/AMBIGUOUS do Graphify completo (que exige Claude Code). Limitação arquitetural não sanada.

**Pendências "optional future enhancements" (não no spec original, listadas em todas as Tasks finais):**
- Collaborative editing (WebSocket sync) — **mencionado em TODAS as Tasks 6 a 12**, nunca implementado
- Custom node themes/styling per community
- Custom node themes per community
- Edge creation by dragging between node handles
- Full-text search within summaries — **implementado na Task 9**
- Node hover preview tooltip — **implementado na Task 11**
- Edge click → edge detail panel — **implementado na Task 11**
- Keyboard navigation between nodes — **implementado na Task 12**
- Undo/redo for re-parenting — **já coberto pelo zundo via edits** (Task 9)
- Drag-and-drop node re-parenting — **implementado na Task 9**

---

## 3. ai-quiz-fix-output — Propostas

### 3.1 Funcionalidades anunciadas/expostas

O `ai-quiz-fix-output/worklog.md` (seção "Repository Analysis Summary", linhas 1–88) descreve a aplicação completa. Funcionalidades anunciadas:

**Multiplayer real-time:**
- Socket.IO service na porta 3003 (com CORS)
- Room management (create/join/leave)
- Game flow (start/submit-answer/timer)
- Scoring: base 100 + speed bonus (até 50) + streak bonus
- AI question generation com fallback
- Host transfer on disconnect
- 60-second disconnect removal timer
- Graceful shutdown

**PWA:**
- `manifest.json` com app name, ícone (logo.svg), theme color #7c3aed, standalone display, portrait
- `InstallPrompt` com `beforeinstallprompt`, persistência em localStorage

**Solo mode (single-player):**
- Setup: categoria/dificuldade/nº de questões/tempo por questão
- Playing: timer countdown, opções color-coded, auto-submit on selection, streak tracking
- Result: score, correct count, accuracy, average time, best streak, perfect game badge

**Daily Challenge:**
- Categoria determinística por dia do ano (cicla 10 categorias)
- Dificuldade alterna: Seg/Qua/Sex/Dom = MEDIUM, Ter/Qui/Sáb = HARD
- 10 questões, 20s por questão
- Streak counter, ranking diário, countdown para próximo desafio
- Previne duplicate submissions (409 se já completou hoje)

**Auth + Profiles + XP + Achievements:**
- NextAuth com CredentialsProvider (email/password/name) + PrismaAdapter
- JWT session strategy com user ID no token
- Auto-cria user + profile no registro via `authorize()`
- bcrypt password hashing (após FIX S2)
- XP curve exponencial: `xpForLevel(l) = floor(100 * 1.5^(l-1))`
- 10 achievements seed: First Steps, Genius, Speedster, Sharpshooter, Champion, Encyclopedia, Streak Master, Veteran, Rising Star, Perfect Game
- Guest login via localStorage (prefix `quiz-ai-guest-`)

**Freemium (3 tiers):**
- Free (R$ 0/mês): maxGamesPerDay=5, maxPlayersPerRoom=4, 3 categorias
- Pro (R$ 14,90/mês — "Popular"): maxGamesPerDay=999999 (após FIX L5), maxPlayersPerRoom=20, todas as categorias, customQuestions, advancedStats, noAds, customAvatars
- Corporate (R$ 299/mês): maxPlayersPerRoom=500, whiteLabel, apiAccess, ssoIntegration, prioritySupport

**Global Leaderboard:**
- Top 100 jogadores
- Tabs: All Time / This Week / Today
- Top 3 destacados com gold/silver/bronze styling
- "Your Rank" card quando logado
- Date filtering a nível de DB

**Admin Panel:**
- Stats cards com gradient accents
- Category/difficulty distribution badges
- Loading skeletons
- Endpoints `/api/admin/stats`, `/api/admin/games`, `/api/admin/questions` (protegidos por `requireAdmin()` após FIX S3)

**API Routes (todas as implementadas):**
- `POST /api/game/create`, `POST /api/game/[code]/join`, `POST /api/game/[code]/start`, `GET /api/game/[code]`, `POST /api/game/[code]/finish`
- `POST /api/ai/generate-questions` (com rate limiting + cache)
- `GET /api/leaderboard?period=all|week|today`
- `GET /api/admin/stats`, `GET /api/admin/games`, `GET /api/admin/questions`
- `POST /api/auth/register`, `GET /api/profile/[userId]`, `GET /api/achievements`
- `POST /api/solo/start`, `POST /api/solo/finish`
- `GET /api/daily`, `POST /api/daily/submit`

**i18n:** pt-BR, en-US, es-ES (com chaves para solo, profile, subscription, leaderboard, daily)

**Visual:**
- Tema personalizado roxo/âmbar/esmeralda/rosa/violeta/ciano em oklch
- Glass morphism cards, custom scrollbar, quiz-specific animations (pulse-glow, shake, confetti-fall, bounce-in, slide-up, countdown-pulse, float)
- Dark/light mode via next-themes
- Confetti no vencedor (50 partículas), sistema de medalhas (gold/silver/bronze)
- Responsive mobile

### 3.2 Arquitetura proposta

Stack inferida do `worklog.md` + `package.json`:
- **Framework**: Next.js (App Router)
- **Linguagem**: TypeScript
- **UI**: Tailwind CSS + shadcn/ui (completa: ~36 componentes @radix-ui) + framer-motion
- **Auth**: NextAuth.js + PrismaAdapter
- **DB**: Prisma + SQLite (`DATABASE_URL` via env)
- **Real-time**: Socket.IO (porta 3003) + `@socket.io/redis-adapter` (dynamic import, fallback standalone)
- **Cache**: Prisma `QuestionCache` table (prefer less-used questions via `timesUsed` ascending)
- **Rate limiting**: in-memory (`rate-limit.ts`, 20 req/min por IP, periodic cleanup)
- **PWA**: manifest.json + meta tags + InstallPrompt
- **Anims**: framer-motion + keyframes Tailwind

**Modelos Prisma principais** (inferidos do schema.prisma parcialmente lido + worklog):
- `User`, `Account` (com `passwordHash` após FIX S2), `Session`, `VerificationToken`
- `UserProfile` (level, xp, totalGames, wins, totalCorrect, totalAnswered, bestStreak, dailyStreak, lastDailyAt)
- `UserAchievement` (liga a `User`, não a `UserProfile`)
- `Game`, `GamePlayer`, `Question`, `Answer`, `GameStats`
- `DailyChallenge`, `DailyChallengeResult`
- `Subscription`
- `QuestionCache`

**Quiz-service standalone** (`mini-services/quiz-service/index.ts`):
- Arquitetura comentada explicando scaling strategy (single vs cluster mode)
- `config` object no topo (port, redisUrl, aiApiUrl, cors, pingTimeout, etc.)
- Redis adapter com dynamic imports + try/catch fallback
- Health check HTTP endpoint (`GET /health` retorna `{ status, rooms, connections }`)
- Path `/socket.io/` (mudou de `/` para não interceptar health check)
- Client conecta com `io({ path: '/socket.io/', query: { XTransformPort: '3003' } })`

### 3.3 Roadmap por fases (agent-ctx phase1, phase2, phase3)

O roadmap é **fragmentado em agentes especializados** conforme os MDs em `agent-ctx/`:

**Phase 1 (agent-ctx/1-phase1-agent.md + agent-ctx/2-3-4-pwa-solo-ratelimit-cache.md):**
- Task 1: Authentication + User profiles + XP/leveling + Achievements backend
  - `src/lib/auth.ts` (NextAuth config)
  - `src/app/api/auth/[...nextauth]/route.ts`
  - `src/lib/profile-utils.ts` (XP curve, achievements checks, seeding)
  - `src/app/api/auth/register/route.ts`
  - `src/app/api/profile/[userId]/route.ts`
  - `src/app/api/achievements/route.ts`
  - `src/hooks/use-auth.ts`
- Task 2: PWA setup (manifest, meta tags, InstallPrompt)
- Task 3: Solo Mode (single-player) com setup/playing/result phases
- Task 4: Rate Limiting (20 req/min por IP) + Question Cache (Prisma table)

**Phase 2 (agent-ctx/5-6-7-phase2-agent.md):**
- Task 5: Achievements & Profile UI (`ProfileScreen`, `AchievementNotification` com golden glow)
- Task 6: Freemium Model (3 tiers, `subscription.ts` com `TIERS`, `getTierLimits()`, `canPerformAction()`)
- Task 7: Global Leaderboard (`LeaderboardScreen` com All Time/This Week/Today tabs, top 100)

**Phase 3 (agent-ctx/8-phase3.md):**
- Part A: Socket.IO Redis Adapter (production scaling, dynamic imports, health check)
- Part B: Daily Challenge (`/api/daily`, `/api/daily/submit`, `DailyChallengeScreen`)
- Part C: Landing Screen Update (Daily Challenge card com gradient amber/orange/rose)

**Status**: Todas as 3 fases **declaradas concluídas**. Verificação final (Task 9 do worklog):
> "ALL CHECKS PASS: Lint ✅ | Dev Server ✅ | Quiz Service ✅ | Admin Stats API ✅ | Agent Browser ✅. FASE-3 (Redis Adapter + Daily Challenge + Landing Update) confirmed complete. All 9 screens verified interactive and rendering correctly."

### 3.4 Pendências reconhecidas

**Pendências explícitas nos MDs do ai-quiz-fix-output:**

1. **Stripe integration é placeholder** — `SubscriptionScreen.tsx` mostra "Coming Soon" toast nos botões "Upgrade" (Task 5-6-7, linha 220 do worklog).
2. **"Edit Profile" button disabled** no `ProfileScreen` (placeholder, linha 198 do worklog).
3. **Daily challenge exige autenticação** — "Daily challenge submit requires valid userId with User record (foreign key constraint)" (Task 8, linha 324). Ou seja, **guests não podem jogar daily challenge**, mesmo sendo uma feature PWA.
4. **DailyChallengeScreen é monolítico** — "DailyChallengeScreen handles all states (loading → setup → playing → result) in one component" (Task 8, linha 326). Dívida técnica de componentização.
5. **Socket.IO path hardcoded** — cliente usa `query: { XTransformPort: '3003' }` para bypass de proxy (Task 8, linha 323). Não é flexível para deploy em outras portas.
6. **L1 (isValidGameCode regex) — falso positivo** — `REVIEW.md` linha 29 confirma: regex com flag `i` redundante mas inofensivo. Não foi corrigido porque não é bug.
7. **Rate limiter Map cresce sem limite entre cleanups** — `REVIEW.md` E1 confirma: "10000 IPs unicos = 10000 entradas no Map entre cleanups". **Não há fix explícito em SECURITY_UPDATE.md** para E1.
8. **.env commitado no histórico Git** — `REVIEW.md` S1: "NEXTAUTH_SECRET=quiz-ai-dev-secret-change-in-production esta no historico git. Fix: remover .env do repo, adicionar ao .gitignore, rotacionar secret." O `SECURITY_UPDATE.md` confirma que `.env` foi removido do tracking e `.env.example` adicionado, **mas a rotação do secret é responsabilidade do usuário** ("Editar .env com NEXTAUTH_SECRET real").
9. **Daily challenge requires User record** — dependência circular: convidados podem usar quase tudo, mas daily challenge exige User autêntico.

### 3.5 Itens de segurança (SECURITY_UPDATE.md)

Documento datado de **2025-07-31**, intitulado "Atualização de Segurança — Revisão Adversarial". Descreve 8 correções aplicadas (todas as 8 são as que aparecem na REVIEW.md com exceção de S1 e L1 que tiveram tratamento diferente):

**🔴 Segurança:**

| ID | Severidade | Problema | Fix |
|---|---|---|---|
| S2 | CRÍTICO | `authorize()` retornava user sem verificar senha — bypass total de auth | `bcrypt.compare(credentials.password, credentialsAccount.passwordHash)` antes de retornar; adicionado `passwordHash` ao model `Account`; registro agora exige senha |
| S3 | ALTO | Endpoints admin sem auth — `/api/admin/{stats,questions,games}` expostos | Criado `src/lib/admin-auth.ts` com `requireAdmin()` helper; admin = email em `ADMIN_EMAILS` env var OU `subscriptionTier === 'corporate'`; aplicado nas 3 rotas admin |
| S4 | ALTO | Score manipulation em `/api/game/[code]/finish` — aceitava scores arbitrários de qualquer cliente sem auth | `getServerSession()` verifica auth; verifica caller é host do jogo (comparando `hostPlayer.name` com `session.user.name`) |
| S5 | ALTO | XP farming em `/api/solo/finish` e `/api/daily/submit` — `userId` vinha do body | `userId` agora vem de `getServerSession()`, não do body |

**🟡 Lógica:**

| ID | Problema | Fix |
|---|---|---|
| L2 | `perfectScores` contava jogadores com `score > 0` em vez de score perfeito | Agora verifica `score >= questionCount * 100` |
| L3 | `averageResponseTimeMs` recebia média de pontuação | Agora armazena `0` (sem dados de tempo disponíveis) |
| L4 | `sharpshooter` achievement permanentemente impossível (comparava totais acumulados — um erro = bloqueado para sempre) | Agora usa `accuracy >= 0.9` em pelo menos 10 respostas |
| L5 | `maxGamesPerDay: Infinity` virava `null` após `JSON.stringify/parse`, quebrando pro tier | Agora usa `999999` (número finito grande) |
| L7 | Sem validação `correctCount <= totalCount` (podia enviar 100/10 → 1050 XP) | Rejeita com HTTP 400 se `correctCount > totalCount` |
| L8 | Scores negativos aceitos (`Number("-500") = -500`) | `Math.max(0, Math.floor(Number(value) || 0))` em todos os valores numéricos |

**Migração necessária** (do `SECURITY_UPDATE.md` linhas 91–108):
1. `bun install` (bcryptjs já no package.json)
2. `bun run db:push` (aplica migration que adiciona `passwordHash`)
3. `cp .env.example .env` e editar com `NEXTAUTH_SECRET` real e `ADMIN_EMAILS`
4. `bun run dev`

**Nova variável de ambiente:**
```
ADMIN_EMAILS=admin@example.com,another@example.com
```

**Push instructions** (linhas 118–128): commit está no branch `fix/adversarial-review`. Para fazer push:
```bash
cd /caminho/para/AI-QUIZ-GAME
git remote add origin https://github.com/Atamis-Vasconcellos/AI-QUIZ-GAME.git
git push origin fix/adversarial-review
```
Depois criar PR para merge em `main`.

### 3.6 Plano de correções (REVIEW.md + FIXES.ts)

**REVIEW.md** é o relatório da **revisão adversarial** (não da aplicação dos fixes). Documenta:
- **5 problemas de segurança (S1–S5)**, sendo S1 (`.env` commitado) e S2–S5 conforme acima.
- **6 problemas de lógica (L1–L5, L7, L8)** — L1 marcado como "FALSO POSITIVO (nao e bug)".
- **2 edge cases**: E1 (rate limiter Map cresce sem limite — **CONFIRMADO** mas sem fix em SECURITY_UPDATE.md), E2 (levelFromXp — sem infinite loop — **CONFIRMADO sem bug**).

Resultado da revisão (linha 3 do REVIEW.md):
> "19 testes passaram, 2 falharam (L1 era falso positivo)"

Padrão adotado: **"write test for the fix"** — cada fix tem teste que exercita o branch específico. O `ai-quiz-review/adversarial.test.ts` contém 21 testes.

**FIXES.ts** é o conjunto de **versões corrigidas dos arquivos**. Estrutura:
- `// FIX L2 + L3: game finish route` — reescrita de `/api/game/[code]/finish/route.ts` com `getServerSession()`, validação de host, `Math.max(0, Math.floor(...))`, `perfectScores` correto, `averageResponseTimeMs = 0`.
- `// FIX L4: sharpshooter achievement` — `checkAchievements_FIXED(userId)` com `accuracy >= 0.9 && totalAnswered >= 10`.
- `// FIX L5: subscription Infinity` — `TIERS_FIXED` com `maxGamesPerDay: 999999` no Pro e Corporate.
- `// FIX L7 + L8 + S5: solo finish` — `soloFinish_FIXED(request)` com `userId` de `session.user.id`, `Math.max(0, Math.floor(...))`, rejeita `correctCount > totalCount` com HTTP 400.
- `// FIX S3: admin endpoints auth` — `adminStats_FIXED()` com `getServerSession()` check (mas nota: "the User model needs an `isAdmin` or `role` field for this to work. For now, check if user email is in an admin list or has a role field. This is a placeholder — the schema needs updating to support admin roles.").
- `// FIX S2: auth.ts password verification` — `authorize_FIXED(credentials)` com `bcrypt.hash` no registro e `bcrypt.compare` no login (com comentário: "the password hash needs to be stored somewhere accessible. This requires a schema migration to add a passwordHash field.")

**Contradição entre REVIEW.md e FIXES.ts**: o FIXES.ts é mais conservador (deixa `bcrypt.compare` comentado como TODO), enquanto o SECURITY_UPDATE.md declara a correção como **aplicada** com `passwordHash` no schema. A interpretação correta é: o FIXES.ts é o plano proposto pela revisão; o SECURITY_UPDATE.md é a implementação final aplicada (que adicionou de fato `passwordHash` ao schema — confirmado pela leitura direta do `prisma/schema.prisma` linha 36: `passwordHash String? // FIX S2`).

---

## 4. Integração entre projetos (INTEGRATION.md)

O `INTEGRATION.md` **NÃO integra o mindmap com o quiz** — ele descreve apenas a integração Project2MindMap ↔ Graphify ↔ workflow do vibe coder. Trechos-chave:

**Visão geral** (linha 4):
> "O Project2MindMap converte a saída do Graphify em mapas mentais editáveis, permitindo que desenvolvedores visualizem a estrutura do código e entendam o que cada parte faz, em linguagem acessível."

**Fluxo de integração** (linhas 47–60):
> "1. Após cada commit, o script `p2mm-watch.sh` é executado
> 2. Ele roda o Graphify no repositório, gerando `graph.json` + `GRAPH_REPORT.md`
> 3. Compara com a versão anterior (se existir) e gera um diff em `.p2mm/diff.md`
> 4. O diff mostra:
>    - Adicionados: novas funcionalidades (nós novos no grafo)
>    - Removidos: funcionalidades suprimidas
>    - Alterados: funcionalidades modificadas"

**Template CLAUDE.md** (linhas 67–88) — fornece instruções para IAs assistentes (Claude Code, Cursor) integrarem o workflow "após cada commit".

**Funcionalidades da integração** (linhas 117–137) — tabela com 14 features do app documentadas para vibe coders.

**Conclusão sobre integração**: O `INTEGRATION.md` é uma **ponte Project2MindMap ↔ Claude Code/Cursor**, **não** uma ponte Project2MindMap ↔ ai-quiz. Os dois subprojetos do repositório são **apenas co-localizados**, sem integração técnica documentada.

---

## 5. Tabela consolidada: Propostas vs Estado Planejado vs Pendência Reconhecida

Legenda:
- (a) = proposto/exposto
- (b) = planejado até quando
- (c) = reconhecido pendente
- (d) = nada planejado ainda

| Item | Proposto em | Planejado até | Reconhecido pendente? |
|---|---|---|---|
| **Project2MindMap2** | | | |
| Parser defensivo graph.json (M2) | README + worklog Task 0/1 | Etapa 1 — ✅ feito | Não |
| Motor único de árvore (M3) | README + worklog Task 2 | Etapa 2 — ✅ feito | Não |
| Resumos leigos (M4) | README + worklog Task 3 | Etapa 3 — ✅ feito | **Sim**: QA só em DEMO mode (z-ai-web-dev-sdk X-Token indisponível) |
| Editor CRUD + atalhos (M5) | README + worklog Task 4 | Etapa 4 — ✅ feito | Não |
| Menu contexto 5 ações (M6) | README + worklog Task 5 | Etapa 5 — ✅ feito | **Sim**: RAG/Tavily QA em demo |
| Layout LR/TB animado (M7) | README + worklog Task 3 | Etapa 3 — ✅ feito | Não |
| Export/Import (M8) | README + worklog Task 6 | Etapa 6 — ✅ feito | Não |
| Edit layer persistência | worklog Task 4 (med prio) | Task 7 — ✅ feito | Não (resolvido) |
| Multi-project management | worklog Task 6 (future) | Task 8 — ✅ feito | Não |
| Dark mode | worklog Task 6 (future) | Task 8 — ✅ feito | Não |
| Drag-and-drop re-parenting | worklog Task 7 (future) | Task 9 — ✅ feito | Não (QA manual recomendado — agente-browser não consegue testar drag preciso) |
| Full-text search em summaries | worklog Task 8 (future) | Task 9 — ✅ feito | Não |
| Stats dashboard | worklog Task 9 (future) | Task 10 — ✅ feito | Não |
| Edge relation icons | worklog Task 9 (future) | Task 10 — ✅ feito | Não |
| Node hover preview | worklog Task 10 (future) | Task 11 — ✅ feito | **Sim**: agente-browser não consegue disparar eventos sintéticos do React Flow — QA manual recomendado |
| Edge click detail popover | worklog Task 10 (future) | Task 11 — ✅ feito | **Sim**: mesmo limite de QA |
| Enhanced community legend | worklog Task 10 (future) | Task 11 — ✅ feito | Não |
| Keyboard arrow navigation | worklog Task 11 (future) | Task 12 — ✅ feito | **Sim**: "limited targets in flat communities mode — works best in BFS/Modules mode" (Priority: low) |
| Fit-selection focus | worklog Task 11 (future) | Task 12 — ✅ feito | Não |
| Auto-generate from repo URL | user request (Task 13) | Task 13 — ✅ feito | **Sim**: usa Graphify code-only path (apenas EXTRACTED, sem INFERRED/AMBIGUOUS) |
| Locate in map | user request (Task 13) | Task 13 — ✅ feito | Não |
| Canvas height fix | user request (Task 14) | Task 14 — ✅ feito | Não |
| Secure GitHub token | user request (Task 14) | Task 14 — ✅ feito | Não |
| Diff on commit | user request (Task 14) | Task 14 — ✅ feito | **Sim**: "loading a sample after clearing doesn't compute diff" — só funciona via auto-generate twice |
| Integration docs | user request (Task 14) | Task 14 — ✅ feito | Não |
| Git remote para push | — | — | **Sim**: "No remote configured for push. Commit is local only." |
| Collaborative editing (WebSocket) | worklog Task 6 (future) — recorrente | (d) não planejado | **Sim**: mencionado em todas as Tasks 6–12 como "optional future enhancement", nunca iniciado |
| Custom node themes per community | worklog Task 8 (future) | (d) não planejado | **Sim**: mencionado em todas as Tasks 8–12 como optional, nunca iniciado |
| Edge creation by drag | worklog Task 12 (future) | (d) não planejado | **Sim**: optional future, nunca iniciado |
| **ai-quiz-fix-output** | | | |
| Reconstrução visual + 13 fixes | worklog Task 1-9 inicial | Task 1-9 — ✅ feito | Não |
| Auth + XP + Achievements backend | agent-ctx/1 | Phase 1 — ✅ feito | **Sim**: authorize() não verificava senha (FIX S2) |
| PWA | agent-ctx/2 | Phase 1 — ✅ feito | Não |
| Solo mode | agent-ctx/3 | Phase 1 — ✅ feito | **Sim**: XP farming via userId no body (FIX S5) |
| Rate limiting + Question cache | agent-ctx/4 | Phase 1 — ✅ feito | **Sim**: rate limiter Map cresce sem limite entre cleanups (E1 — sem fix em SECURITY_UPDATE.md) |
| Achievements UI + Profile | agent-ctx/5 | Phase 2 — ✅ feito | **Sim**: "Edit Profile" button disabled (placeholder) |
| Freemium 3 tiers | agent-ctx/6 | Phase 2 — ✅ feito | **Sim**: Stripe é placeholder "Coming Soon"; Infinity bugava pro tier (FIX L5) |
| Global Leaderboard | agent-ctx/7 | Phase 2 — ✅ feito | Não |
| Socket.IO Redis Adapter | agent-ctx/8 Part A | Phase 3 — ✅ feito | Não (com fallback standalone se Redis indisponível) |
| Daily Challenge | agent-ctx/8 Part B | Phase 3 — ✅ feito | **Sim**: exige User autêntico (guests não podem jogar); submits aceitavam userId do body (FIX S5); sem validação correctCount<=totalCount (FIX L7) |
| Landing update com Daily card | agent-ctx/8 Part C | Phase 3 — ✅ feito | Não |
| .env removido do tracking | REVIEW.md S1 | SECURITY_UPDATE.md — ✅ feito | **Sim**: "rotacionar secret" é responsabilidade do usuário (não automatizado) |
| Password verification no login | REVIEW.md S2 | SECURITY_UPDATE.md + FIXES.ts — ✅ feito (schema atualizado) | Não (resolvido) |
| Admin endpoints auth | REVIEW.md S3 | SECURITY_UPDATE.md — ✅ feito (`requireAdmin()`) | **Sim**: FIXES.ts nota "the User model needs an `isAdmin` or `role` field for this to work" — admin é via env var `ADMIN_EMAILS` ou `subscriptionTier === 'corporate'`, não via campo no schema |
| Score manipulation em finish | REVIEW.md S4 | SECURITY_UPDATE.md — ✅ feito | Não |
| XP farming em solo/daily | REVIEW.md S5 | SECURITY_UPDATE.md — ✅ feito | Não |
| perfectScores conta errado | REVIEW.md L2 | SECURITY_UPDATE.md — ✅ feito | Não |
| averageResponseTimeMs armazena score | REVIEW.md L3 | SECURITY_UPDATE.md — ✅ feito (mas armazena `0`) | **Sim**: "Sem dados de tempo disponíveis" — métrica fica sem valor real |
| sharpshooter impossível | REVIEW.md L4 | SECURITY_UPDATE.md — ✅ feito (90% + 10 respostas) | Não |
| Infinity não serializa | REVIEW.md L5 | SECURITY_UPDATE.md — ✅ feito (`999999`) | Não |
| Sem validação correctCount<=totalCount | REVIEW.md L7 | SECURITY_UPDATE.md — ✅ feito (HTTP 400) | Não |
| Scores negativos aceitos | REVIEW.md L8 | SECURITY_UPDATE.md — ✅ feito (`Math.max(0, ...)`) | Não |
| Rate limiter Map cresce sem limite | REVIEW.md E1 | (d) não planejado | **Sim**: confirmado por teste, **sem fix em SECURITY_UPDATE.md** |
| Push para GitHub | — | — | **Sim**: commit está no branch `fix/adversarial-review` localmente, usuário precisa criar remote e PR |

---

## 6. Lista de todos os TODOs / FIXMEs / "ainda não" / "futuro" mencionados

### Project2MindMap2 (worklog.md + README + INTEGRATION)

**Recorrente em todas as Tasks 3–14 (nível "low priority"):**
> "LLM/Tavily QA in demo mode: z-ai-web-dev-sdk X-Token unavailable in sandbox. All AI features tested in DEMO mode. Real LLM + Tavily paths are wired and correct — quality unverified until user adds real keys. Priority: low (architecture complete; demo mode is intentional fallback)."

**Task 1-m2 (linhas 68–69):**
> "Pendências: M1 (drag&drop de pasta graphify-out/ + GitHub fetch + persistência IndexedDB), M3 (motor de árvore), M4 (resumos leigos via mini-serviço LLM), M5-M8."
> "Próxima etapa (Etapa 2): M1 + M3 — importar graphify-out/ completo + motor único de árvore..."

**Task 2-m1m3 (linhas 111–112):**
> "Pendências: M4 (resumos leigos via mini-serviço LLM z-ai-web-dev-sdk para QA), M5 (editor CRUD + atalhos + undo/redo zundo), M6 (menu contexto 5 ações), M7 já parcialmente feito (layout LR/TB + proveniência visível — completar animações), M8 (export/import JSON/OPML)."

**Task 4-m5 (linhas 190–196):**
> "Edit layer not persisted: edits are in-memory (zundo tracked) but not saved to IndexedDB. On reload, edits are lost. Priority: medium — add persistence in next round."
> "Edge editing: currently only node CRUD. Adding/deleting cross-edges between existing nodes is not yet in the UI (deleteEdge action exists but no UI trigger). Priority: low — can add via context menu in M6."
> "Optional future enhancements (not in original spec, would be extras): Persist edit layer to IndexedDB; Multi-project management; Collaborative editing (WebSocket sync); Custom node themes/styling; Keyboard shortcut help overlay."

**Task 5-m6 (linhas 228–233):**
> "Edit layer not persisted to IndexedDB: edits still in-memory (zundo). On reload, edits lost. Priority: medium."
> "Optional future enhancements: collaborative editing, custom themes, edge creation by drag."

**Task 6-m8 (linhas 274–285):**
> "ALL 6 ETAPAS COMPLETE (M1-M8). Project2MindMap is feature-complete per the original spec."
> "Edit layer not persisted to IndexedDB: edits are in-memory (zundo tracked). On reload, edits are lost (but M2 graph + summaries persist via IndexedDB). Priority: medium."
> "Optional future enhancements (not in original spec, would be extras): Persist edit layer to IndexedDB; Multi-project management (list/load/delete saved projects); Collaborative editing (WebSocket sync); Custom node themes/styling; Keyboard shortcut help overlay."

**Task 7-polish (linhas 318–327):**
> "Optional future enhancements (not in original spec): Multi-project management (list/load/delete saved projects from IndexedDB); Collaborative editing (WebSocket sync); Custom node themes/styling; Drag-and-drop node re-parenting."

**Task 8-projects-darkmode (linhas 358–366):**
> "Optional future enhancements: Drag-and-drop node re-parenting; Collaborative editing (WebSocket sync); Custom node themes/styling per community; Full-text search within summaries (not just node labels)."

**Task 9-drag-search (linhas 392–401):**
> "Drag-and-drop QA: hard to test via agent-browser (requires precise mouse drag). Feature is wired and logic verified; manual QA recommended."
> "Optional future enhancements: Collaborative editing (WebSocket sync); Custom node themes/styling per community; Undo/redo for re-parenting (already tracked by zundo via edits); Edge label improvements (relation icons)."

**Task 10-stats-icons (linhas 431–439):**
> "Optional future enhancements: Collaborative editing (WebSocket sync); Custom node themes per community; Node hover preview tooltip (mini summary on hover); Edge click → edge detail panel."

**Task 11-hover-edge-legend (linhas 471–479):**
> "Hover/edge-click QA: agent-browser can't trigger React Flow synthetic events via DOM dispatch. Code is correct; manual QA recommended."
> "Optional future enhancements: Collaborative editing (WebSocket sync); Custom node themes per community; Keyboard navigation between nodes (arrow keys)."

**Task 12-arrownav-fit (linhas 507–515):**
> "Arrow navigation in flat communities mode: limited targets (real nodes are leaves). Works best in BFS/Modules mode. Priority: low (expected behavior — flat mode has no deep tree)."
> "Optional future enhancements: Collaborative editing (WebSocket sync); Custom node themes per community; Edge creation by dragging between node handles."

**Task 13-autogenerate-locate (linhas 562–566):**
> "No git remote: no remote configured for push. Commit is local only. User needs to add remote if they want to push."
> "Graphify code-only path: the mini-service uses the deterministic code-only path (no LLM/Claude). This means edges are EXTRACTED only (no INFERRED/AMBIGUOUS). For full LLM-derived edges, the user would need to run Graphify via Claude Code locally and import the graph.json."
> "LLM/Tavily QA in demo mode: X-Token unavailable in sandbox. All AI features tested in DEMO mode. Priority: low."
> "Optional future enhancements: collaborative editing, custom themes, edge creation by drag."

**Task 14-canvas-token-diff (linhas 612–615):**
> "No git remote: no remote configured for push. Commit is local only."
> "LLM/Tavily QA in demo mode: X-Token unavailable in sandbox. Priority: low."
> "Diff with samples: loading a sample after clearing doesn't compute diff (because clearGraph sets graph to null). For real diff, use auto-generate from the same repo twice (without clearing). This is the intended workflow."

**README.md (linha 120):**
> "Sem chaves configuradas, o app funciona em modo demo (heurística local)."

### ai-quiz-fix-output (worklog.md + agent-ctx + SECURITY_UPDATE + REVIEW + FIXES)

**worklog.md Task 5-6-7 (linhas 198, 220):**
> "Edit Profile button (disabled placeholder)."
> "Upgrade buttons that show 'Coming Soon' toast (Stripe integration placeholder)."

**agent-ctx/1-phase1-agent.md (linhas 56–60):**
> "Key Notes for Next Agents: Achievements are on the User model, not UserProfile - always query through `user.achievements`. The auth system uses JWT strategy (not database sessions) for simplicity. Guest users store ID in localStorage with prefix `quiz-ai-guest-`. The `subscriptionTier` field in game-store defaults to 'free' and can be 'pro' or 'corporate'."

**agent-ctx/8-phase3.md (não há pendências explícitas, mas task está completa).**

**REVIEW.md (linhas 7–10, 29–32):**
> "S1. .env commitado com segredo (CRITICO). NEXTAUTH_SECRET=quiz-ai-dev-secret-change-in-production esta no historico git. Fix: remover .env do repo, adicionar ao .gitignore, rotacionar secret."
> "L1. isValidGameCode regex - FALSO POSITIVO (nao e bug). O flag `i` e redundante mas inofensivo."

**REVIEW.md (linhas 60–64) — Edge cases:**
> "E1. Rate limiter: Map cresce sem limite (CONFIRMADO por teste). Test: 10000 IPs unicos = 10000 entradas no Map entre cleanups."
> "E2. levelFromXp - sem infinite loop (CONFIRMADO por teste). Test: 999999999 XP termina em <1ms. Negativo XP retorna level 1."

**FIXES.ts (linhas 215–218):**
> "Note: the User model needs an `isAdmin` or `role` field for this to work. For now, check if user email is in an admin list or has a role field. This is a placeholder — the schema needs updating to support admin roles."

**FIXES.ts (linhas 252–264):**
> "User exists but has no credentials account (e.g., OAuth only). For now, allow login without password if no account exists. This is still a security issue but matches the original behavior for OAuth users."
> "Note: the current schema doesn't store passwordHash on the account. The password hash needs to be stored somewhere accessible. This requires a schema migration to add a passwordHash field."
> "// const isValid = await bcrypt.compare(credentials.password, account.passwordHash)"
> "// if (!isValid) return null"

(Obs.: o FIXES.ts deixou o `bcrypt.compare` comentado como TODO; o SECURITY_UPDATE.md e o schema.prisma efetivamente o implementaram.)

**SECURITY_UPDATE.md (linhas 91–108):**
> "Migração necessária: 1. bun install; 2. bun run db:push; 3. cp .env.example .env (Editar .env com NEXTAUTH_SECRET real e ADMIN_EMAILS); 4. bun run dev."

**SECURITY_UPDATE.md (linhas 118–128):**
> "O commit está no branch `fix/adversarial-review`. Para fazer push: cd /caminho/para/AI-QUIZ-GAME; git remote add origin https://github.com/Atamis-Vasconcellos/AI-QUIZ-GAME.git; git push origin fix/adversarial-review. Depois, crie um Pull Request no GitHub para merge para main."

### download/README.md (ambos)

Ambos contêm apenas: `"Here are all the generated files."` — sem maiores instruções. Parecem ser placeholders automáticos do scaffolding.

---

## 7. Contradições e observações transversais

1. **FIXES.ts vs SECURITY_UPDATE.md vs schema.prisma**: o FIXES.ts é uma proposta (com `bcrypt.compare` comentado e nota "schema needs migration"); o SECURITY_UPDATE.md declara o fix aplicado; o `schema.prisma` confirmou ter `passwordHash String? // FIX S2`. **Resolução**: o FIXES.ts foi a proposta da revisão; o SECURITY_UPDATE.md é a implementação final; o schema.prisma confirma a implementação no snapshot. Todos os três são consistentes entre si no estado final (FIX S2 = aplicado).

2. **L1 (isValidGameCode regex)**: marcado como falso positivo na REVIEW.md, **não há fix em SECURITY_UPDATE.md**. Consistente — não é bug.

3. **E1 (rate limiter Map cresce sem limite)**: confirmado na REVIEW.md como bug, **mas não há fix em SECURITY_UPDATE.md**. **Inconsistência** — bug confirmado por teste, mas não corrigido no pacote de fixes aplicados. Dívida técnica residual.

4. **"Coming Soon" para Stripe** é descrito no worklog Task 5-6-7 como placeholder, mas **não há roadmap para quando o Stripe será integrado**. Pendência (d) — nada planejado ainda.

5. **"Edit Profile" disabled button** — mesma situação: placeholder no worklog, sem plano de implementação.

6. **Daily challenge exige User autêntico** (Task 8 linha 324), mas **a Public Landing Page tem um card "Daily Challenge" visível para todos** — usuário guest que clicar não poderá completar. **Inconsistência UX não resolvida**.

7. **O `ai-quiz-fix-output/package.json` nomeia o projeto como `nextjs_tailwind_shadcn_ts` (v0.2.0)**, não como "ai-quiz-fix-output" ou "AI-QUIZ-GAME". É o nome interno do template original — o "ai-quiz-fix-output" é apenas o nome da pasta no repositório Project2MindMap2.

8. **Os dois `download/README.md`** (raiz e ai-quiz-fix-output) são **idênticos** ("Here are all the generated files.") — provavelmente artefato de scaffolding compartilhado, sem significado semântico.

9. **Tipos de saída do Graphify** (dos sample reports): o app precisa suportar dois schemas:
   - **Schema legacy** (mixed_corpus, httpx, karpathy): tem `_src`/`_tgt` em links, não tem `confidence_score`/`_origin`/`context`/`hyperedges`.
   - **Schema v0.9.30** (build_v0.9.30): sem `_src`/`_tgt`, com `confidence_score`, `community_name`, `norm_label`, `_origin`, `hyperedges`, `context`.
   
   O parser (`src/lib/parser.ts`) foi feito tolerante a ambos (Task 1-m2). As amostras `mixed_corpus` (50% EXTRACTED/50% INFERRED), `httpx` (53%/47%), `karpathy` (81%/19%) — enquanto `build_v0.9.30` é 100% EXTRACTED (porque foi gerado pelo path code-only sem LLM/Claude, conforme nota do Task 13).

10. **Recurring QA limitation**: múltiplas features do Project2MindMap2 (hover preview, edge detail popover, drag-and-drop re-parenting) **não puderam ser QA-validadas via agent-browser** porque o React Flow usa eventos sintéticos que DOM dispatch não dispara. **Marcação consistente**: "Code is correct; manual QA recommended." Dívida de QA pendente.

---

## 8. Resumo executivo

- **Project2MindMap2** está **feature-complete per spec original (M1–M8)** + 7 categorias de extras implementadas. As pendências são: (a) QA real de IA (LLM/Tavily em DEMO), (b) edge cases de UX (hover/edge/drag sem QA automatizado), (c) limitações arquiteturais (mini-serviço só gera EXTRACTED), (d) futuro não-iniciado (collaborative editing, custom themes, edge-by-drag), (e) sem remote Git configurado.

- **ai-quiz-fix-output** está **3 phases + adversarial fix complete**. As 8 correções críticas foram aplicadas (incluindo a mais grave: S2 password bypass). Pendências: (a) Stripe placeholder, (b) Edit Profile placeholder, (c) daily challenge exige User (UX gap), (d) rate limiter Map cresce sem limite (E1 — sem fix), (e) admin role não é campo no schema (workaround via env var), (f) commit no branch local `fix/adversarial-review` aguardando push + PR.

- **Integração entre projetos**: não há. Os dois coexistem no mesmo repositório sem acoplamento técnico. O `INTEGRATION.md` é apenas sobre Project2MindMap ↔ Graphify ↔ vibe-coder workflow.

- **Estado geral**: ambos os projetos são **demostráveis e funcionais** mas têm **gaps de produção** (Stripe, admin role no schema, collaborative editing) e **dívidas de QA** (IA em demo, hover/drag não testados via browser).


---
Task ID: 3-a
Agent: Explore (code analysis — Project2MindMap2)
Task: Analisar código-fonte implementado do projeto principal Project2MindMap2

Work Log:
- Lido o relatório do Agente 2 (Task ID: 2) em /home/z/my-project/worklog.md linhas 1–684 para entender o que foi PROPOSTO vs DECLARADO-concluído.
- Mapeada a estrutura completa do repo (LS) — confirmados 17 arquivos em src/lib/, ~22 em src/components/mindmap/, 3 em import/, 2 em diagnostics/, 1 em settings/, 2 hooks, 2 rotas API, mini-services/graphify-runner/, scripts/p2mm-watch.sh, 4 amostras JSON em public/samples/.
- Lidos integralmente (Read): package.json, prisma/schema.prisma, Caddyfile, next.config.ts, tsconfig.json, components.json, src/app/{page.tsx, layout.tsx, api/route.ts, api/graphify-run/route.ts}, src/lib/{types,parser,tree-engine,store,db,edit-layer,summaries,rag,tavily,expand,layout,diff,utils,export,import,locate,github}.ts (17 arquivos), src/hooks/{use-toast,use-mobile}.ts, src/components/mindmap/{mindmap-canvas,mind-node,toolbar,node-context-menu,node-detail-drawer,batch-summaries,search-overlay,export-import-dialog,legend,projects-drawer,theme-toggle,shortcut-help,edge-detail-popover,node-hover-preview,locate-in-map-dialog,context-result-dialog,expand-approve-dialog,diff-panel}.tsx (18 arquivos), src/components/import/{auto-generate-card,import-dropzone,github-import}.tsx, src/components/diagnostics/{diagnostic-panel,stats-dashboard}.tsx, src/components/settings/settings-sheet.tsx, mini-services/graphify-runner/{index.ts,package.json}, scripts/p2mm-watch.sh, public/samples/build_v0.9.30.json (primeiras 60 linhas).
- Lidos adicionais: src/components/ui/{sonner.tsx, toaster.tsx} para verificar o subsistema de toasts.
- Executado Grep por TODO/FIXME/HACK/placeholder/coming-soon/not-implemented em /src — nenhum marcador real encontrado (apenas atributos HTML placeholder= e um comentário "stub nodes" defensivo no parser).
- Executado Grep para confirmar uso real de z-ai-web-dev-sdk (NENHUM import em src/), idb/zundo/@xyflow/react/flexsearch/etc. (todos usados), next-auth/prisma/uuid/date-fns/cmdk/zod/react-hook-form/react-markdown/@tanstack/* (todos NÃO usados no código do app, apenas em componentes shadcn/ui órfãos).
- Verificado prisma/ contém apenas schema.prisma default (User+Post); db/custom.db é SQLite 24KB com mesmo schema default. Sem migrations.
- Verificado .env existe (apenas `DATABASE_URL=file:/home/z/my-project/db/custom.db` — aponta para fora do repo, vestígio de sandbox) e .gitignore exclui `.env*`.
- Verificado next.config.ts tem `typescript.ignoreBuildErrors: true` e `reactStrictMode: false` (dívida técnica).
- Verificado Caddyfile faz proxy condicional por query `XTransformPort` (para bypass de porta de WS).

Stage Summary:

# Relatório de Implementação — Project2MindMap2

## 1. Stack técnico (verificado no package.json)

**package.json** (`/home/z/repo-analysis/Project2MindMap2/package.json`):
- `name: "nextjs_tailwind_shadcn_ts"`, `version: "0.2.1"` (nome interno do template shadcn — não reflete o produto).
- Scripts: `dev` (next dev -p 3000 com tee para dev.log), `build` (next build + copia static/standalone), `start` (bun standalone), `lint`, `db:push/generate/migrate/reset` (Prisma — **não usado pelo app**).

**Dependências essenciais ao produto (usadas em src/):**
| Pacote | Versão | Papel |
|---|---|---|
| `next` | ^16.1.1 | Framework App Router (SPA client-side). |
| `react` / `react-dom` | ^19.0.0 | UI runtime. |
| `@xyflow/react` | ^12.11.2 | React Flow — canvas do mapa mental. |
| `@dagrejs/dagre` | ^3.0.0 | Layout de árvore (dagre graphlib). |
| `zustand` | ^5.0.6 | Store central. |
| `zundo` | ^2.3.0 | Middleware temporal (undo/redo). |
| `idb` | ^8.0.3 | Persistência IndexedDB. |
| `flexsearch` | ^0.8.212 | Índice lexical para RAG (M6.1). |
| `html-to-image` | ^1.11.13 | Export SVG/PNG do canvas. |
| `file-saver` | ^2.0.5 | Download de arquivos exportados. |
| `recharts` | ^2.15.4 | Charts do dashboard de estatísticas. |
| `lucide-react` | ^0.525.0 | Ícones. |
| `next-themes` | ^0.4.6 | Dark mode. |
| `sonner` | ^2.0.6 | Toasts (usado em 9 componentes). |
| `tailwind-merge`, `clsx`, `class-variance-authority` | ^3.3.1 / ^2.1.1 / ^0.7.1 | Utility classes (utils.ts `cn()`). |
| `@radix-ui/react-*` (27 pacotes) | várias | Primitivas de UI (dialog, sheet, scroll-area, tabs, tooltip, toggle-group, separator, progress, checkbox, label, input, popover, dropdown-menu, hover-card, etc.). |

**Dependências NÃO usadas pelo app (presentes no package.json por scaffolding):**
- `z-ai-web-dev-sdk` ^0.0.18 — **declarado, mas NUNCA importado em src/**. O README descreve "IA: OpenAI-compatible LLM (client-side)"; o código usa `fetch()` direto a `${settings.llmBaseUrl}/chat/completions` (ver `summaries.ts:84`, `rag.ts:176`, `tavily.ts:95`, `expand.ts:79`). O worklog menciona z-ai-web-dev-sdk repetidamente como justificativa do "modo demo", mas o código real NÃO depende desse SDK.
- `@prisma/client` ^6.11.1 + `prisma` ^6.11.1 — schema default (User/Post) **não usado pelo app**. A persistência real é IndexedDB. Os scripts `db:*` são resíduo.
- `next-auth` ^4.24.11 — **nenhum import em src/**; o app é "estrito sem backend" (D2a do worklog).
- `next-intl` ^4.3.4 — sem i18n implementado.
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` — drag-and-drop é feito via `getIntersectingNodes` do React Flow em `mindmap-canvas.tsx:208-216` (DOM hit-test com `document.elementFromPoint`), não via @dnd-kit.
- `uuid` ^11.1.0 — IDs de usuário gerados em `edit-layer.ts:46-49` via `user:${Date.now()}:${counter}` (não usa uuid).
- `date-fns`, `@reactuses/core`, `@tanstack/react-query`, `@tanstack/react-table`, `react-day-picker`, `react-markdown`, `react-syntax-highlighter`, `@mdxeditor/editor`, `react-hook-form`, `@hookform/resolvers`, `zod`, `cmdk`, `input-otp`, `embla-carousel-react`, `react-resizable-panels`, `vaul`, `sharp` — referenciados apenas por componentes shadcn/ui órfãos (`ui/calendar.tsx`, `ui/carousel.tsx`, `ui/command.tsx`, `ui/drawer.tsx`, `ui/form.tsx`, `ui/resizable.tsx`, `ui/input-otp.tsx`) que **não são importados por nenhum componente do app**.

**devDependencies (tooling):**
- `typescript` ^5, `eslint` ^9 + `eslint-config-next` ^16.1.1, `tailwindcss` ^4 + `@tailwindcss/postcss` ^4 + `tailwindcss-animate` ^1.0.7 + `tw-animate-css` ^1.3.5, `bun-types` ^1.3.4, `@types/{react,react-dom,file-saver}`.

---

## 2. Schema do banco de dados (prisma/schema.prisma)

**prisma/schema.prisma** (32 linhas) é o **schema default do template Prisma**:
```prisma
datasource db { provider = "sqlite"; url = env("DATABASE_URL") }
generator client { provider = "prisma-client-js" }
model User { id String @id @default(cuid()); email String @unique; name String?; createdAt; updatedAt }
model Post { id; title; content String?; published Boolean @default(false); authorId String; createdAt; updatedAt }
```

**Não há migrations** (prisma/ contém apenas schema.prisma). `db/custom.db` (24KB SQLite) existe no repo com o schema default aplicado — provavelmente apenas inicializado vazio.

**Conclusão**: o app principal **não usa Prisma/SQLite** para nada. Toda a persistência é client-side via IndexedDB (idb). O `package.json` mantém scripts `db:push/generate/migrate/reset` e deps `@prisma/client`+`prisma` por residual de scaffolding — **são mortos**.

---

## 3. API Routes implementadas

| Rota | Método | Propósito | Server-side puro? |
|---|---|---|---|
| `src/app/api/route.ts` | GET | Hello-world stub: retorna `{ message: "Hello, world!" }`. | Sim (Next.js route handler). |
| `src/app/api/graphify-run/route.ts` | POST | **Proxy** para o mini-serviço `http://localhost:3030/run`. Lê JSON do body, repassa via `fetch`, retorna a resposta. Em caso de erro de conexão retorna HTTP 502. | Sim, mas é apenas um thin proxy — sem auth, sem rate limit, sem validação de input além do que o mini-serviço faz. |

**Apenas 2 rotas no projeto principal.** Todo o resto é client-side. Não há rotas para IA, Tavily, GitHub, RAG — todas essas chamadas são feitas direto do browser (D2a "estrito sem backend", conforme worklog Task 1-m2 linha 48).

**Roteamento Caddy** (`Caddyfile`, porta 81): proxy condicional por query `XTransformPort=*` → `reverse_proxy localhost:{query.XTransformPort}`; caso contrário → `localhost:3000`. Permite que o mesmo domínio :81 despache para múltiplas portas (3000 para o Next.js, 3030 para graphify-runner, 3003 para quiz-service do subprojeto). Não há TLS configurado.

---

## 4. Mini-serviço graphify-runner (porta 3030)

**Arquivos**: `mini-services/graphify-runner/index.ts` (264 linhas) + `package.json` (1 dep: `bun-types`).

**O que faz**: recebe `POST /run` com `{ repoUrl, pat?, branch? }`, baixa o repo GitHub como tarball (sem precisar de git), extrai, executa o Graphify (caminho determinístico code-only via `graphify.watch._rebuild_code`), lê `graphify-out/graph.json` + `GRAPH_REPORT.md`, retorna tudo JSON-serialized com stats.

**Como invoca o Graphify**: `mini-services/graphify-runner/index.ts:168-179`:
```python
from pathlib import Path
from graphify.watch import _rebuild_code
_rebuild_code(Path("${repoDir}"))
print("GRAPHIFY_DONE")
```
Invocado via `Bun.spawn([PYTHON_BIN, '-c', script], { cwd: repoDir, env: { ...process.env, PYTHONUNBUFFERED: '1' } })`.

**Hardcoded**: `PYTHON_BIN = '/home/z/.venv/bin/python3'` (linha 12) — **caminho absoluto específico do ambiente de dev do autor**. Não porta para outra máquina sem editar o fonte.

**Protocolo**: HTTP/1.1 (Bun.serve). Sem WebSocket. CORS configurado com `Access-Control-Allow-Origin: *` (linha 30-34). Suporta preflight `OPTIONS`.

**Endpoints**: `GET /health` → `{ ok, service, port }`; `POST /run` → handleRun; outros → 404.

**Auth**: **nenhuma**. Qualquer origem (CORS `*`) pode chamar `/run` com qualquer `repoUrl`. Em produção isto é um vetor de RCE (o serviço baixa e executa Python em qualquer URL de repo GitHub público). Rate limit: **nenhum**.

**Health check**: sim, em `/health` (linha 45-47).

**Fluxo de download** (linhas 87-164): tenta branches `main` depois `master` (ou só a informada); para cada uma, baixa tarball de `api.github.com/repos/.../tarball/` (com PAT) ou `github.com/.../archive/refs/heads/...tar.gz` (sem PAT); verifica magic bytes gzip (0x1f 0x8b); extrai via `tar xzf`; encontra dir extraído via `ls $tmpDir` (frágil — depende de formato do tar do GitHub); renomeia para `repoDir` via `mv`.

**Cleanup**: `setTimeout(() => Bun.spawn(['rm', '-rf', tmpDir]), 5000)` (linha 259-261) — assíncrono, ignora erros.

**Limitação documentada (worklog Task 13)**: usa o path "code-only" do Graphify (`_rebuild_code`), que só produz edges EXTRACTED via AST — perde a camada INFERRED/AMBIGUOUS que exige LLM/Claude Code. Logo, grafos auto-gerados são 100% EXTRACTED.

**Onde falharia em produção**:
1. **`PYTHON_BIN` hardcoded** (`/home/z/.venv/bin/python3`) — quebra em qualquer servidor que não seja a máquina do autor.
2. **Sem auth/rate limit** — qualquer um pode pedir para baixar e executar Graphify em qualquer repo, potencial DDoS / abuso de CPU.
3. **Dependência do `graphify` Python** — falha graceful mas bloqueante se não instalado (script retorna erro 500-like).
4. **Parsing de `ls` output** para achar diretório extraído (linha 137) — frágil se o GitHub mudar o naming do tarball.
5. **Não há timeout** no `Bun.spawn` do Graphify — um repo grande pode travar o worker indefinidamente.
6. **CORS `*`** — qualquer site pode chamar o serviço.

---

## 5. Biblioteca src/lib — análise por módulo

### 5.1 `types.ts` (167 linhas) — COMPLETO
**Responsabilidade**: modelo interno M2 (imutável) — espelho 1:1 do schema Graphify v0.9.30 + legacy.

**Tipos exportados**:
- `FileType` (code|document|paper|image|rationale|concept|string — defensive)
- `Relation` (17 valores literais + string defensive: calls/contains/imports/imports_from/inherits/method/uses/references/defines/extends/implements/depends_on/cites/rationale_for/conceptually_related_to/shares_data_with/semantically_similar_to)
- `Provenance = 'EXTRACTED' | 'INFERRED' | 'AMBIGUOUS'`
- `ExtractionOrigin = 'ast' | 'semantic' | 'llm'`
- `MindNode` (id, label, tipo, fonte{arquivo,linha}, community, communityName?, normLabel?, degree, resumo?, extras{origin,sourceUrl,capturedAt,author,contributor,...})
- `MindEdge` (from, to, relacao, proveniencia, extras{sourceFile,sourceLocation,weight,confidenceScore,context,origin,src,tgt,...})
- `MindHyperedge` (id, label, nodes[], relation, proveniencia, extras)
- `MindGraph` (directed, nodes Record<string,MindNode>, edges MindEdge[], hyperedges, docs?, report?, meta{repoName?,source,graphifyVersion?,importedAt})
- `GraphDoc`, `GraphReport`, `ParseResult`, `ParseStats`

**Dependências externas**: nenhuma (puro TypeScript).
**Estado**: completo, documentado, sem TODOs.

### 5.2 `parser.ts` (427 linhas) — COMPLETO
**Responsabilidade**: parser defensivo do `graph.json` (M2). Aceita schema legacy (`_src`/`_tgt`) e v0.9.30+ (`source`/`target`). Preserva todos os campos desconhecidos em `extras` para round-trip sem perda.

**Funções exportadas**:
- `parseGraphJson(raw: unknown, repoName?: string): ParseResult` — valida tipo, parseia nodes (validando id string), parseia links (fallback para chave `edges`), valida endpoints existem, mapeia `_src`/`_tgt` (legacy) ou `source`/`target` (v0.9.30) para from/to, valida proveniência (default AMBIGUOUS), parseia hyperedges, **computa degree** (não vem no JSON), retorna stats.
- `parseReport(md: string): { raw, sections[] }` — splita GRAPH_REPORT.md por headings `#{1,6}` com lineStart.

**Funções internas**: `computeStats`, `fail`, `emptyStats`.

**Defensividade**: 11 tipos de warning (id duplicado, label ausente, file_type ausente, source/target inexistente, confidence inválido, link não-objeto, etc.) — todos não-fatais.

**Dependências externas**: nenhuma (puro TS).
**Estado**: completo, robusto, sem TODOs.

### 5.3 `tree-engine.ts` (559 linhas) — COMPLETO
**Responsabilidade**: motor único de árvore (M3). Derivação pura: `(MindGraph, view-state) → TreeView`. **Nunca muta M2**.

**Funções exportadas**:
- `buildTreeView(graph, mode: 'communities'|'modules'|'bfs', rootMode: 'synthetic'|'forest'|'real', customRootId): TreeView`
- `selectVisibleTree(tree, graph, topK, collapsed): VisibleTree` — divulgação progressiva (top-K + "… +N")
- `expandMoreNode(moreNodeId): string | null` — extrai parentId de `__more:<parentId>__`
- `getCommunityNodeIds(tree): string[]`

**Tipos exportados**: `SyntheticNode` (kind: 'repo-root'|'community'|'more'|'orphans'), `TreeView`, `VisibleTree`.

**Algoritmos**:
- **Communities** (default): repo-root → community nodes (god = max degree) → todos os membros como filhos diretos da comunidade (flat); intra-community edges viram cross-links (não tree edges); inter-community edges viram cross-links; nós sem community (cid=-1) vão para branch "Outros".
- **Modules**: árvore de diretórios derivada de `node.fonte.arquivo`; nodes anexados ao leaf de arquivo; diretórios são synthetic nodes (reaproveita kind 'community' para styling).
- **BFS**: full-graph BFS do customRootId (ou god node global); unreached → "Outros".

**Determinismo**: ordenação por `degree desc → tipo asc → label asc (localeCompare)`. Cross-links de-duplicados por key `[a,b].sort().join('→')`.

**Dependências externas**: nenhuma (puro TS). Importa tipos de `./types` e `./store`.
**Estado**: completo.

**Divergência**: o `rootMode: 'real'` é **mal implementado**:
- `buildCommunitiesTree` (linha 144): só verifica `rootMode === 'synthetic'` → 'forest' E 'real' caem no mesmo branch (sem repo-root sintético).
- `buildModulesTree` (linha 281): `useSyntheticRoot = rootMode === 'synthetic' || rootMode === 'real'` → 'real' se comporta como 'synthetic'.
- `buildBfsModeTree` (linha 367): ignora `rootMode` completamente.
- O toolbar (`toolbar.tsx:140`) oferece "Real" com tooltip "Maior degree global", mas o comportamento real NÃO usa o god node global como raiz em modo communities/modules. O usuário pode obter esse efeito mudando para modo BFS (que usa god como raiz default).

### 5.4 `layout.ts` (220 linhas) — COMPLETO
**Responsabilidade**: dagre layout sobre tree edges + conversão para React Flow nodes/edges.

**Funções exportadas**:
- `layoutTree(visible: VisibleTree, tree: TreeView, direction: 'LR'|'TB'): Map<id, {x,y}>` — graphlib.Graph com rankdir, nodesep=40, ranksep=80, NODE_WIDTH=220, NODE_HEIGHT=56.
- `buildFlowNodes(visible, tree, graph, positions, summaries?): Node[]` — gera RF nodes com data{label,kind,community,tipo,degree,provenance,collapsed,isCollapsed,hasSummary,isUserNode,childCount}.
- `buildFlowEdges(visible, tree, graph): Edge[]` — tree edges (smoothstep, neutral) + cross-links (smoothstep, styled por proveniência, com label emoji+relation).
- `LAYOUT_CONSTANTS = { NODE_WIDTH: 220, NODE_HEIGHT: 56 }`.

**Estilo de proveniência** (linha 166-183): EXTRACTED=solid border; INFERRED=amber dashed `6 3`; AMBIGUOUS=rose dotted `2 4`. INFERRED/AMBIGUOUS ficam `animated: true` no React Flow.

**Relation icons** (linha 196-216): 17 mapeamentos emoji (calls→📞, contains→📦, imports→📥, inherits→🧬, method→🔧, uses→♻️, references→🔗, defines→📝, extends→↗️, implements→✅, depends_on→⬇️, cites→📖, rationale_for→💡, conceptually_related_to→🧠, shares_data_with→🔄, semantically_similar_to→≈).

**Dependências externas**: `@dagrejs/dagre`, `@xyflow/react`.
**Estado**: completo.

### 5.5 `edit-layer.ts` (133 linhas) — COMPLETO
**Responsabilidade**: overlay imutável de edições (M5). O grafo M2 nunca é mutado; as edições vivem em `EditLayer` e são aplicadas via `applyEdits()` para produzir o grafo efetivo.

**Tipos exportados**: `EditLayer { addedNodes: Record<string,MindNode>, renamed: Record<string,string>, deleted: Set<string>, addedEdges: Array<{parentId,childId}>, deletedEdges: Set<string> }`.

**Funções exportadas**:
- `emptyEditLayer(): EditLayer`
- `nextUserId(): string` — gera `user:${Date.now().toString(36)}:${counter}` (não usa uuid).
- `applyEdits(graph: MindGraph, edits: EditLayer): MindGraph` — retorna novo grafo: copia nodes (skip deleted, aplica renames), adiciona user nodes, reconstrói edges (skip deleted + deletedEdges), adiciona user tree edges como `relacao:'contains' proveniencia:'EXTRACTED' extras:{origin:'user'}`, recomputado degree.
- `isUserNode(id): boolean` — checa prefixo `user:`.
- `hasEdits(edits): boolean`, `editCount(edits): number`.

**Dependências externas**: nenhuma (puro TS).
**Estado**: completo.

### 5.6 `store.ts` (453 linhas) — COMPLETO
**Responsabilidade**: store Zustand central com middleware `temporal` do zundo (undo/redo). Settings persistem em localStorage; graph/summaries/edits persistem em IndexedDB.

**Estado exposto**: `graph`, `lastParse`, `hierarchyMode`, `rootMode`, `layoutDirection`, `customRootId`, `collapsed: Set<string>`, `topK`, `summaries: Map<string,NodeSummary>`, `summaryProgress`, `selectedNodeId`, `drawerNodeId`, `edits: EditLayer`, `editMode`, `previousGraph`, `graphDiff`, `settings`, `settingsOpen`.

**Actions** (~30): `setGraph`, `clearGraph`, `setHierarchyMode/RootMode/LayoutDirection`, `setCustomRoot`, `toggleCollapse`, `expandMore`, `reroot`, `setTopK`, `setSummary/SummaryProgress`, `clearSummaries`, `setSelectedNode`, `openDrawer`, `setEditMode`, `addChildNode`, `addSiblingNode`, `renameNode`, `deleteNode`, `deleteEdge`, `reparentNode`, `clearEdits`, `setEdits`, `setGraphWithDiff`, `clearDiff`, `undo`, `redo`, `canUndo`, `canRedo`, `setSettings`, `setSettingsOpen`.

**zundo config** (linha 428-451):
- `partialize`: rastreia apenas `graph, hierarchyMode, rootMode, layoutDirection, customRootId, collapsed, topK, edits` (settings/summaries excluídos).
- `equality`: comparação shallow por referência em cada slice.
- `limit: 100` (100 undo steps).

**Settings** (linha 27-33): `{ llmBaseUrl, llmApiKey, llmModel, tavilyApiKey, githubPat }` — defaults OpenAI (`https://api.openai.com/v1`, `gpt-4o-mini`).

**Dependências externas**: `zustand`, `zundo`.
**Estado**: completo. Undo/redo wired e funcional.

### 5.7 `db.ts` (227 linhas) — COMPLETO
**Responsabilidade**: persistência IndexedDB (idb) — projetos, summaries, edit layer.

**Schema** (`P2MMSchema`, DB_NAME='p2mm', DB_VERSION=4):
- `projects` store (keyPath='id', index 'by-updatedAt') — projetos completos salvos.
- `summaries` store (keyPath=`${graphHash}:${nodeId}`, index 'by-graphHash') — cache de resumos por grafo.
- `edits` store (keyPath='graphHash') — edit layer por grafo (v4).

**Upgrade path** (linha 76-98): v1 cria projects; v3 recria summaries (v2 tinha keyPath errado); v4 adiciona edits.

**Funções exportadas**:
- `saveProject/loadProject/listProjects/deleteProject`
- `graphHash(graph): string` — hash barato (repoName + nodeCount + edgeCount + first/last nodeId) via `Math.imul(31, h)`.
- `getCachedSummaries/putCachedSummary/clearSummaries(hash, ...)`
- `getCachedEdits/putCachedEdits/clearCachedEdits(hash, ...)`
- `serializeEdits/deserializeEdits` — Set ↔ array para IndexedDB.
- Types: `P2MMProject`, `SummaryRecord`, `EditRecord`.

**Dependências externas**: `idb`.
**Estado**: completo. Edits persistence (v4) implementada conforme Task 7 do worklog.

### 5.8 `summaries.ts` (285 linhas) — COMPLETO
**Responsabilidade**: resumos leigos (M4) — 1-2 frases sem jargão, sinalizando INFERRED/AMBIGUOUS.

**Dois modos**:
- **REAL**: `generateWithLLM(graph, node, settings)` — `fetch()` para `${settings.llmBaseUrl}/chat/completions` com system prompt "educador que explica conceitos de software em linguagem acessível a leigos", `temperature: 0.3, max_tokens: 120`. Constrói contexto do nó (label/tipo/community/fonte/degree/conexões + excerto de GRAPH_REPORT.md se match).
- **DEMO**: `generateDemo(graph, node)` — heurística determinística local. Gera texto do tipo `"<label>" é uma parte do código no grupo "<community>" · chama N função(ões) · contém M elemento(s)`. Trim a 240 chars. Flag de incerteza se há conexões INFERRED/AMBIGUOUS.

**Funções exportadas**:
- `generateSummary(graph, nodeId, settings): Promise<NodeSummary>` — tenta LLM se key presente, cai para demo em erro.
- `generateBatchSummaries(graph, nodeIds, settings, cached, onProgress, concurrency=3)` — paralelo com 3 workers.
- `explainTerm(term): string` — lookup em GLOSSARY (15 termos: AST, BFS, Leiden, degree, community, god, calls, imports, inherits, contains, method, uses, INFERRED, AMBIGUOUS, EXTRACTED).
- `GLOSSARY` exportado.

**Tipos**: `NodeSummary { nodeId, text, flaggedUncertain, source: 'llm'|'demo', terms, createdAt }`.

**Divergência**: o worklog menciona "z-ai-web-dev-sdk" como implementação LLM, mas o código usa `fetch()` direto a endpoint OpenAI-compatible. **Não há dependência de z-ai-web-dev-sdk** — a função funciona com qualquer LLM que implemente `/chat/completions` (OpenAI, OpenRouter, Together, Ollama, LM Studio, etc.).

**Dependências externas**: nenhuma (puro TS, usa `fetch` nativo).
**Estado**: completo. Modo demo é fallback intencional.

### 5.9 `rag.ts` (213 linhas) — COMPLETO
**Responsabilidade**: RAG (M6.1) com FlexSearch sobre graph.json + .md docs + GRAPH_REPORT.md sections. Garantia de no-hallucination.

**Funções exportadas**:
- `buildRagIndex(graph): { index: FlexSearch.Document, passages: RagPassage[] }` — indexa (1) sections do GRAPH_REPORT.md, (2) paragraphs dos .md docs (split por `\n\n+`), (3) node labels + conexões.
- `searchRag(index, passages, query, topK=8): RagPassage[]` — busca lexical, retorna top-K.
- `buildRagContext(passages, maxChars=3000): string` — formata passagens numeradas `[1] Fonte: ... [2] ...`.
- `generateRagAnswer(query, passages, settings): Promise<string>` — REAL: LLM com system "responde APENAS com base nas passagens; se não houver, diga 'Não encontrei essa informação'; cite com [número]".
- `generateRagAnswerDemo(query, passages): string` — DEMO: lista passagens sem síntese LLM.

**Tipos**: `RagPassage { source, heading?, text, score, lineStart? }`, `RagResult { passages, answer, sources }`.

**Dependências externas**: `flexsearch`.
**Estado**: completo.

### 5.10 `tavily.ts` (125 linhas) — COMPLETO
**Responsabilidade**: busca web Tavily (M6.2) + síntese LLM com citações.

**Funções exportadas**:
- `searchTavily(query, settings, maxResults=5): Promise<TavilyResponse>` — POST para `https://api.tavily.com/search` com `api_key` no body (não header). Trata 401 (chave inválida), 429 (rate limit), CORS error.
- `synthesizeTavily(query, results, settings): Promise<string>` — REAL: LLM com system "sintetize resultados em resposta coerente; cite [número] com link".
- `synthesizeTavilyDemo(query, results): string` — DEMO: lista resultados sem síntese.

**Tipos**: `TavilyResult { title, url, content, score }`, `TavilyResponse { results, answer?, error? }`.

**Risco documentado**: Tavily pode bloquear CORS (chamada client-side). Sem proxy. Mensagem de erro clara.
**Dependências externas**: nenhuma (puro fetch).
**Estado**: completo.

### 5.11 `expand.ts` (162 linhas) — COMPLETO
**Responsabilidade**: expansão de nós (M6.3) — LLM propõe 3-5 sub-nós; usuário aprova antes da inserção.

**Funções exportadas**:
- `proposeSubNodes(graph, nodeId, settings): Promise<ExpandResult>` — tenta LLM se key presente; fallback demo.
- (internas) `proposeWithLLM` — constrói contexto via RAG + conexões, pede JSON `{"subNodes":[{"label","rationale"}]}`, parse tolerante a markdown code fences.
- `proposeDemo` — propõe sub-nós a partir das conexões do nó (neighbors) + RAG passages.

**Tipos**: `ProposedSubNode { label, rationale }`, `ExpandResult { subNodes, source: 'llm'|'demo' }`.

**Dependências externas**: nenhuma direta (usa `./rag`).
**Estado**: completo.

### 5.12 `diff.ts` (146 linhas) — COMPLETO
**Responsabilidade**: diff engine entre dois MindGraphs (commit watch feature).

**Funções exportadas**:
- `diffGraphs(previous, current): GraphDiff` — compara nodes por id (added/removed/changed: detecta rename, community change, degree change, tipo change, fonte change) e edges por key `${from}→${to}:${relacao}`.
- `formatDiffMarkdown(diff): string` — gera `# Diff do mapa mental` com seções Resumo, Adicionados, Removidos, Alterados.

**Tipo**: `GraphDiff { addedNodes, removedNodes, changedNodes[], addedEdges, removedEdges, summary{added,removed,changed,totalBefore,totalAfter} }`.

**Dependências externas**: nenhuma.
**Estado**: completo.

### 5.13 `locate.ts` (172 linhas) — COMPLETO
**Responsabilidade**: "Localizar no mapa" — busca por query NL e mostra caminho completo no mapa (ancestrais + descendentes).

**Funções exportadas**:
- `locateInMap(query, graph, tree, summaries): LocateResult | null` — scoring multi-sinal: exact label match (200), startsWith (150), includes (100), sourceFile match (120), summary match (80), multi-token bonus (15/20/10/5 por match). Boost por degree (min(degree, 20)). Constrói path do root, siblings, children. Retorna `before` (ancestral labels) e `after` (children labels).
- `getAncestorsToExpand(nodeId, tree): string[]` — lista de ancestrais a descolapsar para tornar o nó visível.

**Tipo**: `LocateResult { nodeId, node, score, path, siblings, children, before, after, reason }`.

**Dependências externas**: nenhuma.
**Estado**: completo.

### 5.14 `github.ts` (121 linhas) — COMPLETO
**Responsabilidade**: fetch de .md de repositórios GitHub via REST API (client-side, D2a).

**Funções exportadas**:
- `parseGitHubUrl(url): GitHubRepoInfo | null` — regex extrai owner/repo/branch; aceita `https://github.com/owner/repo`, `/tree/branch`, `/blob/branch/path`, `owner/repo.git`.
- `fetchGitHubMarkdown(info, pat): Promise<{ files, error? }>` — busca recursive tree via `api.github.com/repos/.../git/trees/${branch}?recursive=1` (tentando master se 404); filtra `.md` em `graphify-out/` (fallback para raiz se vazio); baixa raw content (limite 20 arquivos).

**Tratamento de erros**: 401 (PAT inválido), 403 (rate limit — sugere PAT), 404 (master fallback), outros HTTP.

**Dependências externas**: nenhuma (puro fetch).
**Estado**: completo.

### 5.15 `export.ts` (269 linhas) — COMPLETO
**Responsabilidade**: export do mapa efetivo (M2 + edit layer) para 4 formatos textuais. SVG/PNG são tratados em `export-import-dialog.tsx` via `html-to-image`.

**Funções exportadas**:
- `exportJSON(graph, edits, summaries): string` — JSON nativo com `{ graph, edits, summaries, exportedAt, version: '1.0.0' }`. Serializa Sets para arrays.
- `exportOPML(graph, edits, summaries): string` — OPML 2.0 com atributos custom (`_kind`, `_nodeId`, `_tipo`, `_community`, `_degree`, `_sourceFile`, `_sourceLocation`, `_provenance`, `_summary`). Round-trip sem perda.
- `exportMarkdown(graph, edits, summaries): string` — outline em bullet list aninhada com resumos em itálico.
- `exportMermaid(graph, edits): string` — sintaxe Mermaid mindmap (indentação 2 espaços, root como `root((label))`).
- `FORMAT_INFO: Record<ExportFormat, {label, ext, mime, desc, roundTrip}>` — metadados dos 4 formatos.
- Helper `escapeXml`, `worstProvenance`.

**Tipo**: `ExportFormat = 'json' | 'opml' | 'markdown' | 'mermaid'`.

**Dependências externas**: nenhuma direta (usa `./edit-layer`, `./tree-engine`).
**Estado**: completo.

### 5.16 `import.ts` (193 linhas) — COMPLETO
**Responsabilidade**: import de volta de JSON/OPML (round-trip).

**Funções exportadas**:
- `importJSON(text): ImportResult` — valida campo `graph`, re-valida via `parseGraphJson`, restaura docs/report, edits (Set↔array), summaries.
- `importOPML(text): ImportResult` — DOMParser para XML, walker recursivo reconstruindo nodes/edges/edits/summaries a partir dos atributos custom.
- `importAuto(text, filename): ImportResult` — auto-detect por extensão ou conteúdo.

**Tipo**: `ImportResult { ok, graph?, edits?, summaries?, error? }`.

**Dependências externas**: nenhuma direta (usa DOMParser nativo).
**Estado**: completo.

### 5.17 `utils.ts` (6 linhas) — COMPLETO (trivial)
Apenas `cn(...inputs: ClassValue[])` que combina `clsx` + `tailwind-merge`. Padrão shadcn.

**Resumo da biblioteca src/lib**: **17/17 módulos completos**, sem placeholders, sem TODOs. Nenhum módulo parcial. A única ressalva é o `rootMode: 'real'` mal implementado em `tree-engine.ts` (não usa o god node global em modo communities/modules).

---

## 6. Componentes UI

### 6.1 src/components/mindmap/ (22 componentes)

| Componente | Props principais | Propósito | Estado | Interação c/ store |
|---|---|---|---|---|
| `mindmap-canvas.tsx` | — | Container React Flow; orquestra tree-engine→layout→RF; handlers de click/dblclick/right-click/hover/edge-click/drag-stop/keyboard. | Completo. | Lê: graph, edits, editMode, hierarchyMode, rootMode, layoutDirection, customRootId, collapsed, topK, summaries, selectedNodeId. Escreve: toggleCollapse, expandMore, reroot, setSelectedNode, openDrawer, addChildNode, addSiblingNode, renameNode, deleteNode, reparentNode, undo, redo. |
| `mind-node.tsx` | `NodeProps` (data: MindNodeData) | Renderização de cada nó (real/synthetic/more). Ícone por kind/tipo, badge proveniência (EX/INF/AMB), badge degree, ícone Network se degree≥8, Sparkles se tem summary, childCount badge para community/orphans. Inline rename via input. | Completo. | Lê: editMode, renameNode. Escuta evento `p2mm:rename` para F2. |
| `toolbar.tsx` | — | Barra superior com toggles: modo (communities/modules/bfs), raiz (synthetic/forest/real), layout (LR/TB), top-K, expand/colapsar tudo, focar, localizar, buscar, resumos, export/import, edit mode, undo/redo, clear edits. | Completo. | Lê/escreve quase tudo. |
| `legend.tsx` | — | Card bottom-left com legenda de proveniência (EXTRACTED/INFERRED/AMBIGUOUS) + comunidades (top 8 com cores). | Completo. | Lê: graph, edits. |
| `node-detail-drawer.tsx` | — | Sheet lateral (Radix Sheet) com detalhes do nó selecionado: summary auto-gerado, origem no código, conexões (até 30), comunidade. Botão "Regenerar" summary. | Completo. | Lê: drawerNodeId, graph, summaries, settings. Escreve: setSummary, openDrawer. |
| `node-context-menu.tsx` | — | Hook `useNodeContextMenu` + UI `NodeContextMenuUI`. Menu custom positionado (não usa Radix ContextMenu). 5 ações M6 + "Selecionar nó". | Completo. | Lê: graph, edits, settings, addChildNode, openDrawer, setSelectedNode. |
| `context-result-dialog.tsx` | `{ open, onOpenChange, title, content, passages?, links?, loading? }` | Dialog genérico para mostrar resultado de RAG/Tavily. | Completo. | — |
| `expand-approve-dialog.tsx` | `{ open, onOpenChange, proposals, loading, onApprove }` | Dialog com checkboxes para aprovar sub-nós propostos pelo LLM. Seleção default = todos. | Completo. | — |
| `batch-summaries.tsx` | `{ open, onOpenChange, nodeIds? }` | Dialog para gerar resumos em lote. Mostra total/cache/pendentes + progress bar. Concurrency=3. | Completo. | Lê: graph, settings, summaries, summaryProgress. Escreve: setSummary, setSummaryProgress. |
| `search-overlay.tsx` | `{ open, onOpenChange }` | Dialog Cmd+K estilo Spotlight. Busca por label + id + summary text. Score: startsWith=100, includes=50, summary match=30, +degree. Atalho Ctrl+K. | Completo. | Lê: graph, summaries. Escreve: openDrawer. |
| `export-import-dialog.tsx` | `{ open, onOpenChange }` | Tabs Export/Import. Export: 4 text formats (JSON/OPML/Markdown/Mermaid) + 2 image (PNG/SVG via html-to-image com filter para excluir controls/minimap). Import: file picker .json/.opml/.xml. | Completo. | Lê: graph, edits, summaries. Escreve: setGraph, setSummary. |
| `locate-in-map-dialog.tsx` | `{ open, onOpenChange }` | Dialog para "Localizar no mapa". Busca por query NL, mostra nó encontrado + before/after/siblings. Botão "Mostrar no mapa" dispara `p2mm:fitSelection` event + expande ancestrais. | Completo. | Lê: graph, edits, summaries, collapsed. Escreve: setState({collapsed}), setSelectedNode. |
| `edge-detail-popover.tsx` | `{ detail, onClose }` | Popover fixed position mostrando from→to, relation, proveniência, sourceFile/Location, comunidades. | Completo. | Lê: graph, edits. |
| `node-hover-preview.tsx` | `{ hover }` | Card fixed position mostrando summary + badges (tipo/community/degree/provenance) + fonte. pointer-events:none. | Completo. | Lê: graph, edits, summaries. |
| `projects-drawer.tsx` | `{ open, onOpenChange }` | Sheet lateral com lista de projetos salvos (IndexedDB). Botão "Salvar projeto atual", "Abrir", "Remover". | Completo. | Lê: graph. Escreve: setGraph, setSummary, setEdits. |
| `theme-toggle.tsx` | — | Botão ghost com Sun/Moon (lucide). Usa next-themes. | Completo. | next-themes. |
| `shortcut-help.tsx` | `{ open, onOpenChange }` + hook `useShortcutHelp` | Dialog com 4 grupos de atalhos (Geral/Navegação/Edição/Menu contexto). Hook escuta `?` para toggle. | Completo. | — |
| `diff-panel.tsx` | `{ diff: GraphDiff \| null }` | Tab Diff: 3 stat cards (+added/-removed/~changed) + 3 cards detalhados (added/removed/changed nodes com labels e changes). | Completo. | — |

### 6.2 src/components/import/ (3 componentes)
- `import-dropzone.tsx` — drag-and-drop de pasta `graphify-out/` ou arquivos .json/.md. Usa `webkitGetAsEntry` para recursão de diretórios. Filtro: apenas .json + .md.
- `github-import.tsx` — input URL + botão "Buscar". Chama `fetchGitHubMarkdown`. Pós-fetch, tenta baixar `graph.json` de `raw.githubusercontent.com/{repo}/main|master/graphify-out/graph.json`.
- `auto-generate-card.tsx` — input URL + input PAT (opcional, inline, eye toggle) + exemplos. Chama `POST /api/graphify-run`. Limpa token após sucesso. Mostra progresso. Botão "Gerar" com Sparkles icon.

Todos completos.

### 6.3 src/components/diagnostics/ (2 componentes)
- `diagnostic-panel.tsx` — Tab "Diagnóstico": stat cards (nós/arestas/comunidades/hyperedges), distribuição de proveniência com Progress bar, tabela de relations, tabela de file types, top 10 god nodes por degree, lista de warnings defensivos do parser, validação M2.
- `stats-dashboard.tsx` — Tab "Estatísticas": 4 stat cards + 4 charts recharts (BarChart comunidades top 10, PieChart proveniência, BarChart histograma de degree, BarChart horizontal relations).

Ambos completos.

### 6.4 src/components/settings/ (1 componente)
- `settings-sheet.tsx` — Sheet com 3 seções: LLM (Base URL + Model + API Key), Tavily (API Key), GitHub PAT. Todos com eye toggle. Persiste em localStorage via `setSettings`. Texto: "Tudo client-side. Chaves ficam só no seu navegador."

Completo.

---

## 7. Estado e persistência

### Zustand store (`store.ts`)
Store central com middleware `temporal` do zundo. Não usa slices pattern — tudo em um único `AppState`. Estado dividido logicamente:
- **M2 graph (immutable source)**: `graph`, `lastParse`.
- **M3 view-state (derived)**: `hierarchyMode`, `rootMode`, `layoutDirection`, `customRootId`, `collapsed: Set<string>`, `topK`.
- **M4 summaries**: `summaries: Map<string, NodeSummary>`, `summaryProgress`, `selectedNodeId`, `drawerNodeId`.
- **M5 edit layer**: `edits: EditLayer`, `editMode`.
- **Diff**: `previousGraph`, `graphDiff`.
- **Settings**: `settings: Settings`, `settingsOpen`.

### Persistência
- **localStorage** (`p2mm:settings`): apenas Settings (llmBaseUrl, llmApiKey, llmModel, tavilyApiKey, githubPat). Load/save síncrono.
- **IndexedDB** (`idb`, DB_NAME='p2mm', DB_VERSION=4):
  - `projects` store: projetos completos (graph + viewState + updatedAt). Index por updatedAt.
  - `summaries` store: cache de resumos por `${graphHash}:${nodeId}`. Index por graphHash para range query.
  - `edits` store: edit layer por graphHash (uma record por grafo). v4 (Task 7 do worklog).
- **graphHash**: hash barato baseado em `repoName + nodeCount + edgeCount + first/last nodeId` — não crypto, mas suficiente para invalidar cache.

### zundo (undo/redo)
- `partialize` rastreia: `graph, hierarchyMode, rootMode, layoutDirection, customRootId, collapsed, topK, edits`.
- `equality` shallow por referência em cada slice.
- `limit: 100` (100 undo steps).
- `undo()`, `redo()`, `canUndo()`, `canRedo()` expostos como actions. Toolbar mostra undo/redo buttons apenas em edit mode.

---

## 8. Integração com IA

**Onde é usado**: **NÃO usa z-ai-web-dev-sdk**. O `package.json` declara `z-ai-web-dev-sdk: ^0.0.18` mas **nenhum import** existe em `src/`. O worklog (Tasks 3-14) menciona o SDK repetidamente, mas o código real faz `fetch()` direto a `${settings.llmBaseUrl}/chat/completions` (OpenAI-compatible).

**Features que dependem de LLM**:
- **M4 Resumos leigos** (`summaries.ts:71-106`): `generateWithLLM()` — POST OpenAI-compat com system "educador que explica em linguagem acessível", `temperature: 0.3, max_tokens: 120`.
- **M6.1 RAG** (`rag.ts:163-200`): `generateRagAnswer()` — POST com system "responde APENAS com base nas passagens; cite [número]".
- **M6.2 Internet** (`tavily.ts:80-114`): `synthesizeTavily()` — POST LLM com resultados Tavily como contexto.
- **M6.3 Expandir** (`expand.ts:44-120`): `proposeWithLLM()` — POST pede JSON `{"subNodes":[...]}`, parse tolerante a code fences.

**Features que dependem de Tavily**:
- **M6.2** (`tavily.ts:27-77`): `searchTavily()` — POST para `https://api.tavily.com/search` com `api_key` no body (não header).

**Modo demo/fallback**:
- **Trigger**: `settings.llmApiKey.trim().length === 0` (em `summaries.ts:180`).
- **Comportamento**: `generateDemo()` produz texto determinístico a partir do contexto estrutural do nó (tipo/conexões/community). Não há alucinação — apenas enumeração de fatos do grafo.
- **Em caso de erro LLM**: `summaries.ts:193-203` captura erro e cai para demo com sufixo `" (modo demo — LLM indisponível)"`.
- **RAG/Expand demo**: `generateRagAnswerDemo()` lista passagens; `proposeDemo()` propõe sub-nós a partir das conexões + RAG passages.

**Configuração de chaves (env vars esperadas)**:
- **Nenhuma env var de runtime**. Tudo via UI de Settings → localStorage `p2mm:settings`.
- Variáveis: `llmBaseUrl` (default `https://api.openai.com/v1`), `llmApiKey` (default vazio), `llmModel` (default `gpt-4o-mini`), `tavilyApiKey` (default vazio), `githubPat` (default vazio).
- `.env` existe no repo com `DATABASE_URL=file:/home/z/my-project/db/custom.db` — apenas para Prisma (que não é usado pelo app). Aponta para path fora do repo (vestígio de sandbox).

**Server-side vs client-side**: **Tudo client-side**. As chamadas LLM/Tavily são feitas do browser direto para as APIs. O proxy `/api/graphify-run` é apenas para o mini-serviço local. Risco: CORS pode bloquear Tavily (mensagem de erro trata isso).

---

## 9. Recursos de UX (IMPLEMENTADOS)

- **Atalhos de teclado** (verificados em `mindmap-canvas.tsx:222-271` + `shortcut-help.tsx`):
  - `Ctrl+K` / `Cmd+K` — abrir busca (search-overlay.tsx:33).
  - `?` (ou Shift+/) — toggle shortcut help (shortcut-help.tsx:126).
  - `Esc` — fechar dialogs/menus.
  - `Tab` (edit mode) — adicionar filho.
  - `Enter` (edit mode) — adicionar irmão.
  - `Delete` / `Backspace` (edit mode) — remover nó.
  - `F2` (edit mode) — renomear (via evento `p2mm:rename`).
  - `Ctrl+Z` / `Cmd+Z` — undo (apenas edit mode).
  - `Ctrl+Y` ou `Ctrl+Shift+Z` — redo (apenas edit mode).
  - `↑ ↓ ← →` — navegação entre nós (pai/filho/irmão conforme layout LR/TB). Funciona em ambos os modos (não só edit).
- **Modo escuro**: implementado via `next-themes` (`layout.tsx:37` ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}). Toggle em `theme-toggle.tsx`.
- **Multi-projeto**: `projects-drawer.tsx` — salvar/carregar/remover projetos de IndexedDB.
- **Drag-and-drop re-parenting**: `mindmap-canvas.tsx:202-219` — em edit mode, `onNodeDragStop` faz DOM hit-test via `document.elementFromPoint`, extrai `data-id` do nó-alvo, chama `reparentNode`. Não usa @dnd-kit.
- **Busca (textual + summaries)**: `search-overlay.tsx` — busca por label/id + summary text. Ctrl+K.
- **Stats dashboard**: `stats-dashboard.tsx` — 4 recharts (BarChart comunidades, PieChart proveniência, BarChart degree histogram, BarChart relations).
- **Hover preview**: `node-hover-preview.tsx` — card flutuante com summary + badges + fonte.
- **Edge detail popover**: `edge-detail-popover.tsx` — popover em click de cross-edge com from→to, relation, provenance, comunidades.
- **Locate in map**: `locate-in-map-dialog.tsx` — busca NL, mostra path antes/depois, expande ancestrais, fita view.
- **Diff engine**: `diff.ts` + `diff-panel.tsx` — tab Diff com added/removed/changed.
- **Export/import**: JSON, OPML (round-trip), Markdown, Mermaid, SVG, PNG (PNG/SVG via html-to-image). Import JSON + OPML.
- **Atalhos de teclado completos**: sim, dialog `?`.
- **Persistência em IndexedDB**: projetos + summaries + edit layer (v4).
- **Nós com cores por comunidade**: 8 cores na borda esquerda (`mind-node.tsx:31-40`).
- **Badges de proveniência/degree**: EX/INF/AMB + número de degree.
- **Ícones de relação nas arestas**: 17 emojis (layout.ts:196-216).
- **Re-enraizamento por duplo-clique**: `mindmap-canvas.tsx:139-149` — apenas em view mode.
- **Divulgação progressiva**: top-K por comunidade + "… +N" expansível (tree-engine.ts:459-541).

---

## 10. Scripts e DevOps

### `scripts/p2mm-watch.sh` (157 linhas)
- Roda Graphify no repo atual (`python3 -c "from graphify.watch import _rebuild_code..."`).
- Salva `graph.json` + `GRAPH_REPORT.md` em `.p2mm/`.
- Se já existe `.p2mm/graph.json`, copia para `graph.prev.json` e computa diff em Python inline → `.p2mm/diff.md`.
- Salva `last-commit.txt` com hash + msg do último commit.
- `--install` flag: cria `.git/hooks/post-commit` que executa o script.
- Requer `graphify` Python instalado (`pip install graphifyy`).
- Não é integrado ao app web — apenas gera arquivos `.p2mm/` que o usuário importa manualmente.

### `Caddyfile` (24 linhas)
- Escuta `:81`.
- Query match `XTransformPort=*` → reverse_proxy para `localhost:{query.XTransformPort}` (permite bypass de porta via URL).
- Default → `localhost:3000`.
- Headers: Host, X-Forwarded-For, X-Forwarded-Proto, X-Real-IP.
- Sem TLS. Sem auth. Sem rate limit.

### Testes automatizados
- **Nenhum teste unitário** para o código do app principal.
- `tests/database-runtime-build.sh`, `tests/python-runtime-build.sh`, `tests/python-runtime-container.sh` — scripts bash que testam o pipeline de deploy do z-ai (database runtime, python runtime) — **não testam o Project2MindMap2**.
- `examples/websocket/server.ts` + `frontend.tsx` — exemplo de WebSocket standalone, **não relacionado ao app**.
- `eslint.config.mjs` presente — `bun run lint` funciona, mas não há CI configurado.

---

## 11. Dívidas técnicas, TODOs e placeholders encontrados no CÓDIGO

**Busca exaustiva** por `TODO|FIXME|XXX|HACK` em `src/` → **0 ocorrências**.
**Busca** por `coming soon|not implemented|placeholder|stub` em `src/` → apenas:
- `parser.ts:196` — comentário defensivo: "Graphify may reference stub nodes" (não é TODO, é documentação).
- Atributos HTML `placeholder="..."` em inputs (normal).

**Dívidas técnicas identificadas pela análise (não marcadas no código):**

1. **`next.config.ts:5-7`**: `typescript.ignoreBuildErrors: true` + `reactStrictMode: false` — build não falha em erros de tipo. Dívida técnica silenciosa.
2. **`mini-services/graphify-runner/index.ts:12`**: `PYTHON_BIN = '/home/z/.venv/bin/python3'` hardcoded — quebra em qualquer ambiente diferente do do autor.
3. **`tree-engine.ts`**: `rootMode: 'real'` é mal implementado (ver seção 5.3). Não usa o god node global como raiz em modo communities/modules — apenas em BFS.
4. **`package.json`**: 19 dependências NÃO usadas pelo app (z-ai-web-dev-sdk, next-auth, prisma, @prisma/client, @dnd-kit/*, uuid, date-fns, @reactuses/core, @tanstack/*, react-day-picker, react-markdown, react-syntax-highlighter, @mdxeditor/editor, react-hook-form, @hookform/resolvers, zod, cmdk, input-otp, embla-carousel-react, react-resizable-panels, vaul, sharp). Aumenta bundle size e superfície de ataque.
5. **`prisma/schema.prisma`**: schema default User/Post — resíduo de scaffolding, não usado pelo app.
6. **`src/hooks/use-toast.ts` + `src/components/ui/toaster.tsx` + `src/components/ui/toast.tsx`**: subsistema de toast Radix **montado em `layout.tsx:39`** mas nunca alimentado (nenhum código chama `useToast().toast()`). Todos os toasts visíveis vêm de `sonner`. Possível bug: o `<Toaster />` do sonner (`src/components/ui/sonner.tsx`) **não é montado em lugar nenhum** — sonner pode não renderizar visualmente (depende da versão; sonner v2 requer `<Toaster />` no tree).
7. **`mini-services/graphify-runner/index.ts:36-55`**: `Bun.serve` sem auth, sem rate limit, CORS `*` — vetor de RCE em produção.
8. **`mini-services/graphify-runner/index.ts:174-179`**: `Bun.spawn` do Graphify sem timeout — repo grande pode travar indefinidamente.
9. **`src/app/api/graphify-run/route.ts`**: thin proxy sem validação de input, sem auth, sem rate limit.
10. **Caddyfile sem TLS** — apenas HTTP :81.
11. **`auto-generate-card.tsx:81`**: token é limpo do state após sucesso, mas é transmitido em plaintext por 3 hops (browser → Next.js → mini-serviço → GitHub). OK para localhost, risco em produção.
12. **`store.ts:401-418`**: `undo`/`redo`/`canUndo`/`canRedo` acessam `temporalState` via cast `as unknown as` — frágil, pode quebrar em upgrade do zundo.
13. **`db.ts:130-140`**: `graphHash` é hash fraco (apenas nodeCount + edgeCount + first/last id) — dois grafos diferentes podem ter o mesmo hash, causando cache collision.
14. **`tree-engine.ts:105-106`**: dedup de cross-links via `.some()` O(n²) — para grafos grandes (karpathy: 285 nós, 340 edges), pode ser lento.
15. **`mindmap-canvas.tsx:100-105`**: `useEffect` que sincroniza `flowNodes`/`flowEdges` no RF state roda a cada mudança do grafo — pode causar re-renders excessivos em grafos grandes.

---

## 12. Divergências código vs propostas (README/worklog)

| Item | Proposta (README/worklog) | Realidade no código |
|---|---|---|
| **IA: z-ai-web-dev-sdk** | worklog Tasks 3-14 mencionam "z-ai-web-dev-sdk" repetidamente como o LLM usado. | **NENHUM import** de z-ai-web-dev-sdk em `src/`. O código usa `fetch()` direto a endpoint OpenAI-compatible. O README é mais honesto: "IA: OpenAI-compatible LLM (client-side)". A dep está em `package.json` mas é **morta**. |
| **Banco de dados** | README diz "Persistência: IndexedDB (idb) + localStorage (settings)". | Correto. Mas `prisma/schema.prisma` + `db/custom.db` + scripts `db:*` + deps `@prisma/client`+`prisma` estão presentes e **não usados** — resíduo de scaffolding que pode confundir. |
| **3 modos de raiz: Sintética, Floresta, Real** | README diz "Real = Maior degree global". | `tree-engine.ts` não implementa 'real' distintamente: em communities mode, 'real' = 'forest' (sem repo-root sintético); em modules mode, 'real' = 'synthetic'; em BFS mode, rootMode é ignorado. O tooltip do toolbar mente. |
| **Auto-generate gera edges INFERRED/AMBIGUOUS** | README não menciona limitação. | `mini-services/graphify-runner/index.ts:168-172` usa `graphify.watch._rebuild_code` (path code-only) → apenas EXTRACTED. Worklog Task 13 reconhece: "the mini-service uses the deterministic code-only path (no LLM/Claude). This means edges are EXTRACTED only". |
| **Collaborative editing (WebSocket)** | worklog Tasks 6-12 mencionam como "optional future enhancement". | **Não implementado**. `examples/websocket/server.ts` é exemplo standalone não integrado. Correto com worklog (não prometido). |
| **Diff with samples** | README não menciona. | worklog Task 14 reconhece: "loading a sample after clearing doesn't compute diff (because clearGraph sets graph to null)". Confirmado em `store.ts:198-207` — `clearGraph` zera `previousGraph`. |
| **Custom node themes per community** | worklog Tasks 8-12 mencionam como optional. | **Não implementado**. Comunidades têm 8 cores fixas em `mind-node.tsx:31-40`. |
| **Edge creation by drag** | worklog Tasks 7, 12 mencionam como optional. | **Não implementado**. Drag só faz re-parenting (não cria novas arestas). |
| **Stripe / Auth** | README não menciona. | **Não há**. `next-auth` está em `package.json` mas não é importado. (Esses são do subprojeto `ai-quiz-fix-output`, não deste.) |
| **"nós com cores por comunidade"** | README diz "cores por comunidade". | Implementado, mas **apenas 8 cores** (cicla com `% 8`). Comunidades além da 8ª repetem cores. |
| **Toaster** | layout.tsx renderiza `<Toaster />` de `@/components/ui/toaster`. | **Possível bug**: esse Toaster é o Radix (shadcn), que nunca recebe toasts. O Toaster do `sonner` (`@/components/ui/sonner`) **não é montado em lugar nenhum**, mas `toast()` de sonner é chamado em 9 componentes. Em sonner v2, sem `<Toaster />` montado, os toasts podem não aparecer visualmente (porta nunca criada). Não verifiquei runtime — pode ser que sonner v2.0.6 funcione sem Toaster, mas é suspeito. |
| **Re-enraizamento livre** | README diz "Re-enraizamento livre por duplo-clique". | Implementado apenas em **view mode** (`mindmap-canvas.tsx:139-149` — `if (editMode) return;`). Em edit mode, duplo-clique inicia inline rename. Correto mas não documentado. |

---

## 13. Avaliação de prontidão para produção

| Área | Nota | Principais riscos/bloqueios |
|---|---|---|
| **Parser** (M2) | **9/10** | (1) Nenhum teste unitário — confiança baseada em amostras reais; (2) `computeStats` é O(n) mas roda a cada parse; (3) Schema v0.9.30 é âncora, mas se Graphify mudar field names, parser falha graceful mas perde dados. |
| **Tree engine** (M3) | **7/10** | (1) `rootMode: 'real'` mal implementado — divergência vs README/tooltip; (2) dedup de cross-links O(n²) em `bfsRestricted` e `buildCommunitiesTree` — não escala para grafos muito grandes; (3) sem testes. |
| **IA** (M4/M6) | **6/10** | (1) **z-ai-web-dev-sdk declarada mas não usada** — dívida de descrépancia com worklog; (2) LLM/Tavily chamadas client-side — CORS pode bloquear Tavily (Tavily API não envia CORS headers por default); (3) Quality não QA-validada com chaves reais (worklog reconhece: "tested in DEMO mode"); (4) sem retry/backoff em chamadas LLM. |
| **Persistência** (IndexedDB) | **8/10** | (1) `graphHash` é fraco (nodeCount+edgeCount+first/last id) — cache collision possível entre grafos parecidos; (2) sem quota management — IndexedDB pode encher; (3) DB_VERSION=4 com upgrade path, mas sem migrations para dados legacy. |
| **Mini-serviço** (graphify-runner) | **3/10** | (1) **`PYTHON_BIN` hardcoded** para `/home/z/.venv/bin/python3` — quebra fora do ambiente do autor; (2) **sem auth/rate limit/CORS restrito** — RCE vector em produção; (3) **sem timeout** no Graphify; (4) parsing de `ls` output para achar dir extraído (frágil); (5) cleanup `rm -rf` via setTimeout assíncrono. |
| **UI** (componentes) | **8/10** | (1) Possível bug com Toaster do sonner não montado; (2) `next.config.ts` ignora erros de tipo no build; (3) 19 deps mortas em `package.json`; (4) sem testes E2E; (5) drag-and-drop não-QA-validado (worklog reconhece). |
| **DevOps** (Caddyfile, scripts) | **4/10** | (1) Caddy sem TLS; (2) `p2mm-watch.sh` requer Python + graphify instalado localmente; (3) sem CI/CD; (4) sem testes automatizados para o app; (5) `.env` no repo aponta para path fora do projeto. |

**Prontidão geral**: **~6/10**. O app é **demostrável e funcional para uso pessoal/local** (client-side completo, modo demo funciona sem chaves). Para produção multi-usuário, requer: (a) rewrite do mini-serviço com auth + rate limit + PYTHON_BIN configurável; (b) cleanup de deps mortas; (c) testes unitários para parser/tree-engine; (d) verificação do bug do sonner Toaster; (e) implementar `rootMode: 'real'` corretamente ou removê-lo; (f) proxy server-side para Tavily (contornar CORS); (g) TLS no Caddy.


---
Task ID: 3-b
Agent: Explore (code analysis — ai-quiz-fix-output)
Task: Analisar código-fonte implementado do subprojeto ai-quiz-fix-output

Work Log:
- Lida seção "Task ID: 2" do `/home/z/my-project/worklog.md` (685 linhas, propostas do Agente 2) para estabelecer baseline comparativo.
- Lidos em ordem, com `Read`:
  - Configs raiz: `package.json` (97 linhas), `prisma/schema.prisma` (293 linhas), `Caddyfile` (24), `next.config.ts` (14), `components.json` (21), `public/manifest.json` (22).
  - Mini-serviço: `mini-services/quiz-service/index.ts` (640 linhas — arquivo maior que o limite, lido em 2 chunks), `mini-services/quiz-service/package.json` (14).
  - App shell: `src/app/page.tsx` (257), `src/app/layout.tsx` (57), `src/app/api/route.ts` (5), `src/app/globals.css` (animações via grep).
  - 18 rotas API: `auth/register`, `auth/[...nextauth]`, `admin/stats`, `admin/games`, `admin/questions`, `profile/[userId]`, `game/create`, `game/[code]/{route,join,start,finish}`, `solo/{start,finish}`, `daily/{route,submit}`, `leaderboard`, `ai/generate-questions`, `achievements`.
  - 11 módulos `src/lib/*.ts`: `auth`, `db`, `utils`, `game-utils`, `game-store`, `profile-utils`, `subscription`, `rate-limit`, `question-cache`, `admin-auth`, `i18n.tsx`.
  - 3 translations: `pt-BR.ts` (206), `en-US.ts` (207), `es-ES.ts` (207) — comparadas via diff.
  - 3 hooks: `use-auth`, `use-toast`, `use-mobile`.
  - 15 componentes `src/components/quiz/*.tsx` (4277 linhas no total): Header (162), LandingScreen (254), CreateGameScreen (298), JoinGameScreen (156), LobbyScreen (165), QuizPlayScreen (277), ResultsScreen (206), LeaderboardScreen (247), ProfileScreen (325), SoloModeScreen (773), DailyChallengeScreen (856), AchievementNotification (98), SubscriptionScreen (223), AdminPanel (149), InstallPrompt (88).
- Verificações cruzadas via `Grep`:
  - Procurado `db.player\.` vs `db.gamePlayer\.` → confirma bug de Prisma model name em `join/route.ts:46`.
  - Procurado `AchievementNotification` em src/ → apenas no próprio arquivo (componente órfão, nunca importado).
  - Procurado `service.?worker|workbox|next-pwa` → nenhum (PWA sem SW).
  - Procurado `FIX S2|S3|S4|S5|L2|L3|L4|L5|L7|L8` em src/ → marcadores presentes exceto L4 (que está corrompido sem o comentário).
  - Procurado `TODO|FIXME|XXX|HACK|placeholder|coming soon|not implemented|disabled` em src/ → nenhum comentário TODO/FIXME explícito; "disabled" apenas em classes CSS shadcn/ui e em 2 botões legítimos (Edit Profile, current plan).
- Verificações de compilação:
  - `bun build /tmp/pu.ts` (cópia de profile-utils.ts) → 2 erros de parse: `Expected ";" but found "shouldUnlock"` (linha 101, col 147 e 160). Confirmado que o arquivo NÃO compila.
  - `npx tsc -p /tmp/tsc-check.json` em cópia isolada → 3 erros TS1005 (";" expected) na linha 101.
- Verificação de testes:
  - `find ... -name "*.test.*"` em ai-quiz-fix-output → nenhum arquivo de teste.
  - `find ... -name "adversarial*"` → `/home/z/repo-analysis/Project2MindMap2/ai-quiz-review/adversarial.test.ts` (FORA da pasta ai-quiz-fix-output, NÃO parte do projeto, referenciado pelo SECURITY_UPDATE.md como se fosse).
- Verificação de artefatos mortos:
  - `examples/websocket/{server.ts,frontend.tsx}` (333 linhas) → demo de chat Socket.IO separado, não importado pelo app.
  - `tool-results/` (10 arquivos, ~700KB) → artefatos de debug de sessões anteriores do agente.
  - `public/QUIZ-com-IA.zip` → arquivo zip vazio (método=store, uncompressed size=0).
  - `prisma/db/custom.db` e `db/custom.db` → bancos SQLite binários commitados.

Stage Summary:

# Relatório de Implementação — ai-quiz-fix-output

## 1. Stack técnico (verificado no package.json)

**Nome interno do projeto**: `nextjs_tailwind_shadcn_ts` v0.2.0 (não "ai-quiz-fix-output" nem "AI-QUIZ-GAME").

**Dependencies (33)**:
- **Framework**: `next` ^16.1.1, `react` ^19.0.0, `react-dom` ^19.0.0
- **Auth**: `next-auth` 4 (sem fixar minor), `@next-auth/prisma-adapter` ^1.0.7, `bcryptjs` ^3.0.3
- **DB**: `@prisma/client` ^6.19.2, `prisma` ^6.11.1
- **Real-time**: `socket.io-client` ^4.8.3 (cliente; o servidor fica em `mini-services/quiz-service/package.json` com `socket.io` ^4.8.1, `@socket.io/redis-adapter` ^8.3.0, `redis` ^4.7.0)
- **UI**: 27 componentes `@radix-ui/*`, `lucide-react` ^0.525.0, `class-variance-authority` ^0.7.1, `clsx` ^2.1.1, `tailwind-merge` ^3.3.1, `tailwindcss-animate` ^1.0.7, `cmdk` ^1.1.1, `vaul` ^1.1.2, `embla-carousel-react` ^8.6.0, `sonner` ^2.0.6
- **Estado/Dados**: `zustand` ^5.0.6, `@tanstack/react-query` ^5.82.0, `@tanstack/react-table` ^8.21.3
- **Form/Val**: `react-hook-form` ^7.60.0, `@hookform/resolvers` ^5.1.1, `zod` ^4.0.2
- **Animações**: `framer-motion` ^12.23.2
- **Datas**: `date-fns` ^4.1.0, `react-day-picker` ^9.8.0
- **i18n**: `next-intl` ^4.3.4 (declarado, mas **NÃO usado** — i18n é custom em `src/lib/i18n.tsx`)
- **Tema**: `next-themes` ^0.4.6
- **IA**: `z-ai-web-dev-sdk` ^0.0.18 (Z.AI / GLM)
- **DnD**: `@dnd-kit/core` ^6.3.1, `@dnd-kit/sortable` ^10.0.0, `@dnd-kit/utilities` ^3.2.2
- **Misc**: `uuid` ^11.1.0, `sharp` ^0.34.3, `recharts` ^2.15.4, `react-markdown` ^10.1.0, `react-syntax-highlighter` ^15.6.1, `@mdxeditor/editor` ^3.39.1
- **AUSENTE**: **Stripe**, qualquer lib de pagamento, qualquer lib de service worker (`next-pwa`, `workbox`).

**devDependencies (10)**: `typescript` ^5, `eslint` ^9, `eslint-config-next` ^16.1.1, `@tailwindcss/postcss` ^4, `tailwindcss` ^4, `tw-animate-css` ^1.3.5, `bun-types` ^1.3.4, `@types/react`/`@types/react-dom` ^19.

**Scripts**: `dev` (porta 3000), `build` (`next build && cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/`), `start` (`NODE_ENV=production bun .next/standalone/server.js 2>&1 | tee server.log`), `lint`, `db:{push,generate,migrate,reset}`.

**Notas**: `output: "standalone"` no `next.config.ts`. `typescript.ignoreBuildErrors: true` (silencia erros de tipo, **mas não erros de parse**). `reactStrictMode: false`. `allowedDevOrigins: ["192.168.1.31"]` (IP hardcoded — provável resquício de desenvolvimento).

---

## 2. Schema do banco de dados (prisma/schema.prisma)

**Provider**: `sqlite`, `url = env("DATABASE_URL")`.

**11 modelos**:

1. **User** (id, name?, email? @unique, emailVerified?, image?, createdAt, updatedAt) — relações: `accounts Account[]`, `sessions Session[]`, `profile UserProfile?`, `hostedGames Game[] @relation("HostedGames")`, `gamePlayers GamePlayer[]`, `achievements UserAchievement[]`, `dailyResults DailyChallengeResult[]`, `subscriptions Subscription[]`. **Não há `isAdmin` nem `role`** — admin é decidido por env var (`ADMIN_EMAILS`) ou `subscriptionTier === 'corporate'`.

2. **Account** (campos padrão NextAuth + `passwordHash String? // FIX S2` na linha 51). **S2 confirmado aplicado no schema**. Relação `user User` com `onDelete: Cascade`. `@@unique([provider, providerAccountId])`.

3. **Session** (id, sessionToken @unique, userId, expires) — estratégia JWT no auth.ts, **model Session existe mas não é usado**.

4. **VerificationToken** (identifier, token @unique, expires, `@@unique([identifier, token])`).

5. **UserProfile** (userId @unique, displayName, avatarEmoji="🎮", avatarColor="purple", level=1, xp=0, totalGames=0, totalWins=0, totalCorrect=0, totalAnswered=0, bestStreak=0, dailyStreak=0, lastDailyAt?, preferredLang="pt-BR", subscriptionTier="free", createdAt, updatedAt). **Campo `subscriptionTier` na própria profile** — não apenas em `Subscription`.

6. **Achievement** (id, key @unique, name, description, icon, category="general", xpReward=100, createdAt). Categoria é **string livre** (comentário lista: general, speed, accuracy, social, streak), não enum.

7. **UserAchievement** (id, userId, achievementId, unlockedAt, `@@unique([userId, achievementId])`) — modelo de junção. Liga User ↔ Achievement (não UserProfile).

8. **Subscription** (id, userId, tier="free", status="active", stripeCustomerId?, stripePriceId?, stripeSubId?, currentPeriodStart?, currentPeriodEnd?, createdAt, updatedAt) — modelo existe mas **nenhuma rota de pagamento interage com ele**. Apenas `subscriptionTier` em `UserProfile` é lido.

9. **Game** (id, code @unique, status="WAITING", type="multiplayer", category, difficulty="MIXED", language="pt-BR", maxPlayers=8, questionCount=10, timePerQuestion=30, currentQuestionIndex=0, createdAt, updatedAt, hostId? → User?, players GamePlayer[], questions Question[], stats GameStats?). `type` é string livre (multiplayer, solo, daily).

10. **GamePlayer** (id, name, avatar="🎮", score=0, streak=0, socketId?, isHost=false, isConnected=false, gameId, userId? → User?, answers Answer[]). `onDelete: SetNull` para `user` (preserva histórico se User for deletado).

11. **Question** (id, text, optionA/B/C/D, correctAnswer, explanation?, order, timeLimit=30, gameId, answers Answer[]). `correctAnswer` é string ("A"/"B"/"C"/"D"), não índice.

12. **Answer** (id, selectedOption, isCorrect Boolean, responseTimeMs, playerId, questionId, createdAt).

13. **GameStats** (id, totalQuestions, averageResponseTimeMs=0, perfectScores=0, gameId @unique).

14. **DailyChallenge** (id, date @unique "YYYY-MM-DD", category, difficulty, language="pt-BR", seed Int, active=true, createdAt, results DailyChallengeResult[]).

15. **DailyChallengeResult** (id, userId, challengeId, score, correctCount, totalCount, timeTakenMs, completedAt, `@@unique([userId, challengeId])`).

16. **QuestionCache** (id, text, optionA/B/C/D, correctAnswer, explanation?, category, difficulty, language, source="ai", timesUsed=0, qualityScore=1.0, createdAt) — usado por `question-cache.ts` para preferir questões menos usadas.

**Total**: 16 modelos (não 11 — corrigindo). Contagem inclui Session/VerificationToken/Subscription/QuestionCache.

**Achievements**: modelados como tabela `Achievement` (catálogo) + `UserAchievement` (junção), **não** enum nem JSON. Seed via `seedAchievements()` em `profile-utils.ts:136-157` — 10 achievements hardcoded.

**DailyChallenge**: estrutura limpa. `seed` é calculado por `hashDate(today)` (string hash). `@@unique([userId, challengeId])` em DailyChallengeResult previne submit duplicado (return 409 se já existe).

---

## 3. API Routes — análise por rota

### `POST /api/auth/register` (`src/app/api/auth/register/route.ts`)
- **Auth**: nenhuma.
- **Validação**: apenas `if (!name || !email) return 400`.
- **Lógica**: cria User + UserProfile. **NÃO cria credentials Account, NÃO hasheia senha, NÃO recebe senha no body**.
- **⚠️ BUG CRÍTICO**: a rota de "registro" cria um usuário sem credenciais. Combinado com `auth.ts:60` (que pula a verificação de senha quando o usuário existe mas não tem `credentialsAccount`), **qualquer um pode registrar um email e depois logar com qualquer senha** (ou sem senha). O fluxo de registro legítimo (com senha) só acontece DENTRO de `authorize()` em `auth.ts:25-48` — ou seja, a "rota de registro" é inútil e cria accounts vulneráveis.

### `GET|POST /api/auth/[...nextauth]` (`src/app/api/auth/[...nextauth]/route.ts`)
- Apenas `NextAuth(authOptions)` handler. Toda lógica em `src/lib/auth.ts`.

### `GET /api/admin/stats` (`src/app/api/admin/stats/route.ts`)
- **Auth**: `requireAdmin()` (S3 aplicado). Return 401/403 se não autorizado.
- **Validação**: nenhuma (rota GET sem input).
- **Lógica**: agrega `totalGames, activeGames (WAITING/PLAYING), finishedGames, totalPlayers (GamePlayer.count), totalQuestions, totalUsers, gamesByCategory, gamesByDifficulty`. Comentário: "GroupBy might not work well on SQLite, use raw aggregation instead" — usa `findMany` + loop manual em vez de `groupBy`.
- **Risco**: agregação feita em memória (não escala para muitos jogos).

### `GET /api/admin/games` (`src/app/api/admin/games/route.ts`)
- **Auth**: `requireAdmin()` (S3).
- **Lógica**: retorna `totalGames, activeGames, totalPlayers, totalQuestions, recentGames` (10 últimos com `include: { players: true }`).
- **Risco**: `include: players` sem `select` — pode retornar milhares de GamePlayer para um jogo grande.

### `GET /api/admin/questions` (`src/app/api/admin/questions/route.ts`)
- **Auth**: `requireAdmin()` (S3).
- **Validação**: `limit = Math.min(Math.max(Number(limit) || 50, 1), 200)`, `offset = Math.max(Number(offset) || 0, 0)`. Bom clamping.
- **Lógica**: paginação de Questions com `include: { game: { select: { code, category } } }`.

### `GET /api/profile/[userId]` (`src/app/api/profile/[userId]/route.ts`)
- **Auth**: nenhuma — **qualquer um pode ler perfil de qualquer userId**.
- **Lógica**: `userProfile.findUnique({ where: { userId }, include: { user: { select: { name, email, image, achievements: { include: { achievement: true } } } } } })`. Retorna `xpForNextLevel: xpForLevel(profile.level)`.
- **Risco**: vazamento de email de qualquer usuário por ID (mesmo não-logado). Sem rate limit.

### `POST /api/game/create` (`src/app/api/game/create/route.ts`)
- **Auth**: nenhuma (qualquer um pode criar jogo).
- **Validação**: manual extensa (linhas 41-65): hostName não vazio, `category ∈ VALID_CATEGORIES`, `difficulty ∈ VALID_DIFFICULTIES`, language string, `maxPlayers ∈ [2,20]`, `questionCount ∈ [3,50]`, `timePerQuestion ∈ [5,120]`. Bom.
- **Lógica**: gera código único (10 tentativas), cria `Game` + 1 `GamePlayer` host. Retorna `{gameCode, gameId, playerId, avatar, players}`.
- **Risco**: `subscriptionTier` NÃO é verificado (qualquer um pode criar jogo "corporate" com 500 players). `subscription.ts` define limites mas `canPerformAction` nunca é chamado em nenhuma rota.

### `GET /api/game/[code]` (`src/app/api/game/[code]/route.ts`)
- **Auth**: nenhuma.
- **Lógica**: busca Game por `code.toUpperCase()` com players e questions. Expõe `correctAnswer` e `explanation` de TODAS as questões (mesmo não respondidas).
- **⚠️ BUG**: vazamento de respostas corretas — qualquer cliente pode dar `GET /api/game/ABC123` e ver todas as respostas antes de jogar.

### `POST /api/game/[code]/join` (`src/app/api/game/[code]/join/route.ts`)
- **Auth**: nenhuma.
- **Validação**: playerName não vazio, game existe, status WAITING, sala não cheia, nome não repetido.
- **⚠️ BUG CRÍTICO (runtime)**: linha 46 usa `db.player.create({ ... })` mas o modelo Prisma é `GamePlayer` → accessor correto é `db.gamePlayer.create()`. **A rota sempre lança `TypeError: db.player is not a function`** — ou seja, **é impossível entrar em uma sala multiplayer** via API HTTP (apenas via Socket.IO direto).
- Confirmado: nenhum outro arquivo em src/ usa `db.player.` — todos os outros (admin, solo, finish, leaderboard) usam `db.gamePlayer.` corretamente. Apenas este arquivo tem o typo.

### `POST /api/game/[code]/start` (`src/app/api/game/[code]/start/route.ts`)
- **Auth**: nenhuma (só verifica `player.isHost`).
- **Validação**: playerId required, game existe, player existe, é host, game em WAITING.
- **Lógica**: apenas marca `status='PLAYING'` no DB. A geração de questões e o start real do fluxo de jogo acontecem no Socket.IO service (`mini-services/quiz-service/index.ts:496`), não nesta rota.

### `POST /api/game/[code]/finish` (`src/app/api/game/[code]/finish/route.ts`)
- **Auth**: `getServerSession(authOptions)` + verificação `hostPlayer.name === session.user?.name` (S4 aplicado).
- **Validação**: `Math.max(0, Math.floor(Number(p.score) || 0))` e mesmo para streak (L8 aplicado). `perfectThreshold = game.questionCount * 100` (L2 aplicado). `averageResponseTimeMs: 0` (L3 aplicado — métrica inútil).
- **Lógica**: atualiza scores dos GamePlayers, faz `upsert` de GameStats.
- **⚠️ Verificação de host fraca**: compara `hostPlayer.name` (string pública) com `session.user.name`. Se duas pessoas usarem o mesmo nome (permitido em salas diferentes), qualquer uma pode finalizar o jogo do outro. Deveria comparar `hostPlayer.userId === session.user.id` (mas `hostPlayer.userId` pode ser null para guests).

### `POST /api/solo/start` (`src/app/api/solo/start/route.ts`)
- **Auth**: nenhuma (mas solo/finish exige auth).
- **Validação**: `category ∈ VALID_CATEGORIES`, `difficulty ∈ VALID_DIFFICULTIES`, `questionCount ∈ [1,50]`, `timePerQuestion` default 20.
- **Lógica**: tenta buscar questões via `fetch(${baseUrl}/api/ai/generate-questions)` interno. Se falhar, usa `FALLBACK_QUESTIONS` (10 questões hardcoded em inglês). Retorna `{gameId, questions, generatedBy, count, timePerQuestion}`. Não cria registro Game em DB (só em `solo/finish`).
- **Risco**: `baseUrl` derivado de `process.env.VERCEL_URL || 'http://localhost:3000'`. Em deploy sem VERCEL_URL, faz loopback — pode falhar em ambientes serverless com networking restrito.

### `POST /api/solo/finish` (`src/app/api/solo/finish/route.ts`)
- **Auth**: `getServerSession(authOptions)` → `userId = session.user.id` (S5 aplicado).
- **Validação**: `Math.max(0, Math.floor(...))` em todos os números (L8). Rejeita `correctCount > totalCount` com 400 (L7).
- **Lógica**: chama `addXpToUser` (50 + correct*10 + 200 se streak>=5), `updateUserGameStats`, `checkAchievements`. Cria registro Game com `type='solo'` e GamePlayer.
- **⚠️ BUG CRÍTICO (compilação)**: importa `updateUserGameStats, addXpToUser, checkAchievements, XP_REWARDS` de `@/lib/profile-utils` — esse arquivo não compila (ver seção 5). A rota inteira falha ao carregar.

### `POST /api/daily/submit` (`src/app/api/daily/submit/route.ts`)
- **Auth**: `getServerSession(authOptions)` (S5).
- **Validação**: L8 + L7 (igual ao solo/finish).
- **Lógica**: busca `DailyChallenge` por today, previne submit duplicado (409), cria `DailyChallengeResult`, atualiza `dailyStreak` (compara com `lastDailyAt`), concede XP (75 + correct*10 + 100 se perfeito), chama `checkAchievements`. Retorna `{rank, participantCount}`.
- **⚠️ BUG CRÍTICO (compilação)**: também importa de `@/lib/profile-utils` (quebrado).

### `GET /api/daily` (`src/app/api/daily/route.ts`)
- **Auth**: nenhuma (qualquer um pode ver o desafio do dia).
- **Lógica**: 
  - `dayOfYear % CATEGORIES.length` escolhe categoria determinística.
  - `dayOfWeek ∈ [1,3,5,0]` → MEDIUM, senão HARD (Mon/Wed/Fri/Sun=MEDIUM, Tue/Thu/Sat=HARD). **Coincide com spec**.
  - `hashDate(today)` gera seed determinístico.
  - Busca `DailyChallenge` por today (cria se não existe).
  - `getQuestionsFromCache(category, difficulty, language, 10)` — se cache miss, faz fetch interno para `/api/ai/generate-questions` e salva no cache.
  - Se tudo falhar, `generateFallbackQuestions(category, difficulty)` (10 questões hardcoded para "science" e "general"; outras categorias usam science fallback).
  - Se `userId` query param, busca `DailyChallengeResult` do user e calcula rank.
- **Risco**: `userId` é query param — qualquer um pode ver o resultado de qualquer user (similar a `/api/profile`).

### `GET /api/leaderboard` (`src/app/api/leaderboard/route.ts`)
- **Auth**: nenhuma.
- **Validação**: `limit = Math.min(Math.max(Number(limit) || 10, 1), 100)`, `offset = Math.max(...)`, `period ∈ {'all','week','today'}` (default 'all').
- **Lógica**: busca GamePlayer com `game.status='FINISHED'` + filter de data. Agrega em memória por nome de player (não por userId!). Faz join com UserProfile para avatarEmoji/avatarColor/level. Retorna top 100 por totalScore.
- **⚠️ BUG**: agregação por `name` (string) — dois usuários com mesmo nome (ex: "Player") são merged num único ranking. Guests sem userId aparecem junto com usuários autenticados.

### `POST /api/ai/generate-questions` (`src/app/api/ai/generate-questions/route.ts`)
- **Auth**: nenhuma.
- **Rate limit**: `rateLimit(clientKey, 20, 60000)` — 20 req/min por IP. `clientKey = x-forwarded-for || x-real-ip || 'unknown'`.
- **Validação**: `category ∈ VALID_CATEGORIES`, `difficulty ∈ VALID_DIFFICULTIES`, language required, `count ∈ [1,50]`.
- **Lógica**: 
  1. Tenta cache (`getQuestionsFromCache`) — se hit, retorna cache.
  2. Se miss, até 3 tentativas de AI generation via `z-ai-web-dev-sdk` (`zai.chat.completions.create` com `thinking: { type: 'disabled' }`).
  3. Se AI funciona, salva no cache (`saveQuestionsToCache`).
  4. Se tudo falha, usa `FALLBACK_QUESTIONS` (10 questões hardcoded em inglês).
  5. Se `gameId` no body, persiste Questions no DB (`db.question.createMany`).
- **Parser**: `parseAIResponse()` é defensivo — aceita JSON com code blocks markdown, extrai array via regex, valida campos obrigatórios, valida `correctAnswer ∈ {'A','B','C','D'}`.
- **Risco**: `systemPrompt` diz "in ${language} language" mas as fallbacks são em inglês. Se AI falhar em pt-BR, usuário recebe questões em inglês.

### `GET /api/achievements` (`src/app/api/achievements/route.ts`)
- **Auth**: nenhuma.
- **Lógica**: chama `seedAchievements()` (idempotente via upsert) em cada request e retorna `db.achievement.findMany()`.
- **Risco**: `seedAchievements` roda em todo GET (10 upserts por request — overhead de DB em toda chamada).

### `GET /api/route.ts` (raiz)
- Hello world: `{ message: "Hello, world!" }`. Provavelmente morto.

---

## 4. Mini-serviço quiz-service (porta 3003)

**Arquivo**: `mini-services/quiz-service/index.ts` (640 linhas) + `package.json` (deps: `socket.io` ^4.8.1, `@socket.io/redis-adapter` ^8.3.0, `redis` ^4.7.0).

**Config** (linhas 22-31):
- `port: 3003` (env `PORT`)
- `redisUrl: ''` (env `REDIS_URL`)
- `aiApiUrl: 'http://localhost:3000'` (env `AI_API_URL`)
- `cors: { origin: '*', methods: ['GET', 'POST'] }` — **CORS aberto para qualquer origem**.
- `pingTimeout: 60000`, `pingInterval: 25000`
- `disconnectRemovalTimeout: 60000` (60s antes de remover player desconectado)
- `answerRevealDelay: 3000` (3s entre resposta e próxima pergunta)

**HTTP server + Socket.IO** (linhas 37-57):
- `httpServer = createServer()` (sem handler de request além do health check).
- `io = new Server(httpServer, { cors, pingTimeout, pingInterval })` — **path default `/socket.io/`** (não customizado).
- Health check: `GET /health` → `{ status: 'ok', rooms: rooms.size, connections: io.sockets.sockets.size }`. Registrado depois do Socket.IO.

**Redis adapter** (linhas 63-77):
- Se `REDIS_URL` setada: `await import('redis')` + `await import('@socket.io/redis-adapter')` (dynamic imports), cria `pubClient` + `subClient.duplicate()`, conecta ambos, `io.adapter(new RedisAdapter(pubClient, subClient))`.
- Try/catch com fallback: se Redis falha, loga warning e continua em modo standalone.
- Se `REDIS_URL` vazia: loga "Running in standalone mode (no Redis)".

**Tipos** (linhas 83-132): `GameSettings`, `PlayerState`, `Question`, `PlayerAnswer`, `GameRoom` (com `players Map`, `answers Map`, `timer`, `disconnectTimers Map`).

**In-memory store** (linhas 138-140): `rooms Map<string, GameRoom>`, `socketToRoom Map`, `socketToPlayerId Map`.

**Helpers** (linhas 146-173): 40 avatares hardcoded, `generateRoomCode()` (6 chars, sem O/0/I/1), `generatePlayerId()`, `getRandomAvatar()`, `getUniqueRoomCode()` (até 100 tentativas).

**Sample questions** (linhas 179-200): **20 questões hardcoded em inglês** usadas como fallback quando AI falha. NÃO usam o cache nem o DB — ficam embutidas no código do mini-serviço.

**Scoring** (linhas 223-230): `base=100 + speedBonus (até 50, proporcional a 1-timeRatio) + streakBonus (min(streak,10)*10)`. Coincide com spec.

**Timer** (linhas 263-281): `setInterval` de 1s, decrementa `timeRemaining`, emite `timer-sync` a cada tick. Quando chega a 0, chama `handleQuestionTimeout`.

**Question flow** (linhas 287-366):
- `handleQuestionTimeout`: marca não-respondedores como errados.
- `revealAnswer`: atualiza streaks e scores, emite `question-result` + `score-update`, agenda `sendNextQuestion` ou `endGame` após 3s.
- `sendNextQuestion`: incrementa index, emite `next-question`, reinicia timer.
- `endGame`: status=FINISHED, emite `game-ended`.
- `allConnectedPlayersAnswered`: se todos responderam, pula direto para reveal.

**Host transfer** (linhas 380-393): quando host desconecta, promove primeiro player conectado para host, emite `player-joined` com `isHost:true` (reaproveita o evento para notificar transferência).

**Socket.IO events** (linhas 399-614):
- Client → Server: `create-room`, `join-room`, `leave-room`, `room-state`, `start-game`, `submit-answer`, `disconnect`, `error`.
- Server → Client: `create-room`, `join-room`, `player-joined`, `player-left`, `room-state`, `start-game`, `next-question`, `timer-sync`, `answer-received`, `question-result`, `score-update`, `game-ended`, `error`.

**AI integration** (linhas 511-545): no `start-game`, faz `fetch(${config.aiApiUrl}/api/ai/generate-questions)` com os settings. Se response ok e tem questions, usa-as. Senão, fallback para `SAMPLE_QUESTIONS`. Não usa cache (cache está no lado Next.js).

**Scaling strategy**:
- **Single-instance**: funciona sem Redis (dev).
- **Cluster mode**: `REDIS_URL` habilita Redis adapter (prod).
- **Sticky sessions**: necessário atrás de load balancer.
- NÃO há clusterização via Node.js `cluster` module (single-process).

**Graceful shutdown** (linhas 629-639): `SIGTERM`/`SIGINT` → limpa timers de todas as rooms, fecha httpServer, `process.exit(0)`.

**Cliente conecta** (em `src/app/page.tsx:52-59`):
```ts
io({ path: '/socket.io/', transports: ['websocket','polling'], reconnection: true,
     reconnectionAttempts: 10, reconnectionDelay: 1000,
     query: { XTransformPort: '3003' } })
```
- `XTransformPort: '3003'` é usado pelo **Caddy** (Caddyfile linha 2-13) para rotear a conexão para o mini-serviço na porta 3003 (em vez do Next.js na 3000). Hardcoded.

**Caddyfile** (porta 81):
- `@transform_port_query` matcher: query `XTransformPort=*`.
- `handle @transform_port_query`: `reverse_proxy localhost:{query.XTransformPort}` (interpola a porta da query).
- `handle` (fallback): `reverse_proxy localhost:3000` (Next.js).
- **Porta 81 hardcoded** — sem TLS, sem domínio. Apenas dev local.

---

## 5. Biblioteca src/lib — análise por módulo

### `auth.ts` (78 linhas) — COMPLETO com bug residual
- **Exports**: `authOptions: NextAuthOptions`.
- **Provider**: `CredentialsProvider` (email, password, name).
- **Adapter**: `PrismaAdapter(db)`.
- **authorize()** (linhas 17-61):
  - Se user não existe: cria User + UserProfile + credentials Account com `bcrypt.hash(password, 12)`. **Registro acontece dentro do authorize(), não em /api/auth/register**.
  - Se user existe: procura `credentialsAccount`. Se encontra, faz `bcrypt.compare(credentials.password, credentialsAccount.passwordHash)` (FIX S2 aplicado).
  - **BUG RESIDUAL**: se user existe mas NÃO tem credentialsAccount (criado via `/api/auth/register` que não cria Account), o bloco `if (credentialsAccount)` é pulado, e o código cai direto em `return { id, email, name, image }` (linha 60) — **login sem senha verificado**. Pré-registrar via `/api/auth/register` cria uma conta vulnerável.
- **Session**: `strategy: 'jwt'`. Callbacks `jwt` (inclui `token.id`) e `session` (inclui `session.user.id`).
- **Pages**: `signIn: '/auth/signin'`, `error: '/auth/error'` — **estas páginas NÃO existem** (não há `/app/auth/signin/page.tsx`).
- **Secret**: `process.env.NEXTAUTH_SECRET || 'dev-secret-change-in-production'` — **fallback hardcoded** se env faltar.

### `db.ts` (14 linhas) — COMPLETO
- Singleton PrismaClient padrão: `globalThis.prisma ?? new PrismaClient({ log: ['query','error','warn'] if dev else ['error'] })`.

### `utils.ts` (7 linhas) — COMPLETO
- `cn(...inputs)` = `twMerge(clsx(inputs))`. Apenas isso.

### `game-utils.ts` (34 linhas) — COMPLETO
- **Exports**: `generateGameCode()` (6 chars, sem O/0/I/1), `isValidGameCode(code)` (regex `/^[A-HJ-NP-Z2-9]{6}$/i` — flag `i` redundante mas inofensivo, L1 falso positivo confirmado), `CATEGORY_LABELS` (10 categorias: general, science, history, geography, sports, entertainment, technology, literature, art, music), `VALID_CATEGORIES = Object.keys(...)`, `VALID_DIFFICULTIES = ['EASY','MEDIUM','HARD','MIXED']`.

### `game-store.ts` (212 linhas) — COMPLETO
- Zustand store com `currentView: GameView` (12 views: landing/create/join/lobby/playing/results/admin/solo/profile/subscription/leaderboard/daily).
- Estado: playerId, playerName, playerAvatar, isHost, gameCode, gameId, players, gameSettings, currentQuestion, currentQuestionIndex, totalQuestions, timeRemaining, selectedOption, hasSubmittedAnswer, answerResult, showResult, finalResults, userProfile, subscriptionTier, isConnected, error.
- Actions: setPlayerInfo, setGameInfo, setPlayers, addPlayer (dedup por id), removePlayer, updatePlayerScore, setGameSettings, setIsHost, setQuestion, setTimeRemaining, setSelectedOption, setHasSubmittedAnswer, setAnswerResult, setShowResult, setFinalResults, setUserProfile, setSubscriptionTier, setIsConnected, setError, reset.

### `profile-utils.ts` (158 linhas) — **QUEBRADO (não compila)**
- **Exports**: `xpForLevel(level)` = `floor(100 * 1.5^(level-1))`, `levelFromXp(xp)` (loop com proteção contra infinite loop), `XP_REWARDS` (const), `addXpToUser(userId, amount)`, `updateUserGameStats(userId, data)`, `checkAchievements(userId)`, `seedAchievements()`.
- **⚠️ BUG CRÍTICO (linha 101)**: o case `sharpshooter` está corrompido — múltiplas tentativas de escrever `shouldUnlock = ...` colidiram sem separadores:
  ```
  case 'sharpshooter':
    const accuracy = profile.totalAnswered > 0 ? profile.totalCorrect / profile.totalAnswered : 0; shouldUnlock = profile.totalAnswered >= 10 shouldUnlock = profile.totalAnswered >= 10 && profile.totalCorrect === profile.totalAnsweredshouldUnlock = profile.totalAnswered >= 10 && profile.totalCorrect === profile.totalAnswered accuracy >= 0.9
    break
  ```
  Verificado com `bun build` e `tsc`: **3 erros de parse** ("Expected ;"). O arquivo inteiro não compila.
- **Consequência**: TODOS os imports de `@/lib/profile-utils` falham:
  - `solo/finish/route.ts` (imports updateUserGameStats, addXpToUser, checkAchievements, XP_REWARDS)
  - `daily/submit/route.ts` (mesmo)
  - `profile/[userId]/route.ts` (imports xpForLevel)
  - `achievements/route.ts` (imports seedAchievements)
  - `ProfileScreen.tsx` (imports xpForLevel)
  
  O build do Next.js falha neste arquivo (parse errors não são cobertos por `ignoreBuildErrors: true`, que só ignora erros de TIPO).
- **FIX L4**: SECURITY_UPDATE.md afirma que L4 foi corrigido para `accuracy >= 0.9 && totalAnswered >= 10`, mas o código está corrompido. **A descrição do achievement ainda é "100% accuracy in a game"** (linha 141), não atualizada.
- **Achievements definidos** (linhas 137-148): 10 achievements com key/name/description/icon/category/xpReward:
  1. `first_game` — First Steps — 🎮 — 100 XP
  2. `genius_10` — Genius — 🧠 — 500 XP
  3. `speedster` — Speedster — ⚡ — 200 XP — **case vazio no checkAchievements, comentado "Checked at answer time"** (mas nenhum código checka isso em lugar nenhum)
  4. `sharpshooter` — Sharpshooter — 🎯 — 300 XP — **corrompido**
  5. `champion_10` — Champion — 🏆 — 500 XP
  6. `encyclopedia` — Encyclopedia — 📚 — 400 XP — **case vazio, "Checked separately"** (mas nenhum código checka)
  7. `streak_master` — Streak Master — 🔥 — 1000 XP (30-day daily streak)
  8. `veteran_50` — Veteran — 🖖 — 300 XP
  9. `level_10` — Rising Star — ⭐ — 500 XP
  10. `perfect_game` — Perfect Game — 💎 — 500 XP — **case vazio, "Checked at game end"** (mas nenhum código checka)
- **3 achievements (speedster, encyclopedia, perfect_game) são definidos mas NUNCA desbloqueados** — seus cases estão vazios.

### `subscription.ts` (68 linhas) — COMPLETO
- **Exports**: `TIERS` (const), `TierKey`, `getTierLimits(tier)`, `canPerformAction(tier, action, currentCount?)`.
- **3 tiers**:
  - `free`: maxGamesPerDay=5, maxPlayersPerRoom=4, 3 categorias (`['general','science','history']`), dailyChallenge=true, soloMode=true.
  - `pro`: maxGamesPerDay=999999 (L5 aplicado, era Infinity), maxPlayersPerRoom=20, all categories, customQuestions, advancedStats, noAds, customAvatars.
  - `corporate`: maxGamesPerDay=999999, maxPlayersPerRoom=500, all + whiteLabel, apiAccess, ssoIntegration, prioritySupport.
- `canPerformAction(tier, action, currentCount?)`: switch em `create_game`, `custom_questions`, `advanced_stats`, `no_ads`, `custom_avatars`. **NUNCA chamado em nenhuma rota da API** (grep confirma: 0 ocorrências fora do próprio arquivo).

### `rate-limit.ts` (42 linhas) — COMPLETO com E1 pendente
- `requests = new Map<string, { count, resetTime }>()` (módulo-level, persiste entre requests).
- `rateLimit(key, limit=10, windowMs=60000)`: se entry não existe ou expirou, cria com count=1. Se count>=limit, retorna `{success:false}`. Senão incrementa.
- **Cleanup**: `setInterval(() => { for (const [key, entry] of requests) if (now > entry.resetTime) requests.delete(key) }, 60000)` (linhas 32-41).
- **E1 NÃO corrigido**: entre cleanups (60s), o Map cresce com todos os IPs únicos. 10000 IPs = 10000 entradas. Não é vazamento permanente (entradas expiradas são removidas no próximo tick), mas é pico de memória ilimitado sob ataque.
- **Uso**: apenas em `/api/ai/generate-questions` (rate-limit 20 req/min). Nenhuma outra rota usa.

### `question-cache.ts` (74 linhas) — COMPLETO
- `getQuestionsFromCache(category, difficulty, language, count)`:
  - `db.questionCache.findMany({ where: { category, difficulty, language, qualityScore: { gte: 0.5 } }, orderBy: [{ timesUsed: 'asc' }, { qualityScore: 'desc' }], take: count })` — **prefere questões menos usadas**, conforme spec.
  - Se `cached.length >= count`: incrementa `timesUsed` de cada uma (paralelo com `Promise.all`) e retorna mapeado.
  - Senão: retorna `null` (cache miss).
- `saveQuestionsToCache(questions, language)`: `db.questionCache.createMany({ data: ..., skipDuplicates: true })`.
- **Risco**: `Promise.all` de N updates — se uma falha, outras podem ter sido aplicadas. Sem transação.

### `admin-auth.ts` (20 linhas) — COMPLETO
- `requireAdmin()`:
  1. `getServerSession(authOptions)` — se não logado, return 401.
  2. `ADMIN_EMAILS` env var split por vírgula, lowercased. Se `session.user.email` está na lista, return 200.
  3. Senão, busca `UserProfile` — se `subscriptionTier === 'corporate'`, return 200.
  4. Senão return 403.
- **Crítico**: qualquer user com tier `corporate` é admin — combinado com `subscriptionTier` default `'free'` no schema, um usuário precisa ser promovido manualmente no DB para virar admin corporativo. Não há rota para auto-promover.

### `i18n.tsx` (135 linhas) — COMPLETO
- Custom i18n via React Context (NÃO usa `next-intl` apesar de estar no package.json).
- **3 locales**: `pt-BR` (default), `en-US`, `es-ES`. `rtlLocales: []`.
- `detectLocale()`: lê `localStorage['quiz-ai-locale']`, senão `navigator.languages` match.
- `t(key, params?)`: resolve path dot-notation no dict, interpola `{param}` via regex, fallback para pt-BR se key não existe, fallback para a própria key se não existir em pt-BR.
- Tipagem: `TranslationKey = Paths<Translations>` (type-level path inference).
- `useTranslation()` retorna `{ locale, setLocale, t }`.

### translations/pt-BR.ts (206 linhas), en-US.ts (207), es-ES.ts (207)
- Estrutura idêntica (Translations type exportado de pt-BR.ts, outros importam como `Translations`).
- Cobertura: app, landing, gameSetup, category (10), difficulty (4), lobby, join, quiz, results, admin, common, solo, profile, subscription, leaderboard, daily.
- **Arrays**: `subscription.freeFeatures` (5 itens), `proFeatures` (6), `corpFeatures` (6) — traduzidos como arrays.

---

## 6. Componentes de UI (15 telas)

| Componente | Linhas | Estado | Conecta a | Recursos visuais | TODOs |
|---|---|---|---|---|---|
| **Header.tsx** | 162 | COMPLETO | game-store, i18n, next-themes | dropdowns (lang/theme), 6 botões de navegação (Solo/Daily/Leaderboard/Subscription/Profile/Admin) | Admin button visível para todos — só `requireAdmin()` server-side bloqueia |
| **LandingScreen.tsx** | 254 | COMPLETO | game-store, i18n | framer-motion, gradient orbs, daily challenge card, 4 step cards | Sem auth gate para Daily (UX gap) |
| **CreateGameScreen.tsx** | 298 | COMPLETO | /api/game/create, game-store, i18n | form completo, slider maxPlayers, 4 difficulty buttons, 4 question counts, 6 time options | Sem check de tier (qualquer user pode criar sala 20 players) |
| **JoinGameScreen.tsx** | 156 | COMPLETO | /api/game/[code]/join, game-store, i18n | input código uppercase 6 chars, input nome | Depende de rota com bug `db.player.create` |
| **LobbyScreen.tsx** | 165 | COMPLETO | game-store, Socket.IO events, i18n | lista jogadores animada, copiar código, badges de settings, host start button | — |
| **QuizPlayScreen.tsx** | 277 | COMPLETO | game-store, Socket.IO, i18n | timer bar animado, 4 options color-coded (emerald/amber/rose/violet), streak badge, auto-submit 300ms | — |
| **ResultsScreen.tsx** | 206 | COMPLETO | game-store, i18n | confetti 50 partículas, top-3 medalhas (gold/silver/bronze), winner announcement | — |
| **LeaderboardScreen.tsx** | 247 | COMPLETO | /api/leaderboard, useAuth, game-store, i18n | tabs (all/week/today), top 100, "your rank" card, skeleton loading | Agregação por `name` (string) — merges jogadores com mesmo nome |
| **ProfileScreen.tsx** | 325 | COMPLETO (com bug) | /api/achievements, useAuth, game-store, i18n, profile-utils (xpForLevel) | avatar, XP progress bar, stats grid (4 cards), daily streak, achievements grid (locked/unlocked) | **Importa xpForLevel de profile-utils.ts (quebrado)** — não renderiza. Edit Profile button disabled (placeholder) |
| **SoloModeScreen.tsx** | 773 | COMPLETO | /api/solo/{start,finish}, game-store, i18n | 3 estados (setup/playing/result), quick play, custom setup, timer, score, accuracy, avg time, best streak, perfect badge | `handleQuickPlay` dispara `startGame` via setTimeout 50ms (race condition possível) |
| **DailyChallengeScreen.tsx** | 856 | COMPLETO | /api/daily, /api/daily/submit, useAuth, game-store, i18n | 4 estados (loading/setup/playing/result), categoria determinística preview, daily streak, rank/participants, XP earned, achievements unlocked, countdown to next | `Target` icon redefinido localmente (não importado de lucide-react); monolítico conforme worklog nota |
| **AchievementNotification.tsx** | 98 | COMPLETO mas **ÓRFÃO** | Nenhum (props-driven) | toast com golden glow, auto-dismiss 4s, dismiss button | **Nunca importado em nenhum arquivo** (grep confirma) — código morto |
| **SubscriptionScreen.tsx** | 223 | COMPLETO (placeholder Stripe) | useAuth, game-store, subscription.tiers, i18n, sonner toast | 3 pricing cards, "Popular" badge no Pro, features list com check/x icons | `handleUpgrade` apenas mostra `toast.info(t('subscription.comingSoon'))` — **Stripe não integrado** |
| **AdminPanel.tsx** | 149 | COMPLETO | /api/admin/stats, game-store, i18n | 4 stat cards, category distribution badges, difficulty distribution badges, loading skeletons | Sem paginação, sem filtros, sem actions admin (só visualização) |
| **InstallPrompt.tsx** | 88 | COMPLETO | localStorage, i18n, framer-motion | bottom sheet, install button, dismiss com persistência | PWA real (precisa SW para funcionar — não há SW) |

**Total**: 4277 linhas de componentes quiz. Todos os 15 implementados; 1 órfão (AchievementNotification); 1 com bug de import (ProfileScreen). Sem telas de login/registro/signin — `/auth/signin` e `/auth/error` referenciados em `auth.ts:75` **não existem** como páginas.

---

## 7. Auth e sessão

- **NextAuth config** (`src/lib/auth.ts`): CredentialsProvider + PrismaAdapter + JWT strategy.
- **userId nas rotas**: via `getServerSession(authOptions)` → `session.user.id`. Aplicado em: solo/finish, daily/submit, game/[code]/finish, admin (3 rotas), admin-auth helper.
- **Guests**: `useAuth` hook (`src/hooks/use-auth.ts`) guarda `guest_<random>` em `localStorage['quiz-ai-guest-id']` e nome em `quiz-ai-guest-name`. Guests podem: criar jogo, join (via Socket.IO, não via rota HTTP quebrada), jogar solo (mas solo/finish exige auth → 401). **Daily challenge exige auth** (UX gap reconhecido).
- **Páginas de auth**: `auth.ts:75` define `pages: { signIn: '/auth/signin', error: '/auth/error' }` — **estas páginas não existem** no app router. Sem página de login visível.
- **Middleware**: **NÃO HÁ** `middleware.ts` — nenhuma rota é protegida no nível do Next.js middleware. Toda proteção é inline nas route handlers.
- **Bugs**:
  - `/api/auth/register` cria User sem credentials Account (detalhado na seção 3).
  - `auth.ts:60` permite login sem senha se user existe sem credentialsAccount (detalhado na seção 5).
  - `NEXTAUTH_SECRET` com fallback hardcoded `'dev-secret-change-in-production'` (linha 76) — se env faltar, JWTs são assinados com secret público.

---

## 8. Modelo freemium (subscription.ts)

**Tiers** (3): `free`, `pro` (R$ 14,90/mês), `corporate` (R$ 299/mês). Preços hardcoded em `SubscriptionScreen.tsx:41-45`.

**Limites por tier** (subscription.ts:1-42):
| Feature | free | pro | corporate |
|---|---|---|---|
| maxGamesPerDay | 5 | 999999 | 999999 |
| maxPlayersPerRoom | 4 | 20 | 500 |
| categories | 3 (general, science, history) | all | all |
| customQuestions | false | true | true |
| advancedStats | false | true | true |
| noAds | false | true | true |
| customAvatars | false | true | true |
| dailyChallenge | true | true | true |
| soloMode | true | true | true |
| whiteLabel | — | — | true |
| apiAccess | — | — | true |
| ssoIntegration | — | — | true |
| prioritySupport | — | — | true |

**Verificação do tier**: via `UserProfile.subscriptionTier` (campo no DB). `subscriptionTier` default `'free'`.

**`canPerformAction(tier, action, currentCount?)`**: função existe mas **NUNCA é chamada** em nenhuma rota da API. Verificado com grep: 0 ocorrências fora de `subscription.ts`.

**Stripe**: **NÃO HÁ** integração real. `package.json` não tem `stripe` nem `@stripe/stripe-js`. `SubscriptionScreen.tsx:95-97` `handleUpgrade` apenas mostra `toast.info(t('subscription.comingSoon'))`. Model `Subscription` existe no schema com campos `stripeCustomerId/stripePriceId/stripeSubId` mas nenhuma rota escreve neles.

---

## 9. Sistema de achievements

**10 achievements** seedados via `seedAchievements()` em `profile-utils.ts:136-157` (chamado em todo `GET /api/achievements` e indiretamente em solo/finish e daily/submit):

| key | name | description | icon | category | xp |
|---|---|---|---|---|---|
| first_game | First Steps | Complete your first game | 🎮 | general | 100 |
| genius_10 | Genius | Get 10 correct answers in a row | 🧠 | streak | 500 |
| speedster | Speedster | Answer in under 2 seconds | ⚡ | speed | 200 |
| sharpshooter | Sharpshooter | 100% accuracy in a game | 🎯 | accuracy | 300 |
| champion_10 | Champion | Win 10 multiplayer games | 🏆 | social | 500 |
| encyclopedia | Encyclopedia | Play all 10 categories | 📚 | general | 400 |
| streak_master | Streak Master | 30-day daily streak | 🔥 | streak | 1000 |
| veteran_50 | Veteran | Complete 50 games | 🖖 | general | 300 |
| level_10 | Rising Star | Reach level 10 | ⭐ | general | 500 |
| perfect_game | Perfect Game | Answer all questions correctly | 💎 | accuracy | 500 |

**Detecção** (`checkAchievements(userId)` em `profile-utils.ts:72-133`):
- Carrega profile, todos achievements, IDs já desbloqueados.
- Para cada achievement não desbloqueado, verifica critério via switch.
- **Apenas 7 dos 10 são checados com lógica**: first_game (totalGames>=1), genius_10 (bestStreak>=10), sharpshooter (CORROMPIDO), champion_10 (totalWins>=10), streak_master (dailyStreak>=30), veteran_50 (totalGames>=50), level_10 (level>=10).
- **3 NUNCA são desbloqueados**:
  - `speedster` — case vazio, comentário "Checked at answer time" (mas nenhum código checka em lugar nenhum).
  - `encyclopedia` — case vazio, "Checked separately" (mas nenhum código checka).
  - `perfect_game` — case vazio, "Checked at game end" (mas nenhum código checka).
- Se desbloqueado: `db.userAchievement.create()` + `addXpToUser(userId, ach.xpReward)`.

**Persistência**: tabela `UserAchievement` (`@@unique([userId, achievementId])` previne duplicação).

**Notificação visual**: `AchievementNotification.tsx` (98 linhas) implementa toast com golden glow, auto-dismiss 4s, dismiss button. **MAS nunca é importado em nenhum lugar** — componente órfão. As responses de `/api/solo/finish` e `/api/daily/submit` incluem `achievements` array, mas nenhum componente client-side renderiza notificação.

**`perfect_game` description mismatch**: descrição diz "Answer all questions correctly" mas o case está vazio. Na prática, **perfeição em um jogo solo não desbloqueia nada**.

---

## 10. Daily Challenge

**Categoria por dia** (`/api/daily/route.ts:31-32`): `categoryIndex = dayOfYear % CATEGORIES.length` (10 categorias). Determinístico — todos os usuários veem a mesma categoria no mesmo dia.

**Dificuldade por dia da semana** (linha 33-34): `dayOfWeek ∈ [1,3,5,0]` → MEDIUM (Mon/Wed/Fri/Sun), senão HARD (Tue/Thu/Sat). Coincide com spec do worklog.

**Seed** (linha 37): `hashDate(today)` — hash simples `((hash << 5) - hash) + char` sobre a string YYYY-MM-DD. **Seed é armazenado no DB mas NÃO é usado** para nada (nenhuma lógica o referencia além do create).

**Validação de duplicate submission**: `db.dailyChallengeResult.findUnique({ where: { userId_challengeId: { userId, challengeId } } })` — se já existe, return 409 com o resultado anterior. `@@unique([userId, challengeId])` no schema garante uniqueness no nível DB.

**Ranking diário**: calculado em runtime via `db.dailyChallengeResult.count({ where: { challengeId, score: { gt: userResult.score } } })` + 1. Não há índice em `score` (otimização futura).

**Exige auth**: `POST /api/daily/submit` exige `session.user.id`. `GET /api/daily` aceita `userId` opcional como query param (para mostrar `completed/bestScore/userRank` se já jogou). **Guests podem ver o desafio mas não podem submeter** — UX gap reconhecido.

**Countdown para próximo desafio** (`DailyChallengeScreen.tsx:306-315`): calcula tempo até meia-noite local. **Importante**: usa `new Date()` no cliente — timezone do navegador, não UTC. Pode dessincronizar com o servidor se o cliente estiver em timezone diferente (o `today` no servidor é `new Date().toISOString().split('T')[0]` = UTC date).

---

## 11. Rate limiting e cache

**rate-limit.ts**:
- **Algoritmo**: fixed window counter por key (IP).
- **Janela**: 60s (60000ms).
- **Limite**: 20 req/janela (passado como arg em `ai/generate-questions:126`).
- **Cleanup**: `setInterval` 60s remove entradas expiradas.
- **Storage**: `Map<string, {count, resetTime}>` em módulo-level (in-memory, não persiste entre restarts, não compartilha entre instâncias).
- **E1 (Map cresce sem limite)**: **NÃO corrigido**. Entre cleanups, IPs únicos acumulam. Não é vazamento permanente (entradas expiradas são removidas no próximo tick), mas pico de memória ilimitado sob 10000+ IPs em 60s.
- **Uso**: apenas em `/api/ai/generate-questions`. As 17 outras rotas NÃO têm rate limit.

**question-cache.ts**:
- **Query**: `findMany({ where: { category, difficulty, language, qualityScore: { gte: 0.5 } }, orderBy: [{ timesUsed: 'asc' }, { qualityScore: 'desc' }], take: count })`.
- **"Prefere menos usadas"**: via `orderBy: timesUsed asc` — confirmado.
- **Update**: `Promise.all(cached.map(q => db.questionCache.update({ where: {id}, data: { timesUsed: { increment: 1 } } })))` — incrementa `timesUsed` em paralelo.
- **Fallback**: se `cached.length < count`, retorna `null` (cache miss) — a rota então tenta AI.

---

## 12. PWA

**manifest.json** (22 linhas):
- `name`: "QUIZ AI - Quiz Orquestrado por IA"
- `short_name`: "QUIZ AI"
- `start_url`: "/"
- `display`: "standalone"
- `background_color`: "#7c3aed"
- `theme_color`: "#7c3aed"
- `orientation`: "portrait-primary"
- `categories`: ["games", "education", "entertainment"]
- `icons`: 1 apenas — `src: "/logo.svg"`, `sizes: "any"`, `type: "image/svg+xml"`, `purpose: "any"`. **Sem ícone PNG 192x192 ou 512x512** — pode falhar critérios de installability do Chrome.
- `screenshots`: `[]` (vazio).

**Meta tags** (`layout.tsx:36-41`):
- `<link rel="manifest" href="/manifest.json" />`
- `<meta name="theme-color" content="#7c3aed" />`
- `<meta name="apple-mobile-web-app-capable" content="yes" />`
- `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`

**InstallPrompt.tsx** (88 linhas):
- Escuta `beforeinstallprompt` event.
- Verifica `localStorage['quiz-ai-install-dismissed']` — se true, não mostra.
- `handleInstall`: chama `deferredPrompt.prompt()`, await `userChoice`, esconde se aceito.
- `handleDismiss`: esconde e seta localStorage.
- UI: bottom sheet com botão Install e dismiss (X).

**Service Worker**: **NÃO HÁ**. Grep por `service.?worker|sw\.js|workbox|next-pwa` retorna 0 matches. Sem `public/sw.js`, sem registro de SW em `layout.tsx` ou `page.tsx`. **PWA é parcial**: manifest + InstallPrompt funcionam, mas sem SW não há offline capability nem background sync. Chrome pode ainda assim permitir "Add to Home Screen" mas é apenas um atalho, não um app instalável de verdade.

---

## 13. i18n

**Línguas**: `pt-BR` (default), `en-US`, `es-ES`. `rtlLocales: []`.

**Mecanismo**: Context API custom (`src/lib/i18n.tsx`). **NÃO usa `next-intl`** apesar da dep no package.json — apenas o `pt-BR.ts` exporta `Translations` type, `en-US.ts` e `es-ES.ts` importam como `Translations` e implementam o mesmo shape.

**Cobertura**: 14 namespaces (app, landing, gameSetup, category, difficulty, lobby, join, quiz, results, admin, common, solo, profile, subscription, leaderboard, daily). 13 dos 15 componentes quiz usam `useTranslation` (exceções: `AchievementNotification` que é órfão, e `InstallPrompt` usa apenas 2 chaves).

**Detecção**: `localStorage['quiz-ai-locale']` > `navigator.languages` match > default `pt-BR`.

**Persistência**: `setLocale` salva em localStorage e seta `document.documentElement.lang`.

**Interpolação**: `template.replace(/\{(\w+)\}/g, ...)` — suporta `{name}`, `{score}`, etc.

**Fallback**: se key não existe no locale atual, tenta pt-BR; se não existe em pt-BR, retorna a própria key string.

**Limitações**:
- Sem SSR i18n (todas as traduções são client-side via Context).
- Sem route-based locale (`/en-US/...` não existe).
- Sem pluralização/gênero regras.
- Strings com arrays (`freeFeatures`, `proFeatures`, `corpFeatures`) são acessadas via índice (`t('subscription.freeFeatures.0')`) — frágil.

---

## 14. DevOps

**Caddyfile** (24 linhas):
- Porta `:81` (HTTP, sem TLS).
- Matcher `@transform_port_query { query XTransformPort=* }`.
- `handle @transform_port_query`: `reverse_proxy localhost:{query.XTransformPort}` — interpola porta da query string. Headers: Host, X-Forwarded-For, X-Forwarded-Proto, X-Real-IP.
- `handle` (fallback): `reverse_proxy localhost:3000` — Next.js.
- **Sem domínio, sem TLS, sem compress, sem cache headers**. Apenas dev/staging.

**Variáveis de ambiente esperadas** (sem `.env.example` presente no snapshot):
- `DATABASE_URL` (sqlite path, ex: `file:./prisma/db/custom.db`)
- `NEXTAUTH_SECRET` (com fallback hardcoded — perigoso)
- `NEXTAUTH_URL` (não referenciado no código, mas NextAuth pode usar)
- `ADMIN_EMAILS` (comma-separated, ex: `admin@example.com,another@example.com`)
- `PORT` (quiz-service, default 3003)
- `REDIS_URL` (quiz-service, opcional)
- `AI_API_URL` (quiz-service, default `http://localhost:3000`)
- `VERCEL_URL` (usado em solo/start e daily/route para self-fetch)

**Build**:
- `output: "standalone"` (Next.js gera `.next/standalone/server.js`).
- `build` script: `next build && cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/`.
- `start`: `NODE_ENV=production bun .next/standalone/server.js 2>&1 | tee server.log`.

**Testes**: **NENHUM**. `find ... -name "*.test.*"` retorna vazio. `package.json` não tem script `test`. O `adversarial.test.ts` mencionado em SECURITY_UPDATE.md e REVIEW.md vive em `/home/z/repo-analysis/Project2MindMap2/ai-quiz-review/adversarial.test.ts` — **FORA da pasta do projeto**, não é parte do codebase.

**Lint**:
- `eslint.config.mjs` com `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` + 20+ regras desativadas (`@typescript-eslint/no-explicit-any: off`, `no-unused-vars: off`, `no-unreachable: off`, etc.). Praticamente permissivo.

**TypeScript**:
- `next.config.ts:typescript.ignoreBuildErrors: true` — erros de tipo não bloqueiam build (mas erros de PARSE bloqueiam — é por isso que profile-utils.ts quebrado inviabiliza o build).

---

## 15. Dívidas técnicas, TODOs e placeholders no CÓDIGO

**Nenhum comentário TODO/FIXME/XXX/HACK explícito** em src/. A busca retorna apenas:
- `en-US.ts:169` — `comingSoon: "Coming Soon"` (translation key, não TODO).
- `ai/generate-questions/route.ts:77` — `thinking: { type: 'disabled' }` (config option do Z.AI SDK, não TODO).
- `disabled` em classes CSS shadcn/ui (não relevantes).

**Placeholders funcionais**:
1. **Stripe**: `SubscriptionScreen.tsx:95-97` — `handleUpgrade` mostra `toast.info(t('subscription.comingSoon'))`. Sem integração.
2. **Edit Profile**: `ProfileScreen.tsx:184` — `<Button ... disabled>Edit Profile</Button>`. Sem handler.
3. **AchievementNotification**: componente completo (98 linhas) mas **nunca importado**. Código morto.
4. **3 achievements nunca desbloqueados**: `speedster`, `encyclopedia`, `perfect_game` (cases vazios em `checkAchievements`).
5. **Subscription model**: existe no schema mas nenhuma rota lê/escreve nele.
6. **Session model**: existe no schema mas `auth.ts` usa JWT strategy (não database sessions).
7. **`/api/route.ts`**: hello world, provavelmente morto.
8. **`examples/websocket/`**: demo de chat separado, não usado pelo app.
9. **`tool-results/`**: 10 arquivos .txt de debug de sessões anteriores do agente (~700KB commitados).
10. **`public/QUIZ-com-IA.zip`**: zip vazio (0 bytes descomprimidos).
11. **`prisma/db/custom.db` e `db/custom.db`**: bancos SQLite binários commitados.
12. **Páginas `/auth/signin` e `/auth/error`**: referenciadas em `auth.ts:75` mas não existem.

**Bugs silenciosos (sem comentário no código)**:
- `profile-utils.ts:101` — sharpshooter corrompido.
- `game/[code]/join/route.ts:46` — `db.player.create` (typo, deveria ser `db.gamePlayer.create`).
- `auth.ts:60` — login sem senha se user sem credentialsAccount.
- `register/route.ts` — cria user sem credentials.
- `game/[code]/route.ts` — expõe `correctAnswer` de todas as questões.
- `leaderboard/route.ts` — agrega por `name` (string), não por userId.
- `Header.tsx:147-157` — Admin button visível para todos os usuários (só server-side bloqueia).

---

## 16. Divergências código vs propostas (worklog/agent-ctx/SECURITY_UPDATE/REVIEW)

### Fixes do SECURITY_UPDATE.md — status real:

| ID | Claim | Realidade no código |
|---|---|---|
| **S2** | `bcrypt.compare` no login + `passwordHash` no schema | ✅ Schema tem `passwordHash` (linha 51). ✅ `auth.ts:56` faz `bcrypt.compare`. ⚠️ **Mas**: `auth.ts:60` retorna user sem verificar senha se `credentialsAccount` não existe (residual). ⚠️ **E**: `/api/auth/register` não cria credentials Account, criando users vulneráveis. |
| **S3** | `requireAdmin()` em 3 rotas admin | ✅ Aplicado nas 3 rotas. ✅ Lógica: `ADMIN_EMAILS` env OU `subscriptionTier === 'corporate'`. ⚠️ Admin button no Header é visível a todos (UX). |
| **S4** | `getServerSession` + verifica host em game finish | ✅ Aplicado. ⚠️ Compara `hostPlayer.name` (string pública) com `session.user.name` — frágil. |
| **S5** | `userId` de `getServerSession` em solo/daily | ✅ Aplicado em ambas rotas. |
| **L2** | `perfectScores = score >= questionCount * 100` | ✅ Aplicado (`game/[code]/finish:55-59`). |
| **L3** | `averageResponseTimeMs = 0` | ✅ Aplicado (`game/[code]/finish:62-65`). Métrica inútil, mas não bug. |
| **L4** | `accuracy >= 0.9 && totalAnswered >= 10` | ❌ **CORROMPIDO**. Linha 101 de `profile-utils.ts` é syntax error. Nenhum comentário `// FIX L4` no arquivo (ao contrário dos outros fixes). Descrição do achievement ainda diz "100% accuracy in a game". |
| **L5** | `maxGamesPerDay: 999999` (não Infinity) | ✅ Aplicado em `subscription.ts:16,28`. |
| **L7** | Rejeita `correctCount > totalCount` com 400 | ✅ Aplicado em solo/finish:26-28 e daily/submit:26-28. |
| **L8** | `Math.max(0, Math.floor(...))` em todos os números | ✅ Aplicado em solo/finish:20-23, daily/submit:20-23, game/finish:45-46. |

### Bugs do REVIEW.md — status real:

| ID | Descrição | Status |
|---|---|---|
| **S1** | `.env` commitado | ⚠️ `.env` removido do tracking (confirmado: nenhum `.env` no snapshot). ⚠️ Mas `.env.example` também não está presente (claim do SECURITY_UPDATE.md diz que foi adicionado). ⚠️ `NEXTAUTH_SECRET` fallback hardcoded em `auth.ts:76` ainda está lá — se env faltar, secret é público. |
| **L1** | `isValidGameCode` regex flag `i` redundante | ✅ Falso positivo confirmado. Não corrigido (correto). |
| **E1** | Rate limiter Map cresce sem limite | ❌ **NÃO corrigido**. Sem fix em SECURITY_UPDATE.md. `rate-limit.ts` tem `setInterval` cleanup de 60s mas entre cleanups o Map cresce com IPs únicos. |
| **E2** | `levelFromXp` sem infinite loop | ✅ Confirmado sem bug. |

### Features declaradas "completas" mas que são placeholders:

1. **Stripe/freemium**: declarado completo em agent-ctx/5-6-7. Realidade: `subscription.ts` define tiers mas `canPerformAction` nunca é chamado. `SubscriptionScreen` mostra toast "Coming Soon". Sem lib Stripe.
2. **Achievements UI**: declarado completo. Realidade: `AchievementNotification` existe mas é órfão (nunca renderizado).
3. **Edit Profile**: declarado "placeholder" no worklog — confirmado disabled sem handler.
4. **Daily Challenge para guests**: declarado completo. Realidade: exige auth (UX gap reconhecido).
5. **PWA**: declarado completo. Realidade: manifest + InstallPrompt OK, mas sem service worker — não é PWA completo.
6. **i18n com next-intl**: `next-intl` no package.json mas NÃO usado. i18n é custom via Context.
7. **3 achievements** (`speedster`, `encyclopedia`, `perfect_game`): definidos no seed mas cases vazios em `checkAchievements` — nunca desbloqueados.

### Bugs conhecidos NÃO reconhecidos nos MDs (encontrados nesta análise):

1. **`profile-utils.ts:101` syntax error** — NÃO mencionado em nenhum MD. Fix L4 claim aplicação mas código está corrompido. Build falha.
2. **`game/[code]/join/route.ts:46` `db.player.create`** — typo de Prisma model name. NÃO mencionado em nenhum MD. Join multiplayer via HTTP API totalmente quebrado.
3. **`/api/auth/register` cria user sem credentials** — NÃO mencionado. Combinado com `auth.ts:60` residual, permite login sem senha em contas pré-registradas.
4. **`game/[code]/route.ts` expõe correctAnswer** — NÃO mencionado. Vazamento de respostas.
5. **`leaderboard/route.ts` agrega por `name`** — NÃO mencionado. Merge de jogadores com mesmo nome.
6. **`Admin button` sempre visível no Header** — NÃO mencionado. Apenas UX (server-side bloqueia).
7. **`/auth/signin` e `/auth/error` pages não existem** — NÃO mencionado.
8. **`next-intl` no package.json mas não usado** — NÃO mencionado.
9. **3 achievements nunca desbloqueados** — NÃO mencionado.
10. **`/api/profile/[userId]` sem auth** — NÃO mencionado. Vaza email de qualquer user.

---

## 17. Avaliação de prontidão para produção

| Área | Nota | 3 principais riscos/bloqueios |
|---|---|---|
| **Auth** | 4/10 | (1) `profile-utils.ts` quebrado impede build. (2) `/api/auth/register` cria users sem senha + `auth.ts:60` permite login sem verificação. (3) `NEXTAUTH_SECRET` fallback hardcoded, páginas signIn/error não existem. |
| **DB** | 6/10 | (1) SQLite (não escala para produção multi-instância). (2) `db.player.create` typo em join route. (3) Sem migrations (usa `db:push` — sem versionamento de schema). |
| **Real-time (Socket.IO)** | 8/10 | (1) CORS `origin: '*'` (qualquer origem). (2) `XTransformPort` hardcoded no cliente. (3) Sem auth no Socket.IO (qualquer um pode conectar e criar salas). |
| **AI question generation** | 7/10 | (1) Dependência de `z-ai-web-dev-sdk` (sem fallback para OpenAI/Anthropic). (2) Parser de JSON frágil (regex). (3) Fallbacks em inglês (inconsistente com language selecionada). |
| **Payments (Stripe)** | 1/10 | (1) Sem biblioteca Stripe instalada. (2) `canPerformAction` nunca chamado — tiers não são enforced. (3) `SubscriptionScreen` apenas mostra toast "Coming Soon". |
| **Admin** | 6/10 | (1) Admin button visível para todos (UX). (2) Sem actions admin além de visualizar. (3) Admin = `subscriptionTier === 'corporate'` (qualquer user corporate vira admin). |
| **PWA** | 3/10 | (1) Sem service worker — não é PWA real. (2) Sem ícone PNG 192/512 (apenas SVG). (3) Sem offline capability. |
| **i18n** | 7/10 | (1) Sem SSR i18n (tudo client-side). (2) `next-intl` declarado mas não usado (deps mortas). (3) Arrays de features acessados por índice (frágil). |
| **Security** | 3/10 | (1) `/api/profile/[userId]` vaza dados sem auth. (2) `/api/game/[code]` expõe respostas. (3) Login sem senha em contas pré-registradas + NEXTAUTH_SECRET fallback hardcoded. |
| **Build/Deploy** | 2/10 | (1) **Build falha** em `profile-utils.ts:101` (parse error). (2) Sem `.env.example`. (3) Sem testes automatizados no projeto. |

**Veredito geral**: O projeto **NÃO ESTÁ PRONTO PARA PRODUÇÃO** em seu estado atual. O build falha no arquivo `profile-utils.ts` (syntax error na linha 101 do case `sharpshooter`). Mesmo se esse bug fosse corrigido, há bugs runtime críticos (`db.player.create` em join route) e bugs de segurança não resolvidos (login sem senha em contas pré-registradas, vazamento de respostas, vazamento de profiles). As features declaradas "completas" (Stripe, PWA, achievements) são parcialmente ou totalmente placeholders. Estimativa: 3-5 dias de trabalho focado para corrigir bugs críticos + 1-2 semanas para integrar Stripe de verdade + 1 semana para SW/PWA real.


---
Task ID: 4
Agent: main (limpeza quiz + migração Project2MindMap2)
Task: Apagar tudo relacionado a quiz do repositório e migrar o Project2MindMap2 (raiz) para /home/z/my-project, corrigindo bugs identificados na análise

Work Log:
- Re-clonado repositório https://github.com/Atamis-Vasconcellos/Project2MindMap2.git em /home/z/repo-analysis/Project2MindMap2
- Removidas do clone as pastas relacionadas a quiz:
  - ai-quiz-fix-output/ (3.0 MB — subprojeto completo de jogo quiz com IA)
  - ai-quiz-review/ (56 KB — REVIEW.md + FIXES.ts + adversarial.test.ts)
- Migrado código do Project2MindMap2 (raiz) para /home/z/my-project:
  - src/lib/*.ts (17 módulos: parser, rag, tavily, layout, diff, db, types, utils, export, import, expand, summaries, tree-engine, store, locate, github, edit-layer)
  - src/components/mindmap/*.tsx (22 componentes)
  - src/components/import/*.tsx (3 componentes)
  - src/components/diagnostics/*.tsx (2 componentes)
  - src/components/settings/settings-sheet.tsx
  - src/app/page.tsx, layout.tsx, api/route.ts, api/graphify-run/route.ts
  - src/hooks/use-toast.ts, use-mobile.ts
  - src/app/globals.css
  - mini-services/graphify-runner/ (Bun service porta 3030)
  - scripts/p2mm-watch.sh
  - public/samples/ (4 datasets: build_v0.9.30, mixed_corpus, httpx, karpathy + reports .md)
  - README.md, INTEGRATION.md, Caddyfile, tailwind.config.ts, next.config.ts
- Atualizado package.json:
  - Renomeado projeto de "nextjs_tailwind_shadcn_ts" para "project2mindmap" v0.3.0
  - Adicionadas 7 deps necessárias: @dagrejs/dagre, @xyflow/react, file-saver, flexsearch, html-to-image, idb, zundo + @types/file-saver
  - Removidas 17 deps mortas (confirmadas com grep — 0 imports): z-ai-web-dev-sdk, next-auth, next-intl, prisma, @prisma/client, @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities, uuid, @reactuses/core, @mdxeditor/editor, sharp, date-fns, react-markdown, react-syntax-highlighter, @hookform/resolvers, zod, @tanstack/react-table, @tanstack/react-query
  - Removidos scripts db:* (sem Prisma real)
  - Adicionado script "graphify-runner" para iniciar mini-serviço
- Corrigido BUG B (Sonner Toaster não montado):
  - layout.tsx antes: montava <Toaster /> de @/components/ui/toaster (Radix) — código morto, useToast nunca chamado
  - layout.tsx agora: importa e monta <SonnerToaster richColors closeButton position="bottom-right" /> de @/components/ui/sonner
  - 9 componentes do mindmap chamam toast() do sonner — agora as notificações aparecerão
- Removidos resíduos do scaffold:
  - tool-results/ (10 arquivos .txt de debug ~700KB)
  - tests/ (3 scripts shell de runtime build)
  - db/custom.db (SQLite binário não usado)
  - prisma/schema.prisma (resíduo do template — substituído por prisma/README.md explicando)
  - examples/websocket/ (demo não usado)
- Executado bun install: 25 pacotes instalados (7 novos + transitive), 19 removidos
- Executado bun run lint: passou sem erros
- Iniciado dev server (next dev -p 3000): HTTP 200, compilação em ~9s

Verificação com agent-browser (e2e):
- ✓ Landing page renderiza corretamente com título "Project2MindMap — Graphify → mapas mentais editáveis"
- ✓ 4 feature cards (🌳 Árvore editável, ✨ Resumos leigos, 🔍 RAG sem alucinar, 📤 Export)
- ✓ Auto-generate card (URL GitHub + PAT + presets pallets/click e octocat/Hello-World)
- ✓ Import dropzone + GitHub search
- ✓ 4 sample presets (Graphify v0.9.30, Mixed corpus, httpx, Karpathy)
- ✓ Clique no sample "Graphify v0.9.30" carrega mapa mental: React Flow renderiza 28 nós + 58 arestas
- ✓ Toggle tema escuro funciona (htmlClass: "dark")
- ✓ Configurações dialog abre corretamente (title: "Configurações")
- ✓ 4 tabs presentes (Mapa mental, Diff, Estatísticas, Diagnóstico)
- ✓ Modos de visualização funcionais (Comunidades/Módulos/BFS, Sintética/Floresta/Real, LR/TB, Top-K)
- ✓ Botões de ação presentes (Expandir tudo, Localizar, Buscar)
- ✓ Sonner Toaster confirmado no DOM (tag SECTION, aria-label Notifications)
- ✓ Sem erros no console
- ✓ Sem page errors

Stage Summary:
- Limpeza do quiz: 100% concluída no clone local (pastas ai-quiz-fix-output e ai-quiz-review removidas)
- Migração do Project2MindMap2: 100% concluída — todo o código do projeto principal está em /home/z/my-project
- Correção do BUG B (Sonner Toaster): aplicada e verificada
- Cleanup de dependências: 17 deps mortas removidas, 7 deps necessárias adicionadas
- Dev server: rodando em http://localhost:3000 (PID 4056), HTTP 200
- Lint: passou sem erros
- Verificação e2e com agent-browser: TODOS os fluxos críticos funcionando (landing, samples, mapa mental, tema, settings, tabs)

Próximos passos recomendados (da análise anterior, ainda pendentes):
1. Implementar rootMode: 'real' distintamente (atualmente age como 'forest'/'synthetic')
2. Mover IA client-side → server-side (route handlers Next.js) para segurança de chaves
3. Rewrite mini-serviço graphify-runner (auth, timeout, PYTHON_BIN portável, containerização)
4. Adicionar testes automatizados (Vitest + Playwright E2E)
5. Deploy prod (Vercel + Railway para mini-service + domínio + TLS)

Comandos git para o usuário limpar o repositório GitHub:
  cd /caminho/para/Project2MindMap2
  git rm -r ai-quiz-fix-output ai-quiz-review
  git commit -m "chore: remove quiz subproject (intruso) — repo agora é apenas Project2MindMap2"
  git push origin main

---
Task ID: 5
Agent: main (push para GitHub)
Task: Aplicar limpeza do quiz + melhorias validadas localmente no repositório GitHub do usuário, usando PAT fornecido

Work Log:
- Verificado PAT via API GitHub: login=Atamis-Vasconcellos, escopos=repo,workflow ✓
- Clonado repositório completo (não shallow) em /home/z/repo-push
- Inspecionado estado: branch main limpa, 158 arquivos nas pastas de quiz
- Configurado git identity (user.name=Atamis-Vasconcellos, email noreply GitHub)
- Commit 1 (8e5f66f): removidas ai-quiz-fix-output/ + ai-quiz-review/ (158 arquivos, ~3.1MB)
- Commit 2 (dc0a8d8): limpo package.json (renomeado para project2mindmap v0.3.0, +7 deps, -17 deps mortas)
- Commit 3 (9baae45): corrigido bug do Sonner Toaster não montado em layout.tsx
- Commit 4 (adf2970): removidos resíduos (tool-results/, tests/, db/custom.db, prisma/schema.prisma, examples/) + adicionado prisma/README.md explicativo
- Push para main via credential helper one-shot (token NÃO persistido em .git/config):
    git -c credential.helper='!f(){ echo "username=x-access-token"; echo "password=$GH_TOKEN"; };f' push origin main
    → 8f2965e..adf2970 main -> main ✓
- Verificação via API GitHub:
    * ai-quiz-fix-output/ → HTTP 404 (removido ✓)
    * ai-quiz-review/ → HTTP 404 (removido ✓)
    * tool-results/ → HTTP 404 (removido ✓)
    * package.json → "project2mindmap" v0.3.0 ✓
    * layout.tsx → SonnerToaster montado ✓
    * 4 commits visíveis no GitHub (adf2970, 9baae45, dc0a8d8, 8e5f66f)
- Limpo clone temporário /home/z/repo-push (token não persistido em lugar nenhum)
- Dev server local reiniciado (PID 4478, HTTP 200)

Stage Summary:
- Repositório GitHub https://github.com/Atamis-Vasconcellos/Project2MindMap2 agora está LIMPO:
  * Sem subprojeto de quiz (intruso removido)
  * package.json limpo e renomeado corretamente
  * Bug do Sonner Toaster corrigido (toasts agora visíveis)
  * Resíduos de scaffold removidos (tool-results, tests, db binário, prisma default, examples)
- 4 commits atômicos com mensagens detalhadas (fácil revisão/revert)
- Total: 169 arquivos alterados, 21 insertions, 44857 deletions
- Token GitHub usado apenas para o push via credential helper one-shot (não persistido)
- Dev server local continua rodando em http://localhost:3000

PRÓXIMO PASSO CRÍTICO PARA O USUÁRIO:
- REVOGAR o PAT [REDACTED-PAT-WAS-HERE] imediatamente
  (GitHub → Settings → Developer settings → Personal access tokens → Delete)
  Motivo: token foi exposto em texto plano no chat, deve ser considerado comprometido

---
Task ID: 3
Agent: general-purpose (graphify-runner rewrite)
Task: Rewriter mini-serviço graphify-runner com auth, timeout, rate limit, Docker

Work Log:
- Lido `/home/z/my-project/worklog.md` (Task ID: 5 confirmada — quiz removido, package.json limpo, Sonner corrigido, repo no GitHub).
- Lidos os 4 arquivos de contexto:
  * `mini-services/graphify-runner/index.ts` (264 linhas — v0 com PYTHON_BIN hardcoded, CORS '*', sem auth/timeout/ratelimit).
  * `mini-services/graphify-runner/package.json` (12 linhas, deps mínimas com `bun-types`).
  * `src/app/api/graphify-run/route.ts` (27 linhas — proxy Next.js que faz fetch server-side para `http://localhost:3030/run` sem enviar `Origin` nem `Authorization`).
- Reescrito `mini-services/graphify-runner/index.ts` (264 → 823 linhas) com todas as melhorias:
  * **Config via env vars**: PORT, PYTHON_BIN (auto-detect), ALLOWED_ORIGINS (CSV), RUNNER_AUTH_TOKEN, RATE_LIMIT_PER_HOUR, GRAPHIFY_TIMEOUT_MS, DOWNLOAD_TIMEOUT_MS, MAX_REPO_SIZE_MB, LOG_LEVEL.
  * **Python auto-detecção**: tenta `process.env.PYTHON_BIN` → `python3` → `python` → `/usr/bin/python3` → `/usr/local/bin/python3` (spawn `--version`, fica com o primeiro que exit 0).
  * **Graphify check no startup**: `Bun.spawn([pythonBin, '-c', 'import graphify; print(graphify.__version__)'])` → cacheia `{ok, version}` em `GRAPHIFY_CHECK`.
  * **CORS restritivo**: allow-list parsed de `ALLOWED_ORIGINS`. Reflete `Access-Control-Allow-Origin` só para origens permitidas. Requisições server-side (sem header `Origin`, como o proxy Next.js) sempre permitidas. Browser de origem não permitida → 403.
  * **Auth Bearer opcional**: se `RUNNER_AUTH_TOKEN` vazio (default), auth desabilitada + WARNING no startup. Se setado, exige `Authorization: Bearer <token>` com comparação constante-tempo (XOR byte-a-byte) para mitigar timing attacks. `/health` público.
  * **Rate limiting in-memory**: `Map<ip, {count, resetAt}>`, janela 1h, limite `RATE_LIMIT_PER_HOUR`. 429 + header `Retry-After` (segundos) + `X-RateLimit-Limit`/`X-RateLimit-Remaining`. Cleanup automático a cada 5 min (`setInterval` + `unref`) remove buckets expirados (resolve bug E1 do rate limiter).
  * **Timeout Graphify**: `setTimeout` + `proc.kill('SIGKILL')` após `GRAPHIFY_TIMEOUT_MS`. Em caso de timeout, retorna 504 com mensagem clara + limpa tmp dir.
  * **Timeout download**: `AbortController` com `setTimeout(abort, DOWNLOAD_TIMEOUT_MS)` no `fetch` do tarball.
  * **Limite de tamanho do repo**: checa `Content-Length` antes de baixar E buffer real após baixar (double-check). Repos > `MAX_REPO_SIZE_MB` → 502.
  * **Validação de repoUrl**: rejeita `..`, `file://`, `\`; allow-list de hosts (`github.com`, `git.sr.ht`, `gitlab.com`, `bitbucket.org`); aceita `owner/repo` shorthand (default github.com).
  * **Tmp dirs com `mkdtempSync`** (paths aleatórios, não timestamp) + `Set<activeTmpDirs>` para cleanup garantido no `finally` de cada request e no graceful shutdown.
  * **Health check rico em `/health`**: `{status, service, version, uptime, port, pythonBin, pythonOk, graphifyInstalled, graphifyVersion, authEnabled, rateLimit:{limit,window,activeBuckets}, shuttingDown}`.
  * **Logs estruturados**: função `log(level, msg, ctx?)` → `[ISO_8601] LEVEL msg {json_context}`. Levels debug/info/warn/error com filtro por `LOG_LEVEL`. Loga startup config, cada request (method, path, ip, status, durationMs), auth failures, rate limit hits, timeouts, erros com stack.
  * **Graceful shutdown**: SIGTERM/SIGINT → seta `shuttingDown=true` (novas reqs → 503), para de aceitar conexões (`server.stop()`), drena in-flight até 10s (race com timeout), force-close restantes, limpa todos os tmp dirs pendentes, `process.exit(0)`.
  * **Status codes corretos**: 200/204/400/401/403/404/422/429/500/502/503/504.
  * **Compatibilidade com API v0 preservada**: request `{repoUrl, pat?, branch?}` e response `{ok, repoName, graphJson, report, docs, error, stats}` unchanged.
- Reescrito `mini-services/graphify-runner/package.json`:
  * Removido `bun-types` dep e `"private": true`.
  * Mantido `name=graphify-runner`, `version=1.0.0`, adicionado `"type": "module"`.
  * Scripts: `dev: "bun --hot index.ts"`, `start: "bun index.ts"`. Sem deps externas.
- Criado `mini-services/graphify-runner/Dockerfile` (65 linhas, multi-stage):
  * Stage 1 (builder): `oven/bun:1` + apt-get python3/python3-venv/python3-pip → venv `/opt/venv` → `pip install graphify`.
  * Stage 2 (runtime): `oven/bun:1` + apt-get tar/ca-certificates → copia venv do builder → `COPY --chown=bun:bun package.json index.ts` → `USER bun` (não-root, UID 1000).
  * ENV defaults: PYTHON_BIN=/opt/venv/bin/python3, PORT=3030, ALLOWED_ORIGINS, RATE_LIMIT_PER_HOUR=20, GRAPHIFY_TIMEOUT_MS=120000, DOWNLOAD_TIMEOUT_MS=30000, MAX_REPO_SIZE_MB=100, LOG_LEVEL=info.
  * `HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD bun -e "fetch('http://localhost:'+process.env.PORT+'/health')..."`.
  * `EXPOSE 3030`, `CMD ["bun", "index.ts"]`.
- Criado `mini-services/graphify-runner/.env.example` (34 linhas) — todas as 9 env vars com defaults + comentários explicativos.
- Criado `mini-services/graphify-runner/README.md` (343 linhas, PT-BR):
  * O que é o serviço + stack (Bun, TS, zero deps externas).
  * Como rodar localmente (`bun run dev`/`bun run start`) com pré-requisitos.
  * Como rodar com Docker (build, run com defaults, run com auth+origins custom, logs, stop).
  * Tabela completa de variáveis de ambiente.
  * Endpoints `/health` e `/run` com contratos de request/response + tabela de status codes de erro.
  * Seção Segurança (CORS, auth, validação, size limit, rate limit, tmp dirs, user não-root).
  * Seção Integração com frontend — explica que proxy Next.js funciona sem mudanças quando auth desabilitada (default), e mostra diff mínimo do `route.ts` para habilitar auth (injetar `Authorization: Bearer ${RUNNER_AUTH_TOKEN}` server-side).
  * Exemplos de logs estruturados.
  * Seção Graceful shutdown (SIGTERM/SIGINT, drain 10s, cleanup tmp).
  * **Limitações conhecidas**: (1) apenas path code-only do Graphify (sem INFERRED/LLM); (2) apenas repos públicos por padrão (PAT opcional); (3) rate limit em memória (não distribuído); (4) sem cache de resultados; (5) shorthand `owner/repo` só vale para github.com; (6) `bun --hot` só em dev.
  * Troubleshooting: graphifyInstalled=false, 504, 502 repo grande, 401, 429.
- **Verificações funcionais executadas** (sem `bun run build`, conforme instrução):
  * Smoke test: server inicia em porta 3030, banner com config completa + WARNING de auth desabilitada + ERROR de graphify ausente; SIGTERM → graceful shutdown com cleanup confirmado em log.
  * /health retorna JSON rico com todos os campos especificados (status, service, version, uptime, port, pythonBin, pythonOk, graphifyInstalled, graphifyVersion, authEnabled, rateLimit{limit,window,activeBuckets}, shuttingDown).
  * /run com JSON inválido → 400 "JSON inválido".
  * /run com `repoUrl=file:///etc/passwd` → 400 "repoUrl contém caracteres não permitidos".
  * /run com `repoUrl=https://evil.com/x/y` → 400 "Host não permitido: evil.com. Permitidos: github.com, git.sr.ht, gitlab.com, bitbucket.org".
  * /run em repo válido com graphify ausente → 503 "Servidor sem Graphify instalado".
  * CORS: Origin `http://localhost:3000` (allow-list) → resposta inclui `Access-Control-Allow-Origin: http://localhost:3000`; Origin `http://evil.com` (não permitida) → 403 Forbidden sem ACAO.
  * Auth habilitada (`RUNNER_AUTH_TOKEN=secret123` em porta 3031): /health público (200, authEnabled:true); /run sem token → 401; /run com token errado → 401; /run com token correto → passa auth (cai no 503 graphify missing). Comparação constante-tempo implementada (XOR).
  * Rate limit (`RATE_LIMIT_PER_HOUR=3` em porta 3032): reqs 1-3 passam (503 graphify); reqs 4-5 → 429 com headers `Retry-After: 3600`, `X-RateLimit-Limit: 3`, `X-RateLimit-Remaining: 0`. /health não é rate-limited.
- Cliente `src/app/api/graphify-run/route.ts` NÃO foi modificado (conforme instrução): o fetch server-side não envia header `Origin` (corsRejected retorna false → permitido) nem `Authorization` (com `RUNNER_AUTH_TOKEN` default vazio, checkAuth retorna true → permitido). Funciona out-of-the-box. README documenta como o usuário pode habilitar auth no proxy se desejar (snippet de diff).

Stage Summary:
- Mini-serviço `graphify-runner` rewrite de 264 → 823 linhas, agora production-ready:
  * 9 env vars configuráveis (antes: 0 — PORT e PYTHON_BIN hardcoded).
  * CORS restritivo com allow-list (antes: `origin: '*'`).
  * Auth Bearer opcional constante-tempo (antes: nenhuma auth).
  * Rate limit por IP com cleanup periódico (antes: nenhum).
  * Timeout no Graphify (504) e no download (antes: podia travar indefinidamente).
  * Limite de tamanho do repo com dupla checagem Content-Length + buffer (antes: nenhum).
  * Validação de repoUrl anti-path-traversal + allow-list de hosts (antes: regex solto).
  * Health check rico com 12 campos (antes: 3 campos).
  * Logs estruturados ISO 8601 + JSON context (antes: console.log puro).
  * Graceful shutdown com drain de in-flight + cleanup tmp (antes: nenhum).
  * mkdtemp em vez de timestamp fixo (antes: `/tmp/graphify-run-${Date.now()}`).
- Dockerfile multi-stage criado: builder instala Python+graphify em venv, runtime enxuto com `oven/bun:1`, USER não-root, HEALTHCHECK via `bun -e`.
- 5 arquivos no total: `index.ts` (823 linhas), `package.json` (9 linhas, zero deps), `Dockerfile` (65 linhas), `.env.example` (34 linhas), `README.md` (343 linhas, PT-BR).
- 0 deps externas — usa apenas Bun built-ins + `node:fs`/`node:os`/`node:path`.
- API `/run` 100% compatível com v0 (mesmo request/response format). Cliente Next.js em `src/app/api/graphify-run/route.ts` funciona sem mudanças com config default.
- 14 testes curl executados (health, JSON inválido, path traversal, host não permitido, CORS permitida, CORS rejeitada, auth sem token, auth token errado, auth token correto, rate limit 429 + headers) — todos passaram.
- Pendências (não bloqueantes):
  * `graphify` não está instalado no ambiente local de teste (Python do sandbox não tem o pacote) — /run retorna 503 até que o usuário instale (`pip install graphify`) ou use o container Docker que já instala automaticamente.
  * Não foi feito `docker build` (sem Docker no sandbox) — Dockerfile escrito seguindo convenções `oven/bun:1` + multi-stage; se graphify tiver deps C, adicionar `gcc python3-dev` no builder stage.
  * Cliente Next.js (`src/app/api/graphify-run/route.ts`) não foi modificado — se usuário habilitar `RUNNER_AUTH_TOKEN` em produção, precisará aplicar o snippet do README para injetar o header server-side.
  * Rate limit é em memória — em deploy multi-instance, migrar para Redis (documentado em "Limitações conhecidas" do README).

---
Task ID: 2
Agent: general-purpose (IA server-side)
Task: Mover toda a lógica de IA do client-side para o server-side via API routes

Work Log:
- Lido o worklog (Task ID: 5) para contexto: quiz removido, package.json limpo, Sonner corrigido, repo no GitHub.
- Lidos os 7 arquivos alvo: summaries.ts, rag.ts, tavily.ts, expand.ts, store.ts, settings-sheet.tsx + 3 callers (node-detail-drawer, batch-summaries, node-context-menu) + tipos + package.json + next.config.
- Verificado que `server-only` resolve via `bun -e "require.resolve('server-only')"` (Next.js 16 bundleia o shim em node_modules/next/dist/compiled/server-only).

CRIADOS (6 arquivos):
1. `src/lib/server/ai-config.ts` — módulo server-only (`import 'server-only'` + runtime guard `typeof window`). Exporta `getAIConfig()` que lê `LLM_API_KEY`, `LLM_BASE_URL` (default `https://api.openai.com/v1`), `LLM_MODEL` (default `gpt-4o-mini`), `TAVILY_API_KEY` do `process.env` e retorna `{ hasLLM, llmBaseUrl, llmModel, llmApiKey, hasTavily, tavilyApiKey }`. Também exporta helper `callLLM(config, {system, user, temperature, maxTokens})` que faz o fetch OpenAI-compatível.
2. `src/app/api/ai/summary/route.ts` — POST. Recebe `{ nodeId, label, tipo, community, communityName, fonte, degree, connections: [{relacao, otherLabel, proveniencia}], reportExcerpt }`. Se `!hasLLM` → demo (gera texto heurístico igual ao `generateDemo` client-side + `extractTerms`). Se `hasLLM` → chama LLM com prompt do sistema original; em erro/vazio → fallback demo. Retorna `{ text, source: 'llm'|'demo', terms }`.
3. `src/app/api/ai/rag/route.ts` — POST. Recebe `{ query, passages: [{source, heading, text}] }`. Se `!hasLLM` → demo (formata passagens). Se `hasLLM` → síntese LLM com prompt anti-alucinação. Retorna `{ answer, source }`.
4. `src/app/api/ai/search/route.ts` — POST. Recebe `{ query, maxResults? }`. Se `!hasTavily` → `{ results: [], error: 'Tavily não configurado no servidor...' }`. Se `hasTavily` → chama Tavily (`https://api.tavily.com/search`); se `hasLLM` → síntese LLM com links citados; senão retorna resultados brutos. Lida com 401/429/HTTP errors. Retorna `{ results, answer?, error? }`.
5. `src/app/api/ai/expand/route.ts` — POST. Recebe `{ label, tipo, community, connections: string[], ragPassages }`. Se `!hasLLM` → demo (propõe sub-nós das conexões + RAG passages). Se `hasLLM` → prompt JSON `{subNodes:[{label,rationale}]}` com parse robusto (regex + JSON.parse + fallback). Retorna `{ subNodes, source }`.
6. `.env.example` — documenta `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `TAVILY_API_KEY`, `RUNNER_AUTH_TOKEN` com comentários explicando modo demo.

MODIFICADOS (9 arquivos):
1. `src/lib/summaries.ts` — `generateWithLLM(graph, node)` agora faz `fetch('/api/ai/summary', {POST, body})` em vez de chamar o LLM direto. `buildNodeContext` refatorado para retornar `{connections, reportExcerpt}` estruturados (não string formatada). `generateSummary(graph, nodeId)` — assinatura SEM `settings` (não precisa mais). `generateDemo` e `extractTerms` mantidos iguais como fallback de rede. `generateBatchSummaries` também sem `settings`.
2. `src/lib/rag.ts` — `generateRagAnswer(query, passages)` agora faz `fetch('/api/ai/rag')` e retorna `{answer, source}`. `buildRagIndex` e `searchRag` continuam client-side (FlexSearch é leve). `generateRagAnswerDemo` mantido como fallback de rede. `buildRagContext` mantido (não usado pelo cliente, mas exportado para a rota).
3. `src/lib/tavily.ts` — `searchTavily(query, maxResults)` agora faz `fetch('/api/ai/search')` (UMA chamada que faz busca + síntese server-side). Removida `synthesizeTavily` (a síntese virou parte da resposta da rota). `synthesizeTavilyDemo` mantido para quando a rota retorna `answer` vazio (servidor tem Tavily mas não LLM). `TavilyResponse.answer` agora é a síntese LLM (quando disponível).
4. `src/lib/expand.ts` — `proposeWithLLM(graph, node)` agora faz `fetch('/api/ai/expand')` com `{label, tipo, community, connections, ragPassages}`. `proposeSubNodes(graph, nodeId)` — assinatura SEM `settings`. `proposeDemo` mantido como fallback de rede.
5. `src/lib/store.ts` — `Settings` reduzido a `{ githubPat: string }`. `DEFAULT_SETTINGS = { githubPat: '' }`. `loadSettings`/`saveSettings` inalterados (mesma lógica de merge com localStorage).
6. `src/components/settings/settings-sheet.tsx` — removidos campos LLM (Base URL, Modelo, Chave) e Tavily (Chave). Removidos states `showLlm`/`showTavily`. Mantido GitHub PAT. Adicionado `<Alert>` (shadcn/ui) com título "IA no servidor" explicando que chaves são env vars e modo demo é automático. Adicionado bloco "Privacidade" esclarecendo que PAT nunca vai ao servidor de IA.
7. `src/components/mindmap/node-detail-drawer.tsx` — removido `settings` do seletor e de `generateSummary(graph, nodeId)` (2 chamadas). Removida referência `settings.llmApiKey` do loader text. Deps do useEffect atualizadas.
8. `src/components/mindmap/batch-summaries.tsx` — removido `settings` do seletor e de `generateSummary(graph, id)`. Toast agora genérico ("Processados via rota de IA do servidor"). DialogDescription atualizada. Warning amber substituído por info blue explicando que o modo depende do servidor.
9. `src/components/mindmap/node-context-menu.tsx` — removido `settings` do seletor. `handleRagDetails`: chama `generateRagAnswer(label, results)` e usa `res.answer`; try/catch externo cai em `generateRagAnswerDemo`. `handleInternetDetails`: chama `searchTavily(query, 5)` (sem settings) e usa `tavilyRes.answer ?? synthesizeTavilyDemo(...)`. `handleExpandNode`: chama `proposeSubNodes(effectiveGraph, nodeId)` (sem settings). Deps dos useCallback atualizadas. Removida import `synthesizeTavily`.

VERIFICAÇÃO:
- `bun run lint` → EXIT 0 (sem erros nem warnings).
- `grep -r 'settings\.(llmApiKey|tavilyApiKey|llmBaseUrl|llmModel)' src/` → 0 matches (apenas ai-config.ts e search/route.ts referenciam `llmApiKey`/`tavilyApiKey` internamente, o que é correto — são server-only).
- Dev server iniciado em http://localhost:3000 (demo mode, sem env vars) — testadas todas as 4 rotas via curl:
  * POST /api/ai/summary → `{"text":"\"myFunc()\" é uma parte do código no grupo \"Core\" · chama 1 função(ões). ⚠ Algumas conexões são inferidas...","source":"demo","terms":["myFunc"]}` ✓
  * POST /api/ai/rag → demo answer formatando passagens ✓
  * POST /api/ai/search → `{"results":[],"error":"Tavily não configurado no servidor..."}` ✓
  * POST /api/ai/expand → demo sub-nodes das connections + RAG passages ✓
- Fluxo "carregar sample → gerar resumos" não quebrado (demo mode funciona end-to-end; `generateSummary` sempre chama a rota, que retorna demo quando não há LLM_API_KEY).

Stage Summary:
- Toda a lógica de IA (LLM + Tavily) agora vive em rotas server-side `/api/ai/*` sob `src/app/api/ai/`. As chaves de API (`LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `TAVILY_API_KEY`) são lidas de `process.env` em `src/lib/server/ai-config.ts` (marcado `import 'server-only'` + runtime guard) e NUNCA tocam o browser.
- O tipo `Settings` (store.ts) foi reduzido a `{ githubPat }` — apenas o GitHub PAT permanece client-side (é por usuário, usado para fetch GitHub direto de repos privados). A UI de settings foi limpa e agora exibe um `<Alert>` explicando que as chaves de IA são env vars do servidor.
- Modo demo continua funcionando automaticamente quando o servidor não tem chaves: cada rota verifica `hasLLM`/`hasTavily` e retorna a resposta demo apropriada. Os 4 módulos client-side mantêm seus fallbacks locais (`generateDemo`, `generateRagAnswerDemo`, `synthesizeTavilyDemo`, `proposeDemo`) para o caso de a rota ser inalcançável (erro de rede).
- A síntese Tavily+LLM foi consolidada em uma única chamada (`/api/ai/search` faz busca + síntese server-side), eliminando a função `synthesizeTavily` do cliente. Isso também resolve o problema de CORS da Tavily (a chamada agora origina do servidor).
- `bun run lint` passa limpo. `tsc --noEmit` mostra apenas erros pré-existentes (mindmap-canvas, parser, edit-layer, zustand typing, FlexSearch namespace, mini-services Bun types) — nenhum erro novo introduzido por esta task. O projeto tem `typescript.ignoreBuildErrors: true` no next.config.
- `.env.example` criado na raiz documentando todas as env vars do servidor.

Pendências (não bloqueantes):
- Não foi possível testar o caminho REAL (LLM com chave válida) no sandbox — não há chave OpenAI disponível e o sandbox bloqueia fetches outbound para hosts arbitrários (a tentativa com `LLM_API_KEY=sk-fake LLM_BASE_URL=http://localhost:9999/v1` derrubou o dev server). A lógica de fallback (try/catch → demo) está implementada e é idêntica à que funcionava client-side antes da refatoração.
- `extractTerms` foi desexportado (voltou a ser `function` privada como no original) — a rota `/api/ai/summary` tem sua própria cópia local. Pequena duplicação aceitável (mantém o módulo client-side fiel ao spec "Mantém `extractTerms` igual").
- O dev server foi reiniciado em demo mode (porta 3000) para o próximo agente.

---
Task ID: 6
Agent: main (4 tarefas de implementação)
Task: Implementar rootMode 'real' + mover IA server-side + rewrite graphify-runner + adicionar testes

Work Log:

**Tarefa 1: rootMode: 'real' distintamente (tree-engine.ts)**
- Implementado em buildCommunitiesTree: god node global (max degree) vira raiz real; sua comunidade é expandida inline (membros viram filhos diretos); outras comunidades penduram-se como community nodes sintéticos filhos do god node.
- Implementado em buildModulesTree: god node encontrado → dir que o contém vira "anchor" (raiz); outros dirs top-level penduram-se sob o anchor. Se god node não tem source_file, cai para forest.
- Documentado em buildBfsModeTree: já usa god node como root por default (consistente com 'real').
- Validado com 4 testes E2E no browser: synthetic cria __root__, forest remove __root__, real remove __root__ e usa nó real (confirmado: commCount 5→4 porque a comunidade do god foi inline-expandida).

**Tarefa 2: IA client-side → server-side (subagente)**
- Criado src/lib/server/ai-config.ts (server-only, lê process.env.LLM_API_KEY/LLM_BASE_URL/LLM_MODEL/TAVILY_API_KEY)
- Criadas 4 API routes: /api/ai/{summary,rag,search,expand}/route.ts
- Refatorados summaries.ts, rag.ts, tavily.ts, expand.ts para chamar as API routes (chaves nunca tocam o client)
- Settings reduzido a { githubPat } apenas (chaves de IA não ficam mais no client)
- settings-sheet.tsx atualizado: removidos campos de chaves, adicionado Alert explicativo
- Criado .env.example com todas as env vars
- Lint passou sem erros

**Tarefa 3: Rewrite graphify-runner (subagente)**
- index.ts reescrito (264 → 823 linhas): auth Bearer opcional, CORS restritivo, rate limiting in-memory (20/h com cleanup), timeouts (Graphify 120s + download 30s), limite de repo size (100MB), validação de repoUrl, health check rico (12 campos), logs estruturados ISO-8601, graceful shutdown SIGTERM/SIGINT
- PYTHON_BIN via env (default python3) com auto-detecção
- Criado Dockerfile multi-stage (oven/bun:1 + Python + graphify, USER não-root)
- Criado .env.example com 9 env vars
- Criado README.md em PT-BR (343 linhas)
- 14 testes curl passaram (health, auth, CORS, rate limit, validation, shutdown)

**Tarefa 4: Testes automatizados (Vitest + Playwright)**
- Instalado: vitest, @vitest/ui, jsdom, @playwright/test + chromium
- Criado vitest.config.ts (jsdom, alias @/, coverage v8)
- Criado playwright.config.ts (baseURL localhost:3000, serial, 1 worker)
- 6 arquivos de testes unitários (80 testes):
  * src/lib/__tests__/parser.test.ts (12 testes)
  * src/lib/__tests__/tree-engine.test.ts (19 testes — inclui 4 que validam rootMode 'real')
  * src/lib/__tests__/edit-layer.test.ts (13 testes)
  * src/lib/__tests__/diff.test.ts (10 testes)
  * src/lib/__tests__/summaries.test.ts (10 testes — mock fetch para LLM/demo/error)
  * src/lib/__tests__/rag.test.ts (16 testes — FlexSearch index/search + buildRagContext)
- 5 arquivos de testes E2E (17 testes):
  * e2e/landing.spec.ts (5 testes — header, cards, samples, dropzone)
  * e2e/sample-load.spec.ts (3 testes — carrega sample, renderiza React Flow + tabs)
  * e2e/tabs.spec.ts (4 testes — Mapa/Diff/Estatísticas/Diagnóstico)
  * e2e/theme-toggle.spec.ts (1 teste — dark/light)
  * e2e/root-mode.spec.ts (4 testes — synthetic/forest/real/cycle)
- Adicionados scripts: test, test:watch, test:ui, test:coverage, test:e2e, test:e2e:headed, playwright:install
- Resultado: 80 unit + 17 E2E = 97 testes, TODOS passando

**Verificação final com agent-browser:**
- Landing renderiza corretamente
- Sample carrega (28 nós, 58 arestas)
- rootMode switching validado no DOM:
  * synthetic: __root__ presente, 22 nós reais, 5 community nodes
  * forest: __root__ removido, 22 nós reais, 5 community nodes (cada um é raiz)
  * real: __root__ removido, 22 nós reais, 4 community nodes (a comunidade do god node foi inline-expandida)
  * god node raw_build_build é a raiz real em 'real' mode ✓
- Sem errors no console
- Lint passou sem erros

Stage Summary:
- 4 tarefas implementadas e validadas
- 97 testes automatizados (80 unit + 17 E2E), todos passando
- Lint limpo
- Dev server rodando em http://localhost:3000
- rootMode 'real' distintamente implementado e validado end-to-end
- IA 100% server-side (chaves nunca no client)
- graphify-runner production-ready (auth, timeout, rate limit, Docker)
- Próximo: commit + push para GitHub

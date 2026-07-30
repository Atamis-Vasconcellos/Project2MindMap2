# Project2MindMap

Converte a saída do [Graphify](https://github.com/Graphify-Labs/graphify) em mapas mentais editáveis, com nós explicados em linguagem acessível a leigos e assistência de IA.

## Funcionalidades

### Geração automática (autossuficiente)
- Indique uma URL de repositório GitHub público → o app baixa o código, executa o Graphify automaticamente e gera o mapa mental
- Não precisa instalar Graphify localmente — o mini-serviço `graphify-runner` faz tudo
- Funciona com repositórios privados via PAT (Personal Access Token)

### Importação manual
- Arraste a pasta `graphify-out/` (com `graph.json` + `.md`)
- Upload de `graph.json` avulso
- Busca de `.md` via GitHub REST API

### Mapa mental editável (M3-M5)
- Motor único de árvore: BFS por degree, cross-links quebram ciclos, orphans no ramo "Outros"
- 3 modos: Comunidades (padrão), Módulos (caminho de arquivo), BFS a partir de raiz
- 3 modos de raiz: Sintética, Floresta, Real
- Divulgação progressiva: top-K nós por comunidade + "… +N" expansível
- Re-enraizamento livre por duplo-clique
- Editor CRUD: adicionar/editar/remover nós (Tab=fIlho, Enter=irmão, Delete, F2, Ctrl+Z/Y)
- Drag-and-drop re-parenting

### IA e assistência (M4, M6)
- Resumos leigos (1-2 frases, zero jargão) via LLM ou modo demo
- Glossário termo-técnico → explicação simples (tooltips)
- Menu de contexto (botão direito) com 5 ações:
  1. **Mais detalhes — documentos**: RAG sobre graph.json + .md (sem alucinar, com citações)
  2. **Mais detalhes — internet**: busca Tavily + síntese LLM
  3. **Expandir nó**: LLM propõe sub-nós (usuário aprova antes)
  4. **Ver no código**: arquivo + linha de origem
  5. **Proveniência**: conexões com tags EXTRACTED/INFERRED/AMBIGUOUS

### Localizar no mapa
- Busca por funcionalidade ("onde exporto um arquivo")
- Mostra o caminho completo no mapa: o que vem antes (ancestrais) e depois (descendentes)
- Expande ancestrais e foca a view no nó encontrado

### Exportação/Importação (M8)
- Export: JSON, OPML, Markdown, Mermaid, SVG, PNG
- Import: JSON + OPML (round-trip sem perda)

### Recursos extras
- 🌙 Modo escuro
- 📊 Dashboard de estatísticas (distribuição por comunidade, proveniência, degree, relações)
- 🔍 Busca full-text em labels + resumos
- ⌨️ Atalhos de teclado completos (pressione `?`)
- 💾 Persistência em IndexedDB (projetos, resumos, edições)
- 📁 Gerenciamento multi-projeto (salvar/carregar/remover)
- 🎨 Nós com cores por comunidade, badges de proveniência/degree, ícones de relação nas arestas

## Stack

- **Framework**: Next.js 16 (App Router, SPA client-side)
- **Linguagem**: TypeScript 5
- **UI**: React Flow (@xyflow/react) + dagre + Tailwind CSS + shadcn/ui
- **Estado**: Zustand + zundo (undo/redo)
- **Persistência**: IndexedDB (idb) + localStorage (settings)
- **IA**: OpenAI-compatible LLM (client-side) + Tavily (busca web)
- **Mini-serviço**: Bun (graphify-runner na porta 3030)

## Arquitetura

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

## Desenvolvimento

```bash
# Instalar dependências
bun install

# Iniciar mini-serviço graphify-runner (porta 3030)
cd mini-services/graphify-runner && bun run dev

# Iniciar app (porta 3000)
bun run dev

# Lint
bun run lint
```

## Configuração

Abra o app → Configurações (ícone de engrenagem):
- **LLM**: Base URL + chave API (OpenAI-compatível) — para resumos leigos e RAG
- **Tavily**: Chave API — para busca na internet
- **GitHub PAT**: Opcional — para repositórios privados

Sem chaves configuradas, o app funciona em **modo demo** (heurística local).

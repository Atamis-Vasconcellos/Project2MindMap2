# Worklog

---
Task ID: 0-research
Agent: general-purpose
Task: Inspect real Graphify graph.json to lock schema

Work Log:
- Read project dir; worklog.md did not exist yet — created with this section.
- Fetched Graphify README from `main` (137 lines, simple skill version) and `master` (868 lines, full marketing README). Confirmed: Graphify is a **Claude Code skill** written in **Python**, PyPI package name `graphifyy` (CLI is `graphify`), latest release **v0.9.30** (2026-07-29); `v1.0.0` tag also exists.
- Listed repo contents via GitHub API. Found three REAL `graph.json` + `GRAPH_REPORT.md` pairs shipped in `worked/{httpx,mixed-corpus,karpathy-repos}/`. Downloaded all three plus the source files (`build.py`, `export.py`, `report.py`, `analyze.py`, `cluster.py`, `extract.py`, `validate.py`, `__main__.py`, `watch.py`).
- Inspected all three real `graph.json` files. Top-level is **NetworkX `node_link_data`** format: `{directed, multigraph, graph, nodes, links}` — NOT `{nodes,edges}`; the edge array key is `links`. `directed` is `false` (uses `nx.Graph()`).
- Confirmed from `validate.py` on GitHub main: `VALID_FILE_TYPES={code,document,paper,image}`, `VALID_CONFIDENCES={EXTRACTED,INFERRED,AMBIGUOUS}`, `REQUIRED_NODE_FIELDS={id,label,file_type,source_file}`, `REQUIRED_EDGE_FIELDS={source,target,relation,confidence,source_file}`.
- Confirmed from `build.py`: adds `_src`/`_tgt` to edge attrs to preserve original direction (because `nx.Graph` is undirected). Confirmed from `export.py` `to_json()`: uses `json_graph.node_link_data(G, edges="links")`, then adds `community` to each node and `confidence_score` to each link, and adds top-level `hyperedges`.
- Found canonical extraction JSON schema template in `skill.md` line 236 (nodes/edges/hyperedges with all optional fields like `source_url`, `captured_at`, `author`, `contributor`, `confidence_score`, `weight`).
- Installed the actual PyPI package to validate the CURRENT schema: `python3 -m venv /tmp/gfvenv && /tmp/gfvenv/bin/pip install graphifyy` → v0.9.30. The installed package is MUCH larger than the GitHub `main` branch (has `cli.py`, `llm.py`, `extractors/`, `exporters/`, `always_on/`, etc.).
- Ran the deterministic code-only path `graphify.watch._rebuild_code(Path('.'))` on a 3-file Python corpus (copies of graphify's own build.py/cluster.py/validate.py). SUCCESS — produced a real, current-schema `graphify-out/{graph.json, GRAPH_REPORT.md, graph.html, manifest.json, cache/}`.
- Compared old `worked/` samples vs current v0.9.30 output. Current version adds node fields `community_name`, `norm_label`, `_origin`; adds link fields `confidence_score`, `_origin`, `context`; adds top-level `hyperedges` (always present, possibly empty); DROPS the old `_src`/`_tgt` link fields. `VALID_FILE_TYPES` in v0.9.30 adds `rationale` and `concept`.
- Enumerated the full `relation` enum by grepping the installed `extract.py` + `extractors/*.py`: AST set = `calls, cites, contains, defines, depends_on, extends, implements, imports, imports_from, inherits, method, rationale_for, references, uses`; LLM/semantic set (from skill.md) = `conceptually_related_to, shares_data_with, semantically_similar_to`; hyperedge relations = `participate_in, implement, form`.
- Confirmed `confidence` enum is EXACTLY `EXTRACTED | INFERRED | AMBIGUOUS` (validate.py VALID_CONFIDENCES). `confidence_score` is a SEPARATE numeric field with defaults EXTRACTED=1.0, INFERRED=0.5, AMBIGUOUS=0.2 (LLM may emit 0.4–0.9 for INFERRED, 0.1–0.3 for AMBIGUOUS).
- Confirmed GRAPH_REPORT.md section headings from real output: `# Graph Report`, `## Corpus Check`, `## Summary`, `## Community Hubs (Navigation)`, `## God Nodes (most connected - your core abstractions)`, `## Surprising Connections (you probably didn't know these)`, `## Import Cycles`, `## Communities` (with `### Community {cid} - "{label}"`), `## Ambiguous Edges - Review These` (conditional), `## Knowledge Gaps` (conditional), `## Hyperedges (group relationships)` (conditional), `## Suggested Questions`.

Stage Summary:
- **Graphify** = Python Claude-Code skill. Install: `pip install graphifyy` (PyPI name `graphifyy`, CLI `graphify`). Latest **v0.9.30**. `/graphify .` is a Claude Code slash command (needs Claude). A deterministic code-only path `python -c "from pathlib import Path; from graphify.watch import _rebuild_code; _rebuild_code(Path('.'))"` produces real output without Claude — verified working in this sandbox.
- **graph.json top-level** = NetworkX `node_link_data`: `{directed: false, multigraph: false, graph: {}, nodes: [...], links: [...], hyperedges: [...]}`. Edge array key is `links`, NOT `edges`.
- **Node fields (v0.9.30)**: `id` (str, required), `label` (str, required), `file_type` (str enum `code|document|paper|image|rationale|concept`, required), `source_file` (str, required), `source_location` (str e.g. `"L6"`, optional/empty), `community` (int, added at export), `community_name` (str, v0.9.30+), `norm_label` (str, v0.9.30+), `_origin` (str `ast|semantic|llm`, v0.9.30+). NO `degree` field.
- **Link fields (v0.9.30)**: `source` (str node id, required), `target` (str node id, required), `relation` (str enum, required), `confidence` (str `EXTRACTED|INFERRED|AMBIGUOUS`, required), `source_file` (str, required), `source_location` (str, optional), `weight` (float), `confidence_score` (float 0.1–1.0, v0.9.30+), `_origin` (str, v0.9.30+), `context` (str e.g. `import|call|return_type|parameter_type`, v0.9.30+). Older samples also had `_src`/`_tgt` (original direction) — DROPPED in v0.9.30.
- **`relation` enum (full union)**: `calls, cites, contains, defines, depends_on, extends, implements, imports, imports_from, inherits, method, rationale_for, references, uses, conceptually_related_to, shares_data_with, semantically_similar_to` (plus hyperedge-only `participate_in, implement, form`).
- **`confidence` enum**: EXACTLY `EXTRACTED | INFERRED | AMBIGUOUS` — confirmed. Numeric companion `confidence_score` defaults: 1.0 / 0.5 / 0.2.
- **User schema assumptions DEVIATIONS (flag loudly)**:
  - `tipo`/`type` → real node field is `file_type`; real edge field is `relation`.
  - `source`/`origin` (file+line) → real is TWO fields `source_file` + `source_location`. `_origin` is a different thing (extraction provenance: `ast`/`semantic`/`llm`).
  - `community` → ✓ confirmed (int).
  - `degree` → ✗ NOT in graph.json (computed at viz/report time only).
  - `from`/`to` → real is `source`/`target`.
  - `relacao`/`type`/`kind` → real is `relation`.
  - provenance `EXTRACTED|INFERRED|AMBIGUOUS` → ✓ values confirmed exactly, but field name is `confidence` (with numeric companion `confidence_score`).
  - top-level `{nodes:[],edges:[]}` → real is `{directed,multigraph,graph,nodes,links,hyperedges}`; edge key is `links` NOT `edges`.
- **Real sample produced in this sandbox** at `/tmp/gftest/graphify-out/graph.json` (current v0.9.30 schema) — 22 nodes, 31 links, 0 hyperedges. Older real samples in `/tmp/graphify/{mixed,httpx,karpathy}_graph.json` (older schema, with `_src`/`_tgt`, without `confidence_score`/`_origin`/`context`/`hyperedges`).
- **Parser must be tolerant**: handle BOTH old (`_src`/`_tgt`, no `confidence_score`, no `hyperedges`) and new (v0.9.30) schemas. Treat all node/link fields except the required ones as optional. Read edges from `links` key (fall back to `edges` if absent). For semantic edge direction on undirected graph, prefer `_src`/`_tgt` when present (old schema), else `source`/`target`.

---
Task ID: 1-m2
Agent: main (Z.ai Code)
Task: Etapa 1 (M2) — parser defensivo do graph.json real → modelo interno, preservando comunidades/degree/proveniência

Work Log:
- Recebidas decisões do usuário: D1(a) Next.js-as-SPA, D2(a) estrito sem backend, D3 substituído pela especificação reescrita de M3 (motor único), D5 modelo interno, D6 tela Diagnostics, D7(b) mini-serviço LLM p/ QA futuro, D9 confirmadas deps, D11 nome "Project2MindMap", D12 ETAPA 0 inegociável (já feita).
- Instaladas deps: @xyflow/react@12.11.2, @dagrejs/dagre@3.0.0, idb@8.0.3, flexsearch@0.8.212, zundo@2.3.0, html-to-image, file-saver, @types/file-saver.
- Criado src/lib/types.ts: modelo interno MindGraph/MindNode/MindEdge/MindHyperedge mapeando 1:1 os campos reais do Graphify (file_type, source_file+source_location, community, confidence=proveniencia, relation, _src/_tgt legacy, hyperedges). degree computado (não vem no JSON). extras[] preserva campos desconhecidos p/ round-trip sem perda.
- Criado src/lib/parser.ts: parseGraphJson() lê NetworkX node_link_data, aceita "links" (padrão) e "edges" (fallback), valida campos required, detecta schema variant (legacy _src/_tgt vs v0.9.30+), mapeia direção semântica via _src/_tgt quando presente senão source/target, computa degree, rejeita arquivos inválidos com mensagem clara. parseReport() extrai seções do GRAPH_REPORT.md p/ RAG futuro.
- Criado src/lib/store.ts: Zustand + zundo (temporal) p/ undo/redo futuro (M5). Estado: graph M2 imutável + view-state M3 (hierarchyMode, rootMode, layoutDirection, customRootId, collapsed, topK) + settings (localStorage).
- Copiadas 4 amostras reais para public/samples/: build_v0.9.30.json (22 nós, só EXTRACTED, schema novo), mixed_corpus.json (22 nós, 19 EXTRACTED/19 INFERRED, schema legacy _src/_tgt), httpx.json (144 nós, 330 arestas, 174 EXTRACTED/156 INFERRED), karpathy.json (177 nós, 246 arestas). Reports .md correspondentes também.
- Criada UI: src/app/page.tsx (landing com hero + dropzone + 4 amostras + sticky footer), src/components/import/import-dropzone.tsx (drag&drop), src/components/diagnostics/diagnostic-panel.tsx (stats: nós/arestas/comunidades/hyperedges + distribuição proveniência com Progress + enum relation + file_type + top-10 god nodes por degree + avisos defensivos + validação M2), src/components/settings/settings-sheet.tsx (LLM base URL/modelo/chave, Tavily, GitHub PAT com toggle de visibilidade).
- Lint: limpo (zero erros). Dev server: porta 3000, sem erros de hidratação.
- QA com agent-browser: 
  * Landing renderiza com header sticky + footer sticky + 4 amostras + dropzone.
  * Amostra mixed_corpus: parser reportou 22 nós, 38 arestas, 5 comunidades, schema legacy(_src/_tgt), 19 EXTRACTED/19 INFERRED/0 AMBIGUOUS, god node "analyze.py" deg 12. CRUZADO com ground truth do JSON real — bateu exatamente.
  * Amostra httpx: 144 nós, 330 arestas, 6 comunidades, 174 EXTRACTED/156 INFERRED, top degree 26 (client_client). Bate com ground truth.
  * Arquivo inválido ({"foo":"bar"}) → rejeição clara: 'Campo "nodes" ausente ou não é array.'
  * JSON sintaticamente quebrado → rejeição clara: 'Arquivo "broken.txt" não é JSON válido.'
  * Settings sheet abre com todos os campos (Base URL, Modelo, Chave API com toggle eye, Tavily, GitHub PAT).

Stage Summary:
- **Etapa 1 (M2) CONCLUÍDA e validada no navegador.** Parser lê graph.json REAL do Graphify (4 amostras: 1 v0.9.30 + 3 legacy com INFERRED) e modelo interno preserva comunidades, degree (computado) e proveniência (EXTRACTED/INFERRED/AMBIGUOUS). Schema legacy (_src/_tgt) e v0.9.30+ ambos suportados.
- **Critério de validação D6 atendido**: tela Diagnostics mostra nº nós/arestas/comunidades, distribuição de proveniência, enum de relation, top-10 god nodes por degree, avisos defensivos. Números cruzam exatamente com a ground truth dos JSONs reais.
- **Arquitetura pronta para M3**: grafo M2 é imutável no store; view-state M3 (hierarchyMode/rootMode/layoutDirection/customRootId/collapsed/topK) é separado e derivado. zundo wired para undo/redo futuro.
- **Pendências**: M1 (drag&drop de pasta graphify-out/ + GitHub fetch + persistência IndexedDB), M3 (motor de árvore), M4 (resumos leigos via mini-serviço LLM), M5-M8.
- **Próxima etapa (Etapa 2)**: M1 + M3 — importar graphify-out/ completo + motor único de árvore (BFS por degree desc, cross-links quebram ciclos, orphans no ramo "Outros", toggle raiz synthetic/forest/real, modos Comunidades/Módulos/BFS, divulgação progressiva com top-K + "… +N nós", re-enraizamento livre). Critérios de validação do M3: determinismo, ciclos→cross-links contáveis, nenhum nó perdido, re-enraizar/modo não alteram M2, ~2000 nós utilizável via colapso.

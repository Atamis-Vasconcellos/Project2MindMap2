# Project2MindMap — Guia de Integração para Vibe Coders

## Visão geral

O Project2MindMap converte a saída do Graphify em mapas mentais editáveis, permitindo que desenvolvedores visualizem a estrutura do código e entendam o que cada parte faz, em linguagem acessível.

Este guia explica como integrar o Project2MindMap ao seu fluxo de trabalho para que o mapa mental seja **atualizado automaticamente após cada commit**, mostrando quais funcionalidades foram adicionadas, alteradas ou removidas.

---

## Instalação rápida

### 1. Instalar o Graphify

```bash
pip install graphifyy
```

### 2. Copiar o script de watch para o seu repositório

```bash
# No diretório raiz do seu repositório
mkdir -p scripts
cp /caminho/para/Project2MindMap/scripts/p2mm-watch.sh scripts/
chmod +x scripts/p2mm-watch.sh
```

### 3. Instalar como git hook (opcional, mas recomendado)

```bash
./scripts/p2mm-watch.sh --install
```

Isso instala um hook `post-commit` que executa o script automaticamente após cada commit.

### 4. Adicionar `.p2mm/` ao `.gitignore`

```
.p2mm/
```

O diretório `.p2mm/` contém os arquivos gerados (graph.json, diff.md) que não devem ser commitados.

---

## Como funciona

1. **Após cada commit**, o script `p2mm-watch.sh` é executado
2. Ele roda o **Graphify** no repositório, gerando `graph.json` + `GRAPH_REPORT.md`
3. Compara com a versão anterior (se existir) e gera um **diff** em `.p2mm/diff.md`
4. O diff mostra:
   - ✅ **Adicionados**: novas funcionalidades (nós novos no grafo)
   - ❌ **Removidos**: funcionalidades suprimidas (nós que sumiram)
   - 🔄 **Alterados**: funcionalidades modificadas (nós com label/community/degree diferentes)

5. Para visualizar, abra o **Project2MindMap web app** e:
   - Arraste `.p2mm/graph.json` para o dropzone, OU
   - Use "Gerar mapa mental automaticamente" com a URL do repo, OU
   - Vá na tab **Diff** para ver as mudanças do último commit

---

## Instruções para a IA (Claude Code, Cursor, etc.)

Copie o bloco abaixo para o seu `CLAUDE.md` ou arquivo de instruções do projeto:

```markdown
## Project2MindMap — Mapa mental do código

Este projeto usa o Project2MindMap para visualizar a estrutura do código como mapa mental.

### Após cada commit:
1. Execute `./scripts/p2mm-watch.sh` para atualizar o mapa mental
2. Leia `.p2mm/diff.md` para ver o que mudou (nós adicionados/removidos/alterados)
3. Se houver mudanças significativas, mencione ao usuário quais funcionalidades foram afetadas

### Para visualizar o mapa:
- Abra o Project2MindMap web app
- Use "Gerar mapa mental automaticamente" com a URL deste repositório
- Ou arraste `.p2mm/graph.json` para o dropzone
- Use a tab "Diff" para ver as mudanças do último commit
- Use "Localizar" para buscar funcionalidades específicas no mapa

### Quando o usuário perguntar "onde está X no código":
1. Use a função "Localizar" do app (botão na toolbar)
2. Digite o nome da funcionalidade (ex: "exportar arquivo", "validar entrada")
3. O app mostra onde está no mapa + o que vem antes e depois
```

---

## Uso manual (sem git hook)

```bash
# Rodar manualmente a qualquer momento
./scripts/p2mm-watch.sh

# A primeira execução gera .p2mm/graph.json (sem diff)
# Execuções subsequentes geram .p2mm/diff.md comparando com a versão anterior
```

---

## Uso via web app (sem script local)

Se você não quer instalar o Graphify localmente, use o web app:

1. Abra o Project2MindMap
2. Na landing page, use **"Gerar mapa mental automaticamente"**
3. Digite a URL do repositório GitHub
4. Para repos privados, digite o token de acesso (não é armazenado)
5. O app baixa o repo, roda o Graphify e gera o mapa automaticamente
6. Gere novamente após cada commit para ver o **diff** na tab "Diff"

---

## Funcionalidades do app

| Funcionalidade | Descrição |
|---|---|
| **Gerar automático** | URL do repo → Graphify → mapa mental (sem instalar nada) |
| **Importar manual** | Arraste `graphify-out/` ou `graph.json` |
| **Mapa mental** | Árvore editável com comunidades, cross-links, divulgação progressiva |
| **Localizar** | Busca por funcionalidade → mostra onde está + antes/depois |
| **Diff** | Compara versões: nós adicionados/removidos/alterados |
| **Resumos leigos** | IA explica cada nó em 1-2 frases sem jargão |
| **RAG documentos** | Pergunte sobre o código → respostas com citações (sem alucinar) |
| **Busca internet** | Tavily + LLM para contexto externo |
| **Expandir nó** | IA propõe sub-temas (usuário aprova) |
| **Ver no código** | Arquivo + linha de origem de cada nó |
| **Proveniência** | Tags EXTRACTED/INFERRED/AMBIGUOUS em cada conexão |
| **Editor** | CRUD de nós, atalhos (Tab/Enter/Delete/F2/Ctrl+Z/Y) |
| **Export** | JSON/OPML/Markdown/Mermaid/SVG/PNG |
| **Import** | JSON/OPML (round-trip sem perda) |
| **Dark mode** | Toggle claro/escuro |
| **Multi-projeto** | Salvar/carregar/remover projetos (IndexedDB) |

---

## Configuração

Abra o app → Configurações (engrenagem no header):

- **LLM**: Base URL + chave API (OpenAI-compatível) — para resumos leigos e RAG
- **Tavily**: Chave API — para busca na internet
- **GitHub PAT**: Opcional — para repositórios privados

Sem chaves, o app funciona em **modo demo** (heurística local).

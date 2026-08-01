# graphify-runner

Mini-serviço **production-ready** em Bun/TypeScript que recebe a URL de um
repositório Git (GitHub, git.sr.ht, GitLab, Bitbucket), baixa o tarball, executa
o [Graphify](https://github.com/Atamis-Vasconcellos/graphify) no caminho
determinístico **code-only** e retorna `graph.json` + `GRAPH_REPORT.md` + demais
`.md`s do diretório `graphify-out/`.

Usado pelo frontend Project2MindMap2 via proxy em
`src/app/api/graphify-run/route.ts` para gerar o grafo de dependências exibido
no canvas.

---

## Stack

- **Runtime**: [Bun](https://bun.sh) 1.x (TypeScript nativo, sem build step)
- **Linguagem**: TypeScript strict
- **Python**: 3.x com `graphify` instalado (via `pip` em venv no Docker)
- **Deps externas**: **zero** — usa apenas Bun built-ins + `node:fs`/`node:os`/`node:path`

---

## Como rodar localmente

### Pré-requisitos

1. **Bun** 1.x instalado — `curl -fsSL https://bun.sh/install | bash`
2. **Python 3** com `graphify` instalado — `pip install graphify`
   - Verifique: `python3 -c "import graphify; print(graphify.__version__)"`
3. **tar**, **ls**, **mv**, **rm** no PATH (presentes em qualquer Linux/macOS)

### Passo a passo

```bash
cd mini-services/graphify-runner

# 1. Copiar .env.example (opcional — defaults já funcionam para dev)
cp .env.example .env
# Edite .env se precisar customizar porta, origins, etc.

# 2. Rodar em modo dev (hot reload)
bun run dev

# 3. Ou rodar em modo produção
bun run start
```

O servidor inicia em `http://localhost:3030`. No primeiro log você verá a
configuração completa:

```
[2024-01-15T10:00:00.000Z] INFO graphify-runner started {"version":"1.0.0","port":3030,"pythonBin":"/usr/bin/python3","graphifyInstalled":true,...}
[2024-01-15T10:00:00.001Z] WARN Running WITHOUT auth — set RUNNER_AUTH_TOKEN in production
```

### Smoke test

```bash
# Health check
curl http://localhost:3030/health | jq

# Run em um repo público pequeno
curl -X POST http://localhost:3030/run \
  -H 'Content-Type: application/json' \
  -d '{"repoUrl":"https://github.com/sindresorhus/is-odd"}' | jq '.stats'
```

---

## Como rodar com Docker

```bash
cd mini-services/graphify-runner

# Build
docker build -t graphify-runner:1.0.0 .

# Run com defaults (dev local)
docker run -d --name graphify-runner \
  -p 3030:3030 \
  graphify-runner:1.0.0

# Run com auth + origins customizadas (produção)
docker run -d --name graphify-runner \
  -p 3030:3030 \
  -e RUNNER_AUTH_TOKEN='seu-token-secreto-forte-32-chars' \
  -e ALLOWED_ORIGINS='https://app.exemplo.com' \
  -e RATE_LIMIT_PER_HOUR=50 \
  graphify-runner:1.0.0

# Verificar health
docker exec graphify-runner bun -e "fetch('http://localhost:3030/health').then(r=>r.json()).then(console.log)"

# Ver logs
docker logs -f graphify-runner

# Graceful shutdown (envia SIGTERM, espera até 10s pelas in-flight)
docker stop graphify-runner
```

O Dockerfile é **multi-stage**:

- **Stage 1 (builder)**: instala `python3`, `python3-venv`, `pip` e cria um venv
  em `/opt/venv` com `graphify` instalado.
- **Stage 2 (runtime)**: imagem `oven/bun:1` enxuta, copia apenas o venv do
  builder + `index.ts` + `package.json`. Usa usuário não-root (`bun`, UID 1000).

O `HEALTHCHECK` do Docker consulta `/health` a cada 30s (3 falhas = unhealthy).

---

## Variáveis de ambiente

| Variável | Default | Descrição |
|---|---|---|
| `PORT` | `3030` | Porta TCP que o servidor escuta |
| `PYTHON_BIN` | `python3` (auto-detectado) | Caminho do binário Python. Se vazio, tenta `python3` → `python` → `/usr/bin/python3` |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | CSV de origens permitidas para CORS. Apenas estas recebem `Access-Control-Allow-Origin` refletido |
| `RUNNER_AUTH_TOKEN` | _(vazio = sem auth)_ | Se setado, `/run` exige header `Authorization: Bearer <token>`. Vazio loga WARNING no startup |
| `RATE_LIMIT_PER_HOUR` | `20` | Limite de `/run` por IP por janela de 1h |
| `GRAPHIFY_TIMEOUT_MS` | `120000` (2 min) | Timeout para execução do Graphify. Estourando, o processo é morto (SIGKILL) e retorna `504` |
| `DOWNLOAD_TIMEOUT_MS` | `30000` (30s) | Timeout para download do tarball via `fetch` + `AbortController` |
| `MAX_REPO_SIZE_MB` | `100` | Tamanho máximo do tarball (checado via `Content-Length` + buffer real). Repos maiores retornam `502` |
| `LOG_LEVEL` | `info` | `debug` \| `info` \| `warn` \| `error` |

---

## Endpoints

### `GET /health`

**Público** (sem auth, sem rate limit). Retorna status do serviço:

```json
{
  "status": "ok",
  "service": "graphify-runner",
  "version": "1.0.0",
  "uptime": 12345,
  "port": 3030,
  "pythonBin": "/opt/venv/bin/python3",
  "pythonOk": true,
  "graphifyInstalled": true,
  "graphifyVersion": "0.4.2",
  "authEnabled": false,
  "rateLimit": { "limit": 20, "window": "1h", "activeBuckets": 3 },
  "shuttingDown": false
}
```

### `POST /run`

Executa Graphify no repositório informado.

**Headers** (se auth habilitada):

```
Authorization: Bearer <RUNNER_AUTH_TOKEN>
Content-Type: application/json
```

**Body**:

```json
{
  "repoUrl": "https://github.com/owner/repo",
  "pat": "ghp_...(opcional, para repos privados)",
  "branch": "main (opcional, default tenta main → master)"
}
```

**Response 200**:

```json
{
  "ok": true,
  "repoName": "owner/repo",
  "graphJson": { "nodes": [...], "links": [...] },
  "report": "# GRAPH_REPORT\n...",
  "docs": [
    { "filename": "GRAPH_REPORT.md", "path": "graphify-out/GRAPH_REPORT.md", "content": "..." }
  ],
  "stats": { "nodeCount": 42, "edgeCount": 17, "durationMs": 8423 }
}
```

**Erros**:

| Status | Quando |
|---|---|
| `400` | JSON inválido, `repoUrl` ausente/inválida, host não permitido, path traversal |
| `401` | `RUNNER_AUTH_TOKEN` setado e header `Authorization` ausente/incorreto |
| `403` | Origem (CORS) não permitida |
| `429` | Rate limit excedido (header `Retry-After` em segundos) |
| `502` | Download falhou, extração falhou, Graphify falhou, repo muito grande |
| `503` | Graphify não instalado no servidor, ou serviço em shutdown |
| `504` | Graphify excedeu `GRAPHIFY_TIMEOUT_MS` |

---

## Segurança

- **CORS restritivo**: apenas origens em `ALLOWED_ORIGINS` recebem headers CORS.
  Requisições server-side (sem header `Origin`, como o proxy Next.js) são sempre
  permitidas.
- **Auth opcional**: se `RUNNER_AUTH_TOKEN` setado, exige `Bearer` token com
  comparação constante-tempo (resistente a timing attacks).
- **Validação de `repoUrl`**: rejeita `..`, `file://`, `\`, hosts fora da
  allow-list (`github.com`, `git.sr.ht`, `gitlab.com`, `bitbucket.org`).
- **Limite de tamanho**: tarball > `MAX_REPO_SIZE_MB` é rejeitado antes da
  extração (prevenção de zip bomb / DoS de disco).
- **Rate limiting**: por IP, janela 1h, cleanup automático a cada 5 min.
- **Tmp dirs**: `mkdtemp` (paths aleatórios) em vez de timestamp fixo. Todos
  são limpos no `finally` de cada request e no graceful shutdown.
- **Usuário não-root** no container Docker (UID 1000 `bun`).

---

## Integração com o frontend Project2MindMap2

O proxy em `src/app/api/graphify-run/route.ts` encaminha `POST /api/graphify-run`
para `http://localhost:3030/run`. **Com auth desabilitada (default)**, o proxy
funciona sem alterações.

### Habilitando auth em produção

Se você setar `RUNNER_AUTH_TOKEN` no runner, precisará atualizar o proxy para
injetar o token server-side. Exemplo de mudança no `route.ts`:

```ts
const RUNNER_URL = 'http://localhost:3030/run';
const RUNNER_AUTH_TOKEN = process.env.RUNNER_AUTH_TOKEN ?? '';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await fetch(RUNNER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(RUNNER_AUTH_TOKEN ? { Authorization: `Bearer ${RUNNER_AUTH_TOKEN}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
```

Adicione `RUNNER_AUTH_TOKEN=<mesmo-token-do-runner>` ao `.env.local` do Next.js.

---

## Logs estruturados

Todos os logs seguem o formato:

```
[ISO_8601_TIMESTAMP] LEVEL mensagem {contexto JSON}
```

Exemplos:

```
[2024-01-15T10:00:00.000Z] INFO graphify-runner started {"version":"1.0.0","port":3030,...}
[2024-01-15T10:00:01.234Z] INFO Run request {"reqId":1,"ip":"127.0.0.1","repoName":"owner/repo","branch":"auto"}
[2024-01-15T10:00:03.456Z] INFO Run completed {"reqId":1,"repoName":"owner/repo","nodeCount":42,"edgeCount":17,"durationMs":2222}
[2024-01-15T10:00:04.789Z] WARN Rate limit exceeded {"ip":"127.0.0.1","retryAfter":3598}
[2024-01-15T10:00:05.012Z] ERROR Graphify timeout — killed {"reqId":2,"repoName":"owner/repo","timeoutMs":120000}
```

---

## Graceful shutdown

Ao receber `SIGTERM` ou `SIGINT`:

1. Seta flag `shuttingDown = true` — novas requisições recebem `503`.
2. Para de aceitar novas conexões (`server.stop()`).
3. Aguarda até **10s** pelas requisições em-flight (drain).
4. Force-close conexões restantes.
5. Limpa todos os diretórios tmp pendentes.
6. `process.exit(0)`.

---

## Limitações conhecidas

1. **Apenas caminho code-only do Graphify**: este runner usa
   `graphify.watch._rebuild_code()` (determinístico, sem chamadas a LLM). O
   caminho `INFERRED` (com inferência semântica via LLM) **não é suportado**
   — ele exigiria API keys e seria não-determinístico. Para essa funcionalidade,
   rode o Graphify manualmente no seu repo local.
2. **Apenas repos públicos** por padrão. Para repos privados, passe `pat` no
   body (token GitHub com escopo `repo`). **Atenção**: o PAT trafega pelo
   serviço — em produção, prefira rodar o runner em rede privada.
3. **Rate limiting em memória**: reiniciar o serviço zera os contadores. Em
   deploy multi-instance, use um rate limiter distribuído (Redis).
4. **Sem cache de resultados**: cada `/run` baixa + extrai + executa Graphify
   do zero. Para repos grandes, considere cachear por `(repoUrl, branch, commit)`.
5. **Apenas GitHub como shorthand**: `owner/repo` é interpretado como
   `github.com/owner/repo`. Para git.sr.ht/gitlab/bitbucket, use a URL completa.
6. **Bun `--hot`** em desenvolvimento recarrega o processo; em produção use
   `bun run start` (sem `--hot`).

---

## Troubleshooting

### `graphifyInstalled: false` no /health

O Python detectado não consegue importar `graphify`. Corrija com:

```bash
# Local
pip install graphify
python3 -c "import graphify; print(graphify.__version__)"

# Docker: o Dockerfile já instala graphify no venv /opt/venv. Se a imagem foi
# built antes de uma nova versão de graphify, rebuild:
docker build --no-cache -t graphify-runner:1.0.0 .
```

### `504 Gateway Timeout` no /run

Repositório muito grande ou código que gera loop no Graphify. Aumente
`GRAPHIFY_TIMEOUT_MS` (mas cuidado com DoS) ou clone o repo localmente e rode
Graphify direto.

### `502` com mensagem "repositório muito grande"

Tarball excedeu `MAX_REPO_SIZE_MB`. Aumente o limite se for legítimo, ou
verifique se a URL está correta (alguns links redirecionam para assets maiores).

### `401 Não autorizado`

`RUNNER_AUTH_TOKEN` está setado no runner mas o cliente não enviou
`Authorization: Bearer <token>`. Veja "Habilitando auth em produção" acima.

### `429 Rate limit excedido`

IP atingiu `RATE_LIMIT_PER_HOUR` na última hora. Aguarde o `Retry-After`
indicado no header, ou aumente o limite via env var.

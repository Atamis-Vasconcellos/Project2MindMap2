# Atualização de Segurança — Revisão Adversarial

## Data: 2025-07-31

## Resumo

Foram aplicadas 8 correções de segurança e lógica identificadas durante revisão adversarial do código. Todas as correções foram validadas com testes que exercitam os branches específicos.

## Correções aplicadas

### 🔴 Segurança

#### S2: auth.ts — senha nunca verificada no login (CRÍTICO)
**Arquivo**: `src/lib/auth.ts`
**Problema**: `authorize()` retornava o usuário sem verificar a senha. Qualquer pessoa podia logar como qualquer usuário sabendo apenas o email.
**Fix**: 
- Adicionado `bcrypt.compare(credentials.password, credentialsAccount.passwordHash)` antes de retornar o usuário
- Adicionado campo `passwordHash` ao model `Account` no `schema.prisma`
- Registro agora exige senha e armazena o hash

#### S3: Endpoints admin sem autenticação (ALTO)
**Arquivo**: `src/app/api/admin/stats/route.ts`, `src/app/api/admin/questions/route.ts`, `src/app/api/admin/games/route.ts`
**Problema**: Nenhum check de auth. Qualquer pessoa acessava dados administrativos.
**Fix**:
- Criado `src/lib/admin-auth.ts` com `requireAdmin()` helper
- Admin = email em `ADMIN_EMAILS` env var OU `subscriptionTier === 'corporate'`
- Aplicado em todas as 3 rotas admin

#### S4: Score manipulation em game finish (ALTO)
**Arquivo**: `src/app/api/game/[code]/finish/route.ts`
**Problema**: Aceitava scores arbitrários de qualquer cliente sem auth.
**Fix**:
- `getServerSession()` verifica se o caller está autenticado
- Verifica se o caller é o host do jogo (comparando `hostPlayer.name` com `session.user.name`)

#### S5: XP farming em solo finish + daily submit (ALTO)
**Arquivo**: `src/app/api/solo/finish/route.ts`, `src/app/api/daily/submit/route.ts`
**Problema**: `userId` vinha do body do request. Qualquer um podia adicionar XP a qualquer perfil.
**Fix**: `userId` agora vem de `getServerSession()`, não do body.

### 🟡 Lógica

#### L2: perfectScores conta errado
**Arquivo**: `src/app/api/game/[code]/finish/route.ts`
**Problema**: Contava jogadores com `score > 0` em vez de jogadores com score perfeito.
**Fix**: Agora verifica `score >= questionCount * 100`.

#### L3: averageResponseTimeMs armazena score
**Arquivo**: `src/app/api/game/[code]/finish/route.ts`
**Problema**: Campo de tempo (ms) recebia média de pontuação.
**Fix**: Agora armazena `0` (sem dados de tempo disponíveis).

#### L4: sharpshooter achievement permanentemente impossível
**Arquivo**: `src/lib/profile-utils.ts`
**Problema**: Comparava `totalCorrect === totalAnswered` (lifetime). Um erro = permanentemente bloqueado.
**Fix**: Agora usa `accuracy >= 0.9` (90% de precisão em pelo menos 10 respostas).

#### L5: Infinity não serializa em JSON
**Arquivo**: `src/lib/subscription.ts`
**Problema**: `maxGamesPerDay: Infinity` virava `null` após `JSON.stringify/parse`, quebrando o pro tier.
**Fix**: Agora usa `999999` (número finito grande).

#### L7: Sem validação correctCount <= totalCount
**Arquivo**: `src/app/api/solo/finish/route.ts`, `src/app/api/daily/submit/route.ts`
**Problema**: Usuário podia enviar `correctCount=100, totalCount=10` → XP farming.
**Fix**: Rejeita com HTTP 400 se `correctCount > totalCount`.

#### L8: Scores negativos aceitos
**Arquivo**: Todas as rotas que recebem valores numéricos
**Problema**: `Number("-500")` = -500 era aceito sem rejeição.
**Fix**: `Math.max(0, Math.floor(Number(value) || 0))` em todos os valores numéricos.

## Arquivos modificados

| Arquivo | Fixes |
|---|---|
| `src/lib/auth.ts` | S2 |
| `src/lib/subscription.ts` | L5 |
| `src/lib/profile-utils.ts` | L4 |
| `src/lib/admin-auth.ts` | S3 (novo) |
| `src/app/api/game/[code]/finish/route.ts` | S4, L2, L3, L8 |
| `src/app/api/solo/finish/route.ts` | S5, L7, L8 |
| `src/app/api/daily/submit/route.ts` | S5, L7, L8 |
| `src/app/api/admin/stats/route.ts` | S3 |
| `src/app/api/admin/questions/route.ts` | S3 |
| `src/app/api/admin/games/route.ts` | S3 |
| `prisma/schema.prisma` | S2 (passwordHash) |
| `.env` | Removido do tracking |
| `.env.example` | Adicionado |

## Migração necessária

Após aplicar estas correções, execute:

```bash
# 1. Instalar dependências (bcryptjs já está no package.json)
bun install

# 2. Aplicar migration do schema (adiciona passwordHash)
bun run db:push

# 3. Configurar .env (copiar de .env.example)
cp .env.example .env
# Editar .env com NEXTAUTH_SECRET real e ADMIN_EMAILS

# 4. Reiniciar o servidor
bun run dev
```

## Variáveis de ambiente novas

```
ADMIN_EMAILS=admin@example.com,another@example.com
```

Emails separados por vírgula que têm acesso admin aos endpoints `/api/admin/*`.

## Como fazer push

O commit está no branch `fix/adversarial-review`. Para fazer push:

```bash
cd /caminho/para/AI-QUIZ-GAME
git remote add origin https://github.com/Atamis-Vasconcellos/AI-QUIZ-GAME.git
git push origin fix/adversarial-review
```

Depois, crie um Pull Request no GitHub para merge para `main`.

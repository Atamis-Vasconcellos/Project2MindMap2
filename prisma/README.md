# Prisma — não usado pelo Project2MindMap2

O Project2MindMap2 é uma SPA client-side e usa **IndexedDB (idb v4)** para
persistência (projects + summaries + edits) e **localStorage** para settings.

O `schema.prisma` que existia aqui era resíduo do scaffold `nextjs_tailwind_shadcn_ts`
(modelo default `User`/`Post`) e **não era usado pelo app**.

Se no futuro o projeto precisar de backend com DB (ex: sync entre dispositivos,
contas de usuário, mapas compartilhados), restaure o Prisma com:
```bash
bunx prisma init --datasource-provider sqlite
# ou
bunx prisma init --datasource-provider postgresql
```

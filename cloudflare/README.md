# Cloudflare D1 — Balcão de Vendas

Esta pasta prepara a API de acesso ao D1. Ela ainda não substitui o adaptador Blob do aplicativo: a integração Vercel → Worker precisa ser implementada e validada antes de qualquer troca em produção.

## Recursos

- D1 database: `bancada`
- Database ID: `b39d54c5-7f82-479c-91e7-924e53e0538f`
- Worker: `bancada-d1-api`
- Binding: `DB`
- Coleções aceitas: Product, StockItem, StockMovement, Table, Order, Customer, CashSession e User.

## Publicação inicial

1. Instale o Wrangler localmente: `npm install --save-dev wrangler`.
2. Entre na conta Cloudflare: `npx wrangler login`.
3. A partir desta pasta, aplique o schema: `npx wrangler d1 migrations apply bancada --remote`.
4. Defina um segredo forte no Worker: `npx wrangler secret put BANCADA_API_SECRET`.
5. Publique: `npx wrangler deploy`.
6. Teste `GET /health` enviando `Authorization: Bearer <segredo>`.

Não coloque o segredo em variáveis VITE_ nem no código do navegador. Ele deve ser usado exclusivamente em funções server-side da Vercel, como `BANCADA_D1_API_URL` e `BANCADA_D1_API_SECRET`.

## API inicial

- `GET /health`
- `GET /v1/collections/:collection?filter=<JSON>&sort=<campo>&limit=<n>`
- `GET /v1/collections/:collection/:id`
- `POST /v1/collections/:collection` — cria um registro ou uma lista de registros.
- `PUT /v1/collections/:collection/:id` — atualiza parcialmente um registro existente.
- `DELETE /v1/collections/:collection/:id`

Todas as rotas exigem autenticação Bearer. O Worker não aceita nomes de coleção arbitrários.

## Segurança e migração

- O banco começa vazio; nenhum dado do Blob foi copiado.
- Não apague nem altere o Blob antigo.
- Não aponte a produção para este Worker até concluir a adaptação do adaptador do aplicativo, importação verificada, testes de concorrência e testes funcionais.
- A API inicial fornece operações individuais. Antes de migrar fluxos críticos (fechamento de venda, baixa de estoque e caixa), implementar endpoint transacional em lote para cada operação de negócio; não simular transações com várias chamadas HTTP independentes.
- A importação deve ser idempotente e conferir contagem por coleção e amostras por ID antes de liberar o corte.

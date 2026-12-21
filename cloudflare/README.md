# Bancada de Vendas — Cloudflare Workers + D1

O aplicativo roda integralmente na Cloudflare: TanStack Start no Worker, Cloudflare D1 para persistência e sessões assinadas por cookie HttpOnly. Não utiliza Vercel, Vercel Blob ou Base44.

## Recursos

- Worker principal: `bancada-de-vendas`
- D1: `bancada`
- Binding no código: `env.DB` (binding `DB`)
- Migrações: `cloudflare/d1/migrations`
- Autenticação: usuário e senha definidos como secrets do Worker; cookie HttpOnly, Secure e SameSite=Lax.
- Coleções: Product, StockItem, StockMovement, Table, Order, Customer, CashSession e User.

## Preparar a conta Cloudflare

1. Instale as dependências: `npm install`.
2. Autentique o Wrangler: `npx wrangler login`.
3. Aplique a migração no banco remoto: `npx wrangler d1 migrations apply bancada --remote`.
4. Cadastre o usuário do sistema: `npx wrangler secret put BANCADA_LOGIN_USER`.
5. Cadastre a senha: `npx wrangler secret put BANCADA_LOGIN_PASSWORD`.
6. Gere uma chave aleatória com pelo menos 32 caracteres e cadastre: `npx wrangler secret put BANCADA_SESSION_SECRET`.
7. Opcionalmente, cadastre o nome exibido: `npx wrangler secret put BANCADA_LOGIN_NAME`.
8. Faça o deploy: `npm run deploy`.

Não coloque senhas ou segredos em variáveis `VITE_*`, no Git ou no navegador.

## Desenvolvimento e validação

- `npm run dev`: desenvolvimento com o runtime Cloudflare local.
- `npm run build`: build para Workers.
- `npx wrangler deploy --dry-run`: valida o pacote sem publicar.
- `npm run deploy`: build e publicação.
- `npm run cf-typegen`: gera tipos das bindings.

## Migração dos dados antigos

A migração automática do navegador preserva registros que ainda estejam no `localStorage` legado, sem apagar a cópia local.

Dados que existam somente no Vercel Blob precisam ser exportados antes de desligar a antiga implantação:

1. Exporte o objeto JSON completo do banco antigo, mantendo as coleções e os IDs.
2. Salve o arquivo localmente, por exemplo como `backup-bancada.json`.
3. Gere o SQL aditivo: `node scripts/prepare-d1-import.mjs ./backup-bancada.json`.
4. Revise `cloudflare/d1/import.generated.sql` e confirme se os registros e IDs estão corretos.
5. Importe no D1 remoto: `npx wrangler d1 execute bancada --remote --file=cloudflare/d1/import.generated.sql`.
6. Confira as quantidades por coleção e amostras de registros antes de liberar o sistema.

A importação usa UPSERT por coleção e ID: não apaga registros que já existam no D1. Mantenha o backup original e o Vercel Blob antigo até concluir a conferência.

## Segurança e operação

- As operações de leitura e escrita do D1 são executadas em server functions e protegidas pelo middleware de sessão.
- A sessão expira em 12 horas e é assinada no servidor.
- As operações em lote são limitadas a 80 registros por chamada.
- O schema usa chave composta por coleção e ID, permitindo UPSERT idempotente.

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

## Dados existentes e migração

A aplicação grava diretamente nas tabelas D1 por operações server-side autenticadas. A migração automática do navegador preserva registros que ainda estejam no `localStorage` legado, sem apagar a cópia local.

**Importante:** dados que existam somente no Vercel Blob não são transferidos automaticamente. Antes de desligar a antiga implantação, exporte o arquivo JSON do Blob e faça a importação verificada para D1. Não apague o Blob antigo até comparar as quantidades por coleção e conferir amostras dos registros.

## Segurança e operação

- O acesso às operações D1 passa pelo middleware de sessão.
- A sessão expira em 12 horas e é assinada no servidor.
- As operações em lote são limitadas a 80 registros por chamada.
- O schema usa chave composta por coleção e ID, permitindo UPSERT idempotente.

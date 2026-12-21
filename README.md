# Bancada de Vendas

Aplicação de ponto de venda para restaurantes, bares e lanchonetes, construída com React 19 e TanStack Start.

## Plataforma

O aplicativo está sendo preparado para rodar integralmente no Cloudflare Workers, com:

- Cloudflare Workers para frontend e funções de servidor.
- Cloudflare D1 para produtos, estoque, movimentações, mesas, comandas, clientes e caixa.
- Login por usuário e senha, com sessão assinada e cookie HttpOnly.
- Sem dependência do Base44, Vercel ou Vercel Blob.

## Executar localmente

```bash
npm install
npm run dev
```

O desenvolvimento utiliza o runtime Cloudflare local e o binding D1 configurado em `wrangler.jsonc`.

## Build e publicação

```bash
npm run build
npx wrangler deploy --dry-run
npm run deploy
```

Antes do primeiro deploy, configure o banco e os secrets seguindo [cloudflare/README.md](cloudflare/README.md).

## Migração de dados antigos

A aplicação migra os registros legados ainda presentes no `localStorage` para o D1. Dados que estejam apenas no Vercel Blob exigem exportação JSON e importação revisada; veja o procedimento em [cloudflare/README.md](cloudflare/README.md). Não desligue o armazenamento antigo antes de validar a migração.

## Estrutura

- `scr/routes/`: páginas e rotas.
- `scr/components/`: componentes da interface.
- `scr/api/localDatabase.js`: adaptador de entidades utilizado pela interface.
- `scr/api/d1.server.js`: operações server-side autenticadas no D1.
- `scr/api/session.server.js`: autenticação e sessão assinada.
- `cloudflare/d1/`: schema e migrações do banco.
- `wrangler.jsonc`: configuração do Worker e binding D1.

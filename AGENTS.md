# Instruções do projeto — Bancada de Vendas

## Stack
- React 19 e TanStack Start.
- JavaScript/JSX (não adicionar TypeScript sem solicitação).
- Vite com Cloudflare Vite plugin.
- Código da aplicação em `scr/` (não em `src/`).

## Comandos
```bash
npm install
npm run dev
npm run build
npm run lint
```

## Persistência e autenticação
- O projeto não utiliza Base44.
- `scr/api/localDatabase.js` é o adaptador de dados atual. Ele implementa as entidades Product, StockItem, Table, Order, Customer, CashSession e User usando localStorage.
- Para operações de dados, reutilize `db.entities.NomeDaEntidade` com os métodos `list`, `filter`, `get`, `create`, `update`, `delete` e `count`.
- `scr/lib/localAuth.js` e `scr/lib/AuthContext.jsx` controlam a sessão local.
- O armazenamento local é por navegador/dispositivo. Não presumir sincronização entre usuários ou dispositivos.
- Não mover credenciais para o bundle como se isso fosse autenticação segura. Uma futura versão multiusuário precisa de autenticação no servidor e banco de dados hospedado.

## Organização
- `scr/routes/`: rotas e páginas.
- `scr/components/`: componentes de interface.
- `scr/api/localDatabase.js`: camada de persistência.
- `scr/lib/queries.js`: consultas compartilhadas e cache React Query.
- `vite.config.js`: configuração Vite; manter `srcDirectory: "scr"`.
- `wrangler.jsonc`: entrada do Worker em `scr/server.js`.

## Boas práticas
- Preservar o visual e os fluxos existentes ao alterar funcionalidades.
- Invalidar as queries React Query correspondentes depois de criar, editar ou excluir registros.
- Validar dados antes de salvar e tratar falhas de armazenamento.
- Não editar arquivos gerados pelo TanStack Router.
- Executar `npm run build` e `npm run lint` antes de concluir quando o ambiente permitir.

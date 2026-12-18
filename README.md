# Bancada de Vendas

Aplicação de ponto de venda para restaurantes, bares e lanchonetes, construída com React 19 e TanStack Start.

## Executar localmente

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Dados e autenticação

O aplicativo não depende mais do Base44. O módulo `scr/api/localDatabase.js` substitui a camada de entidades por operações de cadastro, consulta, edição, exclusão e contagem. Os registros ficam no armazenamento local do navegador (`localStorage`) e permanecem disponíveis no mesmo navegador e dispositivo.

A autenticação atual também é local e usa a sessão do navegador. Ela é adequada para uma instalação simples em um único dispositivo, mas não equivale a autenticação segura no servidor.

## Limitações importantes do modo local

- Os dados não são sincronizados entre computadores, celulares ou navegadores.
- Limpar os dados do navegador pode apagar os registros; faça cópias de segurança regularmente.
- Para uso simultâneo por vários funcionários ou acesso remoto, conecte um banco de dados hospedado e autenticação no servidor (por exemplo, PostgreSQL com Supabase ou Cloudflare D1 com uma API protegida).
- Uploads são armazenados como Data URLs no navegador e estão sujeitos aos limites de armazenamento do navegador.

## Estrutura

- `scr/routes/`: páginas e rotas.
- `scr/components/`: componentes da interface.
- `scr/api/localDatabase.js`: camada de persistência local que substitui as entidades do Base44.
- `scr/lib/localAuth.js`: sessão e autenticação local.
- `vite.config.js`: configuração Vite, TanStack Start e Cloudflare.

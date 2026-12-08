# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Visão geral

API de encurtamento de URLs em Node.js com hapi 21 e SQLite (`better-sqlite3`). O código, as mensagens da API, os testes e os commits são escritos em português.

## Comandos

O projeto roda no Ubuntu (WSL) com Node 22 via nvm (`source ~/.nvm/nvm.sh`).

```bash
npm install
cp .env.example .env      # PORT, HOST, NODE_ENV, DB_PATH, BASE_URL
npm start                 # http://localhost:3000, Swagger em /docs
npm test                  # unitários e depois integração
npm run test:unit
npm run test:int
npm run lint              # use o script: `npx eslint` sem node_modules baixa o ESLint 10, que não lê o .eslintrc.js
```

Para rodar um único arquivo ou teste (o `.mocharc.json` é carregado automaticamente):

```bash
npx mocha test/v1/unit/urlService.spec.js
npx mocha test/v1/integration/*.spec.js -g "deve redirecionar"
```

## Arquitetura

Fluxo: `index.js` → `server.js` → `register.js` (plugins) + `routes/` → `services/` → `database/`.

- **`server.js` exporta uma Promise**, não uma função: uma IIFE async que cria o servidor, registra os plugins e as rotas uma única vez. Quem usa faz `await require('./server')`. O `index.js` chama `start()`. Os testes **não** iniciam o servidor; usam `server.inject()` através de `test/v1/integration/helpers`.
- **A configuração e o banco são resolvidos no `require`.** `config/environmentVariables.js` lê o `.env` (dotenv) com valores padrão. `database/index.js` abre o SQLite em `DB_PATH`, cria a pasta e a tabela `urls` na hora em que é importado. Por isso, qualquer variável de ambiente precisa estar definida **antes** do primeiro `require` desses módulos.
- **Testes usam SQLite em memória:** o `.mocharc.json` carrega `test/setup.js`, que define `DB_PATH=:memory:` e `BASE_URL=http://short.test` antes de tudo. Todos os arquivos de uma mesma execução do mocha compartilham o mesmo servidor e o mesmo banco em memória. Não dependa de o banco estar vazio, e só o `index.spec.js` de integração chama `stopServer()`.
- **Rotas:** cada arquivo em `routes/` exporta um array de rotas hapi, agregado em `routes/index.js`. Rotas com `tags: ['api']` aparecem no Swagger (`hapi-swagger`, configurado em `register.js`). A validação usa Joi com um `failAction` que transforma o erro em `Boom.badRequest` com a mensagem do Joi. Erros de negócio usam `@hapi/boom`.
- **Rota curinga `GET /{code}`:** fica na raiz e só aceita códigos de 7 caracteres alfanuméricos. O hapi dá prioridade a caminhos literais (`/healthcheck`, `/docs`, `/v1/...`), então novas rotas literais na raiz não conflitam.
- **`services/urlService.js`:** usa prepared statements criados no carregamento do módulo e devolve objetos em camelCase (`originalUrl`, `createdAt`), não as linhas cruas do banco. `create(url, generate)` tenta de novo quando o código gerado colide (`SQLITE_CONSTRAINT_UNIQUE`), até 5 vezes. O gerador é injetável para testes. `shortUrl` é montado na camada de rotas a partir de `BASE_URL`.
- **`services/codeGenerator.js`:** gera códigos base62 de 7 caracteres com `crypto.randomInt`.

## Convenções

- **Lint:** ESLint 7 com `airbnb-base` e `babel-eslint` (`.eslintrc.js`). Indentação de 2 espaços, vírgula no final de objetos multilinha, parênteses em arrow functions só quando necessário (`arrow-parens: as-needed`), cadeias longas de métodos quebradas em várias linhas (`newline-per-chained-call`).
- **Fluxo de branches:** `feature/*`, `fix/*`, `chore/*` → PR para `develop` → PR de `develop` para `main`.
- **Mensagens de commit:** em português, no formato `tipo - descrição` (ex.: `feat - ...`, `fix - ...`, `chore - ...`).
- **Identidade do Git:** o repositório tem identidade local própria, com o e-mail noreply do GitHub, diferente da configuração global da máquina. Não altere.
- O arquivo do banco (`data/`) e o `.env` não vão para o Git.

## Observações

- A configuração "Mocha Tests" em `.vscode/launch.json` aponta para `test/unit/v2`, um caminho que não existe (os testes ficam em `test/v1/`).

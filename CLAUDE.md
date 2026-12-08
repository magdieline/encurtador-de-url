# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Visão geral

API de encurtamento de URLs em Node.js com hapi 21 e SQLite (`better-sqlite3`). O código, as mensagens da API, os testes e os commits são escritos em português.

## Comandos

O projeto roda no Ubuntu (WSL) com Node 22 via nvm (`source ~/.nvm/nvm.sh`; a versão está no `.nvmrc` e em `engines`).

```bash
npm install
cp .env.example .env      # PORT, HOST, NODE_ENV, DB_PATH, BASE_URL
npm start                 # http://localhost:3000, Swagger em /docs
npm run start:dev         # com nodemon (reinicia ao salvar; ignora test/ e data/, ver nodemon.json)
npm test                  # unitários e depois integração
npm run test:unit
npm run test:int
npm run lint              # npm run lint:fix corrige o que for automático
```

Os testes usam o executor nativo do Node (`node:test` + `node:assert/strict`, com `mock.fn` no lugar de stubs); não há mocha, chai nem sinon. Para rodar um único arquivo ou teste, sempre com `--require ./test/setup.js`:

```bash
node --test --require ./test/setup.js test/v1/unit/urlService.spec.js
node --test --require ./test/setup.js --test-name-pattern="deve redirecionar" "test/v1/integration/*.spec.js"
```

## Arquitetura

Fluxo: `index.js` → `server.js` → `register.js` (plugins) + `routes/` → `services/` → `database/`.

- **`server.js` exporta uma Promise**, não uma função: uma IIFE async que cria o servidor, registra os plugins e as rotas uma única vez. Quem usa faz `await require('./server')`. O `index.js` chama `start()`. Os testes não abrem porta: `test/v1/integration/helpers` chama `server.initialize()` e usa `server.inject()`. O `initialize()` é necessário porque o `hapi-swagger` só registra `/docs` na preparação do servidor; sem ele, `/docs` cairia na rota curinga `/{uri}` e daria 400. A raiz `GET /` (`routes/root.js`) redireciona para `/docs` e fica fora do Swagger.
- **A configuração e o banco são resolvidos no `require`.** `config/environmentVariables.js` lê o `.env` (dotenv) com valores padrão. `database/index.js` abre o SQLite em `DB_PATH`, cria a pasta e a tabela `urls` e aplica migrações simples (`ALTER TABLE` condicionado a `PRAGMA table_info`) na hora em que é importado; não há ferramenta de migração, então novas colunas seguem esse mesmo padrão. Por isso, qualquer variável de ambiente precisa estar definida **antes** do primeiro `require` desses módulos.
- **Testes usam SQLite em memória:** os scripts passam `--require ./test/setup.js`, que define `DB_PATH=:memory:` e `BASE_URL=http://short.test` antes de tudo; sem essa flag os testes usariam o banco real em `data/`. O `node --test` roda **cada arquivo num processo separado**, então cada arquivo tem seu próprio servidor e banco em memória, mas os testes dentro de um arquivo compartilham o mesmo banco: não dependa de ele estar vazio.
- **Rotas:** cada arquivo em `routes/` exporta um array de rotas hapi, agregado em `routes/index.js`. Rotas com `tags: ['api']` aparecem no Swagger (`hapi-swagger`, configurado em `register.js`). A validação usa Joi com um `failAction` que transforma o erro em `Boom.badRequest` com a mensagem do Joi. Erros de negócio usam `@hapi/boom`.
- **Rota curinga `GET /{uri}`:** fica na raiz e só aceita códigos de 7 caracteres alfanuméricos. O hapi dá prioridade a caminhos literais (`/healthcheck`, `/docs`, `/v1/...`), então novas rotas literais na raiz não conflitam. Link expirado responde `410` (`Boom.resourceGone`) e não conta acesso.
- **Nomes dos campos:** a API usa os nomes da issue #14 (`id`, `uri`, `url`, `quantAcessos`, `dataExpiracao`, `dataCriacao`), mas as colunas do banco continuam `code`, `original_url`, `clicks`, `expires_at`, `created_at`. O mapeamento fica só no `toDto` de `services/urlService.js`. O CRUD (`/v1/urls/{id}`) usa o `id`; só o redirecionamento usa a `uri`.
- **Datas:** gravadas como texto ISO 8601 em UTC. Linhas antigas têm `created_at` no formato `AAAA-MM-DD HH:MM:SS`, convertido por `toIso`. A API só aceita `dataExpiracao` no futuro; os testes criam links já vencidos chamando o serviço direto.
- **`services/urlService.js`:** usa prepared statements criados no carregamento do módulo e devolve DTOs, nunca as linhas cruas. `create({ url, dataExpiracao }, generate)` tenta de novo quando o código gerado colide (`SQLITE_CONSTRAINT_UNIQUE`), até 5 vezes; o gerador é injetável para testes. Em `update`, campo `undefined` é mantido e `dataExpiracao: null` remove a expiração. `shortUrl` é montado na camada de rotas a partir de `BASE_URL`.
- **`services/codeGenerator.js`:** gera códigos base62 de 7 caracteres com `crypto.randomInt`.

## Convenções

- **Lint:** ESLint 10 com flat config (`eslint.config.js`): `@eslint/js` recommended, regras de boas práticas do antigo airbnb-base recriadas à mão e estilo pelo `@stylistic/eslint-plugin`. Não existe mais `.eslintrc.js`, `babel-eslint` nem `airbnb-base`. Estilo: 2 espaços, ponto e vírgula, aspas simples, vírgula no final de listas multilinha, parênteses em arrow functions só quando necessário, cadeias com mais de 4 métodos quebradas em linhas. A regra `@stylistic/list-style` exige um item por linha quando um objeto/array ocupa várias linhas, e espaço dentro de `{ }` mas não de `[ ]`.
- **CI:** `.github/workflows/ci.yml` roda `npm ci`, `npm run lint`, `test:unit` e `test:int` em PRs e pushes para `develop`/`main`, com o Node do `.nvmrc`. Avisos do lint não quebram o CI; erros sim.
- **Docker / CD:** `.github/workflows/docker.yml` constrói a imagem em todo PR e **sobe o container para testar** (healthcheck, `POST /v1/urls`, `docker stop` com saída 0); só publica em `ghcr.io/magdieline/encurtador-de-url` a partir da `main` ou de tags `v*`. O `Dockerfile` copia arquivos e pastas **um a um**: uma pasta nova de código-fonte precisa ganhar um `COPY` lá, senão a imagem quebra. A instalação usa `npm ci --omit=dev --ignore-scripts`: o `better-sqlite3` traz binários prontos em `prebuilds/`, mas por ter `binding.gyp` o npm tentaria compilá-lo com node-gyp, o que falha na imagem slim (sem Python/g++). Não tire o `--ignore-scripts`; se uma dependência nova precisar de script de instalação, trate-a explicitamente. No container, `HOST=0.0.0.0` e o banco fica no volume `/app/data`. O `index.js` trata SIGTERM/SIGINT (para o servidor e fecha o banco) e sai com código 1 se a subida falhar. Ainda não há hospedagem: a imagem só é publicada.
- **Husky:** `.husky/pre-commit` roda `npm run lint` e `npm test` em todo commit (instalado pelo script `prepare` no `npm install`). Commits com erro de lint ou teste quebrado são bloqueados; não use `--no-verify` para contornar, corrija o problema. A issue #13 pediu explicitamente para **não** usar `lint-staged`.
- **Fluxo de branches:** `feature/*`, `fix/*`, `chore/*` → PR para `develop` → PR de `develop` para `main`.
- **Mensagens de commit:** em português, no formato `tipo - descrição` (ex.: `feat - ...`, `fix - ...`, `chore - ...`).
- **Identidade do Git:** o repositório tem identidade local própria, com o e-mail noreply do GitHub, diferente da configuração global da máquina. Não altere.
- O arquivo do banco (`data/`) e o `.env` não vão para o Git.

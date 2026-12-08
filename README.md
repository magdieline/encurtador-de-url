# encurtador-de-url

[![CI](https://github.com/magdieline/encurtador-de-url/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/magdieline/encurtador-de-url/actions/workflows/ci.yml)
[![Docker](https://github.com/magdieline/encurtador-de-url/actions/workflows/docker.yml/badge.svg?branch=main)](https://github.com/magdieline/encurtador-de-url/actions/workflows/docker.yml)

API para encurtar URLs, feita com [hapi](https://hapi.dev) e SQLite.

## Requisitos

- Node.js 22 ou superior (com nvm: `nvm use`, que lê o `.nvmrc`)

## Como rodar

```bash
npm install
cp .env.example .env
npm start
```

Durante o desenvolvimento, use `npm run start:dev`: o [nodemon](https://nodemon.io) reinicia o servidor a cada alteração nos arquivos.

A API sobe em `http://localhost:3000` e a documentação (Swagger) fica em `http://localhost:3000/docs`. Abrir a raiz (`http://localhost:3000/`) também leva para a documentação.

O banco SQLite é criado automaticamente no caminho de `DB_PATH` (padrão `./data/encurtador.db`).

## Docker

A cada merge na `main`, o GitHub Actions constrói, testa e publica a imagem em `ghcr.io/magdieline/encurtador-de-url` (tags `latest` e o SHA curto do commit; tags `v1.2.3` do Git geram `1.2.3` e `1.2`).

```bash
docker run -d --name encurtador \
  -p 3000:3000 \
  -e BASE_URL=https://meu-dominio.com \
  -v encurtador-dados:/app/data \
  ghcr.io/magdieline/encurtador-de-url:latest
```

- O volume em `/app/data` guarda o banco SQLite. **Sem ele, os links somem quando o container é recriado.**
- Defina `BASE_URL` com o endereço público, senão a `shortUrl` sai como `http://0.0.0.0:3000/...`.
- O container roda sem root, tem `HEALTHCHECK` em `/healthcheck` e encerra de forma limpa com `docker stop`.

Para construir localmente: `docker build -t encurtador .`

## Variáveis de ambiente

| Variável   | Padrão                  | Descrição                                   |
|------------|-------------------------|---------------------------------------------|
| `PORT`     | `3000`                  | Porta do servidor                           |
| `HOST`     | `localhost`             | Host do servidor                            |
| `NODE_ENV` | `development`           | Ambiente                                    |
| `DB_PATH`  | `./data/encurtador.db`  | Arquivo do banco SQLite                     |
| `BASE_URL` | `http://HOST:PORT`      | Endereço usado para montar a URL curta      |

## Endpoints

| Método | Rota              | Descrição                                                         |
|--------|-------------------|-------------------------------------------------------------------|
| POST   | `/v1/urls`        | Encurta uma URL (`url` obrigatória, `dataExpiracao` opcional)     |
| GET    | `/v1/urls`        | Lista as URLs, mais recentes primeiro (`?limit=50&offset=0`)      |
| GET    | `/v1/urls/{id}`   | Consulta uma URL e o número de acessos                            |
| PATCH  | `/v1/urls/{id}`   | Altera `url` e/ou `dataExpiracao` (`null` remove a expiração)     |
| DELETE | `/v1/urls/{id}`   | Apaga uma URL (`204`)                                             |
| GET    | `/{uri}`          | Redireciona (`302`) para a URL original; `410` se o link expirou  |
| GET    | `/healthcheck`    | Verifica se a API está no ar                                      |

### Campos

| Campo           | Tipo                 | Descrição                                            |
|-----------------|----------------------|------------------------------------------------------|
| `id`            | integer              | Identificador                                        |
| `uri`           | string               | Código curto (7 caracteres)                          |
| `url`           | string               | URL original (http ou https)                         |
| `quantAcessos`  | integer              | Quantidade de redirecionamentos                      |
| `dataExpiracao` | date (ISO 8601)/null | Depois dessa data o link responde `410`; `null` = nunca expira |
| `dataCriacao`   | date (ISO 8601)      | Data de criação                                      |
| `shortUrl`      | string               | URL curta pronta para compartilhar                   |

### Exemplo

```bash
curl -X POST http://localhost:3000/v1/urls \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/magdieline/encurtador-de-url", "dataExpiracao": "2027-01-31T23:59:59Z"}'
```

Resposta (`201`):

```json
{
  "id": 1,
  "uri": "aZ3k9Qx",
  "url": "https://github.com/magdieline/encurtador-de-url",
  "quantAcessos": 0,
  "dataExpiracao": "2027-01-31T23:59:59.000Z",
  "dataCriacao": "2026-12-08T21:30:00.000Z",
  "shortUrl": "http://localhost:3000/aZ3k9Qx"
}
```

## Testes e lint

```bash
npm test
npm run lint
```

O [GitHub Actions](.github/workflows/ci.yml) roda o lint e os testes em todo PR e em todo push na `develop` e na `main`.

Os testes usam o executor nativo do Node ([`node:test`](https://nodejs.org/api/test.html)), sem bibliotecas extras, e um banco SQLite em memória.

### Hook de commit (Husky)

O `npm install` ativa o [Husky](https://typicode.github.io/husky/), que roda `npm run lint` e `npm test` antes de cada commit ([.husky/pre-commit](.husky/pre-commit)). Se algum falhar, o commit é cancelado. Numa emergência, dá para pular com `git commit --no-verify`.

Se você usa nvm e faz commits por uma interface gráfica (por exemplo, o Git do VS Code) e aparece `npm: command not found`, crie o arquivo `~/.config/husky/init.sh` com:

```sh
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
```

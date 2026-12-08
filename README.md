# encurtador-de-url

API para encurtar URLs, feita com [hapi](https://hapi.dev) e SQLite.

## Requisitos

- Node.js 22 (ou 18+)

## Como rodar

```bash
npm install
cp .env.example .env
npm start
```

Durante o desenvolvimento, use `npm run start:dev`: o [nodemon](https://nodemon.io) reinicia o servidor a cada alteração nos arquivos.

A API sobe em `http://localhost:3000` e a documentação (Swagger) fica em `http://localhost:3000/docs`.

O banco SQLite é criado automaticamente no caminho de `DB_PATH` (padrão `./data/encurtador.db`).

## Variáveis de ambiente

| Variável   | Padrão                  | Descrição                                   |
|------------|-------------------------|---------------------------------------------|
| `PORT`     | `3000`                  | Porta do servidor                           |
| `HOST`     | `localhost`             | Host do servidor                            |
| `NODE_ENV` | `development`           | Ambiente                                    |
| `DB_PATH`  | `./data/encurtador.db`  | Arquivo do banco SQLite                     |
| `BASE_URL` | `http://HOST:PORT`      | Endereço usado para montar a URL curta      |

## Endpoints

| Método | Rota               | Descrição                                       |
|--------|--------------------|-------------------------------------------------|
| POST   | `/v1/urls`         | Encurta uma URL                                 |
| GET    | `/{code}`          | Redireciona (302) para a URL original           |
| GET    | `/v1/urls/{code}`  | Mostra os dados e o número de acessos           |
| GET    | `/healthcheck`     | Verifica se a API está no ar                    |

### Exemplo

```bash
curl -X POST http://localhost:3000/v1/urls \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/magdieline/encurtador-de-url"}'
```

Resposta (`201`):

```json
{
  "code": "aZ3k9Qx",
  "originalUrl": "https://github.com/magdieline/encurtador-de-url",
  "clicks": 0,
  "createdAt": "2026-12-08 21:30:00",
  "shortUrl": "http://localhost:3000/aZ3k9Qx"
}
```

## Testes e lint

```bash
npm test
npm run lint
```

Os testes usam um banco SQLite em memória.

// Carregado com `node --test --require ./test/setup.js` (ver scripts no package.json).
// Os testes usam um banco SQLite em memória, sem tocar no arquivo real.
process.env.DB_PATH = ':memory:';
process.env.NODE_ENV = 'test';
process.env.BASE_URL = 'http://short.test';

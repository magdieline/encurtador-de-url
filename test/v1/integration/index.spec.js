const {
  describe,
  it,
  before,
  after,
} = require('node:test');
const assert = require('node:assert/strict');
const helpers = require('./helpers');

const headers = ({ authorization = 'token', showAuth = true }) => ({
  'Content-Type': 'application/json',
  Accept: 'application/json',
  ...(showAuth ? { authorization } : {}),
});

describe('server', () => {
  before(async () => {
    await helpers.startServer();
  });
  after(async () => {
    await helpers.stopServer();
  });
  it('deve retornar statusCode 200', async () => {
    const response = await helpers.request.get({ url: '/healthcheck', headers: headers({ showAuth: false }) });
    assert.equal(response.statusCode, 200);
  });
});

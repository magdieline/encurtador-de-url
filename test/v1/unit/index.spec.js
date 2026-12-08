const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const server = require('../../../server');

describe('server', () => {
  it('deve ser um objeto', () => {
    assert.equal(typeof server, 'object');
  });
  it('deve existir uma função start', async () => {
    const serverInstance = await server;
    assert.equal(typeof serverInstance.start, 'function');
  });
});

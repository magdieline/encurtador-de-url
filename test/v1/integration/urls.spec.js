const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const helpers = require('./helpers');
const urlService = require('../../../services/urlService');

const shorten = payload => helpers.request.post({ url: '/v1/urls', payload });
const patch = (id, payload) => helpers.request.inject({ method: 'PATCH', url: `/v1/urls/${id}`, payload });
const remove = id => helpers.request.inject({ method: 'DELETE', url: `/v1/urls/${id}` });

describe('urls', () => {
  before(async () => {
    await helpers.startServer();
  });

  describe('POST /v1/urls', () => {
    it('deve encurtar uma URL válida', async () => {
      const response = await shorten({ url: 'https://www.google.com/search?q=hapi' });
      assert.equal(response.statusCode, 201);
      const { result } = response;
      assert.equal(typeof result.id, 'number');
      assert.match(result.uri, /^[0-9A-Za-z]{7}$/);
      assert.equal(result.url, 'https://www.google.com/search?q=hapi');
      assert.equal(result.quantAcessos, 0);
      assert.equal(result.dataExpiracao, null);
      assert.equal(result.shortUrl, `http://short.test/${result.uri}`);
    });
    it('deve aceitar uma data de expiração futura', async () => {
      const response = await shorten({ url: 'https://example.com', dataExpiracao: '2099-06-01T00:00:00Z' });
      assert.equal(response.statusCode, 201);
      assert.equal(response.result.dataExpiracao, '2099-06-01T00:00:00.000Z');
    });
    it('deve recusar uma data de expiração no passado', async () => {
      const response = await shorten({ url: 'https://example.com', dataExpiracao: '2000-01-01T00:00:00Z' });
      assert.equal(response.statusCode, 400);
    });
    it('deve recusar uma URL inválida', async () => {
      const response = await shorten({ url: 'isso nao e uma url' });
      assert.equal(response.statusCode, 400);
    });
    it('deve recusar esquemas diferentes de http/https', async () => {
      const response = await shorten({ url: 'ftp://example.com/arquivo.txt' });
      assert.equal(response.statusCode, 400);
    });
    it('deve recusar requisição sem url', async () => {
      const response = await shorten({});
      assert.equal(response.statusCode, 400);
    });
  });

  describe('GET /v1/urls', () => {
    it('deve listar as URLs com paginação', async () => {
      await shorten({ url: 'https://example.com/lista' });
      const response = await helpers.request.get({ url: '/v1/urls', params: '?limit=1' });
      assert.equal(response.statusCode, 200);
      assert.equal(response.result.limit, 1);
      assert.equal(response.result.itens.length, 1);
      assert.equal(response.result.itens[0].url, 'https://example.com/lista');
      assert.match(response.result.itens[0].shortUrl, /^http:\/\/short\.test\//);
    });
    it('deve recusar limit acima de 100', async () => {
      const response = await helpers.request.get({ url: '/v1/urls', params: '?limit=101' });
      assert.equal(response.statusCode, 400);
    });
  });

  describe('GET /v1/urls/{id}', () => {
    it('deve retornar a URL pelo id', async () => {
      const { result } = await shorten({ url: 'https://example.com/por-id' });
      const response = await helpers.request.get({ url: `/v1/urls/${result.id}` });
      assert.equal(response.statusCode, 200);
      assert.equal(response.result.uri, result.uri);
    });
    it('deve retornar 404 para um id inexistente', async () => {
      const response = await helpers.request.get({ url: '/v1/urls/999999' });
      assert.equal(response.statusCode, 404);
    });
    it('deve retornar 400 para um id inválido', async () => {
      const response = await helpers.request.get({ url: '/v1/urls/abc' });
      assert.equal(response.statusCode, 400);
    });
  });

  describe('PATCH /v1/urls/{id}', () => {
    it('deve alterar a URL original e a expiração', async () => {
      const { result } = await shorten({ url: 'https://example.com/antes' });
      const response = await patch(result.id, { url: 'https://example.com/depois', dataExpiracao: '2099-01-01T00:00:00Z' });
      assert.equal(response.statusCode, 200);
      assert.equal(response.result.url, 'https://example.com/depois');
      assert.equal(response.result.dataExpiracao, '2099-01-01T00:00:00.000Z');
      assert.equal(response.result.uri, result.uri);
    });
    it('deve remover a expiração com dataExpiracao null', async () => {
      const { result } = await shorten({ url: 'https://example.com', dataExpiracao: '2099-01-01T00:00:00Z' });
      const response = await patch(result.id, { dataExpiracao: null });
      assert.equal(response.statusCode, 200);
      assert.equal(response.result.dataExpiracao, null);
    });
    it('deve recusar corpo vazio', async () => {
      const { result } = await shorten({ url: 'https://example.com' });
      const response = await patch(result.id, {});
      assert.equal(response.statusCode, 400);
    });
    it('deve retornar 404 para um id inexistente', async () => {
      const response = await patch(999999, { url: 'https://example.com' });
      assert.equal(response.statusCode, 404);
    });
  });

  describe('DELETE /v1/urls/{id}', () => {
    it('deve apagar a URL e o link deixar de funcionar', async () => {
      const { result } = await shorten({ url: 'https://example.com/apagar' });
      const response = await remove(result.id);
      assert.equal(response.statusCode, 204);
      const redirect = await helpers.request.get({ url: `/${result.uri}` });
      assert.equal(redirect.statusCode, 404);
    });
    it('deve retornar 404 para um id inexistente', async () => {
      const response = await remove(999999);
      assert.equal(response.statusCode, 404);
    });
  });

  describe('GET /{uri}', () => {
    it('deve redirecionar para a URL original e contar o acesso', async () => {
      const { result } = await shorten({ url: 'https://github.com' });
      const response = await helpers.request.get({ url: `/${result.uri}` });
      assert.equal(response.statusCode, 302);
      assert.equal(response.headers.location, 'https://github.com');

      const stats = await helpers.request.get({ url: `/v1/urls/${result.id}` });
      assert.equal(stats.result.quantAcessos, 1);
    });
    it('deve retornar 410 e não contar acesso quando o link expirou', async () => {
      // Criado direto pelo serviço, porque a API não aceita data no passado.
      const expired = urlService.create({ url: 'https://example.com/velho', dataExpiracao: new Date('2000-01-01T00:00:00Z') });
      const response = await helpers.request.get({ url: `/${expired.uri}` });
      assert.equal(response.statusCode, 410);
      assert.equal(response.result.message, 'Este link expirou');
      assert.equal(urlService.findById(expired.id).quantAcessos, 0);
    });
    it('deve retornar 404 para um código inexistente', async () => {
      const response = await helpers.request.get({ url: '/naoexis' });
      assert.equal(response.statusCode, 404);
    });
  });
});

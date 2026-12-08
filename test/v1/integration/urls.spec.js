const chai = require('chai');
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
      chai.expect(response.statusCode).to.equal(201);
      const { result } = response;
      chai.expect(result.id).to.be.a('number');
      chai.expect(result.uri).to.match(/^[0-9A-Za-z]{7}$/);
      chai.expect(result.url).to.equal('https://www.google.com/search?q=hapi');
      chai.expect(result.quantAcessos).to.equal(0);
      chai.expect(result.dataExpiracao).to.equal(null);
      chai.expect(result.shortUrl).to.equal(`http://short.test/${result.uri}`);
    });
    it('deve aceitar uma data de expiração futura', async () => {
      const response = await shorten({ url: 'https://example.com', dataExpiracao: '2099-06-01T00:00:00Z' });
      chai.expect(response.statusCode).to.equal(201);
      chai.expect(response.result.dataExpiracao).to.equal('2099-06-01T00:00:00.000Z');
    });
    it('deve recusar uma data de expiração no passado', async () => {
      const response = await shorten({ url: 'https://example.com', dataExpiracao: '2000-01-01T00:00:00Z' });
      chai.expect(response.statusCode).to.equal(400);
    });
    it('deve recusar uma URL inválida', async () => {
      const response = await shorten({ url: 'isso nao e uma url' });
      chai.expect(response.statusCode).to.equal(400);
    });
    it('deve recusar esquemas diferentes de http/https', async () => {
      const response = await shorten({ url: 'ftp://example.com/arquivo.txt' });
      chai.expect(response.statusCode).to.equal(400);
    });
    it('deve recusar requisição sem url', async () => {
      const response = await shorten({});
      chai.expect(response.statusCode).to.equal(400);
    });
  });

  describe('GET /v1/urls', () => {
    it('deve listar as URLs com paginação', async () => {
      await shorten({ url: 'https://example.com/lista' });
      const response = await helpers.request.get({ url: '/v1/urls', params: '?limit=1' });
      chai.expect(response.statusCode).to.equal(200);
      chai.expect(response.result.limit).to.equal(1);
      chai.expect(response.result.itens).to.have.lengthOf(1);
      chai.expect(response.result.itens[0].url).to.equal('https://example.com/lista');
      chai.expect(response.result.itens[0].shortUrl).to.match(/^http:\/\/short\.test\//);
    });
    it('deve recusar limit acima de 100', async () => {
      const response = await helpers.request.get({ url: '/v1/urls', params: '?limit=101' });
      chai.expect(response.statusCode).to.equal(400);
    });
  });

  describe('GET /v1/urls/{id}', () => {
    it('deve retornar a URL pelo id', async () => {
      const { result } = await shorten({ url: 'https://example.com/por-id' });
      const response = await helpers.request.get({ url: `/v1/urls/${result.id}` });
      chai.expect(response.statusCode).to.equal(200);
      chai.expect(response.result.uri).to.equal(result.uri);
    });
    it('deve retornar 404 para um id inexistente', async () => {
      const response = await helpers.request.get({ url: '/v1/urls/999999' });
      chai.expect(response.statusCode).to.equal(404);
    });
    it('deve retornar 400 para um id inválido', async () => {
      const response = await helpers.request.get({ url: '/v1/urls/abc' });
      chai.expect(response.statusCode).to.equal(400);
    });
  });

  describe('PATCH /v1/urls/{id}', () => {
    it('deve alterar a URL original e a expiração', async () => {
      const { result } = await shorten({ url: 'https://example.com/antes' });
      const response = await patch(result.id, { url: 'https://example.com/depois', dataExpiracao: '2099-01-01T00:00:00Z' });
      chai.expect(response.statusCode).to.equal(200);
      chai.expect(response.result.url).to.equal('https://example.com/depois');
      chai.expect(response.result.dataExpiracao).to.equal('2099-01-01T00:00:00.000Z');
      chai.expect(response.result.uri).to.equal(result.uri);
    });
    it('deve remover a expiração com dataExpiracao null', async () => {
      const { result } = await shorten({ url: 'https://example.com', dataExpiracao: '2099-01-01T00:00:00Z' });
      const response = await patch(result.id, { dataExpiracao: null });
      chai.expect(response.statusCode).to.equal(200);
      chai.expect(response.result.dataExpiracao).to.equal(null);
    });
    it('deve recusar corpo vazio', async () => {
      const { result } = await shorten({ url: 'https://example.com' });
      const response = await patch(result.id, {});
      chai.expect(response.statusCode).to.equal(400);
    });
    it('deve retornar 404 para um id inexistente', async () => {
      const response = await patch(999999, { url: 'https://example.com' });
      chai.expect(response.statusCode).to.equal(404);
    });
  });

  describe('DELETE /v1/urls/{id}', () => {
    it('deve apagar a URL e o link deixar de funcionar', async () => {
      const { result } = await shorten({ url: 'https://example.com/apagar' });
      const response = await remove(result.id);
      chai.expect(response.statusCode).to.equal(204);
      const redirect = await helpers.request.get({ url: `/${result.uri}` });
      chai.expect(redirect.statusCode).to.equal(404);
    });
    it('deve retornar 404 para um id inexistente', async () => {
      const response = await remove(999999);
      chai.expect(response.statusCode).to.equal(404);
    });
  });

  describe('GET /{uri}', () => {
    it('deve redirecionar para a URL original e contar o acesso', async () => {
      const { result } = await shorten({ url: 'https://github.com' });
      const response = await helpers.request.get({ url: `/${result.uri}` });
      chai.expect(response.statusCode).to.equal(302);
      chai.expect(response.headers.location).to.equal('https://github.com');

      const stats = await helpers.request.get({ url: `/v1/urls/${result.id}` });
      chai.expect(stats.result.quantAcessos).to.equal(1);
    });
    it('deve retornar 410 e não contar acesso quando o link expirou', async () => {
      // Criado direto pelo serviço, porque a API não aceita data no passado.
      const expired = urlService.create({ url: 'https://example.com/velho', dataExpiracao: new Date('2000-01-01T00:00:00Z') });
      const response = await helpers.request.get({ url: `/${expired.uri}` });
      chai.expect(response.statusCode).to.equal(410);
      chai.expect(response.result.message).to.equal('Este link expirou');
      chai.expect(urlService.findById(expired.id).quantAcessos).to.equal(0);
    });
    it('deve retornar 404 para um código inexistente', async () => {
      const response = await helpers.request.get({ url: '/naoexis' });
      chai.expect(response.statusCode).to.equal(404);
    });
  });
});

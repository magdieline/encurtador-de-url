const chai = require('chai');
const helpers = require('./helpers');

const shorten = url => helpers.request.post({ url: '/v1/urls', payload: { url } });

describe('urls', () => {
  before(async () => {
    await helpers.startServer();
  });

  describe('POST /v1/urls', () => {
    it('deve encurtar uma URL válida', async () => {
      const response = await shorten('https://www.google.com/search?q=hapi');
      chai.expect(response.statusCode).to.equal(201);
      chai.expect(response.result.code).to.match(/^[0-9A-Za-z]{7}$/);
      chai.expect(response.result.shortUrl).to.equal(`http://short.test/${response.result.code}`);
      chai.expect(response.result.originalUrl).to.equal('https://www.google.com/search?q=hapi');
    });
    it('deve recusar uma URL inválida', async () => {
      const response = await shorten('isso nao e uma url');
      chai.expect(response.statusCode).to.equal(400);
    });
    it('deve recusar esquemas diferentes de http/https', async () => {
      const response = await shorten('ftp://example.com/arquivo.txt');
      chai.expect(response.statusCode).to.equal(400);
    });
    it('deve recusar requisição sem url', async () => {
      const response = await helpers.request.post({ url: '/v1/urls', payload: {} });
      chai.expect(response.statusCode).to.equal(400);
    });
  });

  describe('GET /{code}', () => {
    it('deve redirecionar para a URL original e contar o acesso', async () => {
      const { result } = await shorten('https://github.com');
      const response = await helpers.request.get({ url: `/${result.code}` });
      chai.expect(response.statusCode).to.equal(302);
      chai.expect(response.headers.location).to.equal('https://github.com');

      const stats = await helpers.request.get({ url: `/v1/urls/${result.code}` });
      chai.expect(stats.statusCode).to.equal(200);
      chai.expect(stats.result.clicks).to.equal(1);
    });
    it('deve retornar 404 para um código inexistente', async () => {
      const response = await helpers.request.get({ url: '/naoexis' });
      chai.expect(response.statusCode).to.equal(404);
    });
  });

  describe('GET /v1/urls/{code}', () => {
    it('deve retornar 404 para um código inexistente', async () => {
      const response = await helpers.request.get({ url: '/v1/urls/naoexis' });
      chai.expect(response.statusCode).to.equal(404);
    });
  });
});

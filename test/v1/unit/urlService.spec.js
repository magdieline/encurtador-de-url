const chai = require('chai');
const sinon = require('sinon');
const urlService = require('../../../services/urlService');

describe('urlService', () => {
  it('deve salvar e encontrar uma URL pelo id e pela uri', () => {
    const created = urlService.create({ url: 'https://example.com/a' });
    chai.expect(created.id).to.be.a('number');
    chai.expect(created.quantAcessos).to.equal(0);
    chai.expect(created.dataExpiracao).to.equal(null);
    chai.expect(urlService.findById(created.id).url).to.equal('https://example.com/a');
    chai.expect(urlService.findByUri(created.uri).id).to.equal(created.id);
  });
  it('deve guardar a data de expiração em ISO 8601', () => {
    const created = urlService.create({ url: 'https://example.com/exp', dataExpiracao: new Date('2099-01-01T12:00:00Z') });
    chai.expect(created.dataExpiracao).to.equal('2099-01-01T12:00:00.000Z');
    chai.expect(created.dataCriacao).to.match(/^\d{4}-\d{2}-\d{2}T.*Z$/);
  });
  it('deve contar os acessos', () => {
    const { uri, id } = urlService.create({ url: 'https://example.com/b' });
    urlService.registerClick(uri);
    urlService.registerClick(uri);
    chai.expect(urlService.findById(id).quantAcessos).to.equal(2);
  });
  it('deve tentar outro código quando houver colisão', () => {
    const { uri } = urlService.create({ url: 'https://example.com/c' });
    const generate = sinon.stub();
    generate.onFirstCall().returns(uri);
    generate.onSecondCall().returns('Novo123');
    const created = urlService.create({ url: 'https://example.com/d' }, generate);
    chai.expect(created.uri).to.equal('Novo123');
    chai.expect(generate.calledTwice).to.equal(true);
  });
  it('deve retornar undefined para id ou uri inexistentes', () => {
    chai.expect(urlService.findById(999999)).to.equal(undefined);
    chai.expect(urlService.findByUri('naoexis')).to.equal(undefined);
  });

  describe('update', () => {
    it('deve alterar só os campos informados', () => {
      const { id } = urlService.create({ url: 'https://example.com/e', dataExpiracao: new Date('2099-01-01T00:00:00Z') });
      const updated = urlService.update(id, { url: 'https://example.com/e2' });
      chai.expect(updated.url).to.equal('https://example.com/e2');
      chai.expect(updated.dataExpiracao).to.equal('2099-01-01T00:00:00.000Z');
    });
    it('deve remover a expiração quando dataExpiracao for null', () => {
      const { id } = urlService.create({ url: 'https://example.com/f', dataExpiracao: new Date('2099-01-01T00:00:00Z') });
      chai.expect(urlService.update(id, { dataExpiracao: null }).dataExpiracao).to.equal(null);
    });
    it('deve retornar undefined para um id inexistente', () => {
      chai.expect(urlService.update(999999, { url: 'https://example.com' })).to.equal(undefined);
    });
  });

  describe('remove', () => {
    it('deve apagar uma URL', () => {
      const { id } = urlService.create({ url: 'https://example.com/g' });
      chai.expect(urlService.remove(id)).to.equal(true);
      chai.expect(urlService.findById(id)).to.equal(undefined);
      chai.expect(urlService.remove(id)).to.equal(false);
    });
  });

  describe('list', () => {
    it('deve listar as mais recentes primeiro, com paginação', () => {
      const a = urlService.create({ url: 'https://example.com/list-a' });
      const b = urlService.create({ url: 'https://example.com/list-b' });
      const result = urlService.list({ limit: 2, offset: 0 });
      chai.expect(result.total).to.be.at.least(2);
      chai.expect(result.itens.map(item => item.id)).to.deep.equal([b.id, a.id]);
    });
  });

  describe('isExpired', () => {
    it('deve considerar expirada só quando a data já passou', () => {
      const now = new Date('2030-01-01T00:00:00Z');
      chai.expect(urlService.isExpired({ dataExpiracao: null }, now)).to.equal(false);
      chai.expect(urlService.isExpired({ dataExpiracao: '2029-12-31T23:59:59.000Z' }, now)).to.equal(true);
      chai.expect(urlService.isExpired({ dataExpiracao: '2030-01-02T00:00:00.000Z' }, now)).to.equal(false);
    });
  });
});

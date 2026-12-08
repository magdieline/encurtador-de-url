const chai = require('chai');
const sinon = require('sinon');
const urlService = require('../../../services/urlService');

describe('urlService', () => {
  it('deve salvar e encontrar uma URL pelo código', () => {
    const created = urlService.create('https://example.com/a');
    const found = urlService.findByCode(created.code);
    chai.expect(found.originalUrl).to.equal('https://example.com/a');
    chai.expect(found.clicks).to.equal(0);
  });
  it('deve contar os acessos', () => {
    const { code } = urlService.create('https://example.com/b');
    urlService.registerClick(code);
    urlService.registerClick(code);
    chai.expect(urlService.findByCode(code).clicks).to.equal(2);
  });
  it('deve tentar outro código quando houver colisão', () => {
    const { code } = urlService.create('https://example.com/c');
    const generate = sinon.stub();
    generate.onFirstCall().returns(code);
    generate.onSecondCall().returns('Novo123');
    const created = urlService.create('https://example.com/d', generate);
    chai.expect(created.code).to.equal('Novo123');
    chai.expect(generate.calledTwice).to.equal(true);
  });
  it('deve retornar undefined para um código inexistente', () => {
    chai.expect(urlService.findByCode('naoexis')).to.equal(undefined);
  });
});

const { describe, it, mock } = require('node:test');
const assert = require('node:assert/strict');
const urlService = require('../../../services/urlService');

describe('urlService', () => {
  it('deve salvar e encontrar uma URL pelo id e pela uri', () => {
    const created = urlService.create({ url: 'https://example.com/a' });
    assert.equal(typeof created.id, 'number');
    assert.equal(created.quantAcessos, 0);
    assert.equal(created.dataExpiracao, null);
    assert.equal(urlService.findById(created.id).url, 'https://example.com/a');
    assert.equal(urlService.findByUri(created.uri).id, created.id);
  });
  it('deve guardar a data de expiração em ISO 8601', () => {
    const created = urlService.create({ url: 'https://example.com/exp', dataExpiracao: new Date('2099-01-01T12:00:00Z') });
    assert.equal(created.dataExpiracao, '2099-01-01T12:00:00.000Z');
    assert.match(created.dataCriacao, /^\d{4}-\d{2}-\d{2}T.*Z$/);
  });
  it('deve contar os acessos', () => {
    const { uri, id } = urlService.create({ url: 'https://example.com/b' });
    urlService.registerClick(uri);
    urlService.registerClick(uri);
    assert.equal(urlService.findById(id).quantAcessos, 2);
  });
  it('deve tentar outro código quando houver colisão', () => {
    const { uri } = urlService.create({ url: 'https://example.com/c' });
    const generate = mock.fn(() => 'Novo123');
    generate.mock.mockImplementationOnce(() => uri);
    const created = urlService.create({ url: 'https://example.com/d' }, generate);
    assert.equal(created.uri, 'Novo123');
    assert.equal(generate.mock.callCount(), 2);
  });
  it('deve retornar undefined para id ou uri inexistentes', () => {
    assert.equal(urlService.findById(999999), undefined);
    assert.equal(urlService.findByUri('naoexis'), undefined);
  });

  describe('update', () => {
    it('deve alterar só os campos informados', () => {
      const { id } = urlService.create({ url: 'https://example.com/e', dataExpiracao: new Date('2099-01-01T00:00:00Z') });
      const updated = urlService.update(id, { url: 'https://example.com/e2' });
      assert.equal(updated.url, 'https://example.com/e2');
      assert.equal(updated.dataExpiracao, '2099-01-01T00:00:00.000Z');
    });
    it('deve remover a expiração quando dataExpiracao for null', () => {
      const { id } = urlService.create({ url: 'https://example.com/f', dataExpiracao: new Date('2099-01-01T00:00:00Z') });
      assert.equal(urlService.update(id, { dataExpiracao: null }).dataExpiracao, null);
    });
    it('deve retornar undefined para um id inexistente', () => {
      assert.equal(urlService.update(999999, { url: 'https://example.com' }), undefined);
    });
  });

  describe('remove', () => {
    it('deve apagar uma URL', () => {
      const { id } = urlService.create({ url: 'https://example.com/g' });
      assert.equal(urlService.remove(id), true);
      assert.equal(urlService.findById(id), undefined);
      assert.equal(urlService.remove(id), false);
    });
  });

  describe('list', () => {
    it('deve listar as mais recentes primeiro, com paginação', () => {
      const a = urlService.create({ url: 'https://example.com/list-a' });
      const b = urlService.create({ url: 'https://example.com/list-b' });
      const result = urlService.list({ limit: 2, offset: 0 });
      assert.ok(result.total >= 2);
      assert.deepEqual(result.itens.map(item => item.id), [b.id, a.id]);
    });
  });

  describe('isExpired', () => {
    it('deve considerar expirada só quando a data já passou', () => {
      const now = new Date('2030-01-01T00:00:00Z');
      assert.equal(urlService.isExpired({ dataExpiracao: null }, now), false);
      assert.equal(urlService.isExpired({ dataExpiracao: '2029-12-31T23:59:59.000Z' }, now), true);
      assert.equal(urlService.isExpired({ dataExpiracao: '2030-01-02T00:00:00.000Z' }, now), false);
    });
  });
});

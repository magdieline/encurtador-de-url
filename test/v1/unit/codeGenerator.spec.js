const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { generateCode, ALPHABET, CODE_LENGTH } = require('../../../services/codeGenerator');

describe('codeGenerator', () => {
  it('deve gerar um código com 7 caracteres', () => {
    assert.equal(generateCode().length, CODE_LENGTH);
  });
  it('deve usar apenas caracteres base62', () => {
    const code = generateCode(200);
    code.split('').forEach(char => assert.ok(ALPHABET.includes(char), `caractere inválido: ${char}`));
  });
  it('deve gerar códigos diferentes', () => {
    const codes = new Set(Array.from({ length: 1000 }, () => generateCode()));
    assert.equal(codes.size, 1000);
  });
});

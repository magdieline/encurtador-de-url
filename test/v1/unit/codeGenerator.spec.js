const chai = require('chai');
const { generateCode, ALPHABET, CODE_LENGTH } = require('../../../services/codeGenerator');

describe('codeGenerator', () => {
  it('deve gerar um código com 7 caracteres', () => {
    chai.expect(generateCode()).to.have.lengthOf(CODE_LENGTH);
  });
  it('deve usar apenas caracteres base62', () => {
    const code = generateCode(200);
    code.split('').forEach(char => chai.expect(ALPHABET).to.include(char));
  });
  it('deve gerar códigos diferentes', () => {
    const codes = new Set(Array.from({ length: 1000 }, () => generateCode()));
    chai.expect(codes.size).to.equal(1000);
  });
});

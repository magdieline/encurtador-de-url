const crypto = require('crypto');

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const CODE_LENGTH = 7;

// Gera um código aleatório em base62 (ex.: "aZ3k9Qx").
const generateCode = (length = CODE_LENGTH) => {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
};

module.exports = { generateCode, ALPHABET, CODE_LENGTH };

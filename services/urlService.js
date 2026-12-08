const db = require('../database');
const { generateCode } = require('./codeGenerator');

const MAX_ATTEMPTS = 5;

const statements = {
  insert: db.prepare('INSERT INTO urls (code, original_url) VALUES (?, ?)'),
  findByCode: db.prepare('SELECT * FROM urls WHERE code = ?'),
  incrementClicks: db.prepare('UPDATE urls SET clicks = clicks + 1 WHERE code = ?'),
};

const toDto = row => row && {
  code: row.code,
  originalUrl: row.original_url,
  clicks: row.clicks,
  createdAt: row.created_at,
};

const create = (originalUrl, generate = generateCode) => {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const code = generate();
    try {
      statements.insert.run(code, originalUrl);
      return toDto(statements.findByCode.get(code));
    } catch (error) {
      if (error.code !== 'SQLITE_CONSTRAINT_UNIQUE') throw error;
    }
  }
  throw new Error('Não foi possível gerar um código único');
};

const findByCode = code => toDto(statements.findByCode.get(code));

const registerClick = code => statements.incrementClicks.run(code).changes > 0;

module.exports = { create, findByCode, registerClick };

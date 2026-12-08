const db = require('../database');
const { generateCode } = require('./codeGenerator');

const MAX_ATTEMPTS = 5;

const statements = {
  insert: db.prepare('INSERT INTO urls (code, original_url, expires_at) VALUES (?, ?, ?)'),
  list: db.prepare('SELECT * FROM urls ORDER BY id DESC LIMIT ? OFFSET ?'),
  count: db.prepare('SELECT COUNT(*) AS total FROM urls'),
  findById: db.prepare('SELECT * FROM urls WHERE id = ?'),
  findByCode: db.prepare('SELECT * FROM urls WHERE code = ?'),
  update: db.prepare('UPDATE urls SET original_url = ?, expires_at = ? WHERE id = ?'),
  remove: db.prepare('DELETE FROM urls WHERE id = ?'),
  incrementClicks: db.prepare('UPDATE urls SET clicks = clicks + 1 WHERE code = ?'),
};

// Linhas antigas guardam a data como "AAAA-MM-DD HH:MM:SS" (UTC); converte para ISO 8601.
const toIso = value => {
  if (!value) return null;
  return value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
};

const toDateString = value => (value ? new Date(value).toISOString() : null);

const toDto = row => row && {
  id: row.id,
  uri: row.code,
  url: row.original_url,
  quantAcessos: row.clicks,
  dataExpiracao: toIso(row.expires_at),
  dataCriacao: toIso(row.created_at),
};

const create = ({ url, dataExpiracao = null }, generate = generateCode) => {
  const expiresAt = toDateString(dataExpiracao);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const code = generate();
    try {
      const { lastInsertRowid } = statements.insert.run(code, url, expiresAt);
      return toDto(statements.findById.get(lastInsertRowid));
    } catch (error) {
      if (error.code !== 'SQLITE_CONSTRAINT_UNIQUE') throw error;
    }
  }
  throw new Error('Não foi possível gerar um código único');
};

const list = ({ limit = 50, offset = 0 } = {}) => ({
  total: statements.count.get().total,
  limit,
  offset,
  itens: statements.list.all(limit, offset).map(toDto),
});

const findById = id => toDto(statements.findById.get(id));

const findByUri = uri => toDto(statements.findByCode.get(uri));

// Campos ausentes (undefined) são mantidos; dataExpiracao: null remove a expiração.
const update = (id, { url, dataExpiracao }) => {
  const current = statements.findById.get(id);
  if (!current) return undefined;
  const newUrl = url === undefined ? current.original_url : url;
  const newExpiresAt = dataExpiracao === undefined ? current.expires_at : toDateString(dataExpiracao);
  statements.update.run(newUrl, newExpiresAt, id);
  return findById(id);
};

const remove = id => statements.remove.run(id).changes > 0;

const registerClick = uri => statements.incrementClicks.run(uri).changes > 0;

const isExpired = (url, now = new Date()) => Boolean(url.dataExpiracao) && new Date(url.dataExpiracao) <= now;

module.exports = {
  create,
  list,
  findById,
  findByUri,
  update,
  remove,
  registerClick,
  isExpired,
};

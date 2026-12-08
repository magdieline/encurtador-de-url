const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');

const { DB_PATH } = config.environmentVariables;

if (DB_PATH !== ':memory:') {
  fs.mkdirSync(path.dirname(path.resolve(DB_PATH)), { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    original_url TEXT NOT NULL,
    clicks INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    expires_at TEXT
  )
`);

// Migração: bancos criados antes da issue #14 não têm a coluna expires_at.
const columns = db.prepare('PRAGMA table_info(urls)').all().map(column => column.name);
if (!columns.includes('expires_at')) {
  db.exec('ALTER TABLE urls ADD COLUMN expires_at TEXT');
}

module.exports = db;

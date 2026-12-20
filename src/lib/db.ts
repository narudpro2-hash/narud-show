import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export type Db = DatabaseSync;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  stage_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  bio TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  pix_key TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id);

CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Outras',
  notes TEXT NOT NULL DEFAULT '',
  reference_url TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  share_token TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_songs_user ON songs(user_id, active);

CREATE TABLE IF NOT EXISTS show_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TEXT NOT NULL,
  ended_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_show_sessions_user ON show_sessions(user_id, ended_at);

CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  song_id TEXT REFERENCES songs(id) ON DELETE SET NULL,
  show_id TEXT REFERENCES show_sessions(id) ON DELETE SET NULL,
  song_title TEXT NOT NULL,
  song_artist TEXT NOT NULL DEFAULT '',
  guest_name TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente', 'na_fila', 'tocando', 'concluido', 'recusado')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_requests_user ON requests(user_id, status, created_at);

CREATE TABLE IF NOT EXISTS tips (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  show_id TEXT REFERENCES show_sessions(id) ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  guest_name TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'informada' CHECK (status IN ('informada', 'recebida')),
  created_at TEXT NOT NULL,
  received_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_tips_user ON tips(user_id, status, created_at);
`;

/**
 * Migrações leves para bancos criados por versões anteriores do app.
 * Mantém o banco local funcionando sem perder dados.
 */
function ensureMigrations(db: Db): void {
  const columns = db
    .prepare("PRAGMA table_info(songs)")
    .all() as unknown as { name: string }[];
  if (!columns.some((column) => column.name === "share_token")) {
    db.exec("ALTER TABLE songs ADD COLUMN share_token TEXT");
  }
  // Índice único criado depois da coluna existir (NULLs não colidem no SQLite).
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_songs_share ON songs(share_token)",
  );

  // Sessões de show (histórico): vincula pedidos/gorjetas já encerrados.
  for (const table of ["requests", "tips"]) {
    const tableColumns = db
      .prepare(`PRAGMA table_info(${table})`)
      .all() as unknown as { name: string }[];
    if (!tableColumns.some((column) => column.name === "show_id")) {
      // SQLite não permite adicionar FK via ALTER; a coluna fica sem constraint
      // em bancos antigos, mas os dados continuam consistentes por user_id.
      db.exec(`ALTER TABLE ${table} ADD COLUMN show_id TEXT`);
    }
    db.exec(
      `CREATE INDEX IF NOT EXISTS idx_${table}_show ON ${table}(user_id, show_id)`,
    );
  }
}

/**
 * Abre (ou cria) um banco SQLite e garante o schema.
 * Use ":memory:" em testes.
 */
export function createDb(filename: string): Db {
  if (filename !== ":memory:") {
    const resolved = path.resolve(filename);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    // Garante que o arquivo exista antes de abrir, evitando caminhos relativos inesperados.
    filename = resolved;
  }
  const db = new DatabaseSync(filename);
  db.exec("PRAGMA foreign_keys = ON;");
  if (filename !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
  }
  db.exec(SCHEMA);
  ensureMigrations(db);
  return db;
}

const globalForDb = globalThis as typeof globalThis & { __narudDb?: Db };

/** Instância única usada pela aplicação (reaproveitada no hot reload do Next). */
export function getDb(): Db {
  if (!globalForDb.__narudDb) {
    globalForDb.__narudDb = createDb(process.env.NARUD_DB_PATH ?? "data/narud.db");
  }
  return globalForDb.__narudDb;
}

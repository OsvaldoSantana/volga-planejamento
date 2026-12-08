-- Banco D1 exclusivo da homologação. Nunca inserir registros de obras reais.
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  project TEXT NOT NULL,
  revision TEXT NOT NULL,
  status_date TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  source TEXT NOT NULL CHECK(source IN ('seed','portal','chatgpt')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK(length(payload)<=160000)
);
CREATE INDEX IF NOT EXISTS reports_project_created ON reports(project, created_at DESC);

-- Evidências sintéticas de aceite, declaradas pelo operador do navegador.
CREATE TABLE IF NOT EXISTS vr02_acceptance (
 id TEXT PRIMARY KEY, release TEXT NOT NULL,
 declared_corporate INTEGER NOT NULL CHECK(declared_corporate IN (0,1)),
 passed INTEGER NOT NULL CHECK(passed IN (0,1)),
 checks_json TEXT NOT NULL CHECK(json_valid(checks_json)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

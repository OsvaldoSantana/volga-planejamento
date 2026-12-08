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

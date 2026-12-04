-- PostgreSQL; a migração equivalente SQLite é verificada pelo inicializador.
ALTER TABLE skus ADD COLUMN IF NOT EXISTS image TEXT;

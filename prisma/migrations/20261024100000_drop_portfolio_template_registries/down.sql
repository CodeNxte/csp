-- Rollback for 20261024100000_drop_portfolio_template_registries
--
-- Prisma has no native down-migrations; apply this file manually only if the
-- retired Portfolio full-template registry must be restored (e.g. for a
-- rollback of the retirement). It recreates the tables exactly as they were
-- defined by the prior migrations on 2026-10-14. Both tables were empty when
-- dropped, so recreating structure is sufficient.

CREATE TABLE IF NOT EXISTS "portfolio_templates" (
  "id" SERIAL PRIMARY KEY,
  "template_id" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "color" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'active',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "definition" JSONB,
  "version" INTEGER NOT NULL DEFAULT 1,
  "source" TEXT NOT NULL DEFAULT 'custom',
  "note" TEXT,
  "parent_id" INTEGER,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "portfolio_templates_parent_id_fkey"
    FOREIGN KEY ("parent_id") REFERENCES "portfolio_templates"("id")
);

CREATE INDEX IF NOT EXISTS "portfolio_templates_status_idx" ON "portfolio_templates"("status");
CREATE INDEX IF NOT EXISTS "portfolio_templates_source_idx" ON "portfolio_templates"("source");
CREATE INDEX IF NOT EXISTS "portfolio_templates_parent_id_idx" ON "portfolio_templates"("parent_id");

CREATE TABLE IF NOT EXISTS "portfolio_template_versions" (
  "id" SERIAL PRIMARY KEY,
  "template_id" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "definition" JSONB NOT NULL,
  "note" TEXT,
  "created_by" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "portfolio_template_versions_template_id_version_key"
    UNIQUE ("template_id", "version")
);

CREATE INDEX IF NOT EXISTS "portfolio_template_versions_template_id_version_idx"
  ON "portfolio_template_versions"("template_id", "version");

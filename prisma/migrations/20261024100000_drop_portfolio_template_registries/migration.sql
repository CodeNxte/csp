-- Remove PortfolioTemplateRegistry and PortfolioTemplateVersion models
-- ("portfolio_templates" / "portfolio_template_versions").
--
-- Root cause: the full-portfolio-template feature was retired. The public
-- gallery route (/api/portfolio/templates) is now a deliberate fail-open stub
-- returning an empty list (see src/app/api/portfolio/templates/route.ts and
-- tests/public-catalog.test.ts), the portfolio builder picks section templates
-- independently (SectionTemplateRegistry), and not a single read or write of
-- these two tables remains in src/. Both tables are empty (0 rows), so no user
-- data is affected. Section-template and resume-template models are NOT touched.
--
-- Rollback: recreate both tables exactly as previous migrations defined them
-- (schema preserved in this folder's history; tables were empty at drop time,
-- so restoring structure is sufficient). This migration is only applied with
-- explicit authorization because it is a destructive change.

DROP TABLE IF EXISTS "portfolio_template_versions";
DROP TABLE IF EXISTS "portfolio_templates";

-- Sequences are dropped with the tables; explicit IF EXISTS kept in line with
-- the remove_grammar_models migration's convention.
DROP SEQUENCE IF EXISTS "portfolio_template_versions_id_seq";
DROP SEQUENCE IF EXISTS "portfolio_templates_id_seq";

-- Add normal_skills column to role_catalog
ALTER TABLE "role_catalog" ADD COLUMN IF NOT EXISTS "normal_skills" JSONB;

-- Create section_template_registry table
CREATE TABLE IF NOT EXISTS "section_template_registry" (
    "id" SERIAL NOT NULL,
    "section_id" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "layout" TEXT NOT NULL DEFAULT 'stack',
    "heading" TEXT,
    "surface" TEXT,
    "shows_image" BOOLEAN NOT NULL DEFAULT false,
    "marker" BOOLEAN NOT NULL DEFAULT false,
    "tint" TEXT,
    "accent_use" TEXT,
    "thumbnail" TEXT,
    "tags" JSONB,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "source" TEXT NOT NULL DEFAULT 'custom',
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "section_template_registry_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "section_template_registry_section_id_variant_key" ON "section_template_registry"("section_id", "variant");
CREATE INDEX "section_template_registry_status_idx" ON "section_template_registry"("status");
CREATE INDEX "section_template_registry_source_idx" ON "section_template_registry"("source");

-- Create section_template_versions table
CREATE TABLE IF NOT EXISTS "section_template_versions" (
    "id" SERIAL NOT NULL,
    "section_id" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "definition" JSONB NOT NULL,
    "note" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "section_template_versions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "section_template_versions_section_id_variant_version_key" ON "section_template_versions"("section_id", "variant", "version");
CREATE INDEX "section_template_versions_section_id_variant_idx" ON "section_template_versions"("section_id", "variant");

-- Create mentor_escalations table
CREATE TABLE IF NOT EXISTS "mentor_escalations" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "assigned_to" INTEGER,
    "conversation_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "category" TEXT NOT NULL DEFAULT 'technical',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "reason" TEXT NOT NULL,
    "summary" TEXT,
    "internal_notes" TEXT,
    "resolution" TEXT,
    "resolved_at" TIMESTAMPTZ,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "email_sent" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mentor_escalations_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "mentor_escalations_user_id_idx" ON "mentor_escalations"("user_id");
CREATE INDEX "mentor_escalations_assigned_to_idx" ON "mentor_escalations"("assigned_to");
CREATE INDEX "mentor_escalations_status_idx" ON "mentor_escalations"("status");
CREATE INDEX "mentor_escalations_priority_idx" ON "mentor_escalations"("priority");
CREATE INDEX "mentor_escalations_category_idx" ON "mentor_escalations"("category");
CREATE INDEX "mentor_escalations_read_idx" ON "mentor_escalations"("read");
CREATE INDEX "mentor_escalations_created_at_idx" ON "mentor_escalations"("created_at");

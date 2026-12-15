-- Add BannedUser model with email-level ban enforcement
CREATE TABLE "banned_users" (
    "id" SERIAL NOT NULL,
    "email" CITEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "admin_notes" TEXT,
    "banned_by" INTEGER,
    "banned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unbanned_at" TIMESTAMPTZ,
    "unbanned_by" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "banned_users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "banned_users_email_key" ON "banned_users"("email");

-- Re-introduce the relation back-references that were added to the User model
-- for bannedByRecords / unbannedByRecords.
CREATE INDEX "banned_users_banned_by_idx" ON "banned_users"("banned_by");
CREATE INDEX "banned_users_unbanned_by_idx" ON "banned_users"("unbanned_by");
CREATE INDEX "banned_users_is_active_idx" ON "banned_users"("is_active");
CREATE INDEX "banned_users_email_idx" ON "banned_users"("email");

-- Foreign keys
ALTER TABLE "banned_users" ADD CONSTRAINT "banned_users_banned_by_fkey" FOREIGN KEY ("banned_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "banned_users" ADD CONSTRAINT "banned_users_unbanned_by_fkey" FOREIGN KEY ("unbanned_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Add `banned` boolean to users for fast lookup (redundant with banned_users table)
ALTER TABLE "users" ADD COLUMN "banned" BOOLEAN NOT NULL DEFAULT false;

-- Add reverse-relation indices on users (no-op data, just indices for the relations)
CREATE INDEX "users_banned_by_records_idx" ON "users"("id");
CREATE INDEX "users_unbanned_by_records_idx" ON "users"("id");

-- Add RegistrationSession model — temporary storage for unverified registration data
CREATE TABLE "registration_sessions" (
    "id" SERIAL NOT NULL,
    "email" CITEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "username" TEXT,
    "target_role" TEXT,
    "otp_hash" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "consumed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registration_sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "registration_sessions_email_key" ON "registration_sessions"("email");

CREATE INDEX "registration_sessions_email_idx" ON "registration_sessions"("email");
CREATE INDEX "registration_sessions_expires_at_idx" ON "registration_sessions"("expires_at");

-- AlterColumn: email_deliveries.provider default (Brevo SMTP -> Gmail SMTP).
-- Default value only: no column type change, no data rewrite, existing rows keep
-- their recorded provider string.
ALTER TABLE "email_deliveries" ALTER COLUMN "provider" SET DEFAULT 'gmail_smtp';

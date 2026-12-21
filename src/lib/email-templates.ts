import { prisma } from "@/server/db";
import {
  DEFAULT_EMAIL_TEMPLATES,
  DEFAULT_EMAIL_TEMPLATES_LIST,
  type DefaultEmailTemplateDef,
  renderDefaultEmailTemplate,
  substituteVariables,
} from "./email-template-definitions";

export {
  DEFAULT_EMAIL_TEMPLATES,
  DEFAULT_EMAIL_TEMPLATES_LIST,
  type DefaultEmailTemplateDef,
  renderDefaultEmailTemplate,
  substituteVariables,
};

/**
 * Idempotently seed and sync the 3 canonical default email templates into the database.
 * Uses `prisma.emailTemplate.upsert()` on unique `key` to guarantee no duplicates
 * and preserve up-to-date defaults across fresh deployments and data imports.
 */
export async function ensureDefaultEmailTemplates(): Promise<{
  upserted: number;
}> {
  let upserted = 0;

  for (const def of DEFAULT_EMAIL_TEMPLATES_LIST) {
    await prisma.emailTemplate.upsert({
      where: { key: def.key },
      update: {
        name: def.name,
        subject: def.subject,
        bodyHtml: def.bodyHtml,
        bodyText: def.bodyText,
        description: def.description,
        variables: def.variables,
        status: def.status,
      },
      create: {
        key: def.key,
        name: def.name,
        subject: def.subject,
        bodyHtml: def.bodyHtml,
        bodyText: def.bodyText,
        description: def.description,
        variables: def.variables,
        status: def.status,
      },
    });
    upserted++;
  }

  return { upserted };
}

import { prisma } from "@/server/db";
import {
  DEFAULT_NOTIFICATION_TEMPLATES,
  type DefaultNotificationTemplateDef,
} from "./notification-template-definitions";

export {
  DEFAULT_NOTIFICATION_TEMPLATES,
  type DefaultNotificationTemplateDef,
};

/**
 * Idempotently seed default notification templates into the database.
 * Preserves administrator customizations and never overwrites existing rows.
 */
export async function ensureDefaultNotificationTemplates(): Promise<{
  created: number;
  existing: number;
}> {
  let created = 0;
  let existing = 0;

  for (const def of Object.values(DEFAULT_NOTIFICATION_TEMPLATES)) {
    try {
      const found = await prisma.notificationTemplate.findUnique({
        where: { key: def.key },
      });
      if (found) {
        existing++;
      } else {
        await prisma.notificationTemplate.create({
          data: {
            key: def.key,
            name: def.name,
            type: def.type,
            title: def.title,
            message: def.message,
            description: def.description,
            status: "active",
          },
        });
        created++;
      }
    } catch (e) {
      console.warn(`[notification-templates] Seed error for ${def.key}:`, e);
    }
  }

  return { created, existing };
}

/**
 * Render a notification template with variables safely substituted.
 * Falls back to in-memory default if the template row is missing from the database.
 */
export async function renderNotificationTemplate(
  templateKey: string,
  variables: Record<string, unknown>,
): Promise<{ title: string; message: string; type: string } | null> {
  const def = DEFAULT_NOTIFICATION_TEMPLATES[templateKey];

  let titleTemplate = def?.title ?? "";
  let messageTemplate = def?.message ?? "";
  let type = def?.type ?? "system";

  try {
    const row = await prisma.notificationTemplate.findUnique({
      where: { key: templateKey },
    });
    if (row && row.status === "active") {
      titleTemplate = row.title;
      messageTemplate = row.message;
      type = row.type;
    }
  } catch {
    // If DB read fails, use fallback in-memory template
  }

  if (!titleTemplate && !messageTemplate) return null;

  const replacePlaceholders = (template: string) => {
    return template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
      const val = variables[key];
      if (val === undefined || val === null) return "";
      return String(val);
    });
  };

  return {
    title: replacePlaceholders(titleTemplate),
    message: replacePlaceholders(messageTemplate),
    type,
  };
}

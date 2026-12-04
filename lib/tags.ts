import { db } from "@/lib/db";

/**
 * Idempotently attaches a tag (creating it first if the workspace doesn't have it yet) to a
 * contact. Kept separate from lib/automation/engine.ts's own tag-adding logic to avoid a
 * circular import (that file already imports from lib/email/send.ts, which is the caller
 * that needs this for auto-tagging contacts with which campaigns they've received).
 */
export async function addTag(workspaceId: string, contactId: string, tagName: string): Promise<void> {
  const tag = await db.tag.upsert({
    where: { workspaceId_name: { workspaceId, name: tagName } },
    create: { workspaceId, name: tagName },
    update: {},
  });
  await db.contactTag.upsert({
    where: { contactId_tagId: { contactId, tagId: tag.id } },
    create: { contactId, tagId: tag.id },
    update: {},
  });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWorkspace } from "@/lib/auth";
import { resolveSegmentContacts, type SegmentRules } from "@/lib/segmentation/engine";

const conditionSchema = z.union([
  z.object({ kind: z.literal("attribute"), field: z.string(), op: z.string(), value: z.unknown().optional() }),
  z.object({ kind: z.literal("tag"), tagName: z.string() }),
  z.object({
    kind: z.literal("event_count"),
    eventType: z.string(),
    op: z.string(),
    value: z.number(),
    withinDays: z.number().optional(),
  }),
]);

const schema = z.object({ match: z.enum(["all", "any"]), conditions: z.array(conditionSchema) });

/**
 * Live preview of who a segment's rules would match, used while a user is still building
 * them in the segment form — mirrors the campaign audience-estimate pattern, but doesn't
 * require the segment to be saved first.
 */
export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const contacts = await resolveSegmentContacts(workspace.id, body.data as unknown as SegmentRules);
  return NextResponse.json({
    count: contacts.length,
    sample: contacts.slice(0, 5).map((c) => ({ id: c.id, email: c.email, firstName: c.firstName })),
  });
}

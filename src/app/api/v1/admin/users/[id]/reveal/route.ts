import { assertApiPermission, requestMeta } from "@/lib/admin/guard";
import { auditRead } from "@/lib/admin/audit";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({ reason: z.string().min(3) });

/**
 * POST /api/v1/admin/users/:id/reveal  (ADMIN_SPEC §4.3 / §5, `users.pii`).
 * Returns unmasked PII. The reveal itself is audited (ADMIN_SPEC §7).
 */
export async function POST(
  req: Request,
  ctx: RouteContext<"/api/v1/admin/users/[id]/reveal">,
) {
  const gate = await assertApiPermission("users.pii");
  if (gate instanceof Response) return gate;

  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: { code: "VALIDATION", message: "A reason is required to reveal PII." } },
      { status: 400 },
    );
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true },
  });
  if (!target) {
    return Response.json({ error: { code: "NOT_FOUND", message: "Not found." } }, { status: 404 });
  }

  await auditRead(gate.user, {
    action: "user.pii_reveal",
    targetType: "user",
    targetId: id,
    reason: parsed.data.reason,
  });
  const meta = await requestMeta();

  return Response.json({
    email: target.email,
    name: target.name,
    requestId: meta.requestId,
  });
}

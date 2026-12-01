import { assertApiPermission } from "@/lib/admin/guard";
import { withAudit } from "@/lib/admin/audit";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  reason: z.string().min(3),
  reinstate: z.boolean().optional(),
});

/**
 * POST /api/v1/admin/users/:id/suspend  (ADMIN_SPEC §4.3, `users.suspend`).
 * Reason is required. `reinstate: true` reverses it.
 */
export async function POST(
  req: Request,
  ctx: RouteContext<"/api/v1/admin/users/[id]/suspend">,
) {
  const gate = await assertApiPermission("users.suspend");
  if (gate instanceof Response) return gate;

  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: { code: "VALIDATION", message: "A reason is required." } },
      { status: 400 },
    );
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return Response.json({ error: { code: "NOT_FOUND", message: "Not found." } }, { status: 404 });
  }
  if (target.id === gate.user.id) {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "You can't suspend your own account." } },
      { status: 403 },
    );
  }

  const reinstate = parsed.data.reinstate === true;

  await withAudit(
    gate.user,
    {
      action: reinstate ? "user.reinstate" : "user.suspend",
      targetType: "user",
      targetId: id,
      reason: parsed.data.reason,
    },
    async (tx) => {
      const after = await tx.user.update({
        where: { id },
        data: {
          status: reinstate ? "ACTIVE" : "SUSPENDED",
          suspendedReason: reinstate ? null : parsed.data.reason,
        },
      });
      // Revoke sessions on suspend.
      if (!reinstate) await tx.session.deleteMany({ where: { userId: id } });
      return {
        result: after,
        before: { status: target.status },
        after: { status: after.status },
      };
    },
  );

  return Response.json({ ok: true, status: reinstate ? "ACTIVE" : "SUSPENDED" });
}

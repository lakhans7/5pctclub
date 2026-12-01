import { assertApiPermission } from "@/lib/admin/guard";
import { withAudit } from "@/lib/admin/audit";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const patchSchema = z.object({
  version: z.number().int(), // for optimistic-concurrency conflict detection
  title: z.string().min(1).optional(),
  summary: z.string().min(1).optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  estimatedMinutes: z.number().int().min(1).max(480).optional(),
  hookTitle: z.string().optional(),
  hookScenario: z.string().optional(),
  hookQuestion: z.string().optional(),
  content: z.string().optional(),
});

/**
 * PATCH /api/v1/admin/content/:id  (ADMIN_SPEC §5, `content.write`).
 * Requires `version`; returns 409 if another admin saved since load.
 */
export async function PATCH(
  req: Request,
  ctx: RouteContext<"/api/v1/admin/content/[id]">,
) {
  const gate = await assertApiPermission("content.write");
  if (gate instanceof Response) return gate;

  const { id } = await ctx.params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: { code: "VALIDATION", message: "Invalid fields.", details: parsed.error.flatten() } },
      { status: 400 },
    );
  }

  const lesson = await prisma.lesson.findUnique({ where: { id } });
  if (!lesson) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Not found." } },
      { status: 404 },
    );
  }
  if (lesson.currentVersion !== parsed.data.version) {
    return Response.json(
      {
        error: {
          code: "CONFLICT",
          message: "Another editor saved a newer version. Reload to see their changes.",
        },
      },
      { status: 409 },
    );
  }
  if (lesson.status === "PUBLISHED" || lesson.status === "REVIEW") {
    return Response.json(
      { error: { code: "CONFLICT", message: `Cannot edit a lesson that is ${lesson.status}.` } },
      { status: 409 },
    );
  }

  const { version, ...fields } = parsed.data;
  void version; // already checked above for conflict detection

  const updated = await withAudit(
    gate.user,
    { action: "content.update", targetType: "lesson", targetId: id },
    async (tx) => {
      const after = await tx.lesson.update({
        where: { id },
        data: { ...fields, lastEditorId: gate.user.id, authorId: lesson.authorId ?? gate.user.id },
      });
      return { result: after, before: lesson, after };
    },
  );

  return Response.json({ lesson: { id: updated.id, version: updated.currentVersion, status: updated.status } });
}

import { assertApiPermission } from "@/lib/admin/guard";
import { transitionLesson, WorkflowError, type WorkflowAction } from "@/lib/admin/content-workflow";

const ACTIONS: WorkflowAction[] = ["submit", "approve", "reject", "archive", "unpublish"];

/**
 * POST /api/v1/admin/content/:id/:action  (ADMIN_SPEC §3/§5).
 * Workflow transitions. Permission is checked inside transitionLesson (submit
 * needs content.write; approve/reject/archive/unpublish need content.publish),
 * and this route also gates on content.read as a coarse admin check.
 */
export async function POST(
  req: Request,
  ctx: RouteContext<"/api/v1/admin/content/[id]/[action]">,
) {
  const gate = await assertApiPermission("content.read");
  if (gate instanceof Response) return gate;

  const { id, action } = await ctx.params;
  if (!ACTIONS.includes(action as WorkflowAction)) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Unknown action." } },
      { status: 404 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as { reason?: string };

  try {
    const lesson = await transitionLesson(gate.user, id, action as WorkflowAction, {
      reason: body.reason,
    });
    return Response.json({ lesson: { id: lesson.id, status: lesson.status, version: lesson.currentVersion } });
  } catch (e) {
    if (e instanceof WorkflowError) {
      const status =
        e.code === "FORBIDDEN"
          ? 403
          : e.code === "MISSING_FIELDS" || e.code === "REASON_REQUIRED"
            ? 400
            : 409;
      return Response.json(
        { error: { code: e.code, message: e.message, details: e.details } },
        { status },
      );
    }
    console.error("[content workflow]", e);
    return Response.json(
      { error: { code: "INTERNAL", message: "Something went wrong." } },
      { status: 500 },
    );
  }
}

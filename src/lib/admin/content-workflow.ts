import { prisma } from "@/lib/prisma";
import { withAudit } from "./audit";
import { hasPermission, normalizeRole } from "./permissions";
import type { ContentStatus, Lesson, Prisma, User } from "@prisma/client";

/**
 * Content workflow state machine (ADMIN_SPEC §3), enforced in the API — not
 * just the UI.
 *
 *   Draft ──submit──▶ In Review ──approve──▶ Published ──archive──▶ Archived
 *     ▲                   │                      │
 *     └──── reject ───────┘      unpublish ──────┘  (Super Admin only)
 */
export type WorkflowAction = "submit" | "approve" | "reject" | "archive" | "unpublish";

export class WorkflowError extends Error {
  constructor(
    message: string,
    public code: "ILLEGAL_TRANSITION" | "MISSING_FIELDS" | "SELF_APPROVAL" | "FORBIDDEN" | "REASON_REQUIRED",
    public details?: unknown,
  ) {
    super(message);
  }
}

const REQUIRED_FOR_REVIEW: (keyof Lesson)[] = [
  "title", "slug", "summary", "difficulty", "estimatedMinutes",
  "hookTitle", "hookScenario", "hookQuestion", "content",
];

export function missingFieldsForReview(lesson: Lesson): string[] {
  const missing: string[] = [];
  for (const f of REQUIRED_FOR_REVIEW) {
    const v = lesson[f];
    if (v === null || v === undefined || (typeof v === "string" && v.trim() === "")) {
      missing.push(f);
    }
  }
  return missing;
}

const LEGAL: Record<WorkflowAction, { from: ContentStatus; to: ContentStatus; perm: Parameters<typeof hasPermission>[1] }> = {
  submit: { from: "DRAFT", to: "REVIEW", perm: "content.write" },
  approve: { from: "REVIEW", to: "PUBLISHED", perm: "content.publish" },
  reject: { from: "REVIEW", to: "DRAFT", perm: "content.publish" },
  archive: { from: "PUBLISHED", to: "ARCHIVED", perm: "content.publish" },
  unpublish: { from: "PUBLISHED", to: "DRAFT", perm: "content.publish" },
};

export async function transitionLesson(
  actor: User,
  lessonId: string,
  action: WorkflowAction,
  opts: { reason?: string } = {},
): Promise<Lesson> {
  const rule = LEGAL[action];
  if (!hasPermission(actor.role, rule.perm)) {
    throw new WorkflowError("You can't perform this action.", "FORBIDDEN");
  }

  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) throw new WorkflowError("Lesson not found.", "ILLEGAL_TRANSITION");

  if (lesson.status !== rule.from) {
    throw new WorkflowError(
      `Cannot ${action} a lesson that is ${lesson.status}.`,
      "ILLEGAL_TRANSITION",
    );
  }

  if ((action === "reject" || action === "unpublish") && !opts.reason?.trim()) {
    throw new WorkflowError("A reason is required.", "REASON_REQUIRED");
  }

  if (action === "unpublish" && normalizeRole(actor.role) !== "SUPER_ADMIN") {
    throw new WorkflowError("Only a Super Admin can unpublish.", "FORBIDDEN");
  }

  if (action === "submit") {
    const missing = missingFieldsForReview(lesson);
    if (missing.length) {
      throw new WorkflowError("Required fields are missing.", "MISSING_FIELDS", missing);
    }
  }

  if (action === "approve") {
    // An author cannot approve their own content (ADMIN_SPEC §1).
    if (lesson.lastEditorId === actor.id || lesson.authorId === actor.id) {
      throw new WorkflowError(
        "The reviewer must be different from the author/last editor.",
        "SELF_APPROVAL",
      );
    }
  }

  return withAudit(
    actor,
    {
      action: `content.${action}`,
      targetType: "lesson",
      targetId: lessonId,
      reason: opts.reason ?? null,
    },
    async (tx) => {
      const data: Prisma.LessonUpdateInput = { status: rule.to };

      if (action === "approve") {
        const latest = await tx.lessonVersion.findFirst({
          where: { lessonId },
          orderBy: { version: "desc" },
          select: { version: true },
        });
        const nextVersion = (latest?.version ?? 0) + 1;
        data.currentVersion = nextVersion;
        data.publishedAt = new Date();
        data.rejectionReason = null;
        await tx.lessonVersion.create({
          data: {
            lessonId,
            version: nextVersion,
            snapshot: JSON.parse(JSON.stringify(lesson)) as Prisma.InputJsonValue,
            authorId: lesson.authorId ?? lesson.lastEditorId,
            reviewerId: actor.id,
            note: opts.reason ?? null,
          },
        });
      }
      if (action === "reject") data.rejectionReason = opts.reason ?? null;
      if (action === "unpublish") data.publishedAt = null;

      const before = lesson;
      const after = await tx.lesson.update({ where: { id: lessonId }, data });
      return { result: after, before, after };
    },
  );
}

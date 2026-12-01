import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/v1/lessons/:id/complete  (ARCHITECTURE §5.2)
 * Marks the lesson complete for the current user. Idempotent.
 */
export async function POST(
  _req: Request,
  ctx: RouteContext<"/api/v1/lessons/[id]/complete">,
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in to track progress." } },
      { status: 401 },
    );
  }

  const { id } = await ctx.params;

  const lesson = await prisma.lesson.findUnique({
    where: { id },
    select: { id: true, estimatedMinutes: true },
  });
  if (!lesson) {
    return NextResponse.json(
      { error: { code: "LESSON_NOT_FOUND", message: "That lesson doesn't exist." } },
      { status: 404 },
    );
  }

  const progress = await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId: session.user.id, lessonId: id } },
    update: { status: "COMPLETED", completedAt: new Date() },
    create: {
      userId: session.user.id,
      lessonId: id,
      status: "COMPLETED",
      completedAt: new Date(),
      timeSpentSeconds: lesson.estimatedMinutes * 60,
    },
  });

  return NextResponse.json({ lesson: { id }, status: progress.status });
}

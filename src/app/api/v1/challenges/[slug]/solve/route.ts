import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/v1/challenges/:slug/solve
 * Records a completed attempt. v1 is the scripted flow (IMPLEMENTATION_SPEC
 * §4.4); §5.4's evaluated version will add { score, feedback } to this contract
 * without the client changing.
 */
export async function POST(
  _req: Request,
  ctx: RouteContext<"/api/v1/challenges/[slug]/solve">,
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in to track progress." } },
      { status: 401 },
    );
  }

  const { slug } = await ctx.params;
  const challenge = await prisma.challenge.findUnique({ where: { slug }, select: { id: true } });
  if (!challenge) {
    return NextResponse.json(
      { error: { code: "CHALLENGE_NOT_FOUND", message: "That challenge doesn't exist." } },
      { status: 404 },
    );
  }

  const prior = await prisma.challengeAttempt.count({
    where: { userId: session.user.id, challengeId: challenge.id },
  });

  const attempt = await prisma.challengeAttempt.create({
    data: {
      userId: session.user.id,
      challengeId: challenge.id,
      attemptNumber: prior + 1,
      status: "PASSED",
    },
  });

  return NextResponse.json({ attemptId: attempt.id, status: attempt.status, isComplete: true });
}

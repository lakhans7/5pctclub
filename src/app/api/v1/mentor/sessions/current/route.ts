import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCurrentMentorSession } from "@/lib/ai/gateway";

/** GET /api/v1/mentor/sessions/current — history for the mentor sheet. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in to use the mentor." } },
      { status: 401 },
    );
  }

  const s = await getCurrentMentorSession(session.user.id);
  return NextResponse.json({
    sessionId: s?.id ?? null,
    messages: (s?.messages ?? []).map((m) => ({
      id: m.id,
      role: m.role.toLowerCase(),
      content: m.content,
      createdAt: m.createdAt,
    })),
  });
}

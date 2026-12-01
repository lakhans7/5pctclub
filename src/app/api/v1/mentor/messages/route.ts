import { auth } from "@/lib/auth";
import { streamMentorReply } from "@/lib/ai/gateway";

/**
 * POST /api/v1/mentor/messages — streams the assistant reply as SSE
 * (ARCHITECTURE §3.4: streaming everywhere a model is involved).
 * Body: { message: string }. Events: `data: {"delta": "..."}` … `data: [DONE]`.
 */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in to use the mentor." } },
      { status: 401 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as { message?: string };
  const result = await streamMentorReply(session.user.id, body.message ?? "");

  if (!result.ok) {
    const status = result.code === "RATE_LIMITED" ? 429 : 400;
    return Response.json(
      { error: { code: result.code, message: result.message } },
      {
        status,
        headers: result.retryAfter
          ? { "Retry-After": String(result.retryAfter) }
          : undefined,
      },
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const delta of result.stream) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`),
          );
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (e) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: "stream_failed" })}\n\n`,
          ),
        );
        console.error("[mentor stream]", e);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

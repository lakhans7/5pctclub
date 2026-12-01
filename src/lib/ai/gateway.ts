import { prisma } from "@/lib/prisma";
import { getProvider } from "./index";
import { getMentorContext } from "./context";
import { estimateTokens, type ChatMessage } from "./provider";

/**
 * AI gateway — the mandatory chokepoint (ARCHITECTURE §6.1).
 * Ordered stages: policy (rate limit, token cap) → context assembly →
 * provider stream → usage logging. No route calls a provider directly.
 */

const HOURLY_LIMIT = { free: 20, pro: 200 } as const;
const MAX_INPUT_TOKENS = 10_000; // reject likely injection / context-assembly bugs

export type MentorStreamResult =
  | { ok: true; stream: AsyncGenerator<string, void, void>; sessionId: string }
  | { ok: false; code: "RATE_LIMITED" | "INPUT_TOO_LARGE" | "EMPTY"; message: string; retryAfter?: number };

async function getOrCreateSession(userId: string): Promise<string> {
  const existing = await prisma.aiSession.findFirst({
    where: { userId, type: "MENTOR" },
    orderBy: { updatedAt: "desc" },
  });
  if (existing) return existing.id;
  const created = await prisma.aiSession.create({
    data: { userId, type: "MENTOR" },
  });
  return created.id;
}

export async function getCurrentMentorSession(userId: string) {
  const session = await prisma.aiSession.findFirst({
    where: { userId, type: "MENTOR" },
    orderBy: { updatedAt: "desc" },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  return session;
}

export async function streamMentorReply(
  userId: string,
  userText: string,
): Promise<MentorStreamResult> {
  const text = userText.trim();
  if (!text) return { ok: false, code: "EMPTY", message: "Message is empty." };

  // ---- policy: token cap ----
  if (estimateTokens(text) > MAX_INPUT_TOKENS) {
    return {
      ok: false,
      code: "INPUT_TOO_LARGE",
      message: "That message is too long — trim it and try again.",
    };
  }

  // ---- policy: rate limit ----
  const plan =
    (await prisma.subscription.findUnique({ where: { userId }, select: { plan: true } }))
      ?.plan === "PRO"
      ? "pro"
      : "free";
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recentUserMsgs = await prisma.aiMessage.count({
    where: {
      role: "USER",
      createdAt: { gte: since },
      session: { userId, type: "MENTOR" },
    },
  });
  if (recentUserMsgs >= HOURLY_LIMIT[plan]) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: `You've reached this hour's mentor limit (${HOURLY_LIMIT[plan]}). It resets shortly.`,
      retryAfter: 900,
    };
  }

  const sessionId = await getOrCreateSession(userId);

  // ---- persist the user turn ----
  await prisma.aiMessage.create({
    data: { sessionId, role: "USER", content: text },
  });

  // ---- context assembly ----
  const { systemPrompt } = await getMentorContext(userId);
  const history = await prisma.aiMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
    take: 20,
  });
  const messages: ChatMessage[] = history.map((m) => ({
    role: m.role === "ASSISTANT" ? "assistant" : m.role === "SYSTEM" ? "system" : "user",
    content: m.content,
  }));

  const provider = getProvider();

  async function* run(): AsyncGenerator<string, void, void> {
    const started = Date.now();
    let full = "";
    const gen = provider.stream({ system: systemPrompt, messages, maxTokens: 800 });
    let result: IteratorResult<{ delta: string }, unknown>;
    while (!(result = await gen.next()).done) {
      full += result.value.delta;
      yield result.value.delta;
    }
    const final = result.value as {
      inputTokens: number;
      outputTokens: number;
      model: string;
      provider: string;
    };

    // ---- usage logging (ARCHITECTURE §6.3 / §10.1) ----
    await prisma.aiMessage.create({
      data: {
        sessionId,
        role: "ASSISTANT",
        content: full,
        provider: final.provider,
        model: final.model,
        tokenCount: final.inputTokens + final.outputTokens,
      },
    });
    await prisma.aiSession.update({
      where: { id: sessionId },
      data: { updatedAt: new Date() },
    });
    console.log(
      JSON.stringify({
        evt: "ai.completion",
        feature: "mentor",
        provider: final.provider,
        model: final.model,
        inputTokens: final.inputTokens,
        outputTokens: final.outputTokens,
        latencyMs: Date.now() - started,
      }),
    );
  }

  return { ok: true, stream: run(), sessionId };
}

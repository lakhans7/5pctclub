import {
  type AIProvider,
  type CompleteOptions,
  type CompletionChunk,
  type CompletionResult,
  estimateTokens,
} from "../provider";

/**
 * Development provider — no API key required. It is NOT keyword matching and
 * NOT a shipped answer engine: it produces a Socratic, hint-first reply shaped
 * by the assembled context, so the mentor UX (streaming, history, rate limits,
 * usage logging) can be built and tested end-to-end before a real vendor is
 * wired in behind the same interface.
 */
export class EchoProvider implements AIProvider {
  readonly name = "echo-dev";
  readonly model = "echo-dev-1";

  async *stream(
    opts: CompleteOptions,
  ): AsyncGenerator<CompletionChunk, CompletionResult, void> {
    const lastUser =
      [...opts.messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const reply = buildSocraticReply(lastUser, opts.system);

    // Stream word-by-word to exercise the SSE path and typing indicator.
    const words = reply.split(/(\s+)/);
    let emitted = "";
    for (const w of words) {
      if (opts.signal?.aborted) break;
      emitted += w;
      yield { delta: w };
      await sleep(12);
    }

    return {
      text: emitted,
      inputTokens:
        estimateTokens(opts.system) +
        opts.messages.reduce((n, m) => n + estimateTokens(m.content), 0),
      outputTokens: estimateTokens(emitted),
      model: this.model,
      provider: this.name,
    };
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function buildSocraticReply(question: string, system: string): string {
  const weak =
    /weakest (?:skill|area)[^.]*?is ([^(.\n]+)/i.exec(system)?.[1]?.trim() ??
    "the fundamentals";
  const q = question.trim() || "where to start";

  return [
    `Good question. Before I answer "${truncate(q, 90)}", let's find the edge of what you already know.`,
    ``,
    `Start here: what is the *failure* this concept exists to prevent? Picture a concrete moment — a spike, a retry, a partition — where doing nothing goes badly. Name that scenario in one sentence.`,
    ``,
    `Then walk it forward:`,
    `1. What resource or guarantee is under pressure in that moment?`,
    `2. What is the cheapest change that relieves it — and where does the pressure move next?`,
    `3. What does that change cost you (latency, consistency, operational load)?`,
    ``,
    `Given your current focus on ${weak.toLowerCase()}, tie your answer back to a system you've actually touched. Reply with your one-sentence scenario and your answer to (1), and I'll push on the next step — I won't hand you the whole design, that's not how it sticks.`,
  ].join("\n");
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

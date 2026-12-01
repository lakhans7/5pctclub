/**
 * AI provider abstraction (IMPLEMENTATION_SPEC §5.3, ARCHITECTURE §3.3).
 *
 * Every model call in the product goes through an `AIProvider`. No vendor SDK
 * type appears outside `src/lib/ai/providers/`. Swapping vendors, adding
 * failover, and enforcing cost/rate limits are only possible because this is
 * the single chokepoint.
 */

export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface CompleteOptions {
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  signal?: AbortSignal;
}

export interface CompletionChunk {
  /** Incremental text. */
  delta: string;
}

export interface CompletionResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  model: string;
  provider: string;
}

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  /**
   * Streams the assistant reply. Yields text deltas; the final object carries
   * token counts for usage logging.
   */
  stream(opts: CompleteOptions): AsyncGenerator<CompletionChunk, CompletionResult, void>;
}

/** Rough token estimate when a provider doesn't report exact counts. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

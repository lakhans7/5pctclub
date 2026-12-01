import type { AIProvider } from "./provider";
import { EchoProvider } from "./providers/echo";

/**
 * Provider factory — the ONLY place a concrete provider is chosen. Call sites
 * depend on `AIProvider`, never on a vendor.
 *
 * Today this returns the development `EchoProvider` (no API key required). To
 * add a real vendor: implement `AIProvider` in `./providers/<vendor>.ts` using
 * that vendor's official SDK (e.g. `@anthropic-ai/sdk`, model `claude-opus-5`,
 * streaming via `client.messages.stream`), gate it on its API-key env var, and
 * return it here with `EchoProvider` as the fallback. No other file changes.
 */
export function getProvider(): AIProvider {
  // e.g. if (process.env.ANTHROPIC_API_KEY) return new AnthropicProvider();
  return new EchoProvider();
}

export type { AIProvider } from "./provider";

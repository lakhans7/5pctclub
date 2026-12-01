/**
 * Curriculum manifest types.
 *
 * The manifest is the single source of truth for seeded teaching content.
 * Every lesson/challenge opens with a `hook` — a concrete, relatable scenario
 * BEFORE any theory (docs/CONTENT_GUIDELINES.md). `world` ties a hook to a
 * recurring universe (see WORLDS below) so concepts feel connected, not
 * isolated.
 */

export type Level = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export interface HookSpec {
  /** Short name for the scenario, e.g. "Big Billion Days Sale". */
  title: string;
  /** The narrative. Present tense where it helps immediacy, concrete numbers. */
  scenario: string;
  /** The exact tension the lesson/challenge answers. */
  question: string;
  /** Recurring universe this hook belongs to (key of WORLDS). */
  world?: string;
}

export interface QuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonSpec {
  slug: string;
  title: string;
  summary: string;
  difficulty: Level;
  estimatedMinutes: number;
  hook: HookSpec;
  /**
   * 3–5 load-bearing takeaways. Always written by hand — when `content` is
   * omitted the seed builds the lesson body from the hook + these.
   */
  keyIdeas?: string[];
  /** MDX. Present on flagship lessons; otherwise generated from hook + keyIdeas. */
  content?: string;
  quiz?: QuizItem[];
  /** Defaults to PUBLISHED. */
  status?: "PUBLISHED" | "DRAFT";
}

export interface ModuleSpec {
  slug: string;
  title: string;
  summary: string;
  lessons: LessonSpec[];
}

export interface CourseSpec {
  slug: string;
  title: string;
  summary: string;
  modules: ModuleSpec[];
}

export type ChallengeCategoryKey =
  | "SYSTEM_DESIGN"
  | "BACKEND"
  | "AI_ENGINEERING"
  | "DEBUGGING"
  | "DSA"
  | "DATABASE"
  | "API_DESIGN";

export interface ChallengeSpec {
  slug: string;
  title: string;
  category: ChallengeCategoryKey;
  difficulty: Level;
  hook: HookSpec;
  problemStatement: string;
  constraints?: string;
  hints: string[];
  solution: string;
  testCases?: { description: string; expected: string }[];
}

/**
 * Recurring worlds. A scenario should almost always live in one of these —
 * a new random setting every lesson makes the platform feel like a textbook
 * with marketing dressing. Reuse builds a mental map.
 */
export const WORLDS = {
  flashSale:
    "Big Billion Days — a marketplace app takes 10x traffic in 60 seconds when a flagship phone drops at 70% off.",
  ticketDrop:
    "The ticket drop — two million fans hit Buy in the same second for a stadium show that seats 50,000.",
  rideHailing:
    "Friday 6 PM surge — a ride-hailing app matching riders to drivers across a city as it starts to rain.",
  paymentsRail:
    "The UPI rail — money moving between banks where a lost response is not the same as a failed transfer.",
  streamingNight:
    "The final — a streaming service carrying a cricket World Cup final to 5 crore concurrent viewers.",
  dinnerRush:
    "The 8 PM dinner rush — a food-delivery app where one slow downstream service can stall every order in the city.",
  thePage:
    "The 2 AM page — you are on call, the dashboard is red, and the support queue is filling up.",
  groupChat:
    "The class group — a messaging app where 400 people in one group all type at once after a result is announced.",
  hnFrontPage:
    "The HN front page — a two-person startup wakes up to 50,000 visitors and one database that was fine yesterday.",
  ragBot:
    "The support bot — a retrieval-augmented assistant that just confidently told a customer about a refund policy that does not exist.",
} as const;

export type WorldKey = keyof typeof WORLDS;

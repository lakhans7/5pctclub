/**
 * Skill-bar colour is *derived from the value*, never passed in
 * (IMPLEMENTATION_SPEC §1.1): >= 70 teal, 40–69 amber, < 40 danger.
 * AI Engineering is the one exception — it uses indigo to mark the AI track.
 *
 * Pure + unit-tested (see §9 "Unit — skill-color derivation").
 */
export type SkillTone = "teal" | "amber" | "danger" | "indigo";

const AI_TRACK = /ai engineering/i;

export function skillTone(score: number, skillName?: string): SkillTone {
  if (skillName && AI_TRACK.test(skillName)) return "indigo";
  if (score >= 70) return "teal";
  if (score >= 40) return "amber";
  return "danger";
}

/** CSS custom-property name for a tone's solid colour. */
export function toneVar(tone: SkillTone): string {
  return `var(--color-${tone})`;
}

/** Greeting by local time of day (IMPLEMENTATION_SPEC §3.1 acceptance). */
export function greeting(date = new Date()): "morning" | "afternoon" | "evening" {
  const h = date.getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

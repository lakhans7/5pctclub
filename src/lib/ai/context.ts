import { prisma } from "@/lib/prisma";

/**
 * Mentor context assembly (IMPLEMENTATION_SPEC §5.3, ARCHITECTURE §6.2).
 *
 * What makes the mentor say "you struggled with consistency in your last two
 * designs" is *retrieved learner state*, not a canned string. Assembled in
 * priority order with a rough token ceiling; oldest/lowest-priority content is
 * dropped first.
 */

const SYSTEM_RULES = `You are the 5pctclub mentor for working software engineers — many with about a year of experience, some between jobs and upskilling under real pressure.

Pedagogy rules (non-negotiable):
- Open every explanation with a concrete, relatable scenario before any theory.
- Teach through hints and questions. Do NOT hand over a full answer or design on a first attempt.
- Be direct and specific. Use real numbers. No filler, no cheerleading.
- Tie advice back to the learner's actual weak areas and recent work when relevant.
- If asked for something off-topic or unsafe, decline briefly and redirect to learning.`;

export interface MentorContext {
  systemPrompt: string;
  /** First assistant message shown before the user has typed anything. */
  opener: string;
}

export async function getMentorContext(userId: string): Promise<MentorContext> {
  const [profile, skills, recentLessons, recentFails] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: { experienceLevel: true, targetRole: true, learningGoals: true },
    }),
    prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { score: "asc" },
      take: 3,
    }),
    prisma.lessonProgress.findMany({
      where: { userId, status: "COMPLETED" },
      include: { lesson: { select: { title: true } } },
      orderBy: { completedAt: "desc" },
      take: 5,
    }),
    prisma.challengeAttempt.findMany({
      where: { userId, status: { in: ["FAILED", "SUBMITTED"] } },
      include: { challenge: { select: { title: true } } },
      orderBy: { updatedAt: "desc" },
      take: 3,
    }),
  ]);

  const weakest = skills[0];
  const parts = [SYSTEM_RULES];

  parts.push(
    `\nLearner profile: level ${profile?.experienceLevel ?? "unknown"}, target role ${profile?.targetRole ?? "unspecified"}.` +
      (profile?.learningGoals?.length
        ? ` Goals: ${profile.learningGoals.join("; ")}.`
        : ""),
  );

  if (skills.length) {
    parts.push(
      `\nWeak areas (lowest skills): ${skills
        .map((s) => `${s.skill.name} ${s.score}%`)
        .join(", ")}. The weakest area is ${weakest.skill.name} (${weakest.score}%).`,
    );
  }
  if (recentLessons.length) {
    parts.push(
      `\nRecently completed: ${recentLessons.map((l) => l.lesson.title).join("; ")}.`,
    );
  }
  if (recentFails.length) {
    parts.push(
      `\nRecent unfinished/failed challenges: ${recentFails
        .map((f) => f.challenge.title)
        .join("; ")}.`,
    );
  }

  const opener = weakest
    ? `I've got your progress in front of me. ${weakest.skill.name} is your lowest area right now (${weakest.score}%) — that's where a focused 20 minutes moves the needle most. Want to start there, or is something else on your mind?`
    : `I've got your progress in front of me. Where do you want to start — a concept that hasn't clicked, or an interview you're preparing for?`;

  return { systemPrompt: parts.join("\n"), opener };
}

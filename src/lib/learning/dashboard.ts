import { prisma } from "@/lib/prisma";

/**
 * Server-side composition for the Home dashboard (ARCHITECTURE §5.4 / §3.5:
 * "Home loads from one call, not eight. Server composes; client does not
 * orchestrate."). Each section degrades independently — a failing section
 * returns null/[] rather than blanking the screen.
 */

export interface PathNode {
  id: string;
  name: string;
  order: number;
  status: "done" | "current" | "locked";
}

export interface Recommendation {
  id: string;
  title: string;
  rationale: string;
  reason: "weak_area" | "next_up" | "keep_going";
  href: string;
}

export interface ContinueLearning {
  title: string;
  summary: string;
  href: string;
  stepIndex: number;
  stepTotal: number;
  pct: number;
}

export interface DashboardData {
  user: { name: string | null; streakDays: number };
  continueLearning: ContinueLearning | null;
  dailyGoal: { targetMinutes: number; completedMinutes: number; subject: string };
  path: PathNode[];
  recommendations: Recommendation[];
  skills: { name: string; score: number }[];
  dailyChallenge: {
    slug: string;
    title: string;
    difficulty: string;
    hookQuestion: string;
  } | null;
  mentorInsight: string | null;
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    console.error("[dashboard] section failed:", e);
    return fallback;
  }
}

export async function getDashboard(userId: string): Promise<DashboardData> {
  const [user, progressRows, skillRows] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, profile: { select: { streakCount: true, dailyMinutes: true } } },
    }),
    prisma.lessonProgress.findMany({
      where: { userId },
      include: {
        lesson: {
          include: { module: { include: { course: true } } },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { score: "asc" },
    }),
  ]);

  const completedLessonIds = new Set(
    progressRows.filter((p) => p.status === "COMPLETED").map((p) => p.lessonId),
  );

  // ---- continueLearning ----
  const continueLearning = await safe<ContinueLearning | null>(async () => {
    const inProgress = progressRows.find((p) => p.status === "IN_PROGRESS");
    const row =
      inProgress ??
      // fall back to the first published lesson the user hasn't completed
      (await (async () => {
        const first = await prisma.lesson.findFirst({
          where: { status: "PUBLISHED", id: { notIn: [...completedLessonIds] } },
          orderBy: [
            { module: { course: { orderIndex: "asc" } } },
            { module: { orderIndex: "asc" } },
            { orderIndex: "asc" },
          ],
          include: { module: { include: { course: true } } },
        });
        return first ? { lesson: first } : null;
      })());
    if (!row) return null;
    const l = row.lesson;
    const siblings = await prisma.lesson.findMany({
      where: { moduleId: l.moduleId, status: "PUBLISHED" },
      orderBy: { orderIndex: "asc" },
      select: { id: true },
    });
    const stepIndex = siblings.findIndex((s) => s.id === l.id);
    const doneInModule = siblings.filter((s) => completedLessonIds.has(s.id)).length;
    return {
      title: l.title,
      summary: l.summary,
      href: `/learn/${l.module.course.slug}/${l.module.slug}/${l.slug}`,
      stepIndex: stepIndex + 1,
      stepTotal: siblings.length,
      pct: siblings.length ? Math.round((doneInModule / siblings.length) * 100) : 0,
    };
  }, null);

  // ---- dailyGoal ----
  const dailyGoal = await safe(async () => {
    const target = user?.profile?.dailyMinutes ?? 30;
    const since = startOfToday();
    const todays = progressRows.filter((p) => p.updatedAt >= since);
    const completedMinutes = Math.min(
      target,
      Math.round(todays.reduce((n, p) => n + p.timeSpentSeconds, 0) / 60),
    );
    return { targetMinutes: target, completedMinutes, subject: "System Design" };
  }, { targetMinutes: 30, completedMinutes: 0, subject: "System Design" });

  // ---- path (System Design modules) ----
  const path = await safe<PathNode[]>(async () => {
    const sd = await prisma.course.findUnique({
      where: { slug: "system-design" },
      include: {
        modules: {
          orderBy: { orderIndex: "asc" },
          include: { lessons: { where: { status: "PUBLISHED" }, select: { id: true } } },
        },
      },
    });
    if (!sd) return [];
    let currentAssigned = false;
    return sd.modules.map((m, i) => {
      const total = m.lessons.length;
      const done = m.lessons.filter((l) => completedLessonIds.has(l.id)).length;
      let status: PathNode["status"];
      if (total > 0 && done === total) {
        status = "done";
      } else if (!currentAssigned) {
        status = "current";
        currentAssigned = true;
      } else {
        status = "locked";
      }
      return { id: m.id, name: m.title.replace(/^Level \d+ · /, ""), order: i, status };
    });
  }, []);

  // ---- skills ----
  const skills = skillRows.map((r) => ({ name: r.skill.name, score: r.score }));

  // ---- recommendations (rules-based — ARCHITECTURE §16 open question) ----
  const recommendations = await safe<Recommendation[]>(async () => {
    const recs: Recommendation[] = [];
    const weakest = skillRows[0];
    if (weakest) {
      const lesson = await prisma.lesson.findFirst({
        where: {
          status: "PUBLISHED",
          module: { slug: weakest.skill.slug },
          id: { notIn: [...completedLessonIds] },
        },
        orderBy: { orderIndex: "asc" },
        include: { module: { include: { course: true } } },
      });
      if (lesson) {
        recs.push({
          id: `weak-${weakest.skillId}`,
          title: lesson.title,
          rationale: `Your weakest area — ${weakest.skill.name} sits at ${weakest.score}%.`,
          reason: "weak_area",
          href: `/learn/${lesson.module.course.slug}/${lesson.module.slug}/${lesson.slug}`,
        });
      }
    }
    if (continueLearning) {
      recs.push({
        id: "next-up",
        title: continueLearning.title,
        rationale: "Pick up where you left off.",
        reason: "next_up",
        href: continueLearning.href,
      });
    }
    const nearlyDone = path.find((p) => p.status === "current");
    if (nearlyDone) {
      const lesson = await prisma.lesson.findFirst({
        where: {
          status: "PUBLISHED",
          module: { id: nearlyDone.id },
          id: { notIn: [...completedLessonIds] },
        },
        orderBy: { orderIndex: "asc" },
        include: { module: { include: { course: true } } },
      });
      if (lesson && lesson.id !== undefined) {
        recs.push({
          id: `keep-${nearlyDone.id}`,
          title: lesson.title,
          rationale: `You're partway through ${nearlyDone.name}. Keep the momentum.`,
          reason: "keep_going",
          href: `/learn/${lesson.module.course.slug}/${lesson.module.slug}/${lesson.slug}`,
        });
      }
    }
    // de-dupe by href
    const seen = new Set<string>();
    return recs.filter((r) => !seen.has(r.href) && seen.add(r.href)).slice(0, 4);
  }, []);

  // ---- dailyChallenge (stable per calendar day) ----
  const dailyChallenge = await safe(async () => {
    const all = await prisma.challenge.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { slug: "asc" },
      select: { slug: true, title: true, difficulty: true, hookQuestion: true },
    });
    if (all.length === 0) return null;
    const dayIndex = Math.floor(Date.now() / 86_400_000) % all.length;
    return all[dayIndex];
  }, null);

  // ---- mentorInsight (rules-based stand-in; precomputed nightly in prod) ----
  const mentorInsight = skillRows[0]
    ? `${skillRows[0].skill.name} is your lowest skill right now (${skillRows[0].score}%). A focused 20 minutes there moves your interview readiness more than anything else on the board.`
    : "Start with Level 1 — the fundamentals make every later topic click faster.";

  return {
    user: { name: user?.name ?? null, streakDays: user?.profile?.streakCount ?? 0 },
    continueLearning,
    dailyGoal,
    path,
    recommendations,
    skills,
    dailyChallenge,
    mentorInsight,
  };
}

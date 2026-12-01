/**
 * Seed — builds the database from the curriculum manifest in prisma/content/.
 *
 * The manifest (not this file) is the source of truth for teaching content.
 * Every lesson opens with a `hook` (docs/CONTENT_GUIDELINES.md); flagship
 * lessons carry full `content`, the rest are rendered from hook + keyIdeas.
 *
 * Idempotent: safe to run repeatedly (`npm run db:seed`).
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { systemDesign } from "./content/system-design";
import { aiEngineering } from "./content/ai-engineering";
import { challenges } from "./content/challenges";
import type { CourseSpec, LessonSpec } from "./content/types";

const prisma = new PrismaClient();

/** Render a non-flagship lesson body from its hook + hand-written key ideas. */
function renderBody(lesson: LessonSpec): string {
  if (lesson.content) return lesson.content;
  const ideas = (lesson.keyIdeas ?? []).map((i) => `- ${i}`).join("\n");
  return `> **${lesson.hook.title}** — the scenario above is the lesson. The question it forces:
>
> **${lesson.hook.question}**

## The short version

${ideas || "_Key ideas for this lesson are being written._"}

## Take it back to the scenario

Re-read the scenario with those points in hand. Every one of them is
something the situation in **${lesson.hook.title}** makes concrete — the
theory exists to explain what you just pictured, not the other way around.
When you can narrate the scenario *using* the ideas above, you have the
lesson.`;
}

const SKILLS: { slug: string; name: string; category: string }[] = [
  { slug: "system-design", name: "System Design", category: "System Design" },
  { slug: "networking", name: "Networking", category: "System Design" },
  { slug: "api-design", name: "API Design", category: "System Design" },
  { slug: "load-balancing", name: "Load Balancing", category: "System Design" },
  { slug: "caching", name: "Caching", category: "System Design" },
  { slug: "databases", name: "Databases", category: "Databases" },
  { slug: "distributed-systems", name: "Distributed Systems", category: "Distributed Systems" },
  { slug: "message-queues", name: "Message Queues", category: "Distributed Systems" },
  { slug: "observability", name: "Observability", category: "Reliability" },
  { slug: "cloud-infra", name: "Cloud & Infrastructure", category: "Infrastructure" },
  { slug: "ai-engineering", name: "AI Engineering", category: "AI Engineering" },
];

async function seedCourse(spec: CourseSpec, orderIndex: number) {
  const course = await prisma.course.upsert({
    where: { slug: spec.slug },
    update: { title: spec.title, summary: spec.summary, status: "PUBLISHED", orderIndex },
    create: {
      slug: spec.slug,
      title: spec.title,
      summary: spec.summary,
      status: "PUBLISHED",
      orderIndex,
    },
  });

  for (const [mi, mod] of spec.modules.entries()) {
    const dbModule = await prisma.module.upsert({
      where: { courseId_slug: { courseId: course.id, slug: mod.slug } },
      update: { title: mod.title, summary: mod.summary, orderIndex: mi },
      create: {
        courseId: course.id,
        slug: mod.slug,
        title: mod.title,
        summary: mod.summary,
        orderIndex: mi,
      },
    });

    for (const [li, lesson] of mod.lessons.entries()) {
      const body = renderBody(lesson);
      await prisma.lesson.upsert({
        where: { moduleId_slug: { moduleId: dbModule.id, slug: lesson.slug } },
        update: {
          title: lesson.title,
          summary: lesson.summary,
          status: lesson.status ?? "PUBLISHED",
          difficulty: lesson.difficulty,
          orderIndex: li,
          estimatedMinutes: lesson.estimatedMinutes,
          hookTitle: lesson.hook.title,
          hookScenario: lesson.hook.scenario,
          hookQuestion: lesson.hook.question,
          content: body,
          quiz: (lesson.quiz as object[] | undefined) ?? undefined,
        },
        create: {
          moduleId: dbModule.id,
          slug: lesson.slug,
          title: lesson.title,
          summary: lesson.summary,
          status: lesson.status ?? "PUBLISHED",
          difficulty: lesson.difficulty,
          orderIndex: li,
          estimatedMinutes: lesson.estimatedMinutes,
          hookTitle: lesson.hook.title,
          hookScenario: lesson.hook.scenario,
          hookQuestion: lesson.hook.question,
          content: body,
          quiz: (lesson.quiz as object[] | undefined) ?? undefined,
          relatedLessonIds: [],
        },
      });
    }
  }

  const lessonCount = spec.modules.reduce((n, m) => n + m.lessons.length, 0);
  console.log(`  ${spec.title}: ${spec.modules.length} modules, ${lessonCount} lessons`);
}

async function seedChallenges() {
  for (const c of challenges) {
    await prisma.challenge.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        category: c.category,
        difficulty: c.difficulty,
        status: "PUBLISHED",
        hookTitle: c.hook.title,
        hookScenario: c.hook.scenario,
        hookQuestion: c.hook.question,
        problemStatement: c.problemStatement,
        constraints: c.constraints ?? null,
        hints: c.hints,
        solution: c.solution,
        testCases: c.testCases ?? undefined,
      },
      create: {
        slug: c.slug,
        title: c.title,
        category: c.category,
        difficulty: c.difficulty,
        status: "PUBLISHED",
        hookTitle: c.hook.title,
        hookScenario: c.hook.scenario,
        hookQuestion: c.hook.question,
        problemStatement: c.problemStatement,
        constraints: c.constraints ?? null,
        hints: c.hints,
        solution: c.solution,
        testCases: c.testCases ?? undefined,
      },
    });
  }
  console.log(`  Challenges: ${challenges.length}`);
}

async function seedSkills() {
  for (const s of SKILLS) {
    await prisma.skill.upsert({
      where: { slug: s.slug },
      update: { name: s.name, category: s.category },
      create: s,
    });
  }
  console.log(`  Skills: ${SKILLS.length}`);
}

/** A demo learner with progress + a skill map, so the app has something to render. */
async function seedDemoUser() {
  const passwordHash = await bcrypt.hash("demodemo123", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@5pct.club" },
    update: {},
    create: {
      email: "demo@5pct.club",
      name: "Demo Learner",
      passwordHash,
      role: "LEARNER",
      profile: {
        create: {
          experienceLevel: "JUNIOR",
          currentRole: "Backend Engineer",
          targetRole: "Senior Software Engineer",
          languages: ["TypeScript", "Python", "Go"],
          interests: ["system-design", "ai-engineering", "distributed-systems"],
          learningGoals: ["Pass a senior system design interview", "Ship an AI feature to prod"],
          dailyMinutes: 30,
          streakCount: 12,
          lastActiveAt: new Date(),
        },
      },
      subscription: { create: { plan: "PRO", status: "ACTIVE" } },
    },
  });

  const scores: Record<string, number> = {
    "system-design": 64,
    networking: 71,
    "api-design": 58,
    "load-balancing": 77,
    caching: 49,
    databases: 91,
    "distributed-systems": 38,
    "message-queues": 42,
    observability: 55,
    "cloud-infra": 60,
    "ai-engineering": 46,
  };
  for (const [slug, score] of Object.entries(scores)) {
    const skill = await prisma.skill.findUnique({ where: { slug } });
    if (!skill) continue;
    await prisma.userSkill.upsert({
      where: { userId_skillId: { userId: user.id, skillId: skill.id } },
      update: { score },
      create: { userId: user.id, skillId: skill.id, score },
    });
  }

  // Mark the first module of System Design as done, and leave one in progress.
  const sd = await prisma.course.findUnique({
    where: { slug: "system-design" },
    include: { modules: { orderBy: { orderIndex: "asc" }, include: { lessons: { orderBy: { orderIndex: "asc" } } } } },
  });
  if (sd) {
    const firstModule = sd.modules[0];
    for (const [i, lesson] of firstModule.lessons.entries()) {
      const done = i < firstModule.lessons.length - 1;
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
        update: {},
        create: {
          userId: user.id,
          lessonId: lesson.id,
          status: done ? "COMPLETED" : "IN_PROGRESS",
          completedAt: done ? new Date() : null,
          timeSpentSeconds: done ? lesson.estimatedMinutes * 60 : 240,
        },
      });
    }
  }
  console.log(`  Demo user: demo@5pct.club / demodemo123`);
}

async function seedAdminUser() {
  const passwordHash = await bcrypt.hash("adminadmin123", 12);
  await prisma.user.upsert({
    where: { email: "admin@5pct.club" },
    update: { role: "ADMIN" },
    create: {
      email: "admin@5pct.club",
      name: "Platform Admin",
      passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  // A separate content editor, so the "author cannot approve their own
  // content" rule (ADMIN_SPEC §1) can actually be exercised: editor authors,
  // super admin reviews.
  const editorHash = await bcrypt.hash("editoreditor123", 12);
  const editor = await prisma.user.upsert({
    where: { email: "editor@5pct.club" },
    update: { role: "CONTENT_EDITOR" },
    create: {
      email: "editor@5pct.club",
      name: "Content Editor",
      passwordHash: editorHash,
      role: "CONTENT_EDITOR",
    },
  });

  // Attribute all seeded lessons to the editor.
  await prisma.lesson.updateMany({
    data: { authorId: editor.id, lastEditorId: editor.id },
  });

  console.log(`  Admin user:  admin@5pct.club / adminadmin123  (Super Admin)`);
  console.log(`  Editor user: editor@5pct.club / editoreditor123 (Content Editor)`);
}

async function main() {
  console.log("Seeding…");
  await seedSkills();
  await seedCourse(systemDesign, 0);
  await seedCourse(aiEngineering, 1);
  await seedChallenges();
  await seedDemoUser();
  await seedAdminUser();
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

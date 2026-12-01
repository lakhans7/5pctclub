import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PracticeList, type ProblemVM } from "@/components/app/PracticeList";

export const metadata = { title: "Practice" };

const CATEGORY_LABELS: Record<string, string> = {
  SYSTEM_DESIGN: "System Design",
  BACKEND: "Backend",
  AI_ENGINEERING: "AI Engineering",
  DEBUGGING: "Debugging",
  DSA: "DSA",
  DATABASE: "Database",
  API_DESIGN: "API Design",
};

export default async function PracticePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [challenges, attempts] = await Promise.all([
    prisma.challenge.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ difficulty: "asc" }, { title: "asc" }],
      select: { slug: true, title: true, category: true, difficulty: true },
    }),
    prisma.challengeAttempt.findMany({
      where: { userId: session.user.id, status: "PASSED" },
      select: { challengeId: true },
    }),
  ]);

  const challengeRows = await prisma.challenge.findMany({
    where: { slug: { in: challenges.map((c) => c.slug) } },
    select: { id: true, slug: true },
  });
  const idBySlug = new Map(challengeRows.map((c) => [c.slug, c.id]));
  const solved = new Set(attempts.map((a) => a.challengeId));

  const problems: ProblemVM[] = challenges.map((c) => ({
    slug: c.slug,
    title: c.title,
    category: c.category,
    categoryLabel: CATEGORY_LABELS[c.category] ?? c.category,
    difficulty: c.difficulty,
    solved: solved.has(idBySlug.get(c.slug) ?? ""),
  }));

  return (
    <main className="anim-view-enter mx-auto w-full max-w-3xl px-5 py-8">
      <h1 className="t-display-lg mb-6">Practice</h1>
      {problems.length === 0 ? (
        <p className="t-body text-text-muted">
          No problems yet — run <code>npm run db:seed</code>.
        </p>
      ) : (
        <PracticeList problems={problems} />
      )}
    </main>
  );
}

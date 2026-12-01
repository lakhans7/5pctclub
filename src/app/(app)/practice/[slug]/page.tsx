import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Tag, difficultyTone } from "@/components/ui/Tag";
import { ChallengeFlow } from "@/components/app/ChallengeFlow";

interface Props {
  params: Promise<{ slug: string }>;
}

const CATEGORY_LABELS: Record<string, string> = {
  SYSTEM_DESIGN: "System Design",
  BACKEND: "Backend",
  AI_ENGINEERING: "AI Engineering",
  DEBUGGING: "Debugging",
  DSA: "DSA",
  DATABASE: "Database",
  API_DESIGN: "API Design",
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const c = await prisma.challenge.findUnique({ where: { slug }, select: { title: true } });
  return { title: c?.title ?? "Challenge" };
}

export default async function ChallengePage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { slug } = await params;
  const challenge = await prisma.challenge.findUnique({ where: { slug } });
  if (!challenge || challenge.status !== "PUBLISHED") notFound();

  const solvedAttempt = await prisma.challengeAttempt.findFirst({
    where: { userId: session.user.id, challengeId: challenge.id, status: "PASSED" },
  });

  const hints = Array.isArray(challenge.hints) ? (challenge.hints as string[]) : [];

  return (
    <main className="anim-view-enter mx-auto w-full max-w-2xl px-5 py-10">
      <nav className="mb-6 flex items-center gap-2 text-[13px] text-text-faint">
        <Link href="/practice" className="hover:text-text-muted">
          Practice
        </Link>
        <span>/</span>
        <span>{CATEGORY_LABELS[challenge.category] ?? challenge.category}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="t-mono-label text-text-faint">
          {CATEGORY_LABELS[challenge.category] ?? challenge.category}
        </span>
        <Tag tone={difficultyTone(challenge.difficulty)}>{challenge.difficulty}</Tag>
      </div>

      <h1 className="mb-8 font-[var(--font-display)] text-[26px] font-semibold leading-tight tracking-tight">
        {challenge.title}
      </h1>

      <article className="prose-article">
        <div className="hook">
          <p className="mb-1 t-mono-label text-indigo">{challenge.hookTitle}</p>
          <div className="whitespace-pre-line">{challenge.hookScenario}</div>
          <p className="mt-3 font-semibold">{challenge.hookQuestion}</p>
        </div>
      </article>

      <ChallengeFlow
        slug={challenge.slug}
        problemStatement={challenge.problemStatement}
        constraints={challenge.constraints}
        hints={hints}
        solution={challenge.solution}
        initiallySolved={!!solvedAttempt}
      />
    </main>
  );
}

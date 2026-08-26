import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const inProgress = await prisma.lessonProgress.findMany({
    where: { userId: session.user.id, status: "IN_PROGRESS" },
    include: { lesson: { include: { module: { include: { course: true } } } } },
    orderBy: { updatedAt: "desc" },
    take: 1,
  });

  const nextLesson =
    inProgress[0]?.lesson ??
    (await prisma.lesson.findFirst({
      where: { status: "PUBLISHED" },
      include: { module: { include: { course: true } } },
      orderBy: [{ module: { orderIndex: "asc" } }, { orderIndex: "asc" }],
    }));

  return (
    <Container className="py-12">
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">
        Welcome back{session.user.name ? `, ${session.user.name}` : ""}
      </h1>
      <p className="mb-10 text-text-muted">What should you learn today?</p>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 rounded-[var(--radius-lg)] border border-border bg-surface p-6">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-accent">
            Continue learning
          </p>
          {nextLesson ? (
            <>
              <h2 className="mt-2 text-lg font-semibold">{nextLesson.title}</h2>
              <p className="mt-1 text-sm text-text-muted">{nextLesson.summary}</p>
              <Button
                href={`/learn/${nextLesson.module.course.slug}/${nextLesson.module.slug}/${nextLesson.slug}`}
                size="sm"
                className="mt-4"
              >
                Resume lesson
              </Button>
            </>
          ) : (
            <p className="mt-2 text-sm text-text-muted">
              No published lessons yet — run{" "}
              <code className="rounded bg-bg-subtle px-1.5 py-0.5">npm run db:seed</code>.
            </p>
          )}
        </div>

        <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-accent">
            Today&apos;s goal
          </p>
          <p className="mt-2 text-sm text-text-muted">
            Complete 30 minutes of System Design.
          </p>
        </div>
      </div>
    </Container>
  );
}

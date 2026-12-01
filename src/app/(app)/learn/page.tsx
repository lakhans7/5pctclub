import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TrackAccordion, type TrackVM } from "@/components/app/TrackAccordion";

export const metadata = { title: "Learn" };

export default async function LearnPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [courses, progress] = await Promise.all([
    prisma.course.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { orderIndex: "asc" },
      include: {
        modules: {
          orderBy: { orderIndex: "asc" },
          include: {
            lessons: {
              where: { status: "PUBLISHED" },
              orderBy: { orderIndex: "asc" },
            },
          },
        },
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId: session.user.id, status: "COMPLETED" },
      select: { lessonId: true },
    }),
  ]);

  const done = new Set(progress.map((p) => p.lessonId));

  return (
    <main className="anim-view-enter mx-auto w-full max-w-3xl px-5 py-8">
      <h1 className="t-display-lg mb-6">Learn</h1>

      {courses.length === 0 ? (
        <p className="t-body text-text-muted">
          No tracks published yet — run <code>npm run db:seed</code>.
        </p>
      ) : (
        <div className="space-y-10">
          {courses.map((course) => {
            const tracks: TrackVM[] = course.modules.map((m) => {
              let currentSet = false;
              const lessons = m.lessons.map((l) => {
                const completed = done.has(l.id);
                const current = !completed && !currentSet ? ((currentSet = true), true) : false;
                return {
                  slug: l.slug,
                  title: l.title,
                  estimatedMinutes: l.estimatedMinutes,
                  href: `/learn/${course.slug}/${m.slug}/${l.slug}`,
                  completed,
                  current,
                };
              });
              const doneCount = lessons.filter((l) => l.completed).length;
              return {
                id: m.id,
                title: m.title,
                summary: m.summary,
                moduleTitle: m.title,
                lessons,
                pct: lessons.length
                  ? Math.round((doneCount / lessons.length) * 100)
                  : 0,
              };
            });

            return (
              <section key={course.id}>
                <h2 className="t-display-sm">{course.title}</h2>
                <p className="t-body-sm mb-4 mt-1 text-text-muted">{course.summary}</p>
                <TrackAccordion tracks={tracks} />
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}

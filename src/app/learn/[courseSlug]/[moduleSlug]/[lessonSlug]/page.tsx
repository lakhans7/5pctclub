import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";

interface Props {
  params: Promise<{ courseSlug: string; moduleSlug: string; lessonSlug: string }>;
}

export default async function LessonPage({ params }: Props) {
  const { courseSlug, moduleSlug, lessonSlug } = await params;

  const lesson = await prisma.lesson.findFirst({
    where: {
      slug: lessonSlug,
      module: {
        slug: moduleSlug,
        course: { slug: courseSlug },
      },
    },
    include: { module: { include: { course: true } } },
  });

  if (!lesson) notFound();

  const quiz = lesson.quiz as
    | { question: string; options: string[]; correctIndex: number; explanation: string }[]
    | null;

  return (
    <Container className="py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center gap-3 text-sm text-text-muted">
          <span>{lesson.module.course.title}</span>
          <span>/</span>
          <span>{lesson.module.title}</span>
        </div>

        <div className="mb-8 flex flex-wrap items-center gap-3">
          <Badge>{lesson.difficulty}</Badge>
          <Badge>{lesson.estimatedMinutes} min</Badge>
        </div>

        <h1 className="mb-8 text-3xl font-semibold tracking-tight md:text-4xl">
          {lesson.title}
        </h1>

        <article className="prose-article">
          <div className="hook">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">
              {lesson.hookTitle}
            </p>
            <div className="whitespace-pre-line text-[0.98rem] leading-relaxed">
              {lesson.hookScenario}
            </div>
            <p className="mt-3 font-medium">{lesson.hookQuestion}</p>
          </div>

          <ReactMarkdown>{lesson.content}</ReactMarkdown>
        </article>

        {quiz && quiz.length > 0 && (
          <div className="mt-12 rounded-[var(--radius-lg)] border border-border bg-bg-subtle p-6">
            <h2 className="mb-4 text-lg font-semibold">Quick check</h2>
            {quiz.map((q, i) => (
              <div key={i} className="mb-4 last:mb-0">
                <p className="mb-3 font-medium">{q.question}</p>
                <div className="flex flex-col gap-2">
                  {q.options.map((opt, oi) => (
                    <div
                      key={oi}
                      className="rounded-[var(--radius-md)] border border-border bg-surface px-4 py-2.5 text-sm"
                    >
                      {opt}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

interface QuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function LessonActions({
  lessonId,
  initiallyComplete,
  quiz,
}: {
  lessonId: string;
  initiallyComplete: boolean;
  quiz: QuizItem[] | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [complete, setComplete] = useState(initiallyComplete);
  const [saving, setSaving] = useState(false);

  async function markComplete() {
    setSaving(true);
    setComplete(true); // optimistic
    try {
      const res = await fetch(`/api/v1/lessons/${lessonId}/complete`, { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      toast("Marked complete — nice work");
      router.refresh();
    } catch {
      setComplete(false); // revert
      toast("Couldn't save — try again");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-12 space-y-8">
      {quiz && quiz.length > 0 && <Quiz items={quiz} />}

      <div className="flex items-center gap-3 border-t border-border pt-6">
        {complete ? (
          <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-teal">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
              <circle cx="9" cy="9" r="8" fill="var(--color-teal)" />
              <path d="m5 9 2.5 2.5L13 6" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Completed
          </span>
        ) : (
          <Button onClick={markComplete} loading={saving} size="md">
            Mark as complete
          </Button>
        )}
      </div>
    </div>
  );
}

function Quiz({ items }: { items: QuizItem[] }) {
  return (
    <div className="rounded-[var(--radius-2xl)] border border-border bg-bg p-5">
      <h2 className="t-display-sm mb-4">Quick check</h2>
      <div className="space-y-6">
        {items.map((q, i) => (
          <QuizQuestion key={i} q={q} />
        ))}
      </div>
    </div>
  );
}

function QuizQuestion({ q }: { q: QuizItem }) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;

  return (
    <div>
      <p className="t-label-md mb-3">{q.question}</p>
      <div className="space-y-2">
        {q.options.map((opt, oi) => {
          const isCorrect = oi === q.correctIndex;
          const isPicked = oi === picked;
          return (
            <button
              key={oi}
              disabled={answered}
              onClick={() => setPicked(oi)}
              className={cn(
                "flex w-full items-start gap-2 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-left text-[13.5px] transition-colors",
                !answered && "border-border hover:border-border-strong",
                answered && isCorrect && "border-teal bg-teal-soft text-teal",
                answered && isPicked && !isCorrect && "border-danger bg-danger-soft text-danger",
                answered && !isCorrect && !isPicked && "border-border opacity-60",
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {answered && (
        <p className="t-body-sm mt-2.5 text-text-muted">
          {picked === q.correctIndex ? "Correct. " : "Not quite. "}
          {q.explanation}
        </p>
      )}
    </div>
  );
}

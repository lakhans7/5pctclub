"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

/**
 * Guided challenge flow (IMPLEMENTATION_SPEC §4.4). A stepped investigation:
 * scenario → problem → hints revealed one at a time → solution → mark solved.
 * Step position is kept in component state for the session.
 */
export function ChallengeFlow({
  slug,
  problemStatement,
  constraints,
  hints,
  solution,
  initiallySolved,
}: {
  slug: string;
  problemStatement: string;
  constraints: string | null;
  hints: string[];
  solution: string;
  initiallySolved: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [solved, setSolved] = useState(initiallySolved);
  const [saving, setSaving] = useState(false);

  const totalSteps = 2 + hints.length + 1; // problem, hints…, solution
  const currentStep =
    1 + (revealedHints > 0 ? revealedHints : 0) + (showSolution ? 1 : 0);

  async function markSolved() {
    setSaving(true);
    setSolved(true);
    try {
      const res = await fetch(`/api/v1/challenges/${slug}/solve`, { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      toast("Challenge solved — root cause identified");
      router.refresh();
    } catch {
      setSolved(false);
      toast("Couldn't save — try again");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-[var(--radius-2xl)] border border-border bg-surface p-5">
        <p className="t-mono-label mb-2 text-text-faint">
          Step {Math.min(currentStep, totalSteps)} of {totalSteps} · The problem
        </p>
        <div className="prose-article !max-w-none !text-[15px]">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{problemStatement}</ReactMarkdown>
        </div>
        {constraints && (
          <div className="mt-3 rounded-[var(--radius-md)] bg-amber-soft p-3 text-[13px] text-amber">
            <span className="t-mono-label">Constraints</span>
            <p className="mt-1">{constraints}</p>
          </div>
        )}
      </div>

      {/* Hints, one at a time */}
      <div className="space-y-3">
        {hints.slice(0, revealedHints).map((h, i) => (
          <div
            key={i}
            className="rounded-[var(--radius-xl)] border border-border bg-bg p-4"
          >
            <p className="t-mono-label mb-1 text-indigo">Hint {i + 1}</p>
            <p className="t-body text-text">{h}</p>
          </div>
        ))}
        {revealedHints < hints.length && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRevealedHints((n) => n + 1)}
          >
            {revealedHints === 0 ? "Stuck? Reveal a hint" : "Reveal next hint"}
          </Button>
        )}
      </div>

      {/* Solution */}
      {showSolution ? (
        <div className="rounded-[var(--radius-2xl)] border border-teal bg-teal-soft/40 p-5">
          <p className="t-mono-label mb-2 text-teal">Root cause &amp; fix</p>
          <div className="prose-article !max-w-none !text-[15px]">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{solution}</ReactMarkdown>
          </div>
        </div>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setShowSolution(true)}>
          Reveal the solution
        </Button>
      )}

      {/* Complete */}
      <div className="border-t border-border pt-6">
        {solved ? (
          <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-teal">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
              <circle cx="9" cy="9" r="8" fill="var(--color-teal)" />
              <path d="m5 9 2.5 2.5L13 6" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Solved
          </span>
        ) : (
          <Button onClick={markSolved} loading={saving} disabled={!showSolution}>
            {showSolution ? "Mark as solved" : "Reveal the solution first"}
          </Button>
        )}
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Chip } from "@/components/ui/Chip";
import { Tag, difficultyTone } from "@/components/ui/Tag";

export interface ProblemVM {
  slug: string;
  title: string;
  category: string;
  categoryLabel: string;
  difficulty: string;
  solved: boolean;
}

/**
 * Practice list (IMPLEMENTATION_SPEC §3.3). Filter chips are instant and
 * client-side over the loaded set; changing the filter never refetches or
 * resets scroll. "All" is first and default.
 */
export function PracticeList({ problems }: { problems: ProblemVM[] }) {
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of problems) map.set(p.category, p.categoryLabel);
    return ["All", ...[...map.keys()]];
  }, [problems]);
  const labelFor = (c: string) =>
    c === "All" ? "All" : problems.find((p) => p.category === c)?.categoryLabel ?? c;

  const [active, setActive] = useState("All");
  const filtered =
    active === "All" ? problems : problems.filter((p) => p.category === active);

  return (
    <>
      <div className="-mx-5 mb-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {categories.map((c) => (
          <Chip key={c} active={active === c} onClick={() => setActive(c)}>
            {labelFor(c)}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center t-body text-text-muted">
          No problems in this category yet.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/practice/${p.slug}`}
                className="block rounded-[var(--radius-xl)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="t-mono-label text-text-faint">{p.categoryLabel}</span>
                  <div className="flex items-center gap-2">
                    {p.solved && <Tag tone="done">Solved</Tag>}
                    <Tag tone={difficultyTone(p.difficulty)}>{p.difficulty}</Tag>
                  </div>
                </div>
                <p className="t-label-md">{p.title}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

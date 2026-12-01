"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/Button";
import { StatusPill, type ContentStatus } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";

interface LessonData {
  id: string;
  status: ContentStatus;
  version: number;
  title: string;
  summary: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  estimatedMinutes: number;
  hookTitle: string;
  hookScenario: string;
  hookQuestion: string;
  content: string;
  rejectionReason: string | null;
}

export function ContentEditor({
  lesson,
  canWrite,
  canPublish,
  missingFields,
}: {
  lesson: LessonData;
  canWrite: boolean;
  canPublish: boolean;
  missingFields: string[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState(lesson);
  const [version, setVersion] = useState(lesson.version);
  const [status, setStatus] = useState<ContentStatus>(lesson.status);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = useRef(false);
  const editable = canWrite && (status === "DRAFT");

  const set = <K extends keyof LessonData>(k: K, v: LessonData[K]) => {
    dirty.current = true;
    setForm((f) => ({ ...f, [k]: v }));
  };

  const save = useCallback(async () => {
    if (!dirty.current || !editable || conflict) return;
    dirty.current = false;
    const res = await fetch(`/api/v1/admin/content/${lesson.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        version,
        title: form.title,
        summary: form.summary,
        difficulty: form.difficulty,
        estimatedMinutes: form.estimatedMinutes,
        hookTitle: form.hookTitle,
        hookScenario: form.hookScenario,
        hookQuestion: form.hookQuestion,
        content: form.content,
      }),
    });
    if (res.status === 409) {
      setConflict(true);
      toast("Another editor saved a newer version");
      return;
    }
    if (!res.ok) {
      dirty.current = true;
      toast("Couldn't save");
      return;
    }
    const data = await res.json();
    setVersion(data.lesson.version);
    setSavedAt(Date.now());
  }, [editable, conflict, form, lesson.id, version, toast]);

  // Autosave every 10s (ADMIN_SPEC §4.2).
  useEffect(() => {
    const t = setInterval(save, 10_000);
    return () => clearInterval(t);
  }, [save]);

  const [ago, setAgo] = useState("");
  useEffect(() => {
    const t = setInterval(() => {
      if (savedAt) setAgo(`Saved ${Math.round((Date.now() - savedAt) / 1000)}s ago`);
    }, 1000);
    return () => clearInterval(t);
  }, [savedAt]);

  async function workflow(action: string, reason?: string) {
    setBusy(true);
    try {
      await save();
      const res = await fetch(`/api/v1/admin/content/${lesson.id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail =
          data?.error?.code === "MISSING_FIELDS"
            ? ` (${(data.error.details as string[]).join(", ")})`
            : "";
        toast(`${data?.error?.message ?? "Failed"}${detail}`);
        return;
      }
      setStatus(data.lesson.status);
      setVersion(data.lesson.version);
      toast(`Lesson ${data.lesson.status.toLowerCase()}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function field(label: string, node: React.ReactNode) {
    return (
      <label className="block">
        <span className="t-mono-label text-text-faint">{label}</span>
        <div className="mt-1">{node}</div>
      </label>
    );
  }

  const inputCls =
    "w-full rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-[13.5px] outline-none focus:border-indigo disabled:opacity-60";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(320px,420px)]">
      {/* ---- editor ---- */}
      <div className="min-w-0 space-y-4">
        <div className="flex items-center gap-3">
          <StatusPill status={status} />
          <span className="t-body-sm text-text-faint">v{version}</span>
          {savedAt && <span className="t-body-sm text-teal">{ago}</span>}
          {!editable && (
            <span className="t-body-sm text-text-faint">
              Read-only while {status.toLowerCase()}
            </span>
          )}
        </div>

        {conflict && (
          <div className="rounded-[var(--radius-md)] bg-danger-soft p-3 text-[13px] text-danger">
            Another admin saved a newer version. Reload the page to edit on top of
            their changes.
          </div>
        )}
        {status === "DRAFT" && form.rejectionReason && (
          <div className="rounded-[var(--radius-md)] bg-amber-soft p-3 text-[13px] text-amber">
            <span className="t-mono-label">Returned by reviewer</span>
            <p className="mt-1">{form.rejectionReason}</p>
          </div>
        )}
        {status === "DRAFT" && missingFields.length > 0 && (
          <div className="rounded-[var(--radius-md)] bg-border-soft p-3 text-[13px] text-text-muted">
            Missing before it can be submitted: {missingFields.join(", ")}
          </div>
        )}

        {field("Title", (
          <input className={inputCls} disabled={!editable} value={form.title}
            onChange={(e) => set("title", e.target.value)} onBlur={save} />
        ))}
        {field("Summary", (
          <input className={inputCls} disabled={!editable} value={form.summary}
            onChange={(e) => set("summary", e.target.value)} onBlur={save} />
        ))}
        <div className="grid grid-cols-2 gap-3">
          {field("Difficulty", (
            <select className={inputCls} disabled={!editable} value={form.difficulty}
              onChange={(e) => set("difficulty", e.target.value as LessonData["difficulty"])} onBlur={save}>
              <option value="BEGINNER">BEGINNER</option>
              <option value="INTERMEDIATE">INTERMEDIATE</option>
              <option value="ADVANCED">ADVANCED</option>
            </select>
          ))}
          {field("Estimated minutes", (
            <input type="number" className={inputCls} disabled={!editable} value={form.estimatedMinutes}
              onChange={(e) => set("estimatedMinutes", Number(e.target.value))} onBlur={save} />
          ))}
        </div>
        {field("Hook title", (
          <input className={inputCls} disabled={!editable} value={form.hookTitle}
            onChange={(e) => set("hookTitle", e.target.value)} onBlur={save} />
        ))}
        {field("Hook scenario", (
          <textarea className={inputCls} rows={5} disabled={!editable} value={form.hookScenario}
            onChange={(e) => set("hookScenario", e.target.value)} onBlur={save} />
        ))}
        {field("Hook question", (
          <input className={inputCls} disabled={!editable} value={form.hookQuestion}
            onChange={(e) => set("hookQuestion", e.target.value)} onBlur={save} />
        ))}
        {field("Body (MDX)", (
          <textarea className={inputCls + " font-mono text-[12px]"} rows={16} disabled={!editable}
            value={form.content} onChange={(e) => set("content", e.target.value)} onBlur={save} />
        ))}

        {/* ---- workflow ---- */}
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {status === "DRAFT" && canWrite && (
            <Button size="sm" loading={busy} onClick={() => workflow("submit")}>
              Submit for review
            </Button>
          )}
          {status === "REVIEW" && canPublish && (
            <>
              <Button size="sm" loading={busy} onClick={() => workflow("approve")}>
                Approve &amp; publish
              </Button>
              <Button size="sm" variant="outline" loading={busy}
                onClick={() => {
                  const r = prompt("Reason for returning to the author:");
                  if (r?.trim()) workflow("reject", r);
                }}>
                Reject
              </Button>
            </>
          )}
          {status === "PUBLISHED" && canPublish && (
            <>
              <Button size="sm" variant="outline" loading={busy}
                onClick={() => {
                  if (confirm("Archive this lesson? Learners stop seeing it immediately (progress is kept).")) {
                    workflow("archive");
                  }
                }}>
                Archive
              </Button>
              <Button size="sm" variant="outline" loading={busy}
                onClick={() => {
                  const r = prompt("Unpublish reason (Super Admin only):");
                  if (r?.trim()) workflow("unpublish", r);
                }}>
                Unpublish
              </Button>
            </>
          )}
          {status === "REVIEW" && !canPublish && (
            <p className="t-body-sm text-text-faint">Waiting on a reviewer with publish rights.</p>
          )}
        </div>
      </div>

      {/* ---- live learner preview ---- */}
      <div className="lg:sticky lg:top-6 lg:self-start">
        <p className="t-mono-label mb-2 text-text-faint">Learner preview</p>
        <div className="max-h-[80vh] overflow-y-auto rounded-[var(--radius-xl)] border border-border bg-surface p-5">
          <h1 className="mb-4 font-[var(--font-display)] text-[22px] font-semibold leading-tight">
            {form.title || "Untitled"}
          </h1>
          <article className="prose-article !text-[15px]">
            <div className="hook">
              <p className="mb-1 t-mono-label text-indigo">{form.hookTitle}</p>
              <div className="whitespace-pre-line">{form.hookScenario}</div>
              <p className="mt-3 font-semibold">{form.hookQuestion}</p>
            </div>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{form.content}</ReactMarkdown>
          </article>
        </div>
      </div>
    </div>
  );
}

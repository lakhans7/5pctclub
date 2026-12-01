"use client";

/**
 * Design-system preview (IMPLEMENTATION_SPEC §2 "preview/storybook entry in
 * light and dark"). Internal reference surface — every primitive, both themes
 * via the toggle. Not linked from the product nav.
 */
import { useTheme } from "@/components/providers/ThemeProvider";
import { Card } from "@/components/ui/Card";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { Chip } from "@/components/ui/Chip";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-b border-border py-5 sm:grid-cols-[160px_1fr]">
      <div className="t-mono-label text-text-faint">{label}</div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export default function DesignPage() {
  const { choice, resolved, setChoice } = useTheme();
  const { toast } = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeChip, setActiveChip] = useState("All");

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="t-display-lg">substrate — design system</h1>
          <p className="t-body-sm mt-1 text-text-muted">
            Resolved theme: {resolved} (choice: {choice})
          </p>
        </div>
        <div className="flex gap-2">
          {(["light", "dark", "system"] as const).map((c) => (
            <Chip key={c} active={choice === c} onClick={() => setChoice(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </header>

      <Row label="Type scale">
        <div className="space-y-1">
          <p className="t-display-lg">Display large</p>
          <p className="t-display-md">Display medium</p>
          <p className="t-display-sm">Display small</p>
          <p className="t-body-lg">Body large — the primary reading size.</p>
          <p className="t-body">Body — card descriptions.</p>
          <p className="t-mono-label text-text-faint">Mono label</p>
          <p className="t-mono-data text-text-muted">98% · 15 min</p>
        </div>
      </Row>

      <Row label="Buttons">
        <Button size="sm">Primary</Button>
        <Button size="sm" variant="outline">Outline</Button>
        <Button size="sm" variant="ghost">Ghost</Button>
        <Button size="sm" loading>Loading</Button>
        <Button size="sm" disabled>Disabled</Button>
      </Row>

      <Row label="Tags">
        <Tag tone="easy">Easy</Tag>
        <Tag tone="medium">Medium</Tag>
        <Tag tone="hard">Hard</Tag>
        <Tag tone="info">Next up</Tag>
        <Tag tone="done">Done</Tag>
      </Row>

      <Row label="StatusPill">
        <StatusPill status="DRAFT" />
        <StatusPill status="REVIEW" />
        <StatusPill status="PUBLISHED" />
        <StatusPill status="ARCHIVED" />
      </Row>

      <Row label="Chips">
        {["All", "System Design", "Debugging", "Backend"].map((c) => (
          <Chip key={c} active={activeChip === c} onClick={() => setActiveChip(c)}>
            {c}
          </Chip>
        ))}
      </Row>

      <Row label="ProgressBar">
        <div className="w-full max-w-sm space-y-3">
          <ProgressBar value={91} skillName="Databases" showValue />
          <ProgressBar value={63} skillName="Networking" showValue />
          <ProgressBar value={32} skillName="Distributed Systems" showValue />
          <ProgressBar value={72} skillName="AI Engineering" showValue />
        </div>
      </Row>

      <Row label="ProgressRing">
        <ProgressRing current={18} target={30} />
      </Row>

      <Row label="Avatar">
        <Avatar name="Ravi Kumar" size={38} />
        <Avatar name="Ada Lovelace" size={56} />
      </Row>

      <Row label="Card">
        <Card className="max-w-sm">
          <SectionLabel action={{ label: "See all", href: "#" }}>
            Continue learning
          </SectionLabel>
          <p className="t-display-md">Consistent Hashing</p>
          <p className="t-body mt-1 text-text-muted">
            You paused halfway through the rebalancing section.
          </p>
        </Card>
      </Row>

      <Row label="Skeleton">
        <div className="w-full max-w-sm space-y-3">
          <Skeleton className="h-24 w-full" />
          <SkeletonText lines={3} />
        </div>
      </Row>

      <Row label="Toast / Sheet">
        <Button size="sm" variant="outline" onClick={() => toast("Marked complete — nice work")}>
          Fire toast
        </Button>
        <Button size="sm" variant="outline" onClick={() => setSheetOpen(true)}>
          Open sheet
        </Button>
      </Row>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Lesson detail">
        <p className="t-body text-text-muted">
          A sheet traps focus, locks page scroll, closes on backdrop tap or
          Escape, and returns focus to the opener.
        </p>
      </Sheet>
    </main>
  );
}

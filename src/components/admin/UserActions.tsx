"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useAdminPermissions } from "@/components/admin/AdminChrome";

export function UserActions({
  userId,
  maskedEmail,
  status,
}: {
  userId: string;
  maskedEmail: string;
  status: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const perms = useAdminPermissions();
  const [revealed, setRevealed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reveal() {
    const reason = prompt("Reason for revealing this user's email (audited):");
    if (!reason?.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/admin/users/${userId}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) return toast(data?.error?.message ?? "Failed");
      setRevealed(data.email);
      toast("Revealed — recorded in the audit log");
    } finally {
      setBusy(false);
    }
  }

  async function suspend(reinstate: boolean) {
    const reason = prompt(
      reinstate ? "Reason for reinstating:" : "Reason for suspending:",
    );
    if (!reason?.trim()) return;
    if (!reinstate && !confirm(`Suspend this account? Active sessions will be revoked.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/admin/users/${userId}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, reinstate }),
      });
      const data = await res.json();
      if (!res.ok) return toast(data?.error?.message ?? "Failed");
      toast(reinstate ? "Reinstated" : "Suspended");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-[13px] text-text-muted">
          Email: <span className="font-mono">{revealed ?? maskedEmail}</span>
        </span>
        {perms.includes("users.pii") && !revealed && (
          <Button size="sm" variant="outline" loading={busy} onClick={reveal}>
            Reveal
          </Button>
        )}
      </div>

      {perms.includes("users.suspend") && (
        <div>
          {status === "SUSPENDED" ? (
            <Button size="sm" variant="outline" loading={busy} onClick={() => suspend(true)}>
              Reinstate account
            </Button>
          ) : (
            <Button size="sm" variant="outline" loading={busy} onClick={() => suspend(false)}>
              Suspend account
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

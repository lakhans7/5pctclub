import { prisma } from "@/lib/prisma";
import { normalizeRole } from "./permissions";
import { requestMeta } from "./guard";
import type { Prisma, User } from "@prisma/client";

/**
 * Transactional audit (ADMIN_SPEC §7). The audit row is written in the SAME
 * transaction as the mutation — if the audit write fails, the mutation rolls
 * back. An unaudited change is worse than a failed change.
 *
 * Usage:
 *   await withAudit(actor, { action, targetType, targetId, reason }, async (tx) => {
 *     const before = await tx.lesson.findUnique(...)
 *     const after  = await tx.lesson.update(...)
 *     return { before, after, result: after }
 *   })
 */
export interface AuditSpec {
  action: string; // 'content.publish', 'user.suspend', …
  targetType: string;
  targetId?: string | null;
  reason?: string | null;
}

type TxResult<T> = { result: T; before?: unknown; after?: unknown };

/** Redact obviously-sensitive fields from diff payloads (ADMIN_SPEC §7). */
function redact(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  const clone: Record<string, unknown> = { ...(value as Record<string, unknown>) };
  for (const k of ["passwordHash", "email", "suspendedReason", "id_token", "access_token", "refresh_token"]) {
    if (k in clone) clone[k] = "[redacted]";
  }
  return clone;
}

export async function withAudit<T>(
  actor: Pick<User, "id" | "role">,
  spec: AuditSpec,
  fn: (tx: Prisma.TransactionClient) => Promise<TxResult<T>>,
): Promise<T> {
  const meta = await requestMeta();
  return prisma.$transaction(async (tx) => {
    const { result, before, after } = await fn(tx);
    await tx.auditEvent.create({
      data: {
        actorId: actor.id,
        actorRole: normalizeRole(actor.role),
        action: spec.action,
        targetType: spec.targetType,
        targetId: spec.targetId ?? null,
        before: before === undefined ? undefined : (redact(before) as Prisma.InputJsonValue),
        after: after === undefined ? undefined : (redact(after) as Prisma.InputJsonValue),
        reason: spec.reason ?? null,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        environment: meta.environment,
      },
    });
    return result;
  });
}

/** Audit a read that must be recorded (PII reveal, data export). */
export async function auditRead(
  actor: Pick<User, "id" | "role">,
  spec: AuditSpec,
): Promise<void> {
  const meta = await requestMeta();
  await prisma.auditEvent.create({
    data: {
      actorId: actor.id,
      actorRole: normalizeRole(actor.role),
      action: spec.action,
      targetType: spec.targetType,
      targetId: spec.targetId ?? null,
      reason: spec.reason ?? null,
      ip: meta.ip,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      environment: meta.environment,
    },
  });
}

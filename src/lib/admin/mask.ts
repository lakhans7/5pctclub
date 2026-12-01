/** Least-PII display (ADMIN_SPEC §0.5, §4.3): `a•••@gmail.com`. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "•••";
  const head = local.slice(0, 1);
  return `${head}•••@${domain}`;
}

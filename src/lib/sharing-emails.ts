export function isWorkspaceEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const domain = email.split("@")[1]?.toLowerCase();
  return Boolean(domain && domain !== "gmail.com" && domain !== "googlemail.com");
}

export function mergeSharingEmails(existing: string[], input: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const address of [...existing, ...input.split(",")]) {
    const trimmed = address.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      result.push(trimmed);
      seen.add(key);
    }
  }
  return result;
}
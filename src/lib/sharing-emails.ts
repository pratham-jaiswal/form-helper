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
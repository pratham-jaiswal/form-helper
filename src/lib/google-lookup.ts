import { z } from "zod";

export class GoogleLookupError extends Error {
  status: number;

  constructor(status: number) {
    super("Lookup unavailable");
    this.status = status;
  }
}

async function googleLookup(url: URL, accessToken: string, fetcher: typeof fetch): Promise<unknown> {
  const response = await fetcher(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new GoogleLookupError(response.status);
  return response.json();
}

export async function lookupContacts(accessToken: string, query: string, fetcher: typeof fetch = fetch) {
  const url = new URL("https://people.googleapis.com/v1/people:searchContacts");
  url.searchParams.set("query", query);
  url.searchParams.set("readMask", "names,emailAddresses");
  url.searchParams.set("pageSize", "30");
  const data = z.object({ results: z.array(z.object({ person: z.object({
    names: z.array(z.object({ displayName: z.string().optional() })).optional(),
    emailAddresses: z.array(z.object({ value: z.string().optional() })).optional(),
  }).optional() })).max(30).optional() }).parse(await googleLookup(url, accessToken, fetcher));
  const seen = new Set<string>();
  return (data.results ?? []).flatMap(({ person }) => (person?.emailAddresses ?? []).flatMap(({ value }) => {
    const email = value?.trim() ?? "";
    if (!z.string().email().safeParse(email).success || seen.has(email.toLowerCase())) return [];
    seen.add(email.toLowerCase());
    return [{ name: (person?.names?.[0]?.displayName ?? "").slice(0, 200), email }];
  })).slice(0, 30);
}

export async function lookupGroups(accessToken: string, accountEmail: string, pageToken?: string, fetcher: typeof fetch = fetch) {
  const url = new URL("https://admin.googleapis.com/admin/directory/v1/groups");
  url.searchParams.set("userKey", accountEmail);
  url.searchParams.set("maxResults", "100");
  url.searchParams.set("fields", "groups(name,email),nextPageToken");
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  const data = z.object({
    groups: z.array(z.object({ name: z.string().optional(), email: z.string().email() })).max(100).optional(),
    nextPageToken: z.string().max(2048).optional(),
  }).parse(await googleLookup(url, accessToken, fetcher));
  return { groups: (data.groups ?? []).map(({ name, email }) => ({ name: (name ?? "").slice(0, 200), email })), nextPageToken: data.nextPageToken ?? null };
}
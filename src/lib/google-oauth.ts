import { CodeChallengeMethod, OAuth2Client } from "google-auth-library";
import { timingSafeEqual } from "node:crypto";
import type { getGoogleConfig } from "./google-config.ts";

export const googleScopes = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/forms.body",
  "https://www.googleapis.com/auth/forms.responses.readonly",
];

export const lookupScopes = {
  contacts: "https://www.googleapis.com/auth/contacts.readonly",
  groups: "https://www.googleapis.com/auth/admin.directory.group.readonly",
} as const;

export type LookupAccess = keyof typeof lookupScopes;
type GoogleConfig = ReturnType<typeof getGoogleConfig>;
export type PendingOAuth = { state: string; owner: string; verifier: string; expires: number };

export function validOAuthState(pending: PendingOAuth | undefined, state: string | null, owner: string): boolean {
  if (!pending || !state || pending.owner !== owner || pending.expires <= Date.now()) return false;
  const expected = Buffer.from(pending.state);
  const actual = Buffer.from(state);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createGoogleClient(config: GoogleConfig) {
  return new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri);
}

export function getAuthorizationUrl(config: GoogleConfig, state: string, challenge: string, lookupAccess?: LookupAccess) {
  const scopes = lookupAccess
    ? [...googleScopes, lookupScopes[lookupAccess]]
    : [...googleScopes, lookupScopes.contacts, lookupScopes.groups];
  return createGoogleClient(config).generateAuthUrl({
    access_type: "offline",
    prompt: "select_account",
    scope: scopes,
    include_granted_scopes: true,
    state,
    code_challenge: challenge,
    code_challenge_method: CodeChallengeMethod.S256,
  });
}
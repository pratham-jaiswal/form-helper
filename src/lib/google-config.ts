type GoogleConfigInput = {
  clientId?: string;
  clientSecret?: string;
  origin?: string;
  production: boolean;
};

export function getGoogleConfig(input: GoogleConfigInput) {
  if (!input.clientId || !input.clientSecret) throw new Error("Google sign-in is not configured");
  const origin = new URL(input.origin ?? (input.production ? "" : "http://localhost:3000"));
  if (origin.origin !== input.origin && input.origin !== undefined) throw new Error("Invalid site origin");
  if (input.production && origin.protocol !== "https:") throw new Error("HTTPS required");
  if (!input.production && origin.protocol !== "https:" && origin.hostname !== "localhost" && origin.hostname !== "127.0.0.1") {
    throw new Error("Local origin required");
  }
  return {
    clientId: input.clientId,
    clientSecret: input.clientSecret,
    origin: origin.origin,
    redirectUri: `${origin.origin}/api/auth/google/callback`,
  };
}
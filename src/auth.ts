import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
export const authConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | null = null;

export function getAuthClient(): SupabaseClient | null {
  if (!authConfigured) return null;
  client ??= createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  });
  return client;
}

export async function getCurrentSession(): Promise<Session | null> {
  const authClient = getAuthClient();
  if (!authClient) return null;
  const { data, error } = await authClient.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function getAuthorizationHeaders(): Promise<Record<string, string>> {
  const session = await getCurrentSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export function onAuthStateChange(callback: (session: Session | null) => void): () => void {
  const authClient = getAuthClient();
  if (!authClient) return () => {};
  const { data } = authClient.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export class QuotaExceededError extends Error {
  constructor(message: string, readonly requiresSignup: boolean) {
    super(message);
    this.name = "QuotaExceededError";
  }
}

export async function createQuotaExceededError(): Promise<QuotaExceededError> {
  const isSignedIn = Boolean(await getCurrentSession());
  return new QuotaExceededError(
    isSignedIn
      ? "You've reached today's limit. Please try again tomorrow."
      : "Daily limit reached. Sign up for a free account to continue.",
    !isSignedIn
  );
}

export class QuotaServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuotaServiceError";
  }
}

export async function authorizeCreation(): Promise<void> {
  const headers = await getAuthorizationHeaders();
  const response = await fetch("/quota", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "create" }),
    cache: "no-store",
  });

  if (response.status === 429) {
    throw await createQuotaExceededError();
  }
  if (!response.ok) {
    throw new QuotaServiceError(
      response.status >= 500
        ? "Usage could not be verified right now. Please try again."
        : "Please sign in again before creating a favicon kit."
    );
  }
}

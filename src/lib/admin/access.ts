import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getAdminConfig } from "./config";

export async function createAdminClient() {
  const config = getAdminConfig();
  if (!config) notFound();

  const store = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: config.cookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values) store.set(name, value, options);
        } catch {
          // Server Components are read-only. The admin Proxy refreshes these cookies first.
        }
      },
    },
  });
}

type AdminClient = Awaited<ReturnType<typeof createAdminClient>>;

export async function isOwner(client: AdminClient, userId: string) {
  const { data, error } = await client
    .from("soulmarks_owners")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  return !error && data?.user_id === userId;
}

export async function getOwnerAccess() {
  const client = await createAdminClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user || !(await isOwner(client, user.id))) return null;

  const { data: assurance, error: assuranceError } =
    await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assuranceError) return null;

  const hasAuthenticator = user.factors?.some(factor =>
    factor.factor_type === "totp" && factor.status === "verified",
  );
  return { client, user, verified: assurance.currentLevel === "aal2" && hasAuthenticator === true };
}

export async function requireOwner() {
  const access = await getOwnerAccess();
  if (!access) redirect("/admin/login/");
  return access;
}

export async function requireVerifiedOwner() {
  const access = await requireOwner();
  if (!access.verified) redirect("/admin/mfa/");
  return access;
}

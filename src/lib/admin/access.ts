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
  if (error || !user) return null;

  const { data: membership, error: membershipError } = await client.from("soulmarks_owners")
    .select("account_role, mfa_required").eq("user_id", user.id).maybeSingle();
  if (membershipError || !membership) return null;

  const { data, error: claimsError } = await client.auth.getClaims();
  if (claimsError || !data?.claims) return null;

  const { aal, amr } = data.claims;
  const hasAuthenticator = user.factors?.some(factor =>
    factor.factor_type === "totp" && factor.status === "verified",
  );
  const totpMethods = (amr ?? []).filter(method => typeof method !== "string").filter(method => method.method === "totp");
  const totpVerified = aal === "aal2" && hasAuthenticator === true && totpMethods.length > 0;
  const now = Date.now() / 1000;
  const recentTotp = totpVerified && totpMethods.some(method => method.timestamp >= now - 15 * 60 && method.timestamp <= now + 30);
  return {
    client, user, mfaRequired: membership.mfa_required === true, role: membership.account_role,
    hasAuthenticator: hasAuthenticator === true,
    verified: membership.mfa_required === false || totpVerified,
    canManage: membership.account_role === "owner" && recentTotp,
  };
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

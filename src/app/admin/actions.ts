"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient, isOwner, requireOwner, requireVerifiedOwner } from "@/lib/admin/access";
import { adminSessionCookie } from "@/lib/admin/config";

const signInError = "Sign-in failed. Check your details and try again.";
const codeError = "The verification code could not be accepted. Try a fresh code.";

export async function signIn(_previous: string, form: FormData): Promise<string> {
  const email = form.get("email");
  const password = form.get("password");

  if (typeof email !== "string" || !email.trim() || email.length > 254 ||
    typeof password !== "string" || !password || password.length > 1024) {
    return signInError;
  }

  const client = await createAdminClient();
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error || !data.user) return signInError;

  if (!(await isOwner(client, data.user.id))) {
    await endSession(client);
    return signInError;
  }

  redirect("/admin/");
}

export type EnrollmentState = { error: string; factorId?: string; qr?: string; secret?: string };

export async function enroll(_previous: EnrollmentState, form: FormData): Promise<EnrollmentState> {
  const security = form.get("purpose") === "security";
  const { client, verified, role } = await requireOwner();
  if (verified && !(security && role === "owner")) redirect("/admin/");

  const { data: factors, error: factorsError } = await client.auth.mfa.listFactors();
  const errorMessage = "Authenticator setup could not start. Try again.";
  if (factorsError || factors.totp.length) return { error: errorMessage };

  for (const factor of factors.all) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      const { error } = await client.auth.mfa.unenroll({ factorId: factor.id });
      if (error) return { error: errorMessage };
    }
  }

  const { data, error } = await client.auth.mfa.enroll({ factorType: "totp", issuer: "Soulmarks Tattoos" });
  if (error) return { error: errorMessage };
  return { error: "", factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function verifyCode(_previous: string, form: FormData): Promise<string> {
  const factorId = form.get("factorId");
  const code = form.get("code");
  const security = form.get("purpose") === "security";

  if (typeof factorId !== "string" || !/^[0-9a-f-]{36}$/i.test(factorId) ||
    typeof code !== "string" || !/^\d{6}$/.test(code.trim())) {
    return codeError;
  }

  const { client, verified, role } = await requireOwner();
  if (verified && !(security && role === "owner")) redirect("/admin/");

  const { data: factors, error: factorsError } = await client.auth.mfa.listFactors();
  if (factorsError) return codeError;

  const factor = factors.all.find(item => item.id === factorId && item.factor_type === "totp");
  if (!factor) return codeError;

  const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
  if (error) return codeError;
  redirect(security && role === "owner" ? "/admin/security/" : "/admin/");
}

async function endSession(client: Awaited<ReturnType<typeof createAdminClient>>) {
  try {
    await client.auth.signOut({ scope: "local" });
  } finally {
    const store = await cookies();
    for (const { name } of store.getAll()) {
      if (name === adminSessionCookie || name.startsWith(adminSessionCookie + ".")) store.delete(name);
    }
  }
}

export async function signOut() {
  await endSession(await createAdminClient());
  redirect("/admin/login/");
}


export async function signOutOtherSessions() {
  const { client } = await requireVerifiedOwner();
  const { error } = await client.auth.signOut({ scope: "others" });
  return error ? { error: "Could not revoke other sessions. Try again." } : {};
}

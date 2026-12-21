"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient, getOwnerAccess } from "@/lib/admin/access";
import { getRecoveryClient, recoveryCookie } from "@/lib/admin/recovery";
import { siteInfo } from "@/lib/seo";

export type SecurityResult = { error?: string; message?: string; code?: string };

function readEmail(form: FormData) {
  const value = form.get("email");
  if (typeof value !== "string") return "";
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

const actions = {
  invite: "Invite created. Share the code privately with this recipient. It expires in 48 hours.",
  revoke_invite: "Invitation revoked.",
  set_access: "Account access updated.",
  set_mfa: "Two-step sign-in setting updated.",
};

export async function manageAdmin(_previous: SecurityResult, form: FormData): Promise<SecurityResult> {
  const access = await getOwnerAccess();
  if (!access?.canManage) return { error: "Verify your authenticator again in Security." };

  const command = form.get("command");
  const setting = form.get("enabled");
  const email = readEmail(form);
  if (typeof command !== "string" || !Object.hasOwn(actions, command) || !email) {
    return { error: "Choose a valid action and provide an email address." };
  }
  if (setting !== null && setting !== "true" && setting !== "false") return { error: "Choose a valid setting." };

  const { data, error } = await access.client.rpc("soulmarks_admin_security", {
    command, target: email, enabled: setting === null ? null : setting === "true",
  });
  if (error?.code === "23505") return { error: "An admin account already uses this email." };
  if (error) return { error: "The security setting could not be saved. Refresh and try again." };

  revalidatePath("/admin/security/");
  return { message: actions[command as keyof typeof actions], code: typeof data?.code === "string" ? data.code : undefined };
}

const inviteError = "This invitation could not be accepted. Check the email and code, or ask the owner for a new invitation.";

export async function acceptAdminInvite(_previous: SecurityResult, form: FormData): Promise<SecurityResult> {
  const code = form.get("code");
  if (typeof code !== "string" || !/^[0-9a-f]{64}$/.test(code.trim())) return { error: inviteError };

  const inviteCode = code.trim();
  const client = await createAdminClient();
  const { data: { user } } = await client.auth.getUser();

  if (!user) {
    const email = readEmail(form);
    const password = form.get("password");
    if (!email || typeof password !== "string" || !password || password.length > 1024) return { error: inviteError };

    const { data: valid } = await client.rpc("soulmarks_check_admin_invite", {
      invite_email: email, invite_code: inviteCode,
    });
    if (!valid) return { error: inviteError };

    const { error: signInError } = await client.auth.signInWithPassword({ email, password });
    if (signInError) {
      if (signInError.code === "email_not_confirmed") {
        return { message: "Confirm your email using the link in your inbox, then return with your invitation code." };
      }
      if (signInError.code !== "invalid_credentials") return { error: inviteError };
      if (password.length < 12) return { error: "New passwords must have at least 12 characters." };
      const { data, error } = await client.auth.signUp({
        email, password, options: { emailRedirectTo: siteInfo.origin + "/admin/auth/callback/?purpose=invite" },
      });
      if (error) return { error: "The account could not be created. Sign in with the existing password or request a reset." };
      if (!data.session) {
        return { message: "Check your email for a confirmation link, then return with your invitation code. If you already have an account, use its current password or request a reset." };
      }
    }
  }

  const { data: accepted } = await client.rpc("soulmarks_claim_admin_invite", { invite_code: inviteCode });
  if (!accepted) return { error: inviteError };
  redirect("/admin/");
}

export async function requestAdminPasswordReset(_previous: SecurityResult, form: FormData): Promise<SecurityResult> {
  const email = readEmail(form);
  if (!email) return { error: "Enter a valid email address." };

  const client = await createAdminClient();
  await client.auth.resetPasswordForEmail(email, {
    redirectTo: siteInfo.origin + "/admin/auth/callback/?purpose=recovery",
  });
  return { message: "If the address can receive a reset email, open its link in this same browser." };
}

export async function updateAdminPassword(_previous: SecurityResult, form: FormData): Promise<SecurityResult> {
  const client = await getRecoveryClient();
  if (!client) return { error: "This recovery session has expired. Request another reset link." };

  const password = form.get("password");
  if (typeof password !== "string" || password.length < 12 || password.length > 1024) {
    return { error: "Choose a password with at least 12 characters." };
  }
  if (password !== form.get("confirmation")) return { error: "The passwords do not match." };

  const { error } = await client.auth.updateUser({ password });
  if (error) return { error: "The password could not be changed. Try a different password or request a new link." };

  const { error: signOutError } = await client.auth.signOut({ scope: "global" });
  (await cookies()).set(recoveryCookie, "", { path: "/admin/", maxAge: 0 });
  if (signOutError) {
    await client.auth.signOut({ scope: "local" });
    return { message: "Password updated. Global sign-out could not be confirmed. Sign in with your new password and use Security to revoke other sessions." };
  }
  redirect("/admin/login/?password=updated");
}

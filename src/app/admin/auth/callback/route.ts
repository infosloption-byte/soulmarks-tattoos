import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminClient, isOwner } from "@/lib/admin/access";
import { getAdminConfig } from "@/lib/admin/config";
import { recoveryCookie } from "@/lib/admin/recovery";
import { siteInfo } from "@/lib/seo";

export async function GET(request: Request) {
  const config = getAdminConfig();
  if (!config) return new Response(null, { status: 404 });

  const { searchParams } = new URL(request.url);
  const invite = searchParams.get("purpose") === "invite";
  const code = searchParams.get("code");
  const failure = invite ? "/admin/accept/?invalid=1" : "/admin/reset-password/?invalid=1";
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, siteInfo.origin), {
    status: 303, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
  if (!code || code.length > 128) return redirectTo(failure);

  const client = await createAdminClient();
  const flowId = searchParams.get("sb_flow_id") ?? undefined;
  const { data, error } = await client.auth.exchangeCodeForSession(code, { flowId });
  if (error || !data.session || !data.user) return redirectTo(failure);
  const recovery = "redirectType" in data && data.redirectType === "recovery";
  if (invite && !recovery) return redirectTo("/admin/accept/");
  if (!recovery || !(await isOwner(client, data.user.id))) {
    await client.auth.signOut({ scope: "local" });
    return redirectTo(failure);
  }

  const { data: claims } = await client.auth.getClaims(data.session.access_token);
  if (!claims?.claims.session_id) return redirectTo(failure);
  (await cookies()).set(recoveryCookie, claims.claims.session_id, {
    httpOnly: true, sameSite: "lax", secure: config.cookieOptions.secure, path: "/admin/", maxAge: 10 * 60,
  });
  return redirectTo("/admin/reset-password/");
}

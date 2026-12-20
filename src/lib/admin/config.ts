import "server-only";

export const adminSessionCookie = "sb-soulmarks-admin-session";

export function getAdminConfig() {
  if (process.env.VERCEL_ENV === "preview") return null;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  return {
    url,
    key,
    cookieOptions: {
      name: adminSessionCookie,
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
    },
  };
}

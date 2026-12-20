import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getAdminConfig } from "@/lib/admin/config";

export function intakeClient() {
  const config = getAdminConfig();
  const key = process.env.SOULMARKS_INGEST_KEY;
  if (!config || !key) return null;
  const client = createClient(config.url, config.key, {
    global: { headers: { "x-soulmarks-ingest": key } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return { client, key };
}

export async function readSubmission(request: Request, limit: number): Promise<Record<string, unknown> | null> {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  if (request.headers.get("origin") !== `${protocol}://${host}` ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) return null;
      text += decoder.decode(value, { stream: true });
    }
    const data: unknown = JSON.parse(text + decoder.decode());
    return data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : null;
  } catch {
    return null;
  } finally {
    await reader.cancel().catch(() => {});
  }
}

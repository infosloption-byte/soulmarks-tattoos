import { cookies } from "next/headers";
import { adminSessionCookie } from "@/lib/admin/config";
import { intakeClient, readSubmission } from "@/lib/insights/intake";
import { publicPagePattern, uuidPattern } from "@/lib/insights/model";

const sources = new Set(["Direct", "Search", "Instagram", "Social", "Referral", "Campaign"]);
const quiet = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const agent = request.headers.get("user-agent") || "";
  if (!agent || /bot\b|crawler|spider|headless|lighthouse|preview/i.test(agent) ||
      request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return quiet();
  const sessionCookies = await cookies();
  if (sessionCookies.getAll().some(({ name }) => name === adminSessionCookie || name.startsWith(adminSessionCookie + "."))) return quiet();

  const input = await readSubmission(request, 1024);
  if (!input || typeof input.id !== "string" || !uuidPattern.test(input.id) ||
    typeof input.session !== "string" || !uuidPattern.test(input.session) ||
    typeof input.path !== "string" || input.path.length > 72 || !publicPagePattern.test(input.path) ||
    typeof input.source !== "string" || !sources.has(input.source)) return quiet();

  const intake = intakeClient();
  if (!intake) return quiet();
  const device = /ipad|tablet|android(?!.*mobile)/i.test(agent) ? "Tablet" :
    /mobile|iphone|ipod/i.test(agent) ? "Mobile" : "Desktop";
  const { error } = await intake.client.from("soulmarks_pageviews")
    .insert({ id: input.id, session_id: input.session, path: input.path, source: input.source, device });
  if (error && error.code !== "23505") console.error("Page view intake failed", error.code);
  return quiet();
}

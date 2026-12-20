import { createHmac } from "node:crypto";
import { intakeClient, readSubmission } from "@/lib/insights/intake";
import { isPhoneNumber, uuidPattern } from "@/lib/insights/model";
import { tattooTypes } from "@/lib/portfolio/tattoo-types";

const fields = { name: 80, contact: 120, style: 60, placement: 120, size: 80, idea: 1000 };
const styles = new Set<string>(["Not sure yet", ...tattooTypes.map(([, label]) => label), "Other / custom"]);

export async function POST(request: Request) {
  const input = await readSubmission(request, 8192);
  if (!input || typeof input.id !== "string" || !uuidPattern.test(input.id) ||
    (input.source_path !== "/" && input.source_path !== "/contact/")) {
    return Response.json({ error: "Please check the consultation details." }, { status: 400 });
  }
  const details = {} as Record<keyof typeof fields, string>;
  for (const [key, limit] of Object.entries(fields) as [keyof typeof fields, number][]) {
    const value = input[key];
    if (typeof value !== "string" || value.trim().length > limit || value.includes("\u0000")) {
      return Response.json({ error: "Please check the consultation details." }, { status: 400 });
    }
    details[key] = value.trim();
  }
  if (!details.name || !details.idea || !styles.has(details.style)) {
    return Response.json({ error: "Enter your name and describe your tattoo idea." }, { status: 400 });
  }
  const phone = input.phone === undefined ? "" : typeof input.phone === "string" ? input.phone.trim() : null;
  if (phone === null || (phone !== "" && !isPhoneNumber(phone))) {
    return Response.json({ error: "Enter a phone number with 7 to 15 digits, or leave it blank." }, { status: 400 });
  }
  const intake = intakeClient();
  if (!intake) return Response.json({ error: "The studio inbox is unavailable. Try again shortly." }, { status: 503 });

  const address = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "local";
  const hour = Math.floor(Date.now() / 3_600_000);
  const rate_key = createHmac("sha256", intake.key).update(`inquiry:${hour}:${address}`).digest("hex");
  const { error } = await intake.client.from("soulmarks_inquiries")
    .insert({ ...details, phone, id: input.id, source_path: input.source_path, rate_key });
  if (error?.code === "PT429") {
    return Response.json({ error: "Too many requests. Please try again in a few minutes." }, { status: 429 });
  }
  if (error && error.code !== "23505") {
    console.error("Consultation intake failed", error.code);
    return Response.json({ error: "Your enquiry could not be submitted. Try again shortly." }, { status: 503 });
  }
  return Response.json({ ok: true }, { status: 201 });
}

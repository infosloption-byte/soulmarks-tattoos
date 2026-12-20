import { portfolio, jsonResponse } from "@/lib/ai-content";
export const dynamic = "force-static";
export function GET() { return jsonResponse(portfolio); }

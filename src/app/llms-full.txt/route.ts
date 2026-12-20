import { fullReference, textResponse } from "@/lib/ai-content";
export const dynamic = "force-static";
export function GET() { return textResponse(fullReference()); }

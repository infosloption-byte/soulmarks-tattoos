import { fullReference, textResponse } from "@/lib/ai-content";
import { getPublicPortfolio } from "@/lib/portfolio/public";

export async function GET() { return textResponse(fullReference(await getPublicPortfolio())); }

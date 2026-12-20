import { portfolioData, jsonResponse } from "@/lib/ai-content";
import { getPublicPortfolio } from "@/lib/portfolio/public";

export async function GET() { return jsonResponse(portfolioData(await getPublicPortfolio())); }

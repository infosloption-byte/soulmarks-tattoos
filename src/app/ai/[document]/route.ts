import { siteRoutes } from "@/lib/site-content";
import { canonicalURL } from "@/lib/seo";
import { documentName, pageMarkdown, textResponse } from "@/lib/ai-content";
import { getPublicPortfolio } from "@/lib/portfolio/public";

export function generateStaticParams() { return siteRoutes.map(route=>({document:documentName(route)})); }
export async function GET(_request: Request,{params}:{params:Promise<{document:string}>}) {
  const {document}=await params;
  const portfolio = await getPublicPortfolio();
  const routes = [...siteRoutes.filter(route => !route.startsWith("works/")), ...portfolio.map(project => "works/" + project.slug)];
  const route=routes.find(value=>documentName(value)===document);
  if(route===undefined) return new Response("Not found",{status:404});
  const response=textResponse(pageMarkdown(route,portfolio),canonicalURL(route));
  response.headers.set("Content-Type","text/markdown; charset=utf-8");
  return response;
}

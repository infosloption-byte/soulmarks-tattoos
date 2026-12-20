import { siteRoutes } from "@/lib/site-content";
import { canonicalURL } from "@/lib/seo";
import { documentName, pageMarkdown, textResponse } from "@/lib/ai-content";
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() { return siteRoutes.map(route=>({document:documentName(route)})); }
export async function GET(_request: Request,{params}:{params:Promise<{document:string}>}) {
  const {document}=await params;
  const route=siteRoutes.find(value=>documentName(value)===document);
  if(route===undefined) return new Response("Not found",{status:404});
  const response=textResponse(pageMarkdown(route),canonicalURL(route));
  response.headers.set("Content-Type","text/markdown; charset=utf-8");
  return response;
}

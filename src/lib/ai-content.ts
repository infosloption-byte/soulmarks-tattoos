import { canonicalURL, getProjectInfo, portfolioOrder, seoFor, siteInfo, studioImage, isPreview } from "@/lib/seo";
import { requirePage, siteRoutes } from "@/lib/site-content";
import media from "@/generated/media.json";
import type { ProjectCollection } from "@/types/media";

const absolute = (path: string) => new URL(path, siteInfo.origin).href;
const projects = media.projects as ProjectCollection;
const unconfirmed = ["Exact street address", "Opening hours", "Prices and deposits", "Appointment availability", "Age and identification policy", "Artist identities and biographies", "Reviews and ratings"];
export const enquiry = {
  page: canonicalURL("contact") + "#book",
  channels: [{ name: "WhatsApp", url: siteInfo.whatsapp, number: siteInfo.whatsappNumber }, { name: "Instagram", url: siteInfo.instagram }],
  formFields: ["Your name", "Style", "Placement", "Approximate size", "Your idea"],
  requiredFields: ["Your name", "Your idea"],
  styleChoices: ["Not sure yet", "Black & grey", "Blackwork", "Fine line", "Geometric", "Other / custom"],
  submitsToServer: false,
  confirmsAppointment: false,
  description: "Prepare a message on the website, then send it to the studio via WhatsApp or Instagram. Contact the studio directly for pricing, availability and appointment details.",
};
export const businessProfile = {
  name: siteInfo.name,
  type: "TattooParlor",
  website: canonicalURL(""),
  language: "en-NZ",
  description: siteInfo.description,
  location: { locality: siteInfo.locality, region: siteInfo.region, country: siteInfo.country, countryCode: siteInfo.countryCode, exactAddressConfirmed: false },
  contact: enquiry.channels,
  consultation: enquiry,
  studioImage: { ...studioImage, url: absolute(studioImage.url) },
  artistProfilesPublished: false,
  unconfirmed,
  sourcePages: [canonicalURL(""), canonicalURL("studio"), canonicalURL("contact"), canonicalURL("process")],
};
export const portfolio = {
  business: siteInfo.name,
  url: canonicalURL("works"),
  note: "Only Oni Flame is identified as real studio work in the current portfolio. The other four projects are illustrative concept studies. Their brand animation sample is not client or project footage.",
  projects: portfolioOrder.map(slug => {
    const record = getProjectInfo(slug)!;
    const collection = projects[slug];
    return {
      slug, name: record.name, style: record.genre, description: record.description,
      type: record.real ? "real-studio-work" : "illustrative-concept",
      realStudioWork: record.real, url: canonicalURL("works/" + slug),
      media: collection.items.map((item,i) => ({
        type: item.type, caption: item.caption, alt: item.alt,
        url: item.src ? absolute(item.src) : undefined,
        poster: item.poster ? absolute(item.poster) : undefined,
        width: item.width, height: item.height,
        role: record.real ? "studio-photograph" : item.type === "video" ? "brand-animation-sample-not-project-footage" : "illustrative-concept-image",
        viewerURL: canonicalURL("works/" + slug) + "?media=" + (i+1),
        downloadAvailable: Boolean(item.src && item.download !== false),
      })),
    };
  }),
};
function plain(html: string) {
  return html.replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g,"").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
}
const processHTML = requirePage("process").main;
const faq = [...processHTML.matchAll(/<details\b[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/details>/g)].map(m=>({question:plain(m[1]),answer:plain(m[2])}));
const steps = [...processHTML.matchAll(/<article class="journey-step">[\s\S]*?<h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/article>/g)].map(m=>({title:plain(m[1]),description:plain(m[2])}));
if (!faq.length || !steps.length) throw new Error("Approved process content could not be extracted");
export const processInfo = { source: canonicalURL("process"), steps, faq };
export function documentName(route: string) { return route ? route.replace(/\//g,"-") + ".md" : "home.md"; }
export function documentURL(route: string) { return absolute("/ai/" + documentName(route)); }
const links = (routes: string[]) => routes.map(route => {
  const seo=seoFor(route,requirePage(route));
  return "- ["+seo.label+"]("+documentURL(route)+"): "+seo.description+" Original: "+canonicalURL(route);
}).join("\n");
export function llmsIndex() {
  return [
    "# Soulmarks Tattoos",
    "> "+siteInfo.description,
    "Contact the studio via WhatsApp ("+siteInfo.whatsappNumber+") or Instagram. An enquiry does not confirm an appointment. Exact street address, hours, artist profiles, prices and availability are not confirmed on the website.",
    "## Main pages", links(["","works","studio","process","contact"]),
    "## Portfolio projects", links(portfolioOrder.map(slug=>"works/"+slug)),
    "## Optional",
    "- [Combined reference]("+absolute("/llms-full.txt")+"): Consolidated page summaries, consultation details, tattoo process and FAQs.",
    "- [Business profile JSON]("+absolute("/business.json")+"): Machine-readable business and consultation facts.",
    "- [Portfolio JSON]("+absolute("/portfolio.json")+"): Five projects, media URLs and real-work versus concept labels.",
    "- [XML sitemap]("+absolute("/sitemap.xml")+"): Canonical public HTML pages.",
    "",
  ].join("\n\n");
}
function contactText() {
  return [
    "## Tattoo enquiries", enquiry.description,
    "- WhatsApp: "+siteInfo.whatsappNumber+" ("+siteInfo.whatsapp+")",
    "- Instagram: @soulmarks_tattoo ("+siteInfo.instagram+")",
    "- Enquiry form: "+enquiry.page,
    "- Form fields: "+enquiry.formFields.join(", ")+".",
    "- Required fields: "+enquiry.requiredFields.join(", ")+".",
    "- Style choices: "+enquiry.styleChoices.join(", ")+".",
    "No form data is submitted to a server. No appointment is confirmed by the form.",
    "## Information to confirm directly with the studio", unconfirmed.map(value=>"- "+value).join("\n"),
  ].join("\n\n");
}
function projectText(slug: string) {
  const project=portfolio.projects.find(p=>p.slug===slug);
  if (!project) return "";
  return [
    "## "+project.name,
    "- Classification: "+(project.realStudioWork?"Real studio tattoo project":"Illustrative concept, not a completed client tattoo"),
    "- Style: "+project.style,
    project.description,
    "## Project media",
    ...project.media.map(item=>"- "+(item.caption||item.type)+" ("+item.role+"): "+item.url+" — [view]("+item.viewerURL+")"),
  ].join("\n");
}
export function pageMarkdown(route: string) {
  const seo=seoFor(route,requirePage(route));
  const lines=["# "+seo.label+" — "+siteInfo.name,"Canonical page: "+canonicalURL(route),seo.description];
  if(route==="") lines.push("## About Soulmarks", "Soulmarks Tattoos is based in New Lynn, Auckland, New Zealand. Its identity is built around the connection between personal stories and ink.",contactText());
  if(route==="studio") lines.push("## Studio information","[Approved studio photograph]("+businessProfile.studioImage.url+")","The studio's founding story and milestones and individual artist biographies, portraits and portfolios will be published once provided. Contact the studio to discuss the right artist for your idea.",contactText());
  if(route==="contact") lines.push(contactText());
  if(route==="works") lines.push("## Portfolio",portfolio.note,...portfolio.projects.map(p=>"- ["+p.name+"]("+p.url+"): "+p.style+" — "+(p.realStudioWork?"Real studio work":"Illustrative concept")+". "+p.description));
  if(route==="process") lines.push("## Tattoo journey",...steps.map((s,i)=>"### Step "+(i+1)+" — "+s.title+"\n\n"+s.description),"## Frequently asked questions",...faq.map(f=>"### "+f.question+"\n\n"+f.answer),"For the full hygiene, safety and aftercare guidance, see the [original process page]("+canonicalURL("process")+"). The website provides general information, not diagnosis.");
  if(route.startsWith("works/")) lines.push(projectText(route.slice(6)));
  lines.push("Source: "+canonicalURL(route),"");
  return lines.join("\n\n");
}
export function fullReference() {
  return "# Soulmarks Tattoos — combined reference\n\nThis is a consolidated summary of the approved public website, including the published process steps and FAQs. Refer to canonical pages for complete content.\n\n"+siteRoutes.map(pageMarkdown).join("\n---\n\n");
}
export function textResponse(body: string, canonical?: string) {
  const headers: Record<string,string> = {"Content-Type":"text/plain; charset=utf-8"};
  if (canonical) headers.Link = "<"+canonical+">; rel=\"canonical\", <"+absolute("/llms.txt")+">; rel=\"describedby\"";
  if (isPreview) headers["X-Robots-Tag"]="noindex, nofollow";
  return new Response(body,{headers});
}
export function jsonResponse(data: unknown) {
  return new Response(JSON.stringify(data,null,2)+"\n",{headers:{"Content-Type":"application/json; charset=utf-8",...(isPreview?{"X-Robots-Tag":"noindex, nofollow"}:{})}});
}

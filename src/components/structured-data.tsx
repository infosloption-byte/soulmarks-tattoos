import { canonicalURL, seoFor, siteInfo, studioImage } from "@/lib/seo";
import { requirePage } from "@/lib/site-content";
import { categories, type PublicProject } from "@/lib/portfolio/model";
const businessId = siteInfo.origin + "/#studio";
const siteId = siteInfo.origin + "/#website";
const absolute = (src:string) => new URL(src, siteInfo.origin).href;
const studio = {
  "@type": "TattooParlor", "@id": businessId, name: siteInfo.name, url: canonicalURL(""),
  description: siteInfo.description, logo: absolute("/assets/logo.webp"), image: absolute(studioImage.url),
  address: { "@type": "PostalAddress", addressLocality: siteInfo.locality, addressRegion: siteInfo.region, addressCountry: siteInfo.countryCode },
  sameAs: [siteInfo.instagram],
  contactPoint: { "@type": "ContactPoint", contactType: "tattoo enquiries via WhatsApp", telephone: siteInfo.whatsappNumber, url: siteInfo.whatsapp },
};
const website = { "@type": "WebSite", "@id":siteId, name:siteInfo.name, url:canonicalURL(""), inLanguage:"en-NZ", publisher:{"@id":businessId} };
export function StructuredData({ route, portfolio }: { route: string; portfolio: PublicProject[] }) {
  const project = route.startsWith("works/") ? portfolio.find(item=>item.slug===route.slice(6)) : undefined;
  const seo = project && !project.original
    ? { title: project.title + " | " + siteInfo.name, label: project.title, description: project.description }
    : seoFor(route, requirePage(route));
  const url = canonicalURL(route), pageId = url + "#webpage";
  const crumb = route ? {
    "@type": "BreadcrumbList", "@id": url + "#breadcrumb",
    itemListElement: [
      { "@type":"ListItem", position:1, name:"Home", item:canonicalURL("") },
      ...(project ? [{ "@type":"ListItem", position:2, name:"Our work", item:canonicalURL("works") }] : []),
      { "@type":"ListItem", position:project?3:2, name:seo.label, item:url },
    ],
  } : undefined;
  const graph: object[] = [studio, website, {
    "@type": route === "contact" ? "ContactPage" : route === "studio" ? "AboutPage" : route === "works" ? "CollectionPage" : "WebPage",
    "@id":pageId, url, name:seo.title, description:seo.description, inLanguage:"en-NZ",
    isPartOf:{"@id":siteId}, about:{"@id":businessId},
    ...(crumb ? {breadcrumb:{"@id":url+"#breadcrumb"}} : {}),
    ...(project ? {mainEntity:{"@id":url+"#project"}} : {}),
    ...(route === "works" ? {mainEntity:{"@id":url+"#portfolio"}} : {}),
  }];
  if (crumb) graph.push(crumb);
  if (route === "works") graph.push({
    "@type":"ItemList", "@id":url+"#portfolio", name:"Soulmarks tattoo portfolio",
    itemListElement:portfolio.map((item,i)=>({ "@type":"ListItem",position:i+1,name:item.title,url:canonicalURL("works/"+item.slug) })),
  });
  if (project) {
    const images = project.media.filter(item=>item.type==="image" && item.src).map(item=>({
      "@type":"ImageObject",contentUrl:absolute(item.src!),caption:item.caption,
      ...(item.width&&item.height?{width:item.width,height:item.height}:{}),
    })) || [];
    graph.push({
      "@type":"CreativeWork","@id":url+"#project",url,name:project.title,description:project.description,
      genre:categories[project.category], inLanguage:"en-NZ", publisher:{"@id":businessId}, mainEntityOfPage:{"@id":pageId}, image:images,
    });
  }
  // Escape HTML delimiters in CMS content before embedding JSON-LD.
  const json = JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,"\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:json}}/>;
}

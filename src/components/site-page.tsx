import { Fragment } from "react";
import parse, { domToReact, Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import { StructuredData } from "@/components/structured-data";
import { requirePage } from "@/lib/site-content";
import { Navigation } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
import { Consultation } from "@/components/consultation";
import { PortfolioProvider, PortfolioFilters, PortfolioCard, ProjectPreview } from "@/components/portfolio";
import { ProjectGallery } from "@/components/project-gallery";
import { OptimizedPhoto } from "@/components/media";
import { mediaSizes } from "@/lib/media-sizes";
import type { ProjectCollection } from "@/types/media";
import data from "@/generated/media.json";
const projects = data.projects as ProjectCollection;
const options: HTMLReactParserOptions = {
  replace(node) {
    if (!(node instanceof Element)) return;
    const classes = (node.attribs.class || "").split(/\s+/);
    if (node.name === "main") node.attribs.tabindex = "-1";
    if (node.name === "button" && classes.includes("tile") && node.attribs["data-slug"]) delete node.attribs["aria-label"];
    if (node.name === "section" && node.attribs["data-project"]) {
      const slug = node.attribs["data-project"], project = projects[slug];
      const info = node.children.find(child => child instanceof Element && (child.attribs.class || "").split(/\s+/).includes("project-info"));
      if (project?.items.length && info) return <>
        <div className="wrap project-back"><a className="btn ghost" href="/works/">← Back to all work</a></div>
        <ProjectGallery slug={slug} project={project} kicker={slug === "oni-flame" ? "Project photographs / Select to view" : "Photos & videos / Select to view"}>{domToReact([info] as DOMNode[], options)}</ProjectGallery>
        <RelatedProjects slug={slug}/>
        <ProjectPreview/>
      </>;
    }
    if (node.name === "dialog" && node.attribs.id === "mediaFull") return <></>;
    if (node.name === "img" && /^\/media\/(studio|oni-flame-\d+)\.webp$/.test(node.attribs.src || "")) {
      const {src,alt,width,height} = node.attribs;
      return <OptimizedPhoto src={src} alt={alt || ""} width={Number(width)} height={Number(height)} sizes={src === "/media/studio.webp" ? mediaSizes.studio : mediaSizes.card}/>;
    }
    if (node.name === "div" && classes.includes("filters")) return <PortfolioFilters/>;
    if (node.name === "article" && classes.includes("project-card")) return <PortfolioCard className={node.attribs.class} category={node.attribs["data-cat"]}>{domToReact(node.children as DOMNode[], options)}</PortfolioCard>;
    if (node.name === "dialog" && node.attribs.id === "detail" && classes.includes("project-preview")) return <ProjectPreview/>;
    if (node.name === "form" && node.attribs.id === "enquiry") return <Consultation/>;
  }
};
// Reuse the approved archive cards rather than duplicating project artwork or labels.
function RelatedProjects({slug}: {slug:string}) {
  const cards = [...requirePage("works").main.matchAll(/<article\b[^>]*class="[^"]*project-card[^"]*"[\s\S]*?<\/article>/g)]
    .map(match=>({html:match[0],slug:match[0].match(/data-slug="([^"]+)"/)?.[1],category:match[0].match(/data-cat="([^"]+)"/)?.[1]}));
  const current = cards.find(card=>card.slug===slug);
  const related = cards.filter(card=>card.slug && card.slug!==slug && projects[card.slug]?.items.length)
    .sort((a,b)=>Number(b.category===current?.category)-Number(a.category===current?.category)).slice(0,4);
  if (!related.length) return null;
  return <section className="wrap section related-projects" aria-labelledby="related-title">
    <div className="secthead"><div><div className="eyebrow">The ink archive</div><h2 className="inline-title" id="related-title">Related <em>projects.</em></h2></div><a className="btn ghost" href="/works/">View all work ↗</a></div>
    <div className="wall" aria-label="Related projects">{related.map(card=><Fragment key={card.slug}>{parse(card.html,options)}</Fragment>)}</div>
  </section>;
}
export function SitePage({ route }: { route: string }) {
  const page = requirePage(route);
  const isProject = route.startsWith("works/");
  const after = parse(page.after, {
    replace(node, index) {
      if (isProject && node instanceof Element && node.name === "dialog" && node.attribs.id === "detail") return <></>;
      return options.replace?.(node, index);
    },
  });
  const content = <><StructuredData route={route}/>{parse(page.before)}<Navigation route={route}/>{parse(page.main, options)}<SiteFooter markup={page.footer}/>{after}</>;
  return route === "" || route === "works" || isProject ? <PortfolioProvider projects={projects}>{content}</PortfolioProvider> : content;
}

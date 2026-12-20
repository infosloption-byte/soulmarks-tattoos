import parse, { domToReact, Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import { StructuredData } from "@/components/structured-data";
import { requirePage } from "@/lib/site-content";
import { Navigation } from "@/components/navigation";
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
    if (node.name === "section" && node.attribs["data-project"]) {
      const slug = node.attribs["data-project"], project = projects[slug];
      const info = node.children.find(child => child instanceof Element && (child.attribs.class || "").split(/\s+/).includes("project-info"));
      if (project?.items.length && info) return <ProjectGallery slug={slug} project={project} kicker={slug === "oni-flame" ? "Project photographs / Select to view" : "Photos & videos / Select to view"}>{domToReact([info] as DOMNode[], options)}</ProjectGallery>;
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
export function SitePage({ route }: { route: string }) {
  const page = requirePage(route);
  const content = <><StructuredData route={route}/>{parse(page.before)}<Navigation route={route}/>{parse(page.main, options)}{parse(page.footer)}{parse(page.after, options)}</>;
  return route === "" || route === "works" ? <PortfolioProvider projects={projects}>{content}</PortfolioProvider> : content;
}

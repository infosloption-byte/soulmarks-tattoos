import parse, { domToReact, Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import { requirePage } from "@/lib/site-content";
import { Navigation } from "@/components/navigation";
import { Consultation } from "@/components/consultation";
import { PortfolioProvider, PortfolioFilters, PortfolioCard, ProjectPreview } from "@/components/portfolio";
import type { ProjectCollection } from "@/types/media";
import data from "@/generated/media.json";
const projects = data.projects as ProjectCollection;
const options: HTMLReactParserOptions = {
  replace(node) {
    if (!(node instanceof Element)) return;
    const classes = (node.attribs.class || "").split(/\s+/);
    if (node.name === "div" && classes.includes("filters")) return <PortfolioFilters/>;
    if (node.name === "article" && classes.includes("project-card")) return <PortfolioCard className={node.attribs.class} category={node.attribs["data-cat"]}>{domToReact(node.children as DOMNode[], options)}</PortfolioCard>;
    if (node.name === "dialog" && node.attribs.id === "detail" && classes.includes("project-preview")) return <ProjectPreview/>;
    if (node.name === "form" && node.attribs.id === "enquiry") return <Consultation/>;
  }
};
export function SitePage({ route }: { route: string }) {
  const page = requirePage(route);
  const content = <>{parse(page.before)}<Navigation route={route}/>{parse(page.main, options)}{parse(page.footer)}{parse(page.after, options)}</>;
  return route === "" || route === "works" ? <PortfolioProvider projects={projects}>{content}</PortfolioProvider> : content;
}

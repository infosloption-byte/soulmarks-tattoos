import { Fragment, type ReactNode } from "react";
import parse, { domToReact, Element, type DOMNode, type HTMLReactParserOptions } from "html-react-parser";
import { StructuredData } from "@/components/structured-data";
import { requirePage } from "@/lib/site-content";
import { Navigation } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
import { Consultation } from "@/components/consultation";
import { PortfolioProvider, PortfolioFilters, PortfolioCard, ProjectPreview } from "@/components/portfolio";
import { ProjectGallery } from "@/components/project-gallery";
import { StudioStories } from "@/components/studio-stories";
import { getStories } from "@/lib/stories/public";
import { TattooTypes } from "@/components/tattoo-types";
import { Media, OptimizedPhoto } from "@/components/media";
import { mediaSizes } from "@/lib/media-sizes";
import { asProjectCollection, getHomepagePicks, getPublicPortfolio } from "@/lib/portfolio/public";
import { categories, homepageProjectLimit, type PublicProject } from "@/lib/portfolio/model";
import { siteInfo } from "@/lib/seo";

const approvedCards = new Map([...requirePage("works").main.matchAll(
  /<article\b[^>]*class="[^"]*project-card[^"]*"[\s\S]*?<\/article>/g,
)].map(match => [match[0].match(/data-slug="([^"]+)"/)?.[1], match[0]]));

function UpdatedCard({ project }: { project: PublicProject }) {
  const cover = project.media[project.coverIndex] ?? project.media[0];
  return (
    <PortfolioCard className={"project-card flash f1" + (project.real ? " actual-work" : "")} category={project.category}>
      <button type="button" className="tile" data-name={project.title} data-cat={project.category} data-slug={project.slug} aria-haspopup="dialog">
        <div className="sheet-top"><span>{project.real ? "Studio work" : "Design concept"}</span><span>{categories[project.category]}</span></div>
        {cover && <div className="art actual-art"><Media item={cover} concept={project.concept} thumb sizes={mediaSizes.card} /></div>}
        <div className="meta"><b>{project.title}</b><span className="go" aria-hidden="true">↗</span></div>
      </button>
      <a className="project-link" href={"/works/" + project.slug + "/"}>View project ↗</a>
    </PortfolioCard>
  );
}

function ProjectFrame({ project, portfolio, card, children }: {
  project: PublicProject;
  portfolio: PublicProject[];
  card: (project: PublicProject) => ReactNode;
  children: ReactNode;
}) {
  const related = portfolio.filter(item => item.slug !== project.slug)
    .sort((a, b) => Number(b.category === project.category) - Number(a.category === project.category)).slice(0, 4);
  return <>
    <div className="wrap project-back"><a className="btn ghost" href="/works/">← Back to all work</a></div>
    <ProjectGallery slug={project.slug} project={{ concept: project.concept, items: project.media }}
      kicker={project.original && project.slug === "oni-flame" ? "02 / Project photographs / Select to view" : "02 / Photos & videos / Select to view"}
    >{children}</ProjectGallery>
    {related.length > 0 && <section className="wrap section related-projects" aria-labelledby="related-title">
      <div className="secthead"><div><div className="eyebrow">03 / The ink archive</div><h2 className="inline-title" id="related-title">Related <em>projects.</em></h2></div><a className="btn ghost" href="/works/">View all work ↗</a></div>
      <div className="wall" aria-label="Related projects">{related.map(card)}</div>
    </section>}
    <ProjectPreview/>
  </>;
}

function UpdatedDetail({ project, portfolio, card }: {
  project: PublicProject;
  portfolio: PublicProject[];
  card: (project: PublicProject) => ReactNode;
}) {
  const category = categories[project.category];
  const classification = project.real ? "Studio work" : "Illustrative concept";
  const enquiry = new URLSearchParams({ concept: project.title, style: project.category });
  return (
    <main id="home" tabIndex={-1}>
      <section className="wrap pagehead compact-head">
        <div className="eyebrow">01 / The ink archive / {category}</div>
        <h1>{project.title}.</h1>
        <p>{classification} · Soulmarks Tattoos · New Lynn, New Zealand</p>
      </section>
      <ProjectFrame project={project} portfolio={portfolio} card={card}>
        <div className="project-info">
          <div className="eyebrow">{category} / {classification}</div>
          <h2>{project.title}</h2>
          <p style={{ whiteSpace: "pre-line" }}>{project.description}</p>
          {project.tags?.length ? <p className="concept-note">{project.tags.join(" · ")}</p> : null}
          <div className="actions"><a className="btn" href={"/contact/?" + enquiry.toString() + "#book"}>Enquire about a similar tattoo ↗</a><a className="btn ghost" href="/works/">Back to all work ↗</a></div>
        </div>
      </ProjectFrame>
      <section className="wrap section mini-cta">
        <div className="mini-cta-heading">
          <div className="eyebrow">{portfolio.length > 1 ? "04" : "03"} / Tattoo enquiries</div>
          <h2 className="inline-title">Make it <em>yours.</em></h2>
        </div>
        <div className="actions"><a className="btn" href="/contact/#book">Start a tattoo ↗</a><a className="btn ghost" href={siteInfo.whatsapp} target="_blank" rel="noopener">WhatsApp ↗</a></div>
      </section>
    </main>
  );
}

export async function SitePage({ route }: { route: string }) {
  const isProject = route.startsWith("works/");
  const hasStories = route === "" || route === "works";
  const hasPortfolio = hasStories || isProject;
  const [portfolio, picks, stories] = await Promise.all([
    hasPortfolio ? getPublicPortfolio() : [],
    route === "" ? getHomepagePicks() : [],
    hasStories ? getStories() : [],
  ]);
  const entries = new Map(portfolio.map(project => [project.slug, project]));
  const featured = [...new Set(picks)].flatMap(slug => {
    const item = entries.get(slug);
    return item ? [item] : [];
  }).slice(0, homepageProjectLimit);
  const project = isProject ? entries.get(route.slice(6)) : undefined;
  const updated = project && !project.original ? project : undefined;
  const page = requirePage(updated ? "works/oni-flame" : route);

  function renderCard(item: PublicProject) {
    const fixture = approvedCards.get(item.slug);
    return item.original && fixture
      ? <Fragment key={item.slug}>{parse(fixture, options)}</Fragment>
      : <UpdatedCard key={item.slug} project={item}/>;
  }

  const options: HTMLReactParserOptions = {
    replace(node) {
      if (!(node instanceof Element)) return;
      const classes = (node.attribs.class || "").split(/\s+/);
      if (node.name === "main") node.attribs.tabindex = "-1";
      if (node.name === "button" && classes.includes("tile") && node.attribs["data-slug"]) delete node.attribs["aria-label"];
      if (isProject && classes.includes("eyebrow") && node.parent instanceof Element &&
        node.parent.attribs.class?.split(/\s+/).includes("pagehead")) {
        return <div className="eyebrow">01 / {domToReact(node.children as DOMNode[], options)}</div>;
      }
      if (isProject && node.name === "section" && classes.includes("mini-cta")) {
        const heading = node.children.find(child => child instanceof Element && child.name === "h2");
        if (heading) return <section className={node.attribs.class}>
          <div className="mini-cta-heading">
            <div className="eyebrow">{portfolio.length > 1 ? "04" : "03"} / Tattoo enquiries</div>
            {domToReact([heading] as DOMNode[], options)}
          </div>
          {domToReact(node.children.filter(child => child !== heading) as DOMNode[], options)}
        </section>;
      }
      if (node.name === "section" && node.attribs["data-project"] && project) {
        const info = node.children.find(child => child instanceof Element && (child.attribs.class || "").split(/\s+/).includes("project-info"));
        if (info) return <ProjectFrame project={project} portfolio={portfolio} card={renderCard}>
          {domToReact([info] as DOMNode[], options)}
        </ProjectFrame>;
      }
      if (node.name === "dialog" && node.attribs.id === "mediaFull") return <></>;
      if (node.name === "img" && /^\/media\/(studio|oni-flame-\d+)\.webp$/.test(node.attribs.src || "")) {
        const {src,alt,width,height} = node.attribs;
        return <OptimizedPhoto src={src} alt={alt || ""} width={Number(width)} height={Number(height)} sizes={src === "/media/studio.webp" ? mediaSizes.studio : mediaSizes.card}/>;
      }
      if (route === "" && node.name === "section" && node.attribs.id === "reels") {
        return <><StudioStories stories={stories} initialTime={Date.now()}/>
          <section className={node.attribs.class} id="reels">{domToReact(node.children as DOMNode[], options)}</section></>;
      }
      if (route === "" && node.name === "section" && node.attribs.id === "work") {
        return <><TattooTypes/><section className={node.attribs.class} id="work">
          {domToReact(node.children as DOMNode[], options)}
        </section></>;
      }
      if (route === "works" && node.name === "section" && node.attribs.id === "work") {
        return <><section className={node.attribs.class} id="work">
          {domToReact(node.children as DOMNode[], options)}
        </section><StudioStories stories={stories} initialTime={Date.now()}/></>;
      }
      if (node.name === "div" && classes.includes("filters")) {
        return route === "" ? <></> : <PortfolioFilters includeOther={portfolio.some(item => item.category === "other")} />;
      }
      if (node.name === "div" && classes.includes("gallery") && classes.includes("wall") && (route === "" || route === "works")) {
        return <div className={node.attribs.class}>{(route === "" ? featured : portfolio).map(renderCard)}</div>;
      }
      if (node.name === "article" && classes.includes("project-card")) {
        return <PortfolioCard className={node.attribs.class} category={node.attribs["data-cat"]}>{domToReact(node.children as DOMNode[], options)}</PortfolioCard>;
      }
      if (node.name === "dialog" && node.attribs.id === "detail" && classes.includes("project-preview")) return <ProjectPreview/>;
      if (node.name === "form" && node.attribs.id === "enquiry") return <Consultation/>;
    },
  };

  const after = parse(page.after, {
    replace(node, index) {
      if (isProject && node instanceof Element && node.name === "dialog" && node.attribs.id === "detail") return <></>;
      return options.replace?.(node, index);
    },
  });
  const main = updated ? <UpdatedDetail project={updated} portfolio={portfolio} card={renderCard}/> : parse(page.main, options);
  const content = <><StructuredData route={route} portfolio={portfolio}/>{parse(page.before)}<Navigation route={route}/>{main}<SiteFooter markup={page.footer}/>{after}</>;
  return hasPortfolio ? <PortfolioProvider projects={asProjectCollection(route === "" ? featured : portfolio)}>{content}</PortfolioProvider> : content;
}

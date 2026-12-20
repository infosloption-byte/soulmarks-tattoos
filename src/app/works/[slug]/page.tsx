import { notFound } from "next/navigation";
import { SitePage } from "@/components/site-page";
import { projectSlugs, pageMetadata } from "@/lib/site-content";
import { getPublicPortfolio } from "@/lib/portfolio/public";
import { canonicalURL, isPreview, siteInfo } from "@/lib/seo";
import { isSlug } from "@/lib/portfolio/model";

export function generateStaticParams() { return projectSlugs.map(slug => ({ slug })); }
type Props = { params: Promise<{ slug: string }> };

async function publishedProject(slug: string) {
  if (!isSlug(slug)) notFound();
  const project = (await getPublicPortfolio()).find(item => item.slug === slug);
  if (!project) notFound();
  return project;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const project = await publishedProject(slug);
  if (project.original) return pageMetadata("works/" + slug);

  const url = canonicalURL("works/" + slug);
  const title = project.title + " | " + siteInfo.name;
  const description = project.description;
  const cover = project.media[project.coverIndex];
  const image = cover?.type === "video" ? cover.poster : cover?.src;
  const images = image ? [{ url: image, alt: cover?.alt }] : undefined;
  return {
    title, description,
    alternates: { canonical: url, types: { "text/markdown": siteInfo.origin + "/ai/works-" + slug + ".md" } },
    robots: { index: !isPreview, follow: !isPreview },
    openGraph: { title, description, url, images, locale: "en_NZ", siteName: siteInfo.name },
    twitter: { card: "summary_large_image" as const, title, description, images: images?.map(image => image.url) },
  };
}
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  await publishedProject(slug);
  return <SitePage route={"works/" + slug} />;
}

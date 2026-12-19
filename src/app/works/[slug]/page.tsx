import { notFound } from "next/navigation";
import { SitePage } from "@/components/site-page";
import { projectSlugs, getPage, pageMetadata } from "@/lib/site-content";
export const dynamicParams = false;
export function generateStaticParams() { return projectSlugs.map(slug => ({ slug })); }
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (!getPage("works/" + slug)) notFound();
  return pageMetadata("works/" + slug);
}
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const route = "works/" + slug;
  if (!getPage(route)) notFound();
  return <SitePage route={route} />;
}

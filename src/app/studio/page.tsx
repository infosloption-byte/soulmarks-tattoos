import { SitePage } from "@/components/site-page";
import { pageMetadata } from "@/lib/site-content";
export const metadata = pageMetadata("studio");
export default function Page() { return <SitePage route="studio" />; }

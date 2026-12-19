import { SitePage } from "@/components/site-page";
import { pageMetadata } from "@/lib/site-content";
export const metadata = pageMetadata("contact");
export default function Page() { return <SitePage route="contact" />; }

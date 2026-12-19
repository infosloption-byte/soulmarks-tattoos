import parse from "html-react-parser";
import { requirePage, type SiteContent } from "@/lib/site-content";
// These are server-rendered React components. No wrapper nodes are introduced,
// preserving the existing CSS selectors, SVG, dialogs, and body structure.
function SiteChrome({ markup }: { markup: string }) { return <>{parse(markup)}</>; }
function Header({ page }: { page: SiteContent }) { return <SiteChrome markup={page.header} />; }
function Footer({ page }: { page: SiteContent }) { return <SiteChrome markup={page.footer} />; }
export function SitePage({ route }: { route: string }) {
  const page = requirePage(route);
  return <>
    <SiteChrome markup={page.before} />
    <Header page={page} />
    <SiteChrome markup={page.main} />
    <Footer page={page} />
    <SiteChrome markup={page.after} />
  </>;
}

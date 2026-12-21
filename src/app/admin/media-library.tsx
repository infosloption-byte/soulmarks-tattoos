import Link from "next/link";
import { type createAdminClient } from "@/lib/admin/access";
import { originalProjects } from "@/lib/portfolio/public";
import { mediaBucket, type PortfolioItem } from "@/lib/portfolio/model";
import { storyBucket, isLiveStory, type Story } from "@/lib/stories/model";
import styles from "./admin.module.css";

type Entry = {
  key: string;
  name: string;
  collection: "portfolio" | "stories";
  kind: "image" | "video";
  public: boolean;
  path?: string;
  url?: string;
};

export default async function MediaLibrary({ client, filter }: {
  client: Awaited<ReturnType<typeof createAdminClient>>;
  filter: string;
}) {
  const [portfolio, stories] = await Promise.all([
    client.from("soulmarks_portfolio").select("slug,draft,live").order("position").order("slug"),
    client.from("soulmarks_stories").select("id,title,caption,file,kind,published_at").order("created_at", { ascending: false }),
  ]);
  const entries = new Map<string, Entry>();
  function add(name: string, items: PortfolioItem[], published: boolean) {
    for (const item of items) {
      if ((item.type !== "image" && item.type !== "video") || (!item.path && !item.src)) continue;
      const key = "portfolio:" + (item.path ?? item.src);
      const current = entries.get(key);
      entries.set(key, {
        key, name: item.alt || name, collection: "portfolio", kind: item.type,
        public: published || current?.public || false, path: item.path, url: item.path ? undefined : item.src,
      });
    }
  }

  for (const original of originalProjects) {
    const record = portfolio.data?.find(item => item.slug === original.slug);
    if (!record?.live) add(original.title, original.media, true);
  }
  for (const row of portfolio.data ?? []) {
    add(row.draft?.title ?? row.slug, row.draft?.media ?? [], false);
    if (row.live && !row.live.archived) add(row.live.title ?? row.slug, row.live.media ?? [], true);
  }
  const now = Date.now();
  for (const story of (stories.data ?? []) as Story[]) {
    const key = "stories:" + story.file;
    entries.set(key, { key, name: story.title, collection: "stories", kind: story.kind, public: isLiveStory(story, now), path: story.file });
  }
  const all = [...entries.values()];
  const visible = all.filter(item => !filter || item.kind === filter || item.collection === filter);
  const media = visible.filter(item => item.path);
  const [portfolioUrls, storyUrls] = await Promise.all([
    sign(mediaBucket, media.filter(item => item.collection === "portfolio")),
    sign(storyBucket, media.filter(item => item.collection === "stories")),
  ]);
  async function sign(bucket: string, items: Entry[]) {
    if (!items.length) return new Map<string, string>();
    const { data } = await client.storage.from(bucket).createSignedUrls(items.map(item => item.path!), 300);
    return new Map((data ?? []).flatMap(item => item.path && item.signedUrl ? [[item.path, item.signedUrl]] : []));
  }
  const filters = [["", "All"], ["image", "Photos"], ["video", "Videos"], ["portfolio", "Portfolio"], ["stories", "Stories"]];
  return <>
    <div className={styles.dashboardHeading}>
      <div><small>Workspace / Media</small><h1>Media Library</h1><p>Files attached to projects and stories.</p></div>
      <div className={styles.dashboardRange}><Link href="/admin/portfolio/">Manage portfolio</Link><Link href="/admin/stories/">Manage stories</Link></div>
    </div>
    <section className={styles.portfolioTable} aria-label="Studio media">
      <nav className={styles.dashboardRange} aria-label="Filter media">
        {filters.map(([value, label]) => <Link key={label} href={"/admin/media/" + (value ? "?filter=" + value : "")}
          aria-current={value === filter ? "page" : undefined}>{label}</Link>)}
      </nav>
      {(portfolio.error || stories.error) && <p role="alert">Some media could not be loaded. Refresh to try again.</p>}
      {visible.length ? <ul className={styles.mediaLibraryGrid}>
        {visible.map(item => {
          const url = item.url ?? (item.collection === "portfolio" ? portfolioUrls : storyUrls).get(item.path ?? "");
          return <li key={item.key} className={styles.dashboardPanel}>
            {url && (item.kind === "video" ? <video controls playsInline preload="none" src={url} aria-label={item.name}/>
              : <img src={url} alt={item.name} loading="lazy"/>)}
            <strong>{item.name}</strong>
            <small>{item.collection === "portfolio" ? "Portfolio" : "Story"} · {item.public ? "Public" : "Private"}</small>
            {url && <a href={url} target="_blank" rel="noopener noreferrer">Open {item.kind === "image" ? "photo" : "video"} ↗</a>}
          </li>;
        })}
      </ul> : <p>No matching files.</p>}
    </section>
  </>;
}

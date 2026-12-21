import { type createAdminClient } from "@/lib/admin/access";
import { storyBucket, type AdminStory } from "@/lib/stories/model";
import StoriesManager from "./stories-manager";
import styles from "./admin.module.css";

export default async function Stories({ client }: { client: Awaited<ReturnType<typeof createAdminClient>> }) {
  const { data, error } = await client.from("soulmarks_stories")
    .select("id,title,caption,file,kind,created_at,published_at,revision").order("created_at", { ascending: false });
  const rows = (data ?? []) as AdminStory[];
  const { data: assets } = rows.length ? await client.storage.from(storyBucket).createSignedUrls(rows.map(row => row.file), 300) : { data: [] };
  const previews = Object.fromEntries((assets ?? []).flatMap(asset => asset.path && asset.signedUrl ? [[asset.path, asset.signedUrl]] : []));
  if (error) return <p role="alert">Studio Stories could not be loaded. Refresh to try again.</p>;
  return <section aria-label="Manage Studio Stories">
    <StoriesManager rows={rows} previews={previews} now={Date.now()}/>
    <p className={styles.dashboardEmpty}>Stories are public for 24 hours. You can unpublish them sooner or republish an expired story.</p>
  </section>;
}

export const storyBucket = "soulmarks-stories";
export const storiesTag = "soulmarks-stories";
export const storyLifetime = 24 * 60 * 60 * 1000;

export type Story = {
  id: string;
  title: string;
  caption: string;
  file: string;
  kind: "image" | "video";
  published_at: string | null;
};
export type AdminStory = Story & { created_at: string; revision: number };

export function isLiveStory(story: Story, now: number) {
  const published = story.published_at ? Date.parse(story.published_at) : NaN;
  return published <= now && now - published < storyLifetime;
}

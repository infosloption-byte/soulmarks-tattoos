import { getPublicClient } from "@/lib/portfolio/public";
import { filePattern } from "@/lib/portfolio/model";
import { storyBucket } from "@/lib/stories/model";

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const client = getPublicClient();
  const cache = { "Cache-Control": "private, no-store" };
  if (!client || !filePattern.test(file)) return new Response(null, { status: 404, headers: cache });

  const { data } = await client.storage.from(storyBucket).createSignedUrl(file, 120);
  if (!data?.signedUrl) return new Response(null, { status: 404, headers: cache });
  return new Response(null, { status: 307, headers: { ...cache, Location: data.signedUrl } });
}

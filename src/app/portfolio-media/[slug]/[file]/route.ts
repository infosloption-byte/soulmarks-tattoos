import { getPublicClient } from "@/lib/portfolio/public";
import { mediaBucket, mediaPath } from "@/lib/portfolio/model";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const { slug, file } = await params;
  const path = mediaPath(slug, file);
  const client = getPublicClient();
  if (!client || !path) return new Response(null, { status: 404 });

  const { data } = await client.storage.from(mediaBucket).createSignedUrl(path, 120, { download: new URL(request.url).searchParams.has("download") });
  if (!data?.signedUrl) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(null, {
    status: 307,
    headers: { Location: data.signedUrl, "Cache-Control": "private, no-store" },
  });
}

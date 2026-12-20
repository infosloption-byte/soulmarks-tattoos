import "server-only";
import { requireVerifiedOwner } from "./access";

export async function listPortfolioRecords() {
  const { client } = await requireVerifiedOwner();
  const { data, error } = await client.from("soulmarks_portfolio").select("slug,position,revision,draft,live").order("position").order("slug");
  if (error) throw new Error("Unable to load portfolio records");
  return data;
}

export async function savePortfolioDraft(slug: string, draft: Record<string, unknown>, position: number, revision: number | null) {
  const { client } = await requireVerifiedOwner();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 64 || !Number.isInteger(position) || position < 0 || position > 999 || typeof draft.name !== "string" || !draft.name.trim() || draft.name.length > 160) throw new Error("Invalid project");
  if (revision === null) {
    const { error } = await client.from("soulmarks_portfolio").insert({slug, draft, position, revision: 0});
    if (error) throw new Error("Unable to create draft");
    return;
  }
  if (!Number.isInteger(revision) || revision < 0) throw new Error("Invalid revision");
  const { data, error } = await client.from("soulmarks_portfolio").update({draft,position,revision:revision+1}).eq("slug",slug).eq("revision",revision).select("slug").maybeSingle();
  if (error || !data) throw new Error("Draft update failed or project has changed; reload and retry");
}

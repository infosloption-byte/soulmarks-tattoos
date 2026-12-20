import "server-only";
import { requireVerifiedOwner } from "./access";

export async function listPortfolioRecords(client: Awaited<ReturnType<typeof requireVerifiedOwner>>["client"]) {
  const { data, error } = await client.from("soulmarks_portfolio").select("slug,position,revision,draft,live").order("position").order("slug");
  if (error) throw new Error("Unable to load portfolio records");
  return data;
}

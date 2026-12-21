import "server-only";

import { cookies } from "next/headers";
import { createAdminClient, isOwner } from "./access";

export const recoveryCookie = "soulmarks-admin-recovery";

export async function getRecoveryClient() {
  const marker = (await cookies()).get(recoveryCookie)?.value;
  if (!marker) return null;

  const client = await createAdminClient();
  const { data } = await client.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.session_id || marker !== claims.session_id || !(await isOwner(client, claims.sub))) return null;
  return client;
}

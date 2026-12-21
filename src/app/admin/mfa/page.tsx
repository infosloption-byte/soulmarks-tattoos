import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/admin/access";
import { EnrollmentForm, VerificationForm } from "../access-forms";
import { signOut } from "../actions";
import styles from "../admin.module.css";

export default async function MfaPage({ searchParams }: { searchParams: Promise<{ security?: string }> }) {
  const { client, verified, role, canManage } = await requireOwner();
  const security = (await searchParams).security === "1" && role === "owner";
  if (security && canManage) redirect("/admin/security/");
  if (verified && !security) redirect("/admin/");

  const { data, error } = await client.auth.mfa.listFactors();
  const factor = data?.totp[0];

  return (
    <main id="admin-content" className={styles.panel}>
      <h1>{factor ? security ? "Verify to manage security" : "Verify your sign-in" : "Set up two-step verification"}</h1>
      {error ? <p role="alert">Authenticator settings could not be loaded. Refresh to try again.</p> :
        factor ? <VerificationForm factorId={factor.id} security={security} /> : <EnrollmentForm security={security} />}
      <form action={signOut}>
        <button type="submit" className={styles.secondary}>Sign out</button>
      </form>
    </main>
  );
}

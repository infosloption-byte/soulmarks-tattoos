import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/admin/access";
import { EnrollmentForm, VerificationForm } from "../access-forms";
import { signOut } from "../actions";
import styles from "../admin.module.css";

export default async function MfaPage() {
  const { client, verified } = await requireOwner();
  if (verified) redirect("/admin/");

  const { data, error } = await client.auth.mfa.listFactors();
  const factor = data?.totp[0];

  return (
    <main id="admin-content" className={styles.panel}>
      <h1>{factor ? "Verify your sign-in" : "Set up two-step verification"}</h1>
      {error ? <p role="alert">Authenticator settings could not be loaded. Refresh to try again.</p> :
        factor ? <VerificationForm factorId={factor.id} /> : <EnrollmentForm />}
      <form action={signOut}>
        <button type="submit" className={styles.secondary}>Sign out</button>
      </form>
    </main>
  );
}

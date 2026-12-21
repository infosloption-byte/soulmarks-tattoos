import Link from "next/link";
import { createAdminClient } from "@/lib/admin/access";
import { AcceptInvitationForm } from "../security-forms";
import { signOut } from "../actions";
import styles from "../admin.module.css";

export default async function AcceptAdminPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const client = await createAdminClient();
  const { data: { user } } = await client.auth.getUser();
  return <main id="admin-content" className={styles.panel}>
    <h1>Accept admin invitation</h1>
    {(await searchParams).invalid === "1" && <p role="alert">The confirmation link could not be verified in this browser.</p>}
    <p>{user ? "Signed in as " + (user.email ?? "your account") + ". Enter your invitation code."
      : "Use the invited email address. Choose a password of at least 12 characters for a new account, or enter your existing password."}</p>
    <AcceptInvitationForm signedIn={Boolean(user)}/>
    {user && <form action={signOut}><button className={styles.secondary}>Sign out to use another account</button></form>}
    <p><Link href="/admin/login/">Back to sign-in</Link> · <Link href="/admin/reset-password/">Reset password</Link></p>
  </main>;
}

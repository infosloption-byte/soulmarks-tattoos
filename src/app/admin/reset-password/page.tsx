import Link from "next/link";
import { getRecoveryClient } from "@/lib/admin/recovery";
import { getOwnerAccess } from "@/lib/admin/access";
import { PasswordResetForm } from "../security-forms";
import styles from "../admin.module.css";

export default async function AdminPasswordResetPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const recovery = Boolean(await getRecoveryClient());
  const email = recovery ? undefined : (await getOwnerAccess())?.user.email;
  return <main id="admin-content" className={styles.panel}>
    <h1>{recovery ? "Choose a new password" : "Reset your admin password"}</h1>
    {(await searchParams).invalid === "1" && <p role="alert">The recovery link could not be verified. Request a new link and open it in this browser.</p>}
    <PasswordResetForm recovery={recovery} email={email}/>
    <p><Link href="/admin/login/">Back to sign-in</Link></p>
  </main>;
}

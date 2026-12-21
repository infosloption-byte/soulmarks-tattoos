import Link from "next/link";
import { redirect } from "next/navigation";
import { getOwnerAccess } from "@/lib/admin/access";
import { SignInForm } from "../access-forms";
import styles from "../admin.module.css";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ password?: string }> }) {
  const access = await getOwnerAccess();
  if (access) redirect(access.verified ? "/admin/" : "/admin/mfa/");

  return (
    <main id="admin-content" className={styles.panel}>
      <h1>Studio sign-in</h1>
      {(await searchParams).password === "updated" && <p role="status">Password updated. Sign in with your new password.</p>}
      <SignInForm />
      <p><Link href="/admin/reset-password/">Forgot password?</Link> · <Link href="/admin/accept/">Accept admin invitation</Link></p>
    </main>
  );
}

import { redirect } from "next/navigation";
import { getOwnerAccess } from "@/lib/admin/access";
import { SignInForm } from "../access-forms";
import styles from "../admin.module.css";

export default async function LoginPage() {
  const access = await getOwnerAccess();
  if (access) redirect(access.verified ? "/admin/" : "/admin/mfa/");

  return (
    <main id="admin-content" className={styles.panel}>
      <h1>Studio sign-in</h1>
      <SignInForm />
    </main>
  );
}

"use client";

import { useActionState } from "react";
import { enroll, signIn, verifyCode } from "./actions";
import styles from "./admin.module.css";

export function SignInForm() {
  const [error, action, pending] = useActionState(signIn, "");

  return (
    <form action={action} className={styles.form}>
      <label htmlFor="admin-email">Email</label>
      <input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254} />
      <label htmlFor="admin-password">Password</label>
      <input id="admin-password" name="password" type="password" autoComplete="current-password" required maxLength={1024} />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function VerificationForm({ factorId, security = false }: { factorId: string; security?: boolean }) {
  const [error, action, pending] = useActionState(verifyCode, "");

  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="factorId" value={factorId} />
      {security && <input type="hidden" name="purpose" value="security"/>}
      <label htmlFor="admin-code">Authenticator code</label>
      <input id="admin-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? "Verifying…" : "Verify and continue"}
      </button>
    </form>
  );
}

export function EnrollmentForm({ security = false }: { security?: boolean }) {
  const [setup, action, pending] = useActionState(enroll, { error: "" });
  if (setup.factorId && setup.qr && setup.secret) {
    return (
      <>
        <p>Scan this code in your authenticator app, then enter the generated six-digit code.</p>
        <img src={setup.qr} alt="Authenticator setup QR code" className={styles.qr} width={180} height={180} />
        <details className={styles.manual}>
          <summary>Enter the setup key manually</summary>
          <code>{setup.secret}</code>
        </details>
        <VerificationForm factorId={setup.factorId} security={security} />
      </>
    );
  }

  return (
    <form action={action} className={styles.form}>
      {security && <input type="hidden" name="purpose" value="security"/>}
      {setup.error && <p className={styles.error} role="alert">{setup.error}</p>}
      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? "Preparing setup…" : "Set up authenticator"}
      </button>
    </form>
  );
}

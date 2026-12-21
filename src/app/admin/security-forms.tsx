"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import { acceptAdminInvite, manageAdmin, requestAdminPasswordReset, updateAdminPassword, type SecurityResult } from "./security-actions";
import styles from "./admin.module.css";

function Feedback({ state }: { state: SecurityResult }) {
  return <>
    {state.error && <p className={styles.error} role="alert">{state.error}</p>}
    {state.message && <p role="status">{state.message}</p>}
    {state.code && <label className={styles.securityCode}>Invitation code
      <input readOnly value={state.code} onFocus={event => event.target.select()}/>
    </label>}
  </>;
}

export function AdminControl({ command, email, enabled, label, confirm, children }: {
  command: string; email?: string; enabled?: boolean; label: string; confirm?: string; children?: ReactNode;
}) {
  const [state, action, pending] = useActionState(manageAdmin, {});
  return <form action={action} className={children ? styles.form : styles.securityControl}
    onSubmit={event => { if (confirm && !window.confirm(confirm)) event.preventDefault(); }}>
    <input type="hidden" name="command" value={command}/>
    {email && <input type="hidden" name="email" value={email}/>}
    {enabled !== undefined && <input type="hidden" name="enabled" value={String(enabled)}/>}
    {children}
    <button className={children ? styles.primary : styles.secondary} disabled={pending}>
      {pending ? "Saving…" : label}
    </button>
    <Feedback state={state}/>
  </form>;
}

export function AcceptInvitationForm({ signedIn }: { signedIn: boolean }) {
  const [state, action, pending] = useActionState(acceptAdminInvite, {});
  return <form action={action} className={styles.form}>
    {!signedIn && <>
      <label htmlFor="invite-email">Email</label>
      <input id="invite-email" name="email" type="email" autoComplete="username" required maxLength={254}/>
      <label htmlFor="invite-password">Password</label>
      <input id="invite-password" name="password" type="password" autoComplete="off" required maxLength={1024}/>
    </>}
    <label htmlFor="invite-code">Invitation code</label>
    <input id="invite-code" name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={64} pattern="[0-9a-f]{64}"/>
    <Feedback state={state}/>
    <button className={styles.primary} disabled={pending}>{pending ? "Checking invitation…" : "Accept invitation"}</button>
  </form>;
}

export function PasswordResetForm({ recovery, email }: { recovery: boolean; email?: string }) {
  const [state, action, pending] = useActionState(recovery ? updateAdminPassword : requestAdminPasswordReset, {});
  return <form action={action} className={styles.form}>
    {recovery ? <>
      <label htmlFor="reset-password">New password</label>
      <input id="reset-password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required/>
      <label htmlFor="reset-confirmation">Confirm new password</label>
      <input id="reset-confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required/>
    </> : <>
      <label htmlFor="reset-email">Admin email</label>
      <input id="reset-email" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={email}/>
    </>}
    <Feedback state={state}/>
    <button className={styles.primary} disabled={pending}>{pending ? "Please wait…" : recovery ? "Update password" : "Send reset link"}</button>
  </form>;
}

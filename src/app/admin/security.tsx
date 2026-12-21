import Link from "next/link";
import type { getOwnerAccess } from "@/lib/admin/access";
import { AdminControl } from "./security-forms";
import SessionControls from "./session-controls";
import styles from "./admin.module.css";

type Directory = {
  accounts: { email: string; account_role: "owner" | "admin"; active: boolean; mfa_required: boolean; is_self: boolean }[];
  invites: { email: string; expires_at: string }[];
  activity: { action: string; target_email: string; occurred_at: string }[];
};

const activityLabels: Record<string, string> = {
  invite: "Invitation created", revoke_invite: "Invitation revoked", invite_accepted: "Invitation accepted",
  set_access_on: "Access enabled", set_access_off: "Access disabled",
  set_mfa_on: "Two-step sign-in required", set_mfa_off: "Two-step sign-in made optional",
};
const formatDate = new Intl.DateTimeFormat("en-NZ", { dateStyle: "medium", timeStyle: "short", timeZone: "Pacific/Auckland" });

export default async function Security({ access }: { access: NonNullable<Awaited<ReturnType<typeof getOwnerAccess>>> }) {
  const result = access.canManage ? await access.client.rpc("soulmarks_admin_security", { command: "list" }) : null;
  const directory = !result?.error ? result?.data as Directory | undefined : undefined;

  return <>
    <div className={styles.dashboardHeading}><div><small>Workspace / Security</small><h1>Security</h1></div></div>
    <div className={styles.dashboardSecondary}>
      <section className={styles.dashboardPanel}>
        <h2>Your account</h2>
        <p>{access.user.email}</p>
        <p>Authenticator sign-in is {access.mfaRequired ? "required" : "optional"} for your account.</p>
        <Link className={styles.secondary} href="/admin/reset-password/">Reset password</Link>
      </section>
      <section className={styles.dashboardPanel}>
        <h2>Other sign-ins</h2>
        <SessionControls/>
      </section>
    </div>
    {access.role === "owner" && <div className={styles.securitySections}>
      {!directory ? <section className={styles.dashboardPanel}>
        <h2>Admin users</h2>
        <p>{result?.error ? "Admin management could not be loaded. Verify again and retry." : "Verify with your authenticator to manage accounts and two-step sign-in."}</p>
        <Link className={styles.secondary} href="/admin/mfa/?security=1">Verify authenticator</Link>
      </section> : <>
        <section className={styles.dashboardPanel}>
          <h2>Invite an admin</h2>
          <p>Share the one-time code privately with the recipient and direct them to <Link href="/admin/accept/">Accept admin invitation</Link>. New admins are required to set up two-step verification.</p>
          <AdminControl command="invite" label="Create invitation">
            <label htmlFor="new-admin-email">Email address</label>
            <input id="new-admin-email" name="email" type="email" required maxLength={254}/>
          </AdminControl>
        </section>
        <section className={styles.dashboardPanel}>
          <h2>Admin users</h2>
          <ul className={styles.securityList}>
            {directory.accounts.map(account => <li key={account.email}>
              <div>
                <strong>{account.email}</strong>
                <p>{account.account_role === "owner" ? "Owner" : "Admin"}{account.is_self ? " · You" : ""} · {account.active ? "Active" : "Disabled"} · 2FA {account.mfa_required ? "required" : "optional"}</p>
              </div>
              <div className={styles.securityButtons}>
                {account.active && <AdminControl key={`mfa-${account.mfa_required}`} command="set_mfa" email={account.email}
                  enabled={!account.mfa_required} label={account.mfa_required ? "Make 2FA optional" : "Require 2FA"}
                  confirm={account.mfa_required ? "Allow password-only login for this account?" : undefined}/>}
                {account.account_role === "admin" && <AdminControl key={`access-${account.active}`} command="set_access" email={account.email}
                  enabled={!account.active} label={account.active ? "Disable access" : "Enable access"}
                  confirm={account.active ? "Disable this admin and revoke their sessions?" : undefined}/>}
              </div>
            </li>)}
          </ul>
        </section>
        {directory.invites.length > 0 && <section className={styles.dashboardPanel}>
          <h2>Pending invitations</h2>
          <ul className={styles.securityList}>
            {directory.invites.map(invite => <li key={invite.email}>
              <div><strong>{invite.email}</strong><p>Expires {formatDate.format(new Date(invite.expires_at))} NZ time</p></div>
              <AdminControl command="revoke_invite" email={invite.email} label="Revoke invitation"/>
            </li>)}
          </ul>
        </section>}
        <section className={styles.dashboardPanel}>
          <h2>Recent security activity</h2>
          {directory.activity.length ? <ul className={styles.securityList}>{directory.activity.map((event, index) => <li key={event.occurred_at + index}>
            <div><strong>{activityLabels[event.action] ?? event.action}</strong><p>{event.target_email}</p></div>
            <time dateTime={event.occurred_at}>{formatDate.format(new Date(event.occurred_at))} NZ time</time>
          </li>)}</ul> : <p>No security changes have been recorded yet.</p>}
        </section>
      </>}
    </div>}
  </>;
}

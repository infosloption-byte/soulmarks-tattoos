"use client";

import { useState } from "react";
import { signOutOtherSessions } from "./actions";
import styles from "./admin.module.css";

export default function SessionControls() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  return <>
    <p>End other admin sessions and keep this one open.</p>
    <button type="button" className={styles.secondary} disabled={pending} onClick={async () => {
      if (!window.confirm("Sign out other sessions?")) return;
      setPending(true);
      setStatus("");
      try {
        const result = await signOutOtherSessions();
        setStatus(result.error ?? "Other sessions have been revoked.");
      } catch {
        setStatus("Could not revoke other sessions. Try again.");
      } finally {
        setPending(false);
      }
    }}>{pending ? "Signing out…" : "Sign out other sessions"}</button>
    {status && <p role="status">{status}</p>}
  </>;
}

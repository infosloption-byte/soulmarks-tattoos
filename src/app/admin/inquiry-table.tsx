"use client";

import { useRef, useState, type FormEvent } from "react";
import { inquiryStatuses, isPhoneNumber, studioTimeZone, type Inquiry, type InquiryStatus } from "@/lib/insights/model";
import styles from "./admin.module.css";

const date = new Intl.DateTimeFormat("en-NZ", { dateStyle: "medium", timeStyle: "short", timeZone: studioTimeZone });

function inquiryPhone(inquiry: Inquiry) {
  return inquiry.phone || (isPhoneNumber(inquiry.contact) ? inquiry.contact : "");
}

export default function InquiryTable({ inquiries, empty, changeStatus }: {
  inquiries: Inquiry[];
  empty: string;
  changeStatus: (id: string, status: InquiryStatus, previous: InquiryStatus) => Promise<{ error?: string }>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<Inquiry | null>(null);
  const [status, setStatus] = useState<InquiryStatus>("new");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function open(inquiry: Inquiry) {
    setActive(inquiry);
    setStatus(inquiry.status);
    setError("");
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || busy || active.status === status) return;
    setBusy(true);
    setError("");
    try {
      const result = await changeStatus(active.id, status, active.status);
      if (result.error) setError(result.error);
      else dialog.current?.close();
    } catch {
      setError("Could not update the inquiry. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    {inquiries.length ? <div className={styles.tableScroll}>
      <table>
        <thead><tr>{["Customer", "Phone number", "Tattoo style", "Submitted", "Status", "Actions"].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{inquiries.map(inquiry => <tr key={inquiry.id}>
          <td><strong>{inquiry.name}</strong></td>
          <td>{inquiryPhone(inquiry) || "—"}</td>
          <td>{inquiry.style}</td>
          <td><time dateTime={inquiry.created_at}>{date.format(new Date(inquiry.created_at))}</time></td>
          <td><span className={styles.inquiryStatus} data-status={inquiry.status}>{inquiryStatuses[inquiry.status]}</span></td>
          <td><button className={styles.secondary} type="button" aria-label={"View inquiry from " + inquiry.name} onClick={() => open(inquiry)}>View</button></td>
        </tr>)}</tbody>
      </table>
    </div> : <p>{empty}</p>}
    <dialog className={styles.projectDialog} ref={dialog} aria-labelledby="inquiry-title"
      onCancel={event => { if (busy) event.preventDefault(); }} onClose={() => setActive(null)}>
      {active && <><div className={styles.portfolioTools}>
        <h2 id="inquiry-title">{active.name}</h2>
        <button type="button" className={styles.secondary} disabled={busy} aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <dl className={styles.inquiryDetails}>
        <div><dt>Submitted (Auckland)</dt><dd>{date.format(new Date(active.created_at))}</dd></div>
        <div><dt>Source</dt><dd>{active.source_path === "/" ? "Homepage" : "Contact page"}</dd></div>
        <div><dt>Phone number</dt><dd>{inquiryPhone(active) || "Not provided"}</dd></div>
        <div><dt>Email or other contact</dt><dd>{active.contact && active.contact !== inquiryPhone(active) ? active.contact : "Not provided"}</dd></div>
        <div><dt>Tattoo style</dt><dd>{active.style}</dd></div>
        <div><dt>Placement</dt><dd>{active.placement || "To discuss"}</dd></div>
        <div><dt>Approximate size</dt><dd>{active.size || "To discuss"}</dd></div>
        <div className={styles.inquiryIdea}><dt>Tattoo idea</dt><dd>{active.idea}</dd></div>
      </dl>
      <form className={styles.portfolioForm} onSubmit={submit}>
        <label>Status<select value={status} disabled={busy} onChange={event => setStatus(event.target.value as InquiryStatus)}>
          {Object.entries(inquiryStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.projectDialogActions}>
          <button type="submit" className={styles.primary} disabled={busy || active.status === status}>{busy ? "Saving…" : "Update status"}</button>
        </div>
      </form></>}
    </dialog>
  </>;
}

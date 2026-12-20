"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { tattooTypes } from "@/lib/portfolio/tattoo-types";
import { isPhoneNumber } from "@/lib/insights/model";
const styles: Record<string,string> = { blackgrey:"Black & grey", blackwork:"Blackwork", fine:"Fine line", geometry:"Geometric" };
export function Consultation() {
  const form = useRef<HTMLFormElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [submission, setSubmission] = useState(0);
  const [pending, setPending] = useState(false);
  const request = useRef<{ payload: string; id: string } | null>(null);
  const sending = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const idea = form.current?.elements.namedItem("idea");
    const style = form.current?.elements.namedItem("style");
    if (params.has("concept") && idea instanceof HTMLTextAreaElement) {
      idea.value = "I am interested in a design inspired by " + (params.get("concept") || "").slice(0,100) + ". ";
      if (style instanceof HTMLSelectElement && styles[params.get("style") || ""]) style.value = styles[params.get("style") || ""];
    }
  }, []);
  useEffect(() => {
    if (submission > 0) { messageBox.current?.focus(); messageBox.current?.select(); }
  }, [submission]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const data = new FormData(event.currentTarget);
    const details = Object.fromEntries(["name", "contact", "phone", "style", "placement", "size", "idea"]
      .map(field => [field, String(data.get(field) ?? "").trim()]));
    if (!details.name || !details.idea) {
      setStatus("Enter your name and describe your tattoo idea.");
      return;
    }
    if (details.phone && !isPhoneNumber(details.phone)) {
      setStatus("Enter a phone number with 7 to 15 digits, or leave it blank.");
      return;
    }
    const payload = JSON.stringify(details);
    if (request.current?.payload !== payload) request.current = { payload, id: crypto.randomUUID() };
    sending.current = true;
    setPending(true);
    setStatus("Submitting your enquiry…");
    const prepared = ["Hi Soulmarks Tattoos! I would like to enquire about a tattoo.",
      "Name: " + details.name, ...(details.contact ? ["Email: " + details.contact] : []),
      ...(details.phone ? ["Phone: " + details.phone] : []),
      "Style: " + details.style, "Placement: " + (details.placement || "To discuss"),
      "Size: " + (details.size || "To discuss"), "Idea: " + details.idea,
      "Could we discuss pricing and availability?"].join("\n");
    try {
      const response = await fetch("/api/inquiries/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, id: request.current.id, source_path: location.pathname }),
      });
      const result = await response.json();
      setStatus(response.ok && result.ok
        ? "Your enquiry was submitted to the studio. You can also follow up via WhatsApp or Instagram."
        : (result.error || "Your enquiry could not be submitted.") + " You can still contact the studio directly below.");
    } catch {
      setStatus("Your enquiry could not be submitted. Try again or contact the studio directly below.");
    } finally {
      setMessage(prepared);
      setSubmission(value => value + 1);
      sending.current = false;
      setPending(false);
    }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(message); setStatus("Message copied. Open Instagram to send it."); }
    catch { messageBox.current?.focus(); messageBox.current?.select(); setStatus("Select and copy the message manually."); }
  }
  return <form ref={form} className="form consult" id="enquiry" method="post" action="/api/inquiries/"
    aria-label="Tattoo consultation" aria-describedby="enquiryHint" onSubmit={submit}>
    <div className="consult-head"><span>Consultation card</span><svg className="consult-monogram" xmlns="http://www.w3.org/2000/svg" viewBox="360 292 190 292" width="28" height="43" aria-hidden="true" focusable="false"><g fill="#fa2028"><path d="M413 307 428 318Q452 277 479 318L495 307V359L470 376V332Q450 311 438 334V370L413 354Z"/><path d="M365 348 543 454 520 470V548L498 565V456L390 391V532L365 551V458L372 452V371Z"/><path d="M410 429 437 446V541Q452 566 470 540V461L495 477V570L481 560Q452 595 425 560L413 570V448L406 443Z"/><path d="M476 390 543 348 536 372V548L514 535V394L491 409Z"/></g></svg></div>
    <label>Your name<input name="name" autoComplete="name" required placeholder="Name" maxLength={80}/></label>
    <div className="two">
      <label>Phone number (optional)<input name="phone" type="tel" autoComplete="tel" placeholder="e.g. 021 123 4567" maxLength={40}/></label>
      <label>Email (optional)<input name="contact" type="email" autoComplete="email" placeholder="you@example.com" maxLength={120}/></label>
    </div>
    <div className="two"><label>Style<select name="style" id="style"><option>Not sure yet</option>{tattooTypes.map(([id, label]) => <option key={id}>{label}</option>)}<option>Other / custom</option></select></label><label>Placement<input name="placement" placeholder="e.g. forearm" maxLength={120}/></label></div>
    <label>Approximate size<input name="size" placeholder="e.g. 8 cm" maxLength={80}/></label>
    <label>Your idea<textarea name="idea" required placeholder="Tell us about the tattoo you have in mind…" maxLength={1000}/></label>
    <button className="btn" type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit tattoo enquiry ↗"}</button>
    <p className="hint" id="enquiryHint">Your details go to the studio so staff can respond. Submitting this card does not confirm an appointment.</p>
    <output id="status" role="status" aria-live="polite">{status}</output>
    <div id="messageArea" hidden={submission === 0}><label>Copy this message<textarea id="message" readOnly ref={messageBox} value={message}/></label><div className="actions">
      <a className="btn" id="sendWhatsApp" href={message ? "https://wa.me/64220198928?text=" + encodeURIComponent(message) : "https://wa.me/64220198928"} target="_blank" rel="noopener">Send on WhatsApp ↗</a>
      <button type="button" className="btn ghost" id="copy" onClick={copy}>Copy message</button>
      <a className="btn" href="https://www.instagram.com/soulmarks_tattoo/" target="_blank" rel="noopener">Open Instagram ↗</a>
    </div></div>
  </form>;
}

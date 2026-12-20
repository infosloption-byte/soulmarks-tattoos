"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
const styles: Record<string,string> = { blackgrey:"Black & grey", blackwork:"Blackwork", fine:"Fine line", geometry:"Geometric" };
export function Consultation() {
  const form = useRef<HTMLFormElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [submission, setSubmission] = useState(0);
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
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = new FormData(event.currentTarget);
    setMessage(["Hi Soulmarks Tattoos! I would like to enquire about a tattoo.","Name: "+v.get("name"),"Style: "+v.get("style"),"Placement: "+(v.get("placement")||"To discuss"),"Size: "+(v.get("size")||"To discuss"),"Idea: "+v.get("idea"),"Could we discuss pricing and availability?"].join("\n"));
    setStatus("Your enquiry is ready. Send it via WhatsApp, or copy it to Instagram.");
    setSubmission(value => value + 1);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(message); setStatus("Message copied. Open Instagram to send it."); }
    catch { messageBox.current?.focus(); messageBox.current?.select(); setStatus("Select and copy the message manually."); }
  }
  return <form ref={form} className="form consult" id="enquiry" aria-label="Tattoo consultation" aria-describedby="enquiryHint" onSubmit={submit}>
    <div className="consult-head"><span>Consultation card</span><svg className="consult-monogram" xmlns="http://www.w3.org/2000/svg" viewBox="360 292 190 292" width="28" height="43" aria-hidden="true" focusable="false"><g fill="#fa2028"><path d="M413 307 428 318Q452 277 479 318L495 307V359L470 376V332Q450 311 438 334V370L413 354Z"/><path d="M365 348 543 454 520 470V548L498 565V456L390 391V532L365 551V458L372 452V371Z"/><path d="M410 429 437 446V541Q452 566 470 540V461L495 477V570L481 560Q452 595 425 560L413 570V448L406 443Z"/><path d="M476 390 543 348 536 372V548L514 535V394L491 409Z"/></g></svg></div>
    <label>Your name<input name="name" autoComplete="name" required placeholder="Name" maxLength={80}/></label>
    <div className="two"><label>Style<select name="style" id="style"><option>Not sure yet</option><option>Black &amp; grey</option><option>Blackwork</option><option>Fine line</option><option>Geometric</option><option>Other / custom</option></select></label><label>Placement<input name="placement" placeholder="e.g. forearm" maxLength={120}/></label></div>
    <label>Approximate size<input name="size" placeholder="e.g. 8 cm" maxLength={80}/></label>
    <label>Your idea<textarea name="idea" required placeholder="Tell us about the tattoo you have in mind…" maxLength={1000}/></label>
    <button className="btn" type="submit">Prepare tattoo enquiry ↗</button>
    <p className="hint" id="enquiryHint">This prepares a message for WhatsApp or Instagram. No data is submitted to a server and no appointment is confirmed.</p>
    <output id="status" role="status" aria-live="polite">{status}</output>
    <div id="messageArea" hidden={submission === 0}><label>Copy this message<textarea id="message" readOnly ref={messageBox} value={message}/></label><div className="actions">
      <a className="btn" id="sendWhatsApp" href={message ? "https://wa.me/64220198928?text=" + encodeURIComponent(message) : "https://wa.me/64220198928"} target="_blank" rel="noopener">Send on WhatsApp ↗</a>
      <button type="button" className="btn ghost" id="copy" onClick={copy}>Copy message</button>
      <a className="btn" href="https://www.instagram.com/soulmarks_tattoo/" target="_blank" rel="noopener">Open Instagram ↗</a>
    </div></div>
  </form>;
}

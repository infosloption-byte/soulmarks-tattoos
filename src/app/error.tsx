"use client";
import { useEffect } from "react";
export default function ErrorPage({ reset }: { error: Error & {digest?:string}; reset:()=>void }) {
  useEffect(()=>{document.documentElement.classList.remove("loading");},[]);
  return <main className="wrap release-error" id="home" tabIndex={-1} role="alert">
    <img className="error-logo" src="/assets/logo-emblem.webp" width="76" height="76" alt="Soulmarks Tattoos"/>
    <div className="eyebrow">Something went wrong</div><h1>Try again.</h1>
    <p>We could not display this page. Try again or return to the homepage.</p>
    <div className="actions"><button type="button" className="btn" onClick={reset}>Try again ↗</button><a href="/" className="btn ghost">Back home ↗</a></div>
  </main>;
}

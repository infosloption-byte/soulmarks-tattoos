"use client";
import { useEffect, useRef, useState } from "react";
const links = [
  { href: "/", label: "Home", route: "" },
  { href: "/works/", label: "Our work", route: "works" },
  { href: "/studio/", label: "The studio", route: "studio" },
  { href: "/process/", label: "The process", route: "process" },
  { href: "/contact/", label: "Contact", route: "contact" },
];
export function Navigation({ route }: { route: string }) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const active = route.split("/")[0];
  useEffect(() => {
    const query = window.matchMedia("(max-width:1200px)");
    const resize = () => setOpen(false);
    query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const saved = root.style.overflowY;
    if (window.matchMedia("(max-width:1200px)").matches) root.style.overflowY = "hidden";
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); }
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    const focusOutside = (event: FocusEvent) => { if(event.target instanceof Node && !nav.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("focusin", focusOutside);
    return () => {
      root.style.overflowY = saved;
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", focusOutside);
    };
  }, [open]);
  return <header className="top"><nav ref={nav} className="wrap nav" aria-label="Main navigation">
    <a className="brand" href="/"><img src="/assets/logo-emblem.webp" width={256} height={256} alt="Soulmarks Tattoo Studio emblem"/><div><strong>SOULMARKS</strong><small>TATTOOS / STUDIO</small></div></a>
    <button ref={toggle} className="menu" type="button" aria-expanded={open} aria-controls="navlinks" onClick={() => setOpen(value => !value)}>Menu <span aria-hidden="true">☰</span></button>
    <div className={open ? "navlinks open" : "navlinks"} id="navlinks">
      {links.map(link => <a key={link.href} href={link.href} aria-current={active === link.route ? "page" : undefined} onClick={() => setOpen(false)}>{link.label}</a>)}
      <a className="mobile-book" href="/contact/#book" onClick={() => setOpen(false)}>Start a tattoo ↗</a>
    </div>
    <a className="btn" href="/contact/#book">Start a tattoo ↗</a>
  </nav></header>;
}

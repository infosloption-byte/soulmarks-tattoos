"use client";
import { useEffect } from "react";
import { recordPageView } from "./traffic";

type SiteWindow = Window & { __soulmarksBoot?: boolean };
export function SiteInteractions() {
  useEffect(() => {
    const w = window as SiteWindow;
    // Original scripts rely on full-document navigation. Keep the original
    // native anchors and load the scripts once, after React hydration.
    if (w.__soulmarksBoot || !document.querySelector('.menu')) return;
    w.__soulmarksBoot = true;
    recordPageView();
    function append(src: string, onload?: () => void) {
      const script = document.createElement("script");
      script.src = src;
      script.async = false;
      if (onload) script.addEventListener("load", onload, { once: true });
      script.addEventListener("error", () => {
        document.documentElement.classList.remove("loading");
        console.error("Soulmarks script failed to load:", src);
      }, { once: true });
      document.body.appendChild(script);
    }
    append("/assets/site-bundle.js?v=0610", () => {
      document.documentElement.dataset.soulmarksReady = "true";
      if (document.readyState === "complete") document.documentElement.classList.remove("loading");
    });
  }, []);
  return null;
}

import { publicPagePattern, uuidPattern } from "@/lib/insights/model";

type Session = { id: string; activeAt: number; source: string };
const storageKey = "soulmarks-visit";
const inactivity = 30 * 60 * 1000;

function arrivalSource() {
  const campaign = new URLSearchParams(location.search).get("utm_source")?.toLowerCase();
  let host = "";
  try { host = new URL(document.referrer).hostname.toLowerCase(); } catch {}
  if (host === location.hostname) host = "";
  if (campaign === "instagram" || /(^|\.)instagram\.com$/.test(host)) return "Instagram";
  if (campaign) return "Campaign";
  if (/^(www\.)?(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host)) return "Search";
  if (/(^|\.)(facebook\.com|tiktok\.com|pinterest\.com|reddit\.com|youtube\.com|x\.com|t\.co)$/.test(host)) return "Social";
  return host ? "Referral" : "Direct";
}

export function recordPageView() {
  const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (browser.doNotTrack === "1" || browser.globalPrivacyControl || !publicPagePattern.test(location.pathname)) return;
  const now = Date.now();
  let visit: Session = { id: crypto.randomUUID(), activeAt: now, source: arrivalSource() };
  try {
    const previous: Session | null = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (previous && uuidPattern.test(previous.id) && typeof previous.activeAt === "number" &&
        now >= previous.activeAt && now - previous.activeAt < inactivity) {
      visit = { ...previous, activeAt: now };
    }
    sessionStorage.setItem(storageKey, JSON.stringify(visit));
  } catch {
    // A page view still counts when browser storage is unavailable.
  }
  void fetch("/api/analytics/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: crypto.randomUUID(), session: visit.id, path: location.pathname, source: visit.source }),
    keepalive: true,
  }).catch(() => {});
}

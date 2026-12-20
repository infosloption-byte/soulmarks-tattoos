"use client";
export default function GlobalError({reset}: {error:Error & {digest?:string};reset:()=>void}) {
  return <html lang="en-NZ"><head><title>Soulmarks Tattoos — Try again</title><meta name="robots" content="noindex"/><link rel="stylesheet" href="/assets/site.css?v=0600"/></head>
    <body><main className="wrap release-error" role="alert"><img className="error-logo" src="/assets/logo-emblem.webp" width="76" height="76" alt="Soulmarks Tattoos"/><div className="eyebrow">Something went wrong</div><h1>Try again.</h1><p>We could not display this page. Try again or return to the homepage.</p><div className="actions"><button type="button" className="btn" onClick={reset}>Try again ↗</button><a href="/" className="btn ghost">Back home ↗</a></div></main></body></html>;
}

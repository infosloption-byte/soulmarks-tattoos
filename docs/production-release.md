# Soulmarks Tattoos v0.6.0 — production operation and release guide

## Architecture
Next.js 16.5.3 App Router, React and TypeScript, Node 22. Static public routes and generated SEO reference files. No database, API submission, payments, administration, or appointment confirmation. Original source HTML is still a required build input, not obsolete; keep assets/site-runtime.js and media.js. Do not delete or rewrite the accepted reference HTML. Existing assets/site.js remains historical reference and is not executed by the React site.

## Deploy
Repository: infosloption-byte/soulmarks-tattoos. Vercel project: soulmarks-tattoos. Production: https://soulmarks-tattoos.vercel.app/. Use a development branch, build, check the protected preview and release via a non-forced fast-forward of main. Production environment generates index/follow and the canonical sitemap. Preview uses noindex, disallow and CSP report-only. Never disable preview authentication for tests.

## Reproduction and checks
Use Node 22. npm install; npm audit --audit-level=high; npm run build; npm run typecheck. Start with npm run start. In another terminal run npm run test:release (BASE_URL can be set to production or an accessible preview; EXPECT_PREVIEW=1 for preview), and npx playwright install --with-deps chromium webkit then npm test. Playwright suite includes page, navigation, portfolio, popup, downloads, responsive layout, consultation and SEO regression tests. HTTP smoke checks cannot replace actual browser testing. Lighthouse runs should use the same device, network and location; report medians of 3+ runs and do not infer field Core Web Vitals from lab measurements.

## Security and caching
Production enforces CSP, X-Frame-Options DENY, nosniff, strict-origin-when-cross-origin and a restricted Permissions-Policy; Vercel provides HSTS. Static Next.js hydration and approved inline style attributes require unsafe-inline in script/style directives, but unsafe-eval is not allowed. No third-party analytics or embedded frames. External WhatsApp, Instagram and Maps links remain regular navigation; Google Fonts CSS and font origins are allowed. Preview uses CSP report-only. A nonce-only policy would require a separate architecture change and validation. Public assets/media have a one-hour browser TTL with revalidation; no immutable cache on mutable source paths. Framework-generated hashed files retain default caching, HTML and SEO resources remain revalidatable. Change a version query or use a new filename when replacing a public asset.

## Content edits
Update approved source HTML, assets/media.js, src/lib/seo.ts and relevant verified data together. Real Oni Flame is the only real studio project currently published; concepts and sample animation are labelled. Do not invent an address, hours, reviews or artist identities. Keep original media downloads available. Run prepare/build and verify updated AI resources. The requested replacement homepage MP4 is still pending the confirmed binary file in GitHub.

## Rollback
Last accepted production commit: 727707714734aed8907f5d34a972895dbd3c8a94, deployment dpl_D82Z3g2HWnJs9xcrJjYcRkT1faZR. Roll back using that deployment in the Vercel dashboard if needed, then restore main through a reviewed revert commit. Re-enable normal production assignment as appropriate; do not force-push main. Keep the release/v0.6.0 branch as a release reference.

## External follow-up
Google Search Console owner verification and sitemap submission, exact address/hours confirmation, actual indexing and AI answer inclusion, platform social sharing checks, independent schema validation, field performance and accessibility evaluation. None are guaranteed by successful HTTP tests.

## Browser correction
The preloader and deferred compatibility runtime are scoped independently; the generated bundle uses cache version 0601. This prevents global identifier collisions and preserves scroll progress, reveal effects and media fallback.

# Soulmarks Tattoos v0.6.1 — production operation and release guide

## Architecture
Next.js 16.5.3 App Router, React and TypeScript, Node 22. Static public routes and generated SEO reference files. No database, API submission, payments, administration, or appointment confirmation. Original source HTML is still a required build input, not obsolete; keep assets/site-runtime.js and media.js. Do not delete or rewrite the accepted reference HTML. Existing assets/site.js remains historical reference and is not executed by the React site.

## Deploy
Repository: infosloption-byte/soulmarks-tattoos. Vercel project: soulmarks-tattoos. Production: https://soulmarks-tattoos.vercel.app/. Use a development branch, build, check the protected preview and release via a non-forced fast-forward of main. Production environment generates index/follow and the canonical sitemap. Preview uses noindex, disallow and CSP report-only. Never disable preview authentication for tests.

## Reproduction and checks
Use Node 22. npm install; npm audit --audit-level=high; npm run build; npm run typecheck. Start with npm run start. In another terminal run npm run test:release (BASE_URL can be set to production or an accessible preview; EXPECT_PREVIEW=1 for preview), and npx playwright install --with-deps chromium webkit then npm test. Playwright suite includes page, navigation, portfolio, popup, downloads, responsive layout, consultation and SEO regression tests. HTTP smoke checks cannot replace actual browser testing. Lighthouse runs should use the same device, network and location; report medians of 3+ runs and do not infer field Core Web Vitals from lab measurements.

## Security and caching
Production enforces CSP, X-Frame-Options DENY, nosniff, strict-origin-when-cross-origin and a restricted Permissions-Policy; Vercel provides HSTS. Static Next.js hydration and approved inline style attributes require unsafe-inline in script/style directives, but unsafe-eval is not allowed. No third-party analytics or embedded frames. External WhatsApp, Instagram and Maps links remain regular navigation; Google Fonts CSS and font origins are allowed. Preview uses CSP report-only. A nonce-only policy would require a separate architecture change and validation. Public assets/media have a one-hour browser TTL with revalidation; no immutable cache on mutable source paths. Framework-generated hashed files retain default caching, HTML and SEO resources remain revalidatable. Change a version query or use a new filename when replacing a public asset.

## Content edits
Update approved source HTML, assets/media.js, src/lib/seo.ts and relevant verified data together. Real Oni Flame is the only real studio project currently published; concepts and sample animation are labelled. Do not invent an address, hours, reviews or artist identities. Keep original media downloads available. Run prepare/build and verify updated AI resources. The homepage uses the landscape studio film. The portfolio keeps the portrait studio reel.

## Rollback
The rollback point for v0.6.1 is commit `3a7eb8d30761f2f31cd8f4fd79ff826f8312a270` on deployment `dpl_DS7FYrpQWwacsAtUPWgyGDKQVbB5`. Roll back using that deployment in the Vercel dashboard if needed, then restore main through a reviewed revert commit. Re-enable normal production assignment as appropriate; do not force-push main. Keep the release/v0.6.0 branch as a release reference.

## External follow-up
Google Search Console owner verification and sitemap submission, exact address/hours confirmation, actual indexing and AI answer inclusion, platform social sharing checks, independent schema validation, field performance and accessibility evaluation. None are guaranteed by successful HTTP tests.

## Browser correction
The preloader and deferred compatibility runtime are scoped independently; the generated bundle uses cache version 0601. This prevents global identifier collisions and preserves scroll progress, reveal effects and media fallback.

## v0.6.1 changes

- The shared footer shows the linked developer credit beside the copyright. The footer test checks the credit and uses a separate locator for Back to top.
- The 1080 × 608 homepage film uses a fast-start H.264/AAC encode with the original 9-second duration and a 26 KB WebP poster. The film is 2,071,572 bytes, down from 4,855,285 bytes for the supplied original. The player retains `preload="none"`, supports inline playback, and includes an English WebVTT track and a text description.
- The booking redirect runs in Next.js on both local and Vercel builds. Related-project cards open one preview dialog. Portfolio controls use accessible names that include their visible text. Small text on Process and Contact meets the audited contrast threshold through localized color and opacity changes.

## v0.6.1 verification

- Node 22 production build and TypeScript passed. The dependency audit reported zero vulnerabilities.
- The release smoke suite passed 36 checks, including the 10 public pages, branded 404s, canonical metadata, redirects, and MP4 byte ranges.
- Playwright passed 70 tests across desktop Chromium and iPhone-sized Chromium emulation. The suite covered keyboard navigation, focus restoration, reduced motion, the developer credit, and video playback without an initial MP4 request.
- axe-core reported zero violations across the 10 public pages and branded 404 for the WCAG 2.0 and 2.1 A and AA rule sets used. The scan covered the rendered pages in desktop Chromium. Browser emulation and automated scans have a narrower scope than physical-device and assistive-technology testing.
- The protected Vercel preview returned the new landscape source and captions on the homepage, the portrait source on Our Work, one preview dialog on the Oni Flame page, and the linked developer credit.

### Homepage Lighthouse comparison

Lighthouse 13.9.1, three runs per build and device profile. Medians compare the prior production commit and the v0.6.1 production build on localhost. Both profiles used the same browser and throttling preset for the before and after runs. The audit environment used fallback fonts for both builds. Layout shift was zero in both profiles. These are lab measurements.

| Profile | Performance | Largest Contentful Paint | Total Blocking Time | Page transfer | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mobile | 70 → 82 | 0.84 s → 0.82 s | 3097 ms → 720 ms | 431 KiB → 406 KiB | 100 | 96 | 100 |
| Desktop | 79 → 80 | 0.57 s → 0.52 s | 426 ms → 421 ms | 400 KiB → 375 KiB | 100 | 96 | 100 |

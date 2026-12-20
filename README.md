# Soulmarks Tattoos v0.2.0

Static multi-page website. Preview using `python -m http.server 8000`. Add studio-approved media to `media/` and list paths in `assets/media.js`. Project galleries accept image, video and concept entries. Featured videos appear on home and works pages. Current artwork is illustrative, not completed client work. New Lynn is the locality, not a verified street address.

## v0.3.0 Flash wall
Reconstructed from the supplied Claude screenshots and transcript. Uses Anton, Pirata One, IBM Plex Mono and Inter from Google Fonts with system fallbacks; all project media and booking behavior remain intact. Reference mobile layout is left-aligned. Actual client media still needs to be supplied.

## v0.3.1
Separate studio and process pages, FAQs and general NZ health guidance, compact headers and responsive inline headings. Studio photos and artist profiles use approved data in assets/media.js. The brand preview is an original animation, not actual studio work. Replace featured video data when real footage is available.

## v0.3.7
Four-column desktop archive, consolidated contact with legacy book redirect, mixed media lightbox, share URLs and per-item downloads. Existing concepts are downloadable SVGs; the MP4 is a labelled brand sample, not client footage. Add approved images and videos in assets/media.js. External downloads require CORS; set download:false to disable.

## v0.3.8
Real studio photograph, original 9:16 studio reel (H.264/AAC with fast-start), and Oni Flame black-and-grey project with three photographs. Existing artwork remains labelled as concepts. Real studio media supplied by the owner. Studio history and artist profiles still need confirmed details. The reel is not associated with a particular project unless confirmed.


## v0.3.9
Simplified Process and Contact opening headings; retained all six steps, consultation form and booking anchor.


## v0.4.0
Shared project preview slider on Home and Our Work, including real Oni Flame photos, mixed media, controls, thumbnails and optional detail navigation. Restored the landscape homepage player; existing reel stays active until replacement MP4 is uploaded intact.


## v0.4.1
Process page uses section 01, moves introductory copy into the right side of the pagehead, and removes the redundant journey header. Contact restores the branded compact pagehead with one main heading, retaining the consultation form and booking anchor.


## v0.4.2
Unified the homepage, Work, Studio, Process and Contact H1 typography with one shared responsive size scale based on the homepage hero. Main titles wrap rather than shrink independently; secondary headings retain their existing fit behavior.


## v0.5.0 — Next.js migration preview
Next.js 16 App Router, React and TypeScript. Statically generated public routes, no custom backend or database. This first parity release preserves the accepted v0.4.2 HTML source as build-time content fixtures, with shared server-rendered React components and the original CSS, media, fonts, and interaction scripts. The prepare script copies the exact existing assets into public/ and generates typed page data. The original native document navigation remains intentional for script compatibility. Run npm install, npm run dev or npm run build; run npm run typecheck and npx playwright install before npm test. The old homepage reel is unchanged because the replacement binary has not been uploaded intact. Preview must pass regression and visual review before production promotion.


## v0.5.1 — native React interactions, first pass
Shared navigation, portfolio filters and image/video preview, and consultation form now use typed React components and state. Existing markup, labels, style rules, links and media remain unchanged. The compatibility runtime still owns project detail media viewers, featured/studio media fallback, heading fitting and scroll effects; those are intentionally deferred to keep changes small. The original v0.4.2 HTML and scripts remain reference fixtures. No backend or database.


## v0.5.2 — media optimization
Native React project detail gallery and full-screen viewer, keyboard/touch navigation, deep links, share fallback and original-file downloads. Shared image/video component uses Next.js responsive WebP optimization at quality 85 for studio and real project photos, with original-file fallback, explicit intrinsic dimensions, and lazy thumbnails. SVG concepts, source files, static page content and original CSS remain unchanged. Project video elements use preload=none; the homepage wide reel is unchanged. A remaining compatibility script handles scroll effects, heading fit and studio/featured fallback. Browser and performance acceptance testing required before promotion.


## v0.5.3 — technical and local SEO
Next.js metadata for all ten routes, production canonical URLs (query/hash variants resolve to the base page), Open Graph and Twitter/X share metadata, en-NZ locale, generated sitemap and environment-aware robots directives. JSON-LD graph uses TattooParlor, WebSite, WebPage, BreadcrumbList, ItemList and CreativeWork with accurate distinction between real Oni Flame work and illustrative concepts. No street address, hours, price, ratings or artist identity added; local rich-result eligibility cannot be established until a complete physical address is confirmed. WhatsApp is an enquiry channel, not an automated booking service. Preview deployments noindex and disallow crawling; production allows crawling. Legacy index.html routes redirect to canonical trailing-slash URLs. Google Search Console URL-prefix property and sitemap submission require owner verification; no indexing/ranking promise. No visible content or CSS changes.


## v0.5.4 — AI-readable SEO
Static Next.js route handlers publish /llms.txt, /llms-full.txt, /business.json, /portfolio.json and ten Markdown companion documents at /ai/*.md. Summaries reuse the approved SEO and media data; process steps and FAQs are extracted from the public page source. Canonical HTML remains the authoritative content and existing sitemap entries are unchanged. Markdown alternates and describedby link support discovery. Explicit search-crawler allow rules preserve the existing wildcard production policy; no change is made to model-training permissions. Preview remains noindex and disallow. llms.txt is a community proposal, not a ranking guarantee; Google Search does not use it. No backend, database or visible layout changes.


## v0.5.5 — performance and accessibility
Preserve the approved layouts and assets. Combine the media manifest and compatibility runtime into a single deferred generated asset. Release the existing branded loading overlay on DOM readiness, with a 450 ms fallback instead of 1600 ms. Cache scroll extent until layout changes; retain heading fit and reveal behavior. Add skip-target focus, keyboard activation for the main image stage, focus return on deep-linked viewer closure, accessible filter announcements, form description/autofill and video labels. Honor reduced-motion settings globally and strengthen focus-visible outlines. Ordinary page styling is unchanged except transient loader timing. Browser and audit checks are required before production release.


## v0.5.6 — responsive refinements
Main gallery images explicitly use intrinsic height and bounded width, with mobile grid sizing and a constrained preview stage. Every project detail has a visible back link above the gallery and a related-project section reusing the archive cards and preview dialog, excluding itself and prioritizing matching categories. Footer content and contact cards are centered at the existing phone breakpoint (480px); footer back-to-top aligns right and contact identifiers are emphasized. The consultation monogram uses the existing vector paths inline at a larger size, without raster conversion. Desktop/tablet footer and contact styling remain unchanged.


### v0.5.6 revision 2
The gallery frame now uses an explicit media aspect ratio, a viewport-relative height cap (560px maximum on desktop), and an absolutely positioned media interior. This prevents intrinsic dimensions from expanding the frame. A fixed vertical grid gap and explicit section padding separate project information, related cards and mini CTA. Footer phone breakpoint now covers widths up to 767px; tablets 768px and above retain their existing footer rules. Related cards are direct grid children. Popup sizing is untouched.


### v0.5.6 revision 3
The collapsed navigation uses bold Inter at 18–24px, with active route text and divider in the existing brand red. The existing 1200px menu breakpoint, scrollable menu, booking CTA, keyboard controls, desktop navigation and route matching are retained.


### v0.5.6 revision 4
The existing collapsed menu now occupies the entire dynamic viewport, with the brand and a persistent Close control at the top. Links retain the approved bold typography and active red style. The menu scrolls independently, locks page scrolling, cycles keyboard focus within navigation, closes via Escape or selecting a link, and preserves desktop navigation at widths above 1200px.


## v0.6.0 — final production optimization
Production security headers and compatible CSP; one-hour revalidating cache for mutable assets/media; branded 404 and error recovery; Node HTTP release smoke suite and additional Playwright regression coverage; maintenance and rollback guide in docs/production-release.md. Existing static source and compatibility runtime remain required and approved layouts are unchanged. Review the actual verification evidence and outstanding external checks before claiming full compliance.

### v0.6.0 browser correction
Isolate the inline loading script and generated compatibility runtime in separate closures to eliminate a browser global identifier collision. Version the regenerated bundle to bypass cached copies. No visual changes.

## v0.6.1

The homepage now serves the optimized landscape studio film with a deferred MP4, poster and caption track. This release preserves the linked developer credit and fixes the booking redirect, duplicate project preview dialog, and accessibility issues found during verification. See [the production release guide](docs/production-release.md) for the audit results and rollback point.


## v0.7.0

The existing Next.js app now includes the owner admin foundation. A production Supabase project supplies owner membership and authenticator-app verification. The protected dashboard lists the live portfolio. Follow the [admin setup guide](docs/admin-setup.md) to enable access on the existing Vercel project.

## v0.7.1

The owner admin can manage portfolio drafts, upload gallery media, and publish or archive projects. The public archive, project pages, sitemap and portfolio reference feeds use the published snapshots. See [the admin guide](docs/admin-setup.md) for the workflow.

# Technical SEO release checklist

Production canonical origin: https://soulmarks-tattoos.vercel.app/

- Inspect all ten titles, descriptions, canonicals, OG and Twitter tags.
- Check sitemap.xml contains only the ten canonical public pages; no query variants, previews or redirects.
- Confirm robots.txt allows production crawling and lists sitemap.xml; preview has noindex and disallow.
- Check JSON-LD with Schema Markup Validator and Google Rich Results Test. Full physical address is unconfirmed; do not invent missing fields or promise local rich results.
- Verify legacy index.html and /book/ redirects.
- Use Google Search Console URL-prefix property (HTTPS production origin). Owner must verify ownership using a supported method, e.g. HTML meta verification token provided through Search Console. Submit sitemap.xml and request inspection of representative canonical routes. Do not claim indexing until Search Console confirms it.
- Confirm the real-world street address, business hours and Google Business Profile before completing location-specific fields. Only add independently approved details.
- Check social previews using platforms' sharing debuggers; metadata uses existing approved studio, tattoo and logo images. No external platform preview or search indexing is implied by HTML verification.

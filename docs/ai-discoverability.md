# AI discoverability checks

- Canonical HTML remains primary. Ten Markdown summaries, two text indexes, and two JSON resources are static public documents, not booking APIs.
- Check canonical links, media sources, business details, five project classifications, six journey steps, and eight published FAQs.
- Production allows search crawlers via robots.txt. Preview disallows all crawlers and has noindex. Explicit rules name OAI-SearchBot, PerplexityBot, Claude-SearchBot, Googlebot and bingbot; the prior wildcard policy is retained, including its treatment of training crawlers. Any training opt-out must be an explicit owner decision.
- Verify crawl accessibility after production release. No guaranteed inclusion in ChatGPT, Google AI Overviews or other generative answers.
- Google states that llms.txt is not used in Google Search; the files are optional reference material for tools that consume them.
- Official guidance: https://developers.openai.com/api/docs/bots ; https://docs.perplexity.ai/docs/resources/perplexity-crawlers ; https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler ; https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ; https://llmstxt.org/ .

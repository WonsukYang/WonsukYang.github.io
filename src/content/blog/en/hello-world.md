---
title: "Hello World — How This Blog Is Built for Search & AI"
description: "A quick tour of my bilingual English/Korean Astro blog with GitHub Pages, GA4 + Cloudflare analytics, SEO/AO metadata, and automated X/Threads/LinkedIn syndication."
pubDate: 2026-12-30
lang: en
translationKey: hello-world
tags:
  - meta
  - seo
  - astro
featured: true
tldr:
  - Built with Astro on GitHub Pages for fast static HTML and zero unnecessary JavaScript.
  - Supports bilingual English (/en/) and Korean (/ko/) publishing with hreflang linking.
  - Exposes structured data (JSON-LD), RSS feeds, llms.txt, llms-full.txt, and raw .md endpoints for AI search and agents.
  - Wired with optional GA4 + Cloudflare Web Analytics and a GitHub Action to syndicate posts to X, Threads, and LinkedIn.
faqs:
  - question: "How do I add a new post?"
    answer: "Run pnpm new-post \"Your Title\" --lang en (or ko), edit the generated Markdown file, set draft to false, and push to main."
  - question: "Does the blog automatically post to X, Threads, and LinkedIn?"
    answer: "Only when a post explicitly sets syndicate: true and the corresponding platform secrets are configured in GitHub Actions. You can also preview payloads safely with workflow_dispatch dry_run."
syndicate: false
---

Welcome to my new engineering blog! I built this site as a clean, fast home for notes on machine learning systems, inference optimization, and software engineering — published in both English and Korean.

## Why This Stack

Static HTML still wins for readability, durability, and search performance. Astro compiles Markdown and MDX straight to minimal HTML with built-in Shiki syntax highlighting and KaTeX math support:

$$
\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
$$

And a small code example:

```bash
pnpm new-post "My First Deep Dive" --lang en --translation-key first-deep-dive
```

## Built-In SEO, AO, and Analytics

| Capability | What's included |
| --- | --- |
| Bilingual SEO | `/en/` & `/ko/` routes, `hreflang`, canonical URLs, localized RSS, XML sitemap |
| AI / Answer Optimization | `llms.txt`, `llms-full.txt`, raw `.md` endpoints per post, `BlogPosting` & `FAQPage` JSON-LD, explicit AI bot rules in `robots.txt` |
| Analytics | Pluggable Google Analytics 4 (GA4) and cookie-free Cloudflare Web Analytics |
| Syndication | GitHub Action posting to X, Threads, and LinkedIn with dry-run & per-platform deduplication |

More technical notes coming soon.

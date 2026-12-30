# wonsukyang.github.io

Bilingual (**English + Korean**) technical blog built with **Astro**, deployed to **GitHub Pages**, and wired for:

- **Analytics**: Google Analytics 4 (GA4) + cookie-free Cloudflare Web Analytics
- **SEO**: `hreflang` (`en`, `ko`, `x-default`), canonical URLs, localized RSS, XML sitemap, Open Graph / Twitter Cards, Google / Naver / Bing verification meta tags
- **AO (AI / Answer / Agent Optimization)**: `/llms.txt`, `/llms-full.txt`, raw Markdown per post (`/en/blog/<slug>.md`, `/ko/blog/<slug>.md`), `BlogPosting` + `FAQPage` + `Person` + `BreadcrumbList` JSON-LD, explicit AI crawler rules in `/robots.txt`
- **Social Syndication**: GitHub Action ([.github/workflows/syndicate.yml](.github/workflows/syndicate.yml)) to cross-post to **X** (link-in-reply thread mode + UTM), **Threads**, and **LinkedIn**
- **Human-Written Verification**: Pangram verification badge rendered after every article, backed by [scripts/verify-pangram.mjs](scripts/verify-pangram.mjs) and [.github/workflows/pangram-verify.yml](.github/workflows/pangram-verify.yml)
- **Dynamic OG & Indexing**: Build-time per-post 1200×630 EN/KO OG images (`/og/<lang>/<slug>.png` via `satori` + `@resvg/resvg-js`), Related Posts matching by tags, citation meta tags, and automatic **IndexNow** pings ([scripts/indexnow.mjs](scripts/indexnow.mjs)) on deploy

---

## Local Development

```bash
pnpm install
pnpm dev
```

Create a new post scaffold:

```bash
pnpm new-post "My Post Title" --lang en --translation-key my-post
pnpm new-post "내 글 제목" --lang ko --translation-key my-post
```

Preview social syndication payloads locally (no API keys required):

```bash
DRY_RUN=true TARGET_POST=en/hello-world node scripts/syndicate.mjs
```

Build & type-check:

```bash
pnpm build
```

---

## Configuration Checklist

### 1. Update profile & social links

Edit [`src/config/site.ts`](src/config/site.ts) to fill in your `xHandle`, `xUrl`, `threadsUrl`, and `linkedinUrl` (used in the footer, About page, Twitter Cards, and JSON-LD `Person.sameAs`).

### 2. Analytics & Search Engine Verification (GitHub Repository Variables)

Go to **GitHub Repo → Settings → Secrets and variables → Actions → Variables** and add any you want enabled:

| Variable | Purpose |
| --- | --- |
| `PUBLIC_GA_MEASUREMENT_ID` | GA4 Measurement ID (e.g. `G-XXXXXXXXXX`) |
| `PUBLIC_CF_ANALYTICS_TOKEN` | Cloudflare Web Analytics site token |
| `PUBLIC_GOOGLE_SITE_VERIFICATION` | Google Search Console HTML tag token |
| `PUBLIC_NAVER_SITE_VERIFICATION` | Naver Search Advisor HTML tag token (for Korean SEO) |
| `PUBLIC_BING_SITE_VERIFICATION` | Bing Webmaster Tools HTML tag token |

Leaving any variable blank disables that script/tag cleanly with zero runtime overhead.

After deployment, submit `https://wonsukyang.github.io/sitemap-index.xml` to:
- Google Search Console
- Bing Webmaster Tools (also feeds ChatGPT Search / Copilot)
- Naver Search Advisor (for Korean search indexing)

### 3. Social Syndication Action (X, Threads, LinkedIn)

Go to **GitHub Repo → Settings → Secrets and variables → Actions → Secrets** and add the credentials for each platform you want enabled:

| Platform | Required Secrets | Notes |
| --- | --- | --- |
| **X (Twitter)** | `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET` | OAuth 1.0a User Context with **Read and Write** permission |
| **Threads** | `THREADS_USER_ID`, `THREADS_ACCESS_TOKEN` | Meta Graph API token with `threads_basic` + `threads_content_publish` (long-lived 60-day token) |
| **LinkedIn** | `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_PERSON_URN` | Member OAuth token with `w_member_social` scope; URN numeric ID or full `urn:li:person:...` |

Optional repository variable: `LINKEDIN_API_VERSION` (format `YYYYMM`; defaults to the previous calendar month).

#### How syndication runs
- **Opt-in per post**: Set `syndicate: true` and `draft: false` in the post's frontmatter.
- **Custom copy** (optional):
  ```yaml
  socialText:
    x: "Custom short hook for X"
    threads: "Custom Threads post"
    linkedin: "Custom LinkedIn commentary"
  ```
- **Automatic**: Runs after **Deploy to GitHub Pages** succeeds, waits until the post URL returns HTTP 200, skips any platform without secrets or already recorded in `.github/syndicated.json`, and commits updated state with `[skip ci]`.
- **Manual / Dry-run**: Open **Actions → Syndicate to X, Threads, and LinkedIn → Run workflow** to preview formatted payloads (`dry_run: true`) or trigger a specific post.

### 4. Pangram Human-Written Verification

Every blog article renders a **Pangram Authorship Verification** card right after the post content (plus verification metadata in the raw `.md` endpoint when verified).

- Set `PANGRAM_API_KEY` under **GitHub Repo → Settings → Secrets and variables → Actions → Secrets**.
- Optionally set `PANGRAM_MODEL` under **Variables** (defaults to `pangram-4`).
- On every push to `main`, `deploy.yml` runs `scripts/verify-pangram.mjs` **before** building the site — caching results by SHA-256 content hash in `src/data/pangram-verifications.json` so unchanged posts never burn extra API credits, and immediately publishing the badge in the same deploy.
- You can also run **Actions → Verify Human Authorship (Pangram) → Run workflow** to dry-run or force re-check a post.
- If you already ran a check on pangram.com, you can paste the public report link via `pangramUrl:` in the post's frontmatter.
- Until `PANGRAM_API_KEY` is set, the badge cleanly shows a pending state without failing CI.

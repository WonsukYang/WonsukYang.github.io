#!/usr/bin/env node
/**
 * Cross-post published blog articles to X (Twitter), Threads, and LinkedIn.
 * Zero external dependencies — uses Node 22+ built-in fetch and node:crypto.
 *
 * Environment variables:
 *   SITE_URL                - Defaults to https://wonsukyang.github.io
 *   DRY_RUN                 - "true" (default) prints payloads without posting
 *   PLATFORMS               - Comma-separated list: "x,threads,linkedin"
 *   TARGET_POST             - Optional relative path or slug to syndicate (overrides auto-discovery)
 *   STATE_FILE              - Defaults to .github/syndicated.json
 *   WAIT_FOR_LIVE_SECONDS   - Seconds to wait for canonical URL HTTP 200 (default 180 in live mode, 0 in dry run)
 *
 * Platform secrets:
 *   X:        X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET
 *   Threads:  THREADS_USER_ID, THREADS_ACCESS_TOKEN
 *   LinkedIn: LINKEDIN_ACCESS_TOKEN, LINKEDIN_PERSON_URN, optional LINKEDIN_API_VERSION (YYYYMM)
 */

import { createHmac, randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://wonsukyang.github.io').replace(/\/+$/, '');
const DRY_RUN = (process.env.DRY_RUN ?? 'true').toLowerCase() !== 'false';
const TARGET_POST = (process.env.TARGET_POST || '').trim();
const STATE_FILE = process.env.STATE_FILE || '.github/syndicated.json';
const CONTENT_DIR = join(process.cwd(), 'src', 'content', 'blog');
const PLATFORMS = (process.env.PLATFORMS || 'x,threads,linkedin')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter((s) => s === 'x' || s === 'threads' || s === 'linkedin');
const WAIT_SECONDS = Number.parseInt(
  process.env.WAIT_FOR_LIVE_SECONDS ?? (DRY_RUN ? '0' : '180'),
  10,
);

// ---------- Minimal YAML Frontmatter Parser ----------

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n')
      .replace(/\\\\/g, '\\');
  }
  return trimmed;
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const lines = match[1].split(/\r?\n/);
  const data = { tags: [], socialText: {} };

  let currentListKey = null;
  let inSocialText = false;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    // Nested socialText key
    if (inSocialText && /^  [a-zA-Z]+:/.test(line)) {
      const idx = line.indexOf(':');
      const key = line.slice(0, idx).trim();
      const val = unquote(line.slice(idx + 1));
      if (val) data.socialText[key] = val;
      continue;
    }

    // List item for tags
    if (currentListKey === 'tags' && /^\s*-\s+/.test(line)) {
      data.tags.push(unquote(line.replace(/^\s*-\s+/, '')));
      continue;
    }

    if (/^[a-zA-Z_][a-zA-Z0-9_]*:/.test(line)) {
      inSocialText = false;
      currentListKey = null;
      const idx = line.indexOf(':');
      const key = line.slice(0, idx).trim();
      const rest = line.slice(idx + 1).trim();

      if (key === 'socialText') {
        inSocialText = true;
      } else if (key === 'tags') {
        if (rest.startsWith('[') && rest.endsWith(']')) {
          data.tags = rest
            .slice(1, -1)
            .split(',')
            .map((s) => unquote(s))
            .filter(Boolean);
        } else {
          currentListKey = 'tags';
        }
      } else if (key === 'draft' || key === 'syndicate' || key === 'featured') {
        data[key] = rest.toLowerCase() === 'true';
      } else {
        data[key] = unquote(rest);
      }
    }
  }

  return data;
}

function walkPosts(dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkPosts(full));
    } else if (/\.(md|mdx)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function loadPost(filePath) {
  const raw = readFileSync(filePath, 'utf8');
  const fm = parseFrontmatter(raw);
  const rel = relative(CONTENT_DIR, filePath).split(sep).join('/');
  const withoutExt = rel.replace(/\.(md|mdx)$/i, '');
  const parts = withoutExt.split('/');
  const lang = fm.lang === 'ko' || parts[0] === 'ko' ? 'ko' : 'en';
  const slug =
    parts.length > 1 && (parts[0] === 'en' || parts[0] === 'ko')
      ? parts.slice(1).join('/')
      : withoutExt;
  const key = `${lang}/${slug}`;
  const url = fm.canonicalUrl || `${SITE_URL}/${lang}/blog/${slug}/`;

  return {
    filePath,
    key,
    lang,
    slug,
    url,
    title: fm.title || slug,
    description: fm.description || '',
    tags: Array.isArray(fm.tags) ? fm.tags : [],
    draft: Boolean(fm.draft),
    syndicate: Boolean(fm.syndicate),
    socialText: fm.socialText || {},
  };
}

// ---------- Copy Formatting ----------

function formatHashtags(tags, max = 3) {
  return tags
    .slice(0, max)
    .map((t) => `#${t.replace(/[^\p{L}\p{N}_]/gu, '')}`)
    .filter((t) => t.length > 1)
    .join(' ');
}

function truncateText(text, maxChars) {
  const chars = Array.from(text);
  if (chars.length <= maxChars) return text;
  return `${chars.slice(0, Math.max(0, maxChars - 1)).join('').trimEnd()}…`;
}

function buildXText(post) {
  const custom = post.socialText?.x?.trim();
  const hashtags = formatHashtags(post.tags, 2);
  // On X, any URL counts as 23 characters via t.co shortening.
  const urlWeight = 23;
  const footer = `\n\n${hashtags ? `${hashtags}\n` : ''}${post.url}`;
  const footerWeight = 2 + (hashtags ? Array.from(hashtags).length + 1 : 0) + urlWeight;
  const budget = 280 - footerWeight;

  if (custom) {
    if (custom.includes(post.url)) {
      const customWithoutUrl = custom.replace(post.url, '').trim();
      return `${truncateText(customWithoutUrl, 280 - urlWeight - 1)} ${post.url}`;
    }
    return `${truncateText(custom, budget)}${footer}`;
  }

  const head = post.description ? `${post.title}\n\n${post.description}` : post.title;
  return `${truncateText(head, budget)}${footer}`;
}

function buildThreadsText(post) {
  const custom = post.socialText?.threads?.trim();
  const hashtags = formatHashtags(post.tags, 3);
  const url = post.url;
  const suffix = `\n\n${hashtags ? `${hashtags}\n` : ''}${url}`;
  const budget = 500 - Array.from(suffix).length;

  if (custom) {
    if (custom.includes(url)) {
      return truncateText(custom, 500);
    }
    return `${truncateText(custom, budget)}${suffix}`;
  }

  const head = post.description ? `${post.title}\n\n${post.description}` : post.title;
  return `${truncateText(head, budget)}${suffix}`;
}

function buildLinkedInText(post) {
  const custom = post.socialText?.linkedin?.trim();
  const hashtags = formatHashtags(post.tags, 5);
  if (custom) return hashtags && !custom.includes('#') ? `${custom}\n\n${hashtags}` : custom;

  const parts = [post.title];
  if (post.description) parts.push('', post.description);
  parts.push('', post.url);
  if (hashtags) parts.push('', hashtags);
  return parts.join('\n');
}

// ---------- URL Readiness Check ----------

async function waitForLiveUrl(url, maxSeconds) {
  if (maxSeconds <= 0) return;
  const deadline = Date.now() + maxSeconds * 1000;
  let attempt = 0;
  while (Date.now() < deadline) {
    attempt += 1;
    try {
      const res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
      if (res.ok) {
        console.log(`Live URL ready (${res.status}): ${url}`);
        return;
      }
      console.log(`Waiting for ${url} (attempt ${attempt}, status ${res.status})...`);
    } catch (err) {
      console.log(`Waiting for ${url} (attempt ${attempt}, ${err.message})...`);
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new Error(`Timed out waiting for live URL: ${url}`);
}

// ---------- OAuth 1.0a Helper for X API v2 ----------

function percentEncode(str) {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function buildOAuth1Header(method, url, { apiKey, apiSecret, accessToken, accessSecret }) {
  const oauthParams = {
    oauth_consumer_key: apiKey,
    oauth_nonce: randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: accessToken,
    oauth_version: '1.0',
  };

  const paramString = Object.keys(oauthParams)
    .sort()
    .map((k) => `${percentEncode(k)}=${percentEncode(oauthParams[k])}`)
    .join('&');

  const baseString = [method.toUpperCase(), percentEncode(url), percentEncode(paramString)].join(
    '&',
  );
  const signingKey = `${percentEncode(apiSecret)}&${percentEncode(accessSecret)}`;
  const signature = createHmac('sha1', signingKey).update(baseString).digest('base64');

  const headerParams = { ...oauthParams, oauth_signature: signature };
  return (
    'OAuth ' +
    Object.keys(headerParams)
      .sort()
      .map((k) => `${percentEncode(k)}="${percentEncode(headerParams[k])}"`)
      .join(', ')
  );
}

// ---------- Platform Publishers ----------

async function publishToX(post) {
  const apiKey = process.env.X_API_KEY;
  const apiSecret = process.env.X_API_SECRET;
  const accessToken = process.env.X_ACCESS_TOKEN;
  const accessSecret = process.env.X_ACCESS_TOKEN_SECRET;
  const text = buildXText(post);

  if (DRY_RUN) {
    console.log(`\n[DRY RUN][X] ${post.key}\n---\n${text}\n---`);
    return { status: 'dry-run' };
  }

  if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
    console.log(`[SKIP][X] Missing X API secrets for ${post.key}`);
    return { status: 'skipped' };
  }

  const endpoint = 'https://api.x.com/2/tweets';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: buildOAuth1Header('POST', endpoint, {
        apiKey,
        apiSecret,
        accessToken,
        accessSecret,
      }),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  const body = await res.text();
  if (!res.ok) {
    throw new Error(`X API failed (${res.status}): ${body}`);
  }
  const parsed = JSON.parse(body);
  console.log(`[POSTED][X] ${post.key} -> id=${parsed.data?.id ?? 'ok'}`);
  return { status: 'posted', id: parsed.data?.id ?? null };
}

async function publishToThreads(post) {
  const userId = process.env.THREADS_USER_ID;
  const accessToken = process.env.THREADS_ACCESS_TOKEN;
  const text = buildThreadsText(post);

  if (DRY_RUN) {
    console.log(`\n[DRY RUN][Threads] ${post.key}\n---\n${text}\n---`);
    return { status: 'dry-run' };
  }

  if (!userId || !accessToken) {
    console.log(`[SKIP][Threads] Missing THREADS_USER_ID / THREADS_ACCESS_TOKEN for ${post.key}`);
    return { status: 'skipped' };
  }

  const createRes = await fetch(`https://graph.threads.net/v1.0/${userId}/threads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      media_type: 'TEXT',
      text,
      access_token: accessToken,
    }),
  });
  const createBody = await createRes.text();
  if (!createRes.ok) {
    throw new Error(`Threads container creation failed (${createRes.status}): ${createBody}`);
  }
  const { id: creationId } = JSON.parse(createBody);

  const publishRes = await fetch(`https://graph.threads.net/v1.0/${userId}/threads_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      creation_id: creationId,
      access_token: accessToken,
    }),
  });
  const publishBody = await publishRes.text();
  if (!publishRes.ok) {
    throw new Error(`Threads publish failed (${publishRes.status}): ${publishBody}`);
  }
  const parsed = JSON.parse(publishBody);
  console.log(`[POSTED][Threads] ${post.key} -> id=${parsed.id ?? 'ok'}`);
  return { status: 'posted', id: parsed.id ?? null };
}

function getDefaultLinkedInVersion() {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - 1);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

async function publishToLinkedIn(post) {
  const accessToken = process.env.LINKEDIN_ACCESS_TOKEN;
  const rawUrn = process.env.LINKEDIN_PERSON_URN;
  const apiVersion = process.env.LINKEDIN_API_VERSION || getDefaultLinkedInVersion();
  const commentary = buildLinkedInText(post);
  const authorUrn = rawUrn?.startsWith('urn:li:') ? rawUrn : `urn:li:person:${rawUrn || ''}`;

  const payload = {
    author: authorUrn,
    commentary,
    visibility: 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
    content: {
      article: {
        source: post.url,
        title: post.title.slice(0, 400),
        description: post.description.slice(0, 4000),
      },
    },
  };

  if (DRY_RUN) {
    console.log(
      `\n[DRY RUN][LinkedIn] ${post.key} (Linkedin-Version: ${apiVersion})\n---\n${commentary}\nArticle card: ${post.url}\n---`,
    );
    return { status: 'dry-run' };
  }

  if (!accessToken || !rawUrn) {
    console.log(
      `[SKIP][LinkedIn] Missing LINKEDIN_ACCESS_TOKEN / LINKEDIN_PERSON_URN for ${post.key}`,
    );
    return { status: 'skipped' };
  }

  const res = await fetch('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
      'Linkedin-Version': apiVersion,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`LinkedIn API failed (${res.status}): ${body}`);
  }

  const postUrn = res.headers.get('x-restli-id') || null;
  console.log(`[POSTED][LinkedIn] ${post.key} -> id=${postUrn ?? 'ok'}`);
  return { status: 'posted', id: postUrn };
}

// ---------- State Management ----------

function readState() {
  if (!existsSync(STATE_FILE)) return {};
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeState(state) {
  const sorted = {};
  for (const key of Object.keys(state).sort()) {
    sorted[key] = state[key];
  }
  writeFileSync(STATE_FILE, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
}

// ---------- Main ----------

async function main() {
  const allPosts = walkPosts(CONTENT_DIR).map(loadPost);
  const state = readState();

  let targets = [];
  if (TARGET_POST) {
    const normalized = TARGET_POST.replace(/^src\/content\/blog\//, '').replace(/\.(md|mdx)$/i, '');
    targets = allPosts.filter(
      (p) => p.key === normalized || p.slug === normalized || p.filePath.endsWith(TARGET_POST),
    );
    if (targets.length === 0) {
      throw new Error(`No post found matching TARGET_POST="${TARGET_POST}"`);
    }
  } else {
    targets = allPosts.filter((p) => !p.draft && p.syndicate);
  }

  if (targets.length === 0) {
    console.log('No eligible posts to syndicate (set `syndicate: true` and `draft: false`).');
    return;
  }

  console.log(
    `Syndication mode: ${DRY_RUN ? 'DRY RUN' : 'LIVE'} | Platforms: ${PLATFORMS.join(', ')} | Candidates: ${targets.length}`,
  );

  let stateChanged = false;
  const errors = [];

  for (const post of targets) {
    const postState = state[post.key] || {};
    const pendingPlatforms = PLATFORMS.filter((platform) => !postState[platform]);

    if (pendingPlatforms.length === 0) {
      console.log(`[DONE] ${post.key} already syndicated to ${PLATFORMS.join(', ')}.`);
      continue;
    }

    if (!DRY_RUN) {
      await waitForLiveUrl(post.url, WAIT_SECONDS);
    }

    for (const platform of pendingPlatforms) {
      try {
        let result;
        if (platform === 'x') result = await publishToX(post);
        else if (platform === 'threads') result = await publishToThreads(post);
        else if (platform === 'linkedin') result = await publishToLinkedIn(post);

        if (result?.status === 'posted') {
          state[post.key] = {
            ...(state[post.key] || {}),
            [platform]: {
              id: result.id,
              postedAt: new Date().toISOString(),
              url: post.url,
            },
          };
          stateChanged = true;
        }
      } catch (err) {
        console.error(`[ERROR][${platform}] ${post.key}: ${err.message}`);
        errors.push({ post: post.key, platform, message: err.message });
      }
    }
  }

  if (stateChanged && !DRY_RUN) {
    writeState(state);
    console.log(`Updated ${STATE_FILE}.`);
  }

  if (errors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * Notify IndexNow (Bing -> ChatGPT Search / Copilot, Yandex, Seznam, Naver)
 * about URLs listed in dist/sitemap-0.xml.
 *
 * Usage:
 *   INDEXNOW_KEY=1b181aae1fae7766ba15aa4596abf0ed node scripts/indexnow.mjs
 *   DRY_RUN=true node scripts/indexnow.mjs
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://wonsukyang.github.io').replace(/\/+$/, '');
const HOST = new URL(SITE_URL).host;
const DRY_RUN = (process.env.DRY_RUN || 'false').toLowerCase() === 'true';
const SITEMAP_PATH = process.env.SITEMAP_PATH || join(process.cwd(), 'dist', 'sitemap-0.xml');

function detectKey() {
  if (process.env.INDEXNOW_KEY) return process.env.INDEXNOW_KEY.trim();
  const publicDir = join(process.cwd(), 'public');
  if (!existsSync(publicDir)) return '';
  for (const name of readdirSync(publicDir)) {
    if (/^[a-f0-9]{32}\.txt$/i.test(name)) {
      const contents = readFileSync(join(publicDir, name), 'utf8').trim();
      if (contents === name.replace(/\.txt$/i, '')) return contents;
    }
  }
  return '';
}

function extractUrls(xml) {
  const urls = [];
  const regex = /<loc>([^<]+)<\/loc>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    urls.push(match[1].trim());
  }
  return Array.from(new Set(urls));
}

async function main() {
  const key = detectKey();
  if (!key) {
    console.log('[SKIP] No IndexNow key found (set INDEXNOW_KEY or add public/<hex32>.txt).');
    return;
  }
  if (!existsSync(SITEMAP_PATH)) {
    console.log(`[SKIP] Sitemap not found at ${SITEMAP_PATH}. Run pnpm build first.`);
    return;
  }

  const xml = readFileSync(SITEMAP_PATH, 'utf8');
  const urlList = extractUrls(xml);
  if (urlList.length === 0) {
    console.log('[SKIP] No URLs found in sitemap.');
    return;
  }

  const payload = {
    host: HOST,
    key,
    keyLocation: `${SITE_URL}/${key}.txt`,
    urlList,
  };

  if (DRY_RUN) {
    console.log(`[DRY RUN][IndexNow] Would submit ${urlList.length} URL(s):`);
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (res.ok || res.status === 202) {
    console.log(`[OK][IndexNow] Submitted ${urlList.length} URL(s) (HTTP ${res.status}).`);
  } else {
    const body = await res.text();
    throw new Error(`IndexNow submission failed (HTTP ${res.status}): ${body}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * Verify published blog articles using the Pangram AI Detection API
 * and store results in src/data/pangram-verifications.json.
 *
 * Environment variables:
 *   PANGRAM_API_KEY   - Required for live checks (skips cleanly if unset)
 *   PANGRAM_MODEL     - Defaults to "pangram-4"
 *   TARGET_POST       - Optional post key (e.g. "en/hello-world") or path
 *   FORCE_RECHECK     - "true" re-verifies even if contentHash matches
 *   DRY_RUN           - "true" previews which posts would be checked without calling API
 *   STATE_FILE        - Defaults to "src/data/pangram-verifications.json"
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

const API_BASE = 'https://text.external-api.pangram.com';
const API_KEY = (process.env.PANGRAM_API_KEY || '').trim();
const MODEL = (process.env.PANGRAM_MODEL || 'pangram-4').trim();
const TARGET_POST = (process.env.TARGET_POST || '').trim();
const FORCE_RECHECK = (process.env.FORCE_RECHECK || 'false').toLowerCase() === 'true';
const DRY_RUN = (process.env.DRY_RUN || 'false').toLowerCase() === 'true';
const STATE_FILE = process.env.STATE_FILE || 'src/data/pangram-verifications.json';
const CONTENT_DIR = join(process.cwd(), 'src', 'content', 'blog');

function parseDraftFlag(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return false;
  return /^draft:\s*true\s*$/im.test(match[1]);
}

function stripFrontmatter(raw) {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}

/**
 * Extracts readable prose for Pangram analysis, stripping code blocks, math,
 * inline code, images, and raw Markdown formatting tokens.
 */
function extractProse(raw) {
  return stripFrontmatter(raw)
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/\$\$[\s\S]*?\$\$/g, '\n')
    .replace(/`[^`\n]+`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\|?[-:\s|]+\|$/gm, ' ')
    .replace(/[*_~]+/g, '')
    .replace(/\r?\n{3,}/g, '\n\n')
    .trim();
}

function walkPosts(dir) {
  if (!existsSync(dir)) return [];
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkPosts(full));
    else if (/\.(md|mdx)$/i.test(entry.name)) files.push(full);
  }
  return files;
}

function getPostKey(filePath) {
  const rel = relative(CONTENT_DIR, filePath).split(sep).join('/');
  return rel.replace(/\.(md|mdx)$/i, '');
}

function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function readState() {
  if (!existsSync(STATE_FILE)) return {};
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeState(state) {
  mkdirSync(dirname(STATE_FILE), { recursive: true });
  const sorted = {};
  for (const key of Object.keys(state).sort()) {
    sorted[key] = state[key];
  }
  writeFileSync(STATE_FILE, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
}

async function checkWithPangram(text) {
  const submitRes = await fetch(`${API_BASE}/task`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify({
      text,
      model: MODEL,
      public_dashboard_link: true,
    }),
  });

  const submitBody = await submitRes.text();
  if (!submitRes.ok) {
    throw new Error(`Pangram submit failed (${submitRes.status}): ${submitBody}`);
  }
  const { task_id: taskId } = JSON.parse(submitBody);
  if (!taskId) {
    throw new Error(`Pangram response missing task_id: ${submitBody}`);
  }

  const maxAttempts = 60;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const pollRes = await fetch(`${API_BASE}/task/${taskId}`, {
      method: 'GET',
      headers: {
        'x-api-key': API_KEY,
      },
    });
    const pollBody = await pollRes.text();
    if (!pollRes.ok) {
      throw new Error(`Pangram poll failed (${pollRes.status}): ${pollBody}`);
    }
    const result = JSON.parse(pollBody);
    if (result.stage === 'STAGE_SUCCESS') {
      return { taskId, result };
    }
    if (result.stage === 'STAGE_FAILED') {
      throw new Error(`Pangram task ${taskId} failed: ${pollBody}`);
    }
    console.log(`Waiting for Pangram task ${taskId} (stage=${result.stage}, attempt ${attempt})...`);
  }

  throw new Error(`Timed out waiting for Pangram task ${taskId}`);
}

async function main() {
  const files = walkPosts(CONTENT_DIR);
  const state = readState();

  const targets = files
    .map((filePath) => {
      const raw = readFileSync(filePath, 'utf8');
      const key = getPostKey(filePath);
      const draft = parseDraftFlag(raw);
      const prose = extractProse(raw);
      const contentHash = sha256(prose);
      return { filePath, key, draft, prose, contentHash };
    })
    .filter((post) => {
      if (TARGET_POST) {
        const normalized = TARGET_POST.replace(/^src\/content\/blog\//, '').replace(
          /\.(md|mdx)$/i,
          '',
        );
        return post.key === normalized || post.filePath.endsWith(TARGET_POST);
      }
      return !post.draft;
    });

  if (targets.length === 0) {
    console.log('No matching published posts found for Pangram verification.');
    return;
  }

  if (!DRY_RUN && !API_KEY) {
    console.log(
      '[SKIP] PANGRAM_API_KEY is not configured. Add it under GitHub Repo → Settings → Secrets and variables → Actions.',
    );
    return;
  }

  let changed = false;
  const errors = [];

  for (const post of targets) {
    const existing = state[post.key];
    if (!FORCE_RECHECK && existing?.contentHash === post.contentHash) {
      console.log(`[CACHED] ${post.key} already verified for current content.`);
      continue;
    }

    if (post.prose.length < 50) {
      console.log(`[SKIP] ${post.key} prose too short (${post.prose.length} chars) for verification.`);
      continue;
    }

    if (DRY_RUN) {
      console.log(
        `[DRY RUN] Would verify ${post.key} (${post.prose.length} chars, model=${MODEL}, hash=${post.contentHash.slice(0, 12)})`,
      );
      continue;
    }

    try {
      console.log(`[CHECK] Submitting ${post.key} (${post.prose.length} chars) to Pangram...`);
      const { taskId, result } = await checkWithPangram(post.prose);
      state[post.key] = {
        contentHash: post.contentHash,
        taskId,
        version: result.version ?? null,
        model: MODEL,
        headline: result.headline ?? null,
        predictionShort: result.prediction_short ?? null,
        prediction: result.prediction ?? null,
        fractionHuman: result.fraction_human ?? null,
        fractionAiAssisted: result.fraction_ai_assisted ?? null,
        fractionAi: result.fraction_ai ?? null,
        dashboardLink: result.dashboard_link ?? null,
        checkedAt: new Date().toISOString(),
      };
      changed = true;
      const pct = Math.round((result.fraction_human ?? 0) * 100);
      console.log(`[VERIFIED] ${post.key} -> ${result.headline ?? result.prediction_short} (${pct}% human)`);
    } catch (err) {
      console.error(`[ERROR] ${post.key}: ${err.message}`);
      errors.push({ key: post.key, message: err.message });
    }
  }

  if (changed && !DRY_RUN) {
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

#!/usr/bin/env node
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const titleParts = [];
let lang = 'en';
let translationKey = '';
let slugArg = '';

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--lang' && args[i + 1]) {
    lang = args[i + 1] === 'ko' ? 'ko' : 'en';
    i += 1;
  } else if (arg === '--translation-key' && args[i + 1]) {
    translationKey = args[i + 1];
    i += 1;
  } else if (arg === '--slug' && args[i + 1]) {
    slugArg = args[i + 1];
    i += 1;
  } else {
    titleParts.push(arg);
  }
}

const title = titleParts.join(' ').trim();
if (!title) {
  console.error(
    'Usage: pnpm new-post "My Post Title" [--lang en|ko] [--slug custom-slug] [--translation-key shared-key]',
  );
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const slug = (
  slugArg ||
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') ||
  `post-${today}`
).slice(0, 80);

const dir = join(process.cwd(), 'src', 'content', 'blog', lang);
mkdirSync(dir, { recursive: true });
const filePath = join(dir, `${slug}.md`);

if (existsSync(filePath)) {
  console.error(`File already exists: ${filePath}`);
  process.exit(1);
}

const escapedTitle = title.replace(/"/g, '\\"');
const keyLine = translationKey ? `translationKey: ${translationKey}\n` : '';
const content = `---
title: "${escapedTitle}"
description: ""
pubDate: ${today}
lang: ${lang}
${keyLine}tags: []
draft: true
tldr: []
faqs: []
syndicate: false
# socialText:
#   x: ""
#   threads: ""
#   linkedin: ""
---

Write your post here.
`;

writeFileSync(filePath, content, 'utf8');
console.log(`Created ${filePath}`);

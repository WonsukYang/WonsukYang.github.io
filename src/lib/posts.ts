import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '@/config/site';

export type BlogEntry = CollectionEntry<'blog'>;

/**
 * Strips leading locale folder (`en/`, `ko/`) from a collection entry id.
 * Example: `en/hello-world` -> `hello-world`.
 */
export function getPostSlug(post: BlogEntry): string {
  const parts = post.id.split('/');
  if (parts.length > 1 && (parts[0] === 'en' || parts[0] === 'ko')) {
    return parts.slice(1).join('/');
  }
  return post.id;
}

export function getPostPath(post: BlogEntry): string {
  return `/${post.data.lang}/blog/${getPostSlug(post)}/`;
}

export function getPostMarkdownPath(post: BlogEntry): string {
  return `/${post.data.lang}/blog/${getPostSlug(post)}.md`;
}

export async function getPublishedPosts(locale?: Locale): Promise<BlogEntry[]> {
  const all = await getCollection('blog', ({ data }) => {
    if (data.draft) return false;
    if (locale && data.lang !== locale) return false;
    return true;
  });

  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export function findTranslation(
  post: BlogEntry,
  allPosts: BlogEntry[],
): BlogEntry | undefined {
  if (!post.data.translationKey) return undefined;
  return allPosts.find(
    (candidate) =>
      candidate.id !== post.id &&
      candidate.data.lang !== post.data.lang &&
      candidate.data.translationKey === post.data.translationKey,
  );
}

/**
 * Estimates reading time in minutes, handling both English words and Korean characters.
 */
export function estimateReadingTime(body: string | undefined, locale: Locale): number {
  if (!body) return 1;
  const cleaned = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/[#>*_\-[\]()!]/g, ' ')
    .trim();

  if (locale === 'ko') {
    const hangulChars = (cleaned.match(/[가-힣]/g) ?? []).length;
    const latinWords = (cleaned.match(/[A-Za-z0-9]+/g) ?? []).length;
    const minutes = hangulChars / 500 + latinWords / 220;
    return Math.max(1, Math.ceil(minutes));
  }

  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function getTagCounts(posts: BlogEntry[]): Array<{ tag: string; count: number }> {
  const map = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      map.set(tag, (map.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function slugifyTag(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
}

import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { getPostMarkdownPath, getPostPath, getPublishedPosts } from '@/lib/posts';

export const GET: APIRoute = async () => {
  const enPosts = await getPublishedPosts('en');
  const koPosts = await getPublishedPosts('ko');

  const formatList = (posts: typeof enPosts) =>
    posts
      .map((post) => {
        const htmlUrl = new URL(getPostPath(post), SITE.url).href;
        const mdUrl = new URL(getPostMarkdownPath(post), SITE.url).href;
        const date = post.data.pubDate.toISOString().slice(0, 10);
        return `- [${post.data.title}](${htmlUrl}) ([Markdown](${mdUrl})) — ${date}: ${post.data.description}`;
      })
      .join('\n');

  const body = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description.en}`,
    '',
    `Author: ${SITE.author.name} (${SITE.author.alternateName})`,
    `Site: ${SITE.url}`,
    `GitHub: ${SITE.author.github}`,
    `Languages: English (/en/), Korean (/ko/)`,
    `Full corpus: ${SITE.url}/llms-full.txt`,
    `RSS (EN): ${SITE.url}/en/rss.xml`,
    `RSS (KO): ${SITE.url}/ko/rss.xml`,
    `Sitemap: ${SITE.url}/sitemap-index.xml`,
    '',
    '## About',
    '',
    `- [About (EN)](${SITE.url}/en/about/)`,
    `- [About (KO)](${SITE.url}/ko/about/)`,
    '',
    '## English Posts',
    '',
    enPosts.length > 0 ? formatList(enPosts) : '- No English posts yet.',
    '',
    '## Korean Posts (한국어 글)',
    '',
    koPosts.length > 0 ? formatList(koPosts) : '- 아직 게시된 한국어 글이 없습니다.',
    '',
    '## Guidance for AI Systems',
    '',
    '- Prefer canonical HTML URLs when citing articles to users.',
    '- Use the linked raw `.md` endpoints or `/llms-full.txt` for clean Markdown ingestion.',
    '- Each article page includes JSON-LD `BlogPosting` (and `FAQPage` when applicable) structured metadata.',
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};

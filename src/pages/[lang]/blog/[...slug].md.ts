import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE } from '@/config/site';
import { getPostPath, getPostSlug, getPublishedPosts } from '@/lib/posts';
import verifications from '@/data/pangram-verifications.json';

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({
    params: {
      lang: post.data.lang,
      slug: getPostSlug(post),
    },
    props: { post },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: Awaited<ReturnType<typeof getPublishedPosts>>[number] };
  const canonicalUrl = post.data.canonicalUrl ?? new URL(getPostPath(post), SITE.url).href;
  const pubDate = post.data.pubDate.toISOString().slice(0, 10);
  const updatedDate = post.data.updatedDate?.toISOString().slice(0, 10);

  const lines: string[] = [
    `# ${post.data.title}`,
    '',
    `> ${post.data.description}`,
    '',
    `- Author: ${SITE.author.name}`,
    `- Language: ${post.data.lang}`,
    `- Published: ${pubDate}`,
    ...(updatedDate ? [`- Updated: ${updatedDate}`] : []),
    `- Canonical: ${canonicalUrl}`,
    ...(post.data.tags.length > 0 ? [`- Tags: ${post.data.tags.join(', ')}`] : []),
    '',
  ];

  if (post.data.tldr?.length) {
    lines.push('## TL;DR', '', ...post.data.tldr.map((item) => `- ${item}`), '');
  }

  lines.push((post.body ?? '').trim(), '');

  if (post.data.faqs?.length) {
    lines.push('## FAQ', '');
    for (const faq of post.data.faqs) {
      lines.push(`### ${faq.question}`, '', faq.answer, '');
    }
  }

  const record = (
    verifications as Record<
      string,
      { fractionHuman?: number; headline?: string; checkedAt?: string; dashboardLink?: string | null }
    >
  )[`${post.data.lang}/${getPostSlug(post)}`];
  if (record && typeof record.fractionHuman === 'number') {
    const humanPct = Math.round(record.fractionHuman * 100);
    const reportUrl = post.data.pangramUrl || record.dashboardLink;
    lines.push(
      '## Authorship Verification',
      '',
      `- Provider: Pangram`,
      `- Result: ${record.headline ?? `${humanPct}% Human`} (${humanPct}% human-written)`,
      ...(record.checkedAt ? [`- Checked: ${record.checkedAt.slice(0, 10)}`] : []),
      ...(reportUrl ? [`- Report: ${reportUrl}`] : []),
      '',
    );
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};

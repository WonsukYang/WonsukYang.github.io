import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { getPostPath, getPublishedPosts } from '@/lib/posts';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();

  const sections = posts.map((post) => {
    const url = new URL(getPostPath(post), SITE.url).href;
    const date = post.data.pubDate.toISOString().slice(0, 10);
    const updated = post.data.updatedDate
      ? ` (updated ${post.data.updatedDate.toISOString().slice(0, 10)})`
      : '';
    const tldr = post.data.tldr?.length
      ? ['', '### TL;DR', ...post.data.tldr.map((item) => `- ${item}`)].join('\n')
      : '';
    const faqs = post.data.faqs?.length
      ? [
          '',
          '### FAQ',
          ...post.data.faqs.flatMap((faq) => [
            `**Q: ${faq.question}**`,
            `A: ${faq.answer}`,
            '',
          ]),
        ].join('\n')
      : '';

    return [
      '---',
      '',
      `## ${post.data.title}`,
      '',
      `- URL: ${url}`,
      `- Language: ${post.data.lang}`,
      `- Published: ${date}${updated}`,
      post.data.tags.length > 0 ? `- Tags: ${post.data.tags.join(', ')}` : null,
      `- Summary: ${post.data.description}`,
      tldr,
      '',
      (post.body ?? '').trim(),
      faqs,
      '',
    ]
      .filter((line) => line !== null)
      .join('\n');
  });

  const body = [
    `# ${SITE.name} — Full Content Corpus`,
    '',
    `> ${SITE.description.en}`,
    '',
    `Author: ${SITE.author.name} (${SITE.author.alternateName})`,
    `Source: ${SITE.url}`,
    `Posts included: ${posts.length}`,
    '',
    ...sections,
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};

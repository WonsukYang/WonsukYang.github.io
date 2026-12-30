import rss from '@astrojs/rss';
import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE, type Locale } from '@/config/site';
import { getPostPath, getPublishedPosts } from '@/lib/posts';

export const getStaticPaths: GetStaticPaths = () => [
  { params: { lang: 'en' } },
  { params: { lang: 'ko' } },
];

export const GET: APIRoute = async (context) => {
  const locale = (context.params.lang === 'ko' ? 'ko' : 'en') as Locale;
  const posts = await getPublishedPosts(locale);

  return rss({
    title: SITE.title[locale],
    description: SITE.description[locale],
    site: context.site ?? SITE.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: getPostPath(post),
      categories: post.data.tags,
    })),
    customData: `<language>${locale}</language>`,
  });
};

import { SITE, getSocialProfiles, type Locale } from '@/config/site';
import { getPostMarkdownPath, getPostPath, type BlogEntry } from '@/lib/posts';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildPersonSchema() {
  const sameAs = getSocialProfiles();
  return {
    '@type': 'Person',
    '@id': `${SITE.url}/#person`,
    name: SITE.author.name,
    alternateName: SITE.author.alternateName,
    url: SITE.url,
    image: SITE.author.avatar,
    homeLocation: {
      '@type': 'Place',
      name: SITE.author.location,
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function buildWebSiteSchema(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildPersonSchema(),
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        url: SITE.url,
        name: SITE.name,
        description: SITE.description[locale],
        inLanguage: locale,
        publisher: { '@id': `${SITE.url}/#person` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE.url}/${locale}/blog/`,
          },
        },
      },
    ],
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildBlogPostingSchema(
  post: BlogEntry,
  readingTimeMinutes: number,
  breadcrumbs: BreadcrumbItem[],
) {
  const canonicalUrl = post.data.canonicalUrl ?? new URL(getPostPath(post), SITE.url).href;
  const imageUrl = new URL(post.data.ogImage ?? SITE.ogImage, SITE.url).href;
  const markdownUrl = new URL(getPostMarkdownPath(post), SITE.url).href;

  const graph: Record<string, unknown>[] = [
    buildPersonSchema(),
    {
      '@type': 'BlogPosting',
      '@id': `${canonicalUrl}#article`,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      headline: post.data.title,
      description: post.data.description,
      image: imageUrl,
      datePublished: post.data.pubDate.toISOString(),
      dateModified: (post.data.updatedDate ?? post.data.pubDate).toISOString(),
      inLanguage: post.data.lang,
      keywords: post.data.tags.join(', '),
      timeRequired: `PT${readingTimeMinutes}M`,
      author: { '@id': `${SITE.url}/#person` },
      publisher: { '@id': `${SITE.url}/#person` },
      isAccessibleForFree: true,
      encoding: {
        '@type': 'MediaObject',
        encodingFormat: 'text/markdown',
        contentUrl: markdownUrl,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        item: item.url,
      })),
    },
  ];

  if (post.data.faqs && post.data.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: post.data.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

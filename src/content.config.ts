import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(300),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    lang: z.enum(['en', 'ko']),
    // Shared identifier linking EN and KO versions of the same post for hreflang & switcher
    translationKey: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    // Optional cover image path (e.g. '/images/post-cover.png')
    ogImage: z.string().optional(),
    // AO / AEO fields: concise answer-ready summary bullets and FAQ pairs for structured data
    tldr: z.array(z.string()).optional(),
    faqs: z
      .array(
        z.object({
          question: z.string(),
          answer: z.string(),
        }),
      )
      .optional(),
    // Optional canonical URL override (useful when cross-posting from elsewhere)
    canonicalUrl: z.url().optional(),
    // Optional manual Pangram report URL override (automatic checks live in src/data/pangram-verifications.json)
    pangramUrl: z.url().optional(),
    // Social syndication controls (used by .github/workflows/syndicate.yml)
    syndicate: z.boolean().default(false),
    socialText: z
      .object({
        x: z.string().optional(),
        threads: z.string().optional(),
        linkedin: z.string().optional(),
      })
      .optional(),
  }),
});

export const collections = { blog };

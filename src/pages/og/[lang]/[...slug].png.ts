import type { APIRoute, GetStaticPaths } from 'astro';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { SITE } from '@/config/site';
import { getPostSlug, getPublishedPosts, type BlogEntry } from '@/lib/posts';
import verifications from '@/data/pangram-verifications.json';

const FONTS_DIR = join(process.cwd(), 'src', 'assets', 'fonts');
const newsreaderBuf = readFileSync(join(FONTS_DIR, 'Newsreader-Medium.woff'));
const monoBuf = readFileSync(join(FONTS_DIR, 'JetBrainsMono-Medium.woff'));
const interBuf = readFileSync(join(FONTS_DIR, 'Inter-Regular.woff'));

const hasHangul = (text: string) => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(text);

async function fetchKoreanSubsetFont(text: string): Promise<ArrayBuffer | null> {
  const uniqueChars = Array.from(new Set(text)).join('');
  if (!uniqueChars) return null;
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500&text=${encodeURIComponent(uniqueChars)}`;
    const cssRes = await fetch(cssUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MSIE 9.0)' },
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const fontUrl = css.match(/url\((https:[^)]+)\)/)?.[1];
    if (!fontUrl) return null;
    const fontRes = await fetch(fontUrl);
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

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
  const { post } = props as { post: BlogEntry };
  const locale = post.data.lang;
  const slug = getPostSlug(post);
  const postKey = `${locale}/${slug}`;
  const pubDate = post.data.pubDate.toISOString().slice(0, 10);

  const records = verifications as Record<
    string,
    { fractionHuman?: number; fractionAi?: number }
  >;
  const record = records[postKey];
  const isPangramHuman =
    record &&
    typeof record.fractionHuman === 'number' &&
    record.fractionHuman >= 0.8 &&
    (record.fractionAi ?? 0) < 0.1;

  const title = post.data.title;
  const description = post.data.description;
  const tagsLabel = post.data.tags
    .slice(0, 3)
    .map((t) => `#${t}`)
    .join('  ');

  const isKo = locale === 'ko' || hasHangul(title + description);
  const koFont = isKo
    ? await fetchKoreanSubsetFont(`${title}${description}${tagsLabel}한국어`)
    : null;

  const titleLen = Array.from(title).length;
  const titleFontSize = isKo
    ? titleLen > 34
      ? 42
      : titleLen > 24
        ? 48
        : 54
    : titleLen > 56
      ? 46
      : titleLen > 38
        ? 52
        : 58;

  const titleFamily = koFont
    ? 'Noto Sans KR, Newsreader'
    : 'Newsreader';
  const bodyFamily = koFont
    ? 'Noto Sans KR, Inter'
    : 'Inter';

  const tree = {
    type: 'div',
    props: {
      style: {
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '60px 72px',
        backgroundColor: '#0b0d10',
        color: '#eceae4',
        fontFamily: bodyFamily,
      },
      children: [
        // Top bar
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: '22px',
              borderBottom: '1px solid #20242c',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', alignItems: 'center', gap: '14px' },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          width: '42px',
                          height: '42px',
                          borderRadius: '9px',
                          backgroundColor: '#eceae4',
                          color: '#0b0d10',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: 'JetBrains Mono',
                          fontSize: '16px',
                          fontWeight: 500,
                        },
                        children: 'WY',
                      },
                    },
                    {
                      type: 'span',
                      props: {
                        style: {
                          fontSize: '23px',
                          fontWeight: 500,
                          color: '#eceae4',
                        },
                        children: SITE.name,
                      },
                    },
                  ],
                },
              },
              {
                type: 'span',
                props: {
                  style: {
                    fontFamily: 'JetBrains Mono',
                    fontSize: '16px',
                    letterSpacing: '0.06em',
                    color: '#7c786e',
                  },
                  children: `${locale.toUpperCase()}  ·  ${pubDate}`,
                },
              },
            ],
          },
        },
        // Main content
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              marginTop: '12px',
              marginBottom: '12px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          width: '9px',
                          height: '9px',
                          borderRadius: '999px',
                          backgroundColor: '#5eead4',
                        },
                      },
                    },
                    {
                      type: 'span',
                      props: {
                        style: {
                          fontFamily: 'JetBrains Mono',
                          fontSize: '16px',
                          color: '#9e9b93',
                        },
                        children: tagsLabel || (locale === 'ko' ? '기술 노트' : 'TECHNICAL NOTE'),
                      },
                    },
                    ...(isPangramHuman
                      ? [
                          {
                            type: 'span',
                            props: {
                              style: {
                                fontFamily: 'JetBrains Mono',
                                fontSize: '14px',
                                color: '#4ade80',
                                border: '1px solid #1e4d2b',
                                backgroundColor: 'rgba(74, 222, 128, 0.08)',
                                padding: '3px 10px',
                                borderRadius: '999px',
                                marginLeft: '6px',
                              },
                              children: `Pangram ${Math.round((record.fractionHuman ?? 1) * 100)}% Human`,
                            },
                          },
                        ]
                      : []),
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontFamily: titleFamily,
                    fontSize: `${titleFontSize}px`,
                    lineHeight: 1.18,
                    fontWeight: 500,
                    color: '#eceae4',
                    letterSpacing: isKo ? '-0.02em' : '-0.025em',
                    maxWidth: '1040px',
                    wordBreak: isKo ? 'keep-all' : 'normal',
                  },
                  children: title,
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontFamily: bodyFamily,
                    fontSize: '23px',
                    lineHeight: 1.45,
                    color: '#9e9b93',
                    maxWidth: '980px',
                  },
                  children:
                    Array.from(description).length > 135
                      ? `${Array.from(description).slice(0, 134).join('').trimEnd()}…`
                      : description,
                },
              },
            ],
          },
        },
        // Footer
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '20px',
              borderTop: '1px solid #20242c',
              fontFamily: 'JetBrains Mono',
              fontSize: '17px',
              color: '#7c786e',
            },
            children: [
              { type: 'span', props: { children: 'wonsukyang.github.io' } },
              {
                type: 'span',
                props: {
                  style: { color: '#5eead4' },
                  children: locale === 'ko' ? '한국어 · Korean' : 'English · EN',
                },
              },
            ],
          },
        },
      ],
    },
  };

  const fonts: Array<{
    name: string;
    data: Buffer | ArrayBuffer;
    weight: 400 | 500;
    style: 'normal';
  }> = [
    { name: 'Newsreader', data: newsreaderBuf, weight: 500, style: 'normal' },
    { name: 'JetBrains Mono', data: monoBuf, weight: 500, style: 'normal' },
    { name: 'Inter', data: interBuf, weight: 400, style: 'normal' },
    { name: 'Inter', data: interBuf, weight: 500, style: 'normal' },
  ];

  if (koFont) {
    fonts.push({ name: 'Noto Sans KR', data: koFont, weight: 500, style: 'normal' });
  }

  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts,
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  });
  const pngBuffer = resvg.render().asPng();

  return new Response(new Uint8Array(pngBuffer), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};

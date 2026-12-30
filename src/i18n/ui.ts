import type { Locale } from '@/config/site';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'EN',
  ko: 'KO',
};

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  ko: '한국어',
};

export const OG_LOCALES: Record<Locale, string> = {
  en: 'en_US',
  ko: 'ko_KR',
};

export const UI_TEXT = {
  en: {
    nav: {
      home: 'Home',
      blog: 'Posts',
      about: 'About',
    },
    home: {
      eyebrow: 'Bilingual Technical Blog · EN / KO',
      heading: 'Engineering notes on AI systems, inference, and software.',
      subheading:
        'Writing down experiments, architecture trade-offs, and practical takeaways in English and Korean.',
      recentPosts: 'Recent Posts',
      viewAll: 'View all posts →',
      topics: 'Topics',
      empty: 'No posts published yet. Check back soon!',
    },
    blog: {
      title: 'All Posts',
      description: 'Every article, deep dive, and engineering note.',
      allTags: 'All',
      postsCount: (n: number) => `${n} ${n === 1 ? 'post' : 'posts'}`,
      readingTime: (mins: number) => `${mins} min read`,
      updated: 'Updated',
      published: 'Published',
      summaryTitle: 'TL;DR',
      faqTitle: 'FAQ',
      tocTitle: 'On this page',
      readInOtherLang: '한국어로 읽기',
      markdownVersion: 'Raw Markdown (for AI/agents)',
      previousPost: 'Previous',
      nextPost: 'Next',
      shareTitle: 'Share',
      copyLink: 'Copy link',
      copied: 'Copied!',
    },
    tags: {
      title: (tag: string) => `Posts tagged "${tag}"`,
      backToBlog: '← All posts',
    },
    about: {
      title: 'About',
      heading: 'Wonsuk Yang',
      description: 'About Wonsuk Yang and this bilingual technical blog.',
      paragraphs: [
        'Welcome! I write about machine learning systems, inference optimization, software engineering, and things I learn by building.',
        'Posts are published in English and Korean when possible. Every article also exposes clean structured data (JSON-LD), RSS feeds, and raw Markdown endpoints (/blog/<slug>.md) so both humans and AI assistants can read them cleanly.',
      ],
      linksTitle: 'Elsewhere',
      siteMetaTitle: 'Feeds & Machine-Readable Endpoints',
    },
    footer: {
      rss: 'RSS',
      sitemap: 'Sitemap',
      llms: 'llms.txt',
      llmsFull: 'llms-full.txt',
      rights: 'Built with Astro on GitHub Pages.',
    },
    a11y: {
      skipToContent: 'Skip to content',
      switchLanguage: 'Switch language',
      toggleTheme: 'Toggle color theme',
      mainNav: 'Main navigation',
    },
  },
  ko: {
    nav: {
      home: '홈',
      blog: '글',
      about: '소개',
    },
    home: {
      eyebrow: '한영 기술 블로그 · EN / KO',
      heading: 'AI 시스템, 추론 최적화, 소프트웨어에 관한 기록.',
      subheading:
        '직접 실험하고 부딪히며 얻은 설계 판단과 실용적인 노트를 한국어와 영어로 정리합니다.',
      recentPosts: '최근 글',
      viewAll: '전체 글 보기 →',
      topics: '주제',
      empty: '아직 게시된 글이 없습니다. 곧 업데이트됩니다!',
    },
    blog: {
      title: '전체 글',
      description: '아키텍처, 실험, 엔지니어링 노트를 모아두었습니다.',
      allTags: '전체',
      postsCount: (n: number) => `총 ${n}개의 글`,
      readingTime: (mins: number) => `약 ${mins}분 읽기`,
      updated: '수정일',
      published: '작성일',
      summaryTitle: '핵심 요약',
      faqTitle: '자주 묻는 질문',
      tocTitle: '목차',
      readInOtherLang: 'Read in English',
      markdownVersion: '원본 Markdown (AI/에이전트용)',
      previousPost: '이전 글',
      nextPost: '다음 글',
      shareTitle: '공유',
      copyLink: '링크 복사',
      copied: '복사됨!',
    },
    tags: {
      title: (tag: string) => `"${tag}" 태그 글`,
      backToBlog: '← 전체 글',
    },
    about: {
      title: '소개',
      heading: '양원석 (Wonsuk Yang)',
      description: '양원석과 이 한영 기술 블로그에 대한 소개입니다.',
      paragraphs: [
        '안녕하세요! 머신러닝 시스템, 추론 최적화, 소프트웨어 엔지니어링을 직접 만들고 실험하며 배운 내용을 기록합니다.',
        '가능한 경우 한국어와 영어로 함께 발행하며, 사람과 AI 검색·에이전트 모두 깔끔하게 읽을 수 있도록 구조화된 데이터(JSON-LD), RSS 피드, 원본 Markdown 엔드포인트(/blog/<slug>.md)를 제공합니다.',
      ],
      linksTitle: '링크',
      siteMetaTitle: '피드 및 머신 리더블 엔드포인트',
    },
    footer: {
      rss: 'RSS',
      sitemap: '사이트맵',
      llms: 'llms.txt',
      llmsFull: 'llms-full.txt',
      rights: 'Astro와 GitHub Pages로 제작되었습니다.',
    },
    a11y: {
      skipToContent: '본문으로 바로가기',
      switchLanguage: '언어 전환',
      toggleTheme: '테마 전환',
      mainNav: '주 메뉴',
    },
  },
} as const;

export function isValidLocale(value: string | undefined): value is Locale {
  return value === 'en' || value === 'ko';
}

export function getOtherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'ko' : 'en';
}

export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    year: 'numeric',
    month: locale === 'ko' ? 'long' : 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export type Locale = 'en' | 'ko';

export const SITE = {
  url: 'https://wonsukyang.github.io',
  name: 'Wonsuk Yang',
  title: {
    en: 'Wonsuk Yang — Notes & Engineering Blog',
    ko: '양원석 — 기술 블로그 & 노트',
  },
  description: {
    en: 'Bilingual technical notes on machine learning systems, inference, software engineering, and research by Wonsuk Yang.',
    ko: '양원석의 머신러닝 시스템, 추론 최적화, 소프트웨어 엔지니어링, 연구에 관한 한영 기술 블로그입니다.',
  },
  author: {
    name: 'Wonsuk Yang',
    alternateName: '양원석',
    github: 'https://github.com/WonsukYang',
    xHandle: '', // e.g. '@yourhandle' — also used for twitter:site / twitter:creator
    xUrl: '', // e.g. 'https://x.com/yourhandle'
    threadsUrl: '', // e.g. 'https://www.threads.net/@yourhandle'
    linkedinUrl: '', // e.g. 'https://www.linkedin.com/in/yourhandle'
    email: '',
    location: 'Oxford, UK',
    avatar: 'https://avatars.githubusercontent.com/u/4744215?v=4',
  },
  defaultLocale: 'en' as Locale,
  locales: ['en', 'ko'] as const,
  ogImage: '/og-default.png',
  analytics: {
    // Configured via GitHub Actions repository variables or local .env
    // Leave empty to disable cleanly without injecting any script.
    gaMeasurementId: import.meta.env.PUBLIC_GA_MEASUREMENT_ID ?? '',
    cfAnalyticsToken: import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN ?? '',
  },
  verification: {
    google: import.meta.env.PUBLIC_GOOGLE_SITE_VERIFICATION ?? '',
    naver: import.meta.env.PUBLIC_NAVER_SITE_VERIFICATION ?? '',
    bing: import.meta.env.PUBLIC_BING_SITE_VERIFICATION ?? '',
  },
} as const;

export function getSocialProfiles(): string[] {
  return [
    SITE.author.github,
    SITE.author.xUrl,
    SITE.author.threadsUrl,
    SITE.author.linkedinUrl,
  ].filter(Boolean);
}

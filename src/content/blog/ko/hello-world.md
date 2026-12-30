---
title: "안녕하세요 — 검색과 AI를 고려한 한영 기술 블로그 시작"
description: "Astro와 GitHub Pages로 구축한 한영 기술 블로그의 구성, GA4 및 Cloudflare 분석, SEO/AO 최적화, X·Threads·LinkedIn 자동 공유 워크플로우를 소개합니다."
pubDate: 2026-12-30
lang: ko
translationKey: hello-world
tags:
  - meta
  - seo
  - astro
featured: true
tldr:
  - Astro와 GitHub Pages 기반의 정적 블로그로 불필요한 자바스크립트 없이 빠르게 동작합니다.
  - 영어(/en/)와 한국어(/ko/) 이중 언어를 hreflang과 함께 지원합니다.
  - JSON-LD 구조화 데이터, RSS, llms.txt, llms-full.txt, 글별 원본 .md 엔드포인트를 제공합니다.
  - GA4 + Cloudflare Web Analytics 연동 및 X·Threads·LinkedIn 자동 발행 GitHub Action이 포함되어 있습니다.
faqs:
  - question: "새 글은 어떻게 작성하나요?"
    answer: "pnpm new-post \"글 제목\" --lang ko (또는 en)을 실행한 뒤 생성된 마크다운을 수정하고 draft: false로 push하면 자동 배포됩니다."
  - question: "글을 올리면 X, Threads, LinkedIn에 바로 발행되나요?"
    answer: "frontmatter에 syndicate: true가 설정되어 있고 GitHub Secrets에 각 플랫폼 키가 등록된 경우에만 자동 발행됩니다. workflow_dispatch에서 dry_run 모드로 미리 확인할 수 있습니다."
syndicate: false
---

새로운 기술 블로그를 시작합니다! 머신러닝 시스템, 추론 최적화, 소프트웨어 엔지니어링에 관한 기록을 한국어와 영어로 꾸준히 정리할 예정입니다.

## 이 구성을 선택한 이유

읽기 쉽고 오래 유지되는 블로그에는 단순한 정적 HTML이 가장 좋습니다. Astro는 마크다운과 MDX를 가벼운 HTML로 컴파일하며, Shiki 코드 하이라이팅과 KaTeX 수식 렌더링을 기본으로 지원합니다:

$$
\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
$$

새 글 초안은 아래 명령어 한 줄로 만들 수 있습니다:

```bash
pnpm new-post "첫 번째 기술 글" --lang ko --translation-key first-deep-dive
```

## 기본 포함된 SEO, AO, 분석 기능

| 영역 | 포함 기능 |
| --- | --- |
| 한영 SEO | `/en/`, `/ko/` 라우팅, `hreflang`, canonical URL, 언어별 RSS, XML 사이트맵, 네이버/구글/빙 인증 메타 |
| AI / 답변 최적화(AO) | `llms.txt`, `llms-full.txt`, 글별 원본 `.md` 엔드포인트, `BlogPosting`·`FAQPage` JSON-LD, AI 크롤러 허용 `robots.txt` |
| 분석(Analytics) | Google Analytics 4(GA4) 및 쿠키리스 Cloudflare Web Analytics 선택/동시 연동 |
| 소셜 자동 발행 | dry-run과 플랫폼별 중복 방지가 적용된 X·Threads·LinkedIn GitHub Action |

곧 더 깊이 있는 기술 글로 찾아뵙겠습니다.

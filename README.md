# reidlo5135.github.io

jmkang 의 포트폴리오 — https://reidlo5135.github.io (한국어 `/`, English `/en/`)

Astro 7 정적 사이트. `main` 에 push 하면 GitHub Actions 가 빌드해 GitHub Pages 로 올린다(`.github/workflows/deploy.yml`).

## 쓰기

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # 타입 검사
npm run build    # dist/
```

- 프로젝트 하나 = 언어마다 Markdown 하나: `src/content/projects/ko/<slug>.md`, `src/content/projects/en/<slug>.md`. 앞머리 칸은 `src/content.config.ts`.
- `draft: true` 면 빌드에 나오지 않는다. `order` 가 작을수록 앞에 선다.
- 소개 · 문구 · 기술 목록은 `src/i18n.ts`.
- 실무 프로젝트(회사 · 프로젝트 · 흐름도 · 스크린샷)는 `src/profile.ts` 의 `CAREER`. 카드의 `slug` 가 상세 페이지를 가리키고, 그 페이지는 연구 · 사이드 프로젝트 목록에서 빠진다.
- AI 활용(세션에 담당 · 팀을 맡기고 토론 · 검토하게 하는 방식)은 `src/profile.ts` 의 `AI_PRACTICE`. 비어 있으면 섹션 · 메뉴 · PDF 에서 모두 숨는다.
- PDF 는 빌드 때 `scripts/pdf.mjs` 가 `/print/` 페이지를 찍어 `dist/` 에 만든다. `astro dev` 에서는 요청이 올 때 바로 만든다.
- 그림은 `public/` 에 두고 `/파일이름` 으로 건다.
- 쓰다 만 자리 표시는 `[//]: # "채울 것: …"` 로 둔다. HTML 주석(`<!-- -->`)은 공개 페이지 소스에 그대로 나간다.

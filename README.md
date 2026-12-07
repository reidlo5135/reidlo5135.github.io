# reidlo5135.github.io

jmkang의 포트폴리오 — https://reidlo5135.github.io (한국어 `/`, English `/en/`)

Astro 7 정적 사이트. `main`에 push하면 GitHub Actions가 빌드해 GitHub Pages로 배포한다(`.github/workflows/deploy.yml`).

## 작성 및 관리

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # 타입 검사
npm run build    # dist/
```

- 프로젝트 하나 = 언어별 Markdown 파일 하나: `src/content/projects/ko/<slug>.md`, `src/content/projects/en/<slug>.md`. Frontmatter 스키마는 `src/content.config.ts`에 정의되어 있다.
- `draft: true`로 지정한 문서는 빌드에 포함되지 않는다. `order` 값이 작을수록 앞에 배치된다.
- 소개·UI 문구·다국어 텍스트는 `src/i18n.ts`에서 관리한다.
- 실무 프로젝트(회사·프로젝트·데이터 흐름도·스크린샷)는 `src/profile.ts`의 `CAREER`에 정의한다. 카드의 `slug`가 상세 페이지를 가리키며, 해당 페이지는 연구·사이드 프로젝트 목록에서 자동 제외된다.
- AI 활용(세션별 역할 분담·협업·검증 방식)은 `src/profile.ts`의 `AI_PRACTICE`에 정의한다. 비어 있으면 섹션·메뉴·PDF에서 모두 숨겨진다.
- PDF는 빌드 시 `scripts/pdf.mjs`가 `/print/` 페이지를 렌더링해 `dist/`에 생성한다. `astro dev`에서는 다운로드 요청 시 실시간으로 생성한다.
- 이미지·영상 등 정적 에셋은 `public/` 아래에 두고 `/파일경로`로 참조한다.
- 미완성 메모·자리표시자는 `[//]: # "채울 것: …"` 형식을 사용한다. HTML 주석(`<!-- -->`)은 공개 페이지 HTML에 그대로 노출되므로 쓰지 않는다.
- AI 에이전트 작업 이력은 `AI.md`에 기록한다.

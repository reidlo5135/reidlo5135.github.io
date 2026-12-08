# reidlo5135.github.io

jmkang의 포트폴리오 — https://reidlo5135.github.io (한국어 `/`, English `/en/`)

Astro 7 정적 사이트. `main`에 push하면 GitHub Actions가 빌드해 GitHub Pages로 배포한다(`.github/workflows/deploy.yml`).

## 작성 및 관리

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # 타입 검사
npm run build    # dist/ (PDF 포함, 로컬에선 output/portfolio/ 에도)
npx portfolio-pdf               # 포트폴리오 PDF(와이드 슬라이드) → output/portfolio/
```

### 포트폴리오 PDF

사이트와 같은 디자인·내용의 16:9 슬라이드(1920×1080 한 장이 PDF 한 쪽)를 언제든 뽑는다. 슬라이드는 `src/components/Deck.astro`(`/deck/`, `/en/deck/` — 사이트에서 링크하지 않는 미리보기 페이지), 인쇄는 `scripts/portfolio-pdf.mjs`.

```bash
npx portfolio-pdf                     # 사이트를 빌드하고 ko·en 을 output/portfolio/ 에
npx portfolio-pdf --lang ko           # 한 언어만
npx portfolio-pdf --out ~/Desktop     # 다른 폴더에(실행한 위치 기준)
npx portfolio-pdf --no-build          # 이미 빌드한 dist/ 로
npx portfolio-pdf --url http://localhost:4321   # 떠 있는 dev 서버에서
```

- 순서: 표지 → 목차 → 회사마다 회사 한 장 + 실무 프로젝트 한 장씩 → 연구·사이드(4개씩) → 문제 해결(2개씩) → 일하는 방식(명세에서 코드까지 · 설계 원칙 · AI 에이전트 팀) → 기술(2분야씩). 내용은 `src/profile.ts`·프로젝트 문서에서 그대로 가져온다.
- PDF 책갈피는 구역 → 회사 → 프로젝트 순(각 구역 첫 슬라이드 위 띠의 구역 이름이 h1). 본문 글꼴은 정적 Pretendard(가변 글꼴은 PDF 에 Type 3 로 들어가 일부 채용 시스템이 못 읽음), 하늘은 미리 그린 `public/deck-sky.jpg` 한 장.
- **잘리는 슬라이드는 만들지 않는다**: 내용이 슬라이드를 넘치면 어느 언어의 PDF 도 쓰지 않고 그 슬라이드 번호와 넘친 픽셀을 알리며 끝난다(종료 코드 2). 문구를 줄이거나 나눈 뒤 다시 뽑는다. 빌드(`npm run build`)도 같은 검사로 멈춘다.
- 설치된 Chrome 또는 Edge 를 쓴다(`PDF_BROWSER=<실행 파일>` 로 바꿀 수 있음). 결과 폴더 `output/portfolio/` 는 git 에서 제외된다(`output/` 전체가 제외 — 이력서 `output/resume/` 과 같은 자리). 로컬 `npm run build` 도 같은 파일을 여기에 남긴다(CI 에서는 `dist/` 에만).

- 프로젝트 하나 = 언어별 Markdown 파일 하나: `src/content/projects/ko/<slug>.md`, `src/content/projects/en/<slug>.md`. Frontmatter 스키마는 `src/content.config.ts`에 정의되어 있다.
- `draft: true`로 지정한 문서는 빌드에 포함되지 않는다. `order` 값이 작을수록 앞에 배치된다.
- 소개·UI 문구·다국어 텍스트는 `src/i18n.ts`에서 관리한다.
- 실무 프로젝트(회사·프로젝트·데이터 흐름도·스크린샷)는 `src/profile.ts`의 `CAREER`에 정의한다. 카드의 `slug`가 상세 페이지를 가리키며, 해당 페이지는 연구·사이드 프로젝트 목록에서 자동 제외된다.
- AI 활용(세션별 역할 분담·협업·검증 방식)은 `src/profile.ts`의 `AI_PRACTICE`에 정의한다. 비어 있으면 섹션·메뉴·PDF에서 모두 숨겨진다.
- 사이드바의 PDF 다운로드는 빌드 시 `scripts/pdf.mjs`가 `/deck/` 페이지를 인쇄해 `dist/`에 생성한 것이다(위 포트폴리오 PDF 와 같은 파일). `astro dev`에서는 다운로드 요청 시 실시간으로 생성한다.
- 이미지·영상 등 정적 에셋은 `public/` 아래에 두고 `/파일경로`로 참조한다.
- 미완성 메모·자리표시자는 `[//]: # "채울 것: …"` 형식을 사용한다. HTML 주석(`<!-- -->`)은 공개 페이지 HTML에 그대로 노출되므로 쓰지 않는다.
- AI 에이전트 작업 이력은 `AGENTS.md` 끝의 Work log 에 기록한다(최신 항목이 위).

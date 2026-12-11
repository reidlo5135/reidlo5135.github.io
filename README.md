# reidlo5135.github.io

jmkang의 포트폴리오 — https://reidlo5135.github.io (한국어 `/`, English `/en/`)

Astro 7 정적 사이트. `main`에 push하면 GitHub Actions가 빌드해 GitHub Pages로 배포한다(`.github/workflows/deploy.yml`).

## 작성 및 관리

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # 타입 검사
npm run build    # dist/ (PDF 포함, 로컬에선 output/portfolio/public/ 에도) — 공개 사이트, 기본 모드
npx portfolio-pdf               # 포트폴리오 PDF(와이드 슬라이드) → output/portfolio/public/
npm run pdf:submit              # 제출용 PDF(비공개 자료 포함) KO 두 트랙 → output/portfolio/{software,robotics}/ (버전 파일명)
```

### Engineering과 검수

- `/engineering/`, `/en/engineering/`: 공개 프로젝트 근거로 작성한 18개 사례. `src/engineering.ts`에서 한·영 내용과 설계 결정·문제 해결·실패·개선 유형을 함께 관리한다. 홈과 목록 페이지는 `StudyCollection.astro`의 2열 카드·유형/분야 조합 필터를 공유하며 기존 `/#how-spec`, `/#how-testing`, `/#how-ai`, `/#troubleshooting`, `/#failures` URL을 유지한다.
- 프로젝트 상세와 기술 사례는 서로 연결된다. 비공개 원본을 Engineering 데이터에 import하지 않는다.
- 이력서는 첫 페이지에 핵심 기술과 성과를, 뒤쪽에 전체 기술 목록을 배치한다. 전체 기술 목록을 삭제하거나 숙련 등급을 만들지 않는다.
- `src/career.ts`: 정확한 입·퇴사일의 날짜 차이를 합산한다(종료일 제외). 월 표시는 평균 그레고리력 한 달(365.2425/12일)로 환산해 내림한다. 회사별 개월을 먼저 내림해 합산하지 않는다.
- PDF 생성 기준일은 `PORTFOLIO_AS_OF=YYYY-MM-DD`로 고정한다. 비우면 실행 시작 시 서울 날짜를 사용한다. `RESUME_AS_OF`도 같은 날짜 형식의 별칭으로 읽는다. 웹의 재직 기간·경력 연차는 브라우저에서 현재 서울 날짜로 갱신한다.

```bash
PORTFOLIO_AS_OF=2026-12-10 npm run pdf:submit
node --test scripts/career.test.mjs
python3 scripts/review-links.py       # 공개 HTML·정적 리소스·앵커
python3 scripts/review-pdfs.py        # Poppler 필요: 페이지·텍스트·참조·공개 PDF
python3 scripts/review-render.py      # 모든 PDF 페이지를 PNG로 렌더
node scripts/review-contact-sheets.mjs
REVIEW_ORIGIN=http://127.0.0.1:4339 node scripts/review-web.mjs
```

검수 결과와 이미지는 git에서 제외한 `output/review/`에 저장한다. 공개 빌드 검사는 소스맵·RSS·CSV 등을 포함하며 Git 추적 파일 검사가 실패해도 빌드를 중단한다. PDF 이미지 육안 검수는 위 자동 검사와 별도로 수행한다.

### 두 모드 (`src/modes.ts`)

같은 내용을 두 독자에게: `default`("Product Engineer", 공개 사이트와 일반 제출용)와 `robotics`("Robotics Software Engineer", 제출용 PDF 전용). 모드마다 다른 것은 직함 · 맨 위 요약 · 기술 분야 순서와 강조 · 회사/프로젝트/사이드 프로젝트 순서 네 가지뿐이고, 모두 `src/modes.ts` 에 데이터로 있다.

- `PORTFOLIO_MODE=default|robotics` (비우면 default). 사이트 페이지는 항상 default, 덱·이력서는 `astro dev`·이력서 빌드·비공개 빌드에서만 이 값을 따른다 — 공개 `npm run build` 는 무엇을 넣어도 default.
- `INCLUDE_PRIVATE=true`: 비공개 자료(git 제외 파일, `src/private/` · `private/`)를 덱·이력서에 넣는다. `npm run pdf:submit`(포트폴리오 한 모드만은 `npm run pdf:private`)만 켠다. 비공개 자료가 없는 체크아웃(CI)도 그대로 빌드된다.
- `scripts/check-public-build.mjs` 가 dist/ 에 robotics 모드·비공개 자료·이력서가 있으면 빌드를 멈춘다.

### 포트폴리오 PDF

사이트와 같은 디자인·내용의 16:9 슬라이드(1920×1080 한 장이 PDF 한 쪽)를 언제든 뽑는다. 슬라이드는 `src/components/Deck.astro`(`/deck/`, `/en/deck/` — 사이트에서 링크하지 않는 미리보기 페이지), 인쇄는 `scripts/portfolio-pdf.mjs`.

```bash
npx portfolio-pdf                     # 사이트를 빌드하고 ko 를 output/portfolio/public/ 에
npx portfolio-pdf --lang all          # ko·en 명시적 재생성
npx portfolio-pdf --out ~/Desktop     # 다른 폴더에(실행한 위치 기준)
npx portfolio-pdf --no-build          # 이미 빌드한 dist/ 로
npx portfolio-pdf --url http://localhost:4321   # 떠 있는 dev 서버에서
```

- 순서: 표지 → 목차 → 회사마다 회사 한 장 + 실무 프로젝트 한 장씩 → 연구·사이드(4개씩) → 문제 해결(2개씩) → 일하는 방식(명세에서 코드까지 · 설계 원칙 · AI 에이전트 팀) → 기술(2분야씩). 내용은 `src/profile.ts`·프로젝트 문서에서 그대로 가져온다.
- PDF 책갈피는 구역 → 회사 → 프로젝트 순(각 구역 첫 슬라이드 위 띠의 구역 이름이 h1). 본문 글꼴은 정적 Pretendard(가변 글꼴은 PDF 에 Type 3 로 들어가 일부 채용 시스템이 못 읽음), 하늘은 미리 그린 `public/deck-sky.jpg` 한 장.
- **잘리는 슬라이드는 만들지 않는다**: 내용이 슬라이드를 넘치면 어느 언어의 PDF 도 쓰지 않고 그 슬라이드 번호와 넘친 픽셀을 알리며 끝난다(종료 코드 2). 문구를 줄이거나 나눈 뒤 다시 뽑는다. 빌드(`npm run build`)도 같은 검사로 멈춘다.
- 설치된 Chrome 또는 Edge 를 쓴다(`PDF_BROWSER=<실행 파일>` 로 바꿀 수 있음). 결과 폴더 `output/portfolio/` 는 git 에서 제외된다(`output/` 전체가 제외 — 이력서 `output/resume/` 과 같은 자리). 공개 덱의 인쇄(로컬 `npm run build`, `npx portfolio-pdf`)는 `output/portfolio/public/` 에 남아, 같은 이름의 제출용 PDF(`npm run pdf:submit`)를 덮어쓰지 않는다(CI 에서는 `dist/` 에만).

- 프로젝트 하나 = 언어별 Markdown 파일 하나: `src/content/projects/ko/<slug>.md`, `src/content/projects/en/<slug>.md`. Frontmatter 스키마는 `src/content.config.ts`에 정의되어 있다.
- `draft: true`로 지정한 문서는 빌드에 포함되지 않는다. `order` 값이 작을수록 앞에 배치된다.
- 소개·UI 문구·다국어 텍스트는 `src/i18n.ts`에서 관리한다.
- 실무 프로젝트(회사·프로젝트·데이터 흐름도·스크린샷)는 `src/profile.ts`의 `CAREER`에 정의한다. 카드의 `slug`가 상세 페이지를 가리키며, 해당 페이지는 연구·사이드 프로젝트 목록에서 자동 제외된다.
- AI 활용(세션별 역할 분담·협업·검증 방식)은 `src/profile.ts`의 `AI_PRACTICE`에 정의한다. 비어 있으면 섹션·메뉴·PDF에서 모두 숨겨진다.
- 공개 웹에는 PDF 다운로드 버튼을 노출하지 않는다. 공개 KO PDF는 빌드 시 `scripts/pdf.mjs`로 생성하며, `astro dev`에서는 설정된 언어의 PDF URL 요청 시 생성한다(기본 KO).
- 이미지·영상 등 정적 에셋은 `public/` 아래에 두고 `/파일경로`로 참조한다.
- 미완성 메모·자리표시자는 `[//]: # "채울 것: …"` 형식을 사용한다. HTML 주석(`<!-- -->`)은 공개 페이지 HTML에 그대로 노출되므로 쓰지 않는다.
- AI 에이전트 작업 이력은 `AGENTS.md` 끝의 Work log 에 기록한다(최신 항목이 위).

### 제출용 PDF 프리셋

- 공개 웹 직무명은 Product Engineer로 유지하고, 기본 제출용은 Software Engineer, 로보틱스 제출용은 Robotics Software Engineer로 출력한다.
- `npm run pdf:submit`은 한국어 일반 제출 세트만 생성한다. `--preset software` / `--preset robotics`로 한 트랙을 고르거나 `--preset <로컬 JSON>`으로 직무 타이틀·대표 사례·회사 파일명 키를 지정한다. 공통 규칙은 `src/submission-presets.mjs`에 있다.
- 정식 경로는 `output/portfolio/{software,robotics}/junmokang-{company}-{resume,portfolio}-v3.3.pdf`이며, PDF 내부에도 버전을 표시한다. `--lang all` / `PORTFOLIO_LANGS=ko,en`일 때만 영문을 재생성하고 영문 파일명에는 `-en`을 덧붙인다.
- 회사별 프리셋은 실공고를 확인한 뒤에만 출력한다(`postingVerified=true`). 동일 회사의 복수 공고가 실제 충돌하는 경우에만 `roleCollision=true`와 `roleSuffix`를 사용한다.
- `featuredCases`는 기존 대표 사례 ID의 선택/정렬 목록이다(`ros-amr-navigation`, `ros-rcs`, `res`, `robot-runtime`; 빈 목록은 기존 4개 유지). 전체 포트폴리오의 프로젝트 상세는 삭제하지 않는다.
- 공개 `/en/` 웹 경로는 유지한다. 동결 공개 EN PDF는 제거했으며 기본 빌드에서는 EN PDF를 생성하지 않는다. 기존 로컬 EN PDF는 과거 산출물로 보존한다.

기본 KO v3.3 출력 파일(같은 폴더에 모아도 파일명 충돌 없음):

| 트랙 | 이력서 | 포트폴리오 |
|---|---|---|
| Software | `output/portfolio/software/junmokang-general-resume-v3.3.pdf` | `output/portfolio/software/junmokang-general-portfolio-v3.3.pdf` |
| Robotics | `output/portfolio/robotics/junmokang-robotics-resume-v3.3.pdf` | `output/portfolio/robotics/junmokang-robotics-portfolio-v3.3.pdf` |

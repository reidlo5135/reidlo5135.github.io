// How the work is tested, in four layers (jmkang 12-10): low-level C++ and robotics, backend and API contract,
// frontend and 3D coordinate validation, multi-platform and visual QA. One source for the site's Engineering part
// (src/components/Home.astro, #how-testing) and the PDF's page (src/data/pdf-deck/testing.ts).
// The résumé's test words follow the same inventory (src/resume/data.ts).
//
// Every number is from the audited test inventory of 12-10 (its rows named per line below) and agrees with the
// project pages where they state it; nothing here is automated end to end, run in a public CI, or a visual
// regression test, and the CDP checks were made by hand. The private work is not on this page: its figures are
// for the private PDF only (src/private/deck-testing.ts, git-ignored).
import type { Localized } from "./profile";

/** One project's tests in a layer: the project, what is tested and how much; its page where there is one. */
export interface TestingItem {
    readonly project: Localized;
    readonly text: Localized;
    /** The PDF page's shorter line, where the full one does not fit its column there (the same facts, fewer words). */
    readonly brief?: Localized;
    readonly slug?: string;
}

/** A layer of the four: its name, the languages and frameworks under it, its tools and its projects. */
export interface TestingLayer {
    readonly id: "systems" | "backend" | "frontend" | "platform";
    readonly title: Localized;
    readonly stack: Localized;
    readonly tools: readonly string[];
    readonly items: readonly TestingItem[];
}

/**
 * The one line the part opens on. The total is the sum of the items below (VERDICTS 7, 12-10): 598 + 175 + 28
 * + 103 + 91 + 1,600 (the RES GUI, about 1,600) + 28 = 2,623, said as "2,600건 이상" because the GUI's count is a round one.
 */
export const TESTING_INTRO: Localized = {
    ko: "C++·백엔드·프런트엔드 자동 테스트 2,600건 이상과 4개 검증 영역을 정리했습니다. 플랫폼 수동 점검·시각 QA·Bruno 요청 수는 자동 테스트 집계에서 제외합니다.",
    en: "Over 2,600 automated tests across C++, backends and frontend code, shown within four verification areas. Manual platform checks, visual QA and Bruno request counts are excluded from the automated-test total.",
};

export const TESTING_LAYERS: readonly TestingLayer[] = [
    {
        id: "systems",
        title: { ko: "① 로우레벨 C++ · 로보틱스", en: "① Low-level C++ and robotics" },
        stack: { ko: "C++17 · ROS 2", en: "C++17 · ROS 2" },
        tools: ["GoogleTest", "CTest", "colcon", "rosbag2", "-Wall -Wextra -Wpedantic"],
        items: [
            // Inventory layer 1 "C++ 로봇 런타임" (598 = TEST 565 + TEST_F 6 + TEST_P 2 × 27; simulators, fake
            // devices, process kill tests) and its strict warnings row (-Werror among them); named by jmkang 12-10.
            {
                project: { ko: "H/W Abstraction C++ SDK", en: "H/W Abstraction C++ SDK" },
                text: {
                    ko: "GoogleTest 598건, 드라이브 · I/O · IMU 시뮬레이터와 가짜 장치, 프로세스 강제 종료 시험, 경고를 오류로 다루는 엄격 컴파일",
                    en: "598 GoogleTest tests: drive, I/O and IMU simulators and fake devices, process-kill tests, warnings compiled as errors",
                },
                slug: "robot-runtime",
            },
            // Inventory layer 1 "VRR" rows: 175 tests, 127 of them the server's; -Wall -Wextra -Wpedantic (no -Werror).
            {
                project: { ko: "VRR", en: "VRR" },
                text: {
                    ko: "GoogleTest 175건(서버 127건), C++ 패키지 전체 -Wall -Wextra -Wpedantic",
                    en: "175 GoogleTest tests (127 of them the server's), -Wall -Wextra -Wpedantic on every C++ package",
                },
                slug: "robot-runtime",
            },
            // Inventory layer 1 "AMR 내비게이션" (28 = 9 + 19, 3 files, 1,151 lines; ros-amr-navigation.md:278) and
            // the rosbag2 replay row (scripts with --clock: a way to reproduce, not an automated test; md:206).
            {
                project: { ko: "AMR 내비게이션 스택", en: "AMR navigation stack" },
                text: {
                    ko: "GoogleTest 28건 · 1,151줄(미지 목표 주행 9 · 공간 분할 19), 녹화한 rosbag을 시뮬레이션 시계로 재생해 재현",
                    en: "28 GoogleTest tests in 1,151 lines (9 unknown-goal driving, 19 space segmentation); recorded rosbags replayed on the simulation clock to reproduce a run",
                },
                slug: "ros-amr-navigation",
            },
            // Precision and scale on VRR (VERDICTS 1 and 5-b, 12-10): the run table counted whole (every drive request,
            // 2026-08-13 ~ 11-23; 19,214 of them finished - never "20,422 completed"), and the VO replays: 12 recordings
            // replayed as 72 VO, VIO and EKF estimates; the 0.1-1.0 % and under-0.2 degree figures are VO alone.
            {
                project: { ko: "VRR 정밀도 · 규모", en: "VRR precision and scale" },
                text: {
                    ko: "시뮬레이션 로봇 7대 누적 주행 기록 20,422건(2026-08-13~11-23, 완주 19,214건), 5 m 직진 · 제자리 1회전 녹화 12건을 재생한 VO · VIO · EKF 추정 72건의 참값 비교(VO 단독 직진 끝 거리 오차 0.1~1.0% · 1회전 끝 각도 0.2° 미만)",
                    en: "20,422 drive records from seven simulated robots (2026-08-13 to 11-23, 19,214 finished); 12 recordings of a 5 m straight and an in-place turn replayed as 72 VO, VIO and EKF estimates against ground truth (VO alone: 0.1-1.0 % end-distance error on the straight, under 0.2° after the turn)",
                },
                brief: {
                    ko: "누적 주행 기록 20,422건(시뮬레이션 로봇 7대, 2026-08~11, 완주 19,214건), 녹화 12건 재생 VO · VIO · EKF 추정 72건(VO 단독 직진 오차 0.1~1.0% · 1회전 0.2° 미만)",
                    en: "20,422 drive records, 7 simulated robots, 2026-08 to 11 (19,214 finished); 72 VO, VIO and EKF replays of 12 recordings (VO alone: 0.1-1.0 % on 5 m, < 0.2° a turn)",
                },
                slug: "robot-runtime",
            },
        ],
    },
    {
        id: "backend",
        title: { ko: "② 백엔드 · API 계약 · 데이터", en: "② Backend, API contract and data" },
        stack: { ko: "C# .NET 9 · ASP.NET Core · NestJS", en: "C# .NET 9 · ASP.NET Core · NestJS" },
        // xUnit and WebApplicationFactory join the tools once PRR's test commit is pushed (see the PRR item).
        tools: ["Vitest", "supertest", "OpenAPI", "Bruno"],
        items: [
            // Only what the project page already says (robot-runtime.md:230, 237, 246): the inventory's PRR row rests on
            // a commit that is not pushed yet, and says to name its tools only after the push. Once it is pushed, the
            // audited line is: "xUnit 103건(계약 93건: JSON 와이어 형식 · 오류 카탈로그), WebApplicationFactory 호스트
            // 시험 · 계층 의존 시험 · TreatWarningsAsErrors" / "103 xUnit tests (93 on the contract: JSON wire format,
            // error catalog), a WebApplicationFactory host test, a layering test, TreatWarningsAsErrors".
            {
                project: { ko: "PRR (C# .NET 9 · ASP.NET Core)", en: "PRR (C# .NET 9, ASP.NET Core)" },
                text: {
                    ko: "응답 구조·오류 응답·스트림 이름을 공통 타입으로 정의, 시험 103건 중 93건이 JSON 계약 검증",
                    en: "Response shapes, the error catalog and the stream names fixed as contract types; 93 of its 103 tests check the contract's JSON shape",
                },
                slug: "robot-runtime",
            },
            // Inventory layer 2 "RES 서버" rows: Vitest 91 tests in 17 files, supertest on a fake pg pool, the
            // OpenAPI snapshot test, Bruno 48 requests (40 with assertions); res-server.md:22,100-101.
            {
                project: { ko: "RES 관리 서버 (NestJS)", en: "RES management server (NestJS)" },
                text: {
                    ko: "Vitest 91건 · supertest API 시험(가짜 DB 풀), OpenAPI 스냅샷 계약 시험, Bruno 요청 48개(40개 단언)",
                    en: "91 Vitest tests with supertest API tests on a fake DB pool, an OpenAPI snapshot contract test, 48 Bruno requests (40 asserting)",
                },
                slug: "res",
            },
            // Inventory layer 2 "VRR" Bruno row (101 files = 95 requests + 6 environments) and the container smoke
            // test + identity health check row; robot-runtime.md:213.
            {
                project: { ko: "VRR", en: "VRR" },
                text: {
                    ko: "Bruno 요청 95개, 컨테이너 헬스체크 · 스모크 시험은 요청 대상과 응답의 로봇 ID 일치 여부 확인",
                    en: "95 Bruno requests; the container health check and the smoke test check that it answers as this robot (its robot id)",
                },
                brief: {
                    ko: "Bruno 요청 95개, 헬스체크 · 스모크 시험은 요청 대상과 응답의 로봇 ID 일치 여부 확인",
                    en: "95 Bruno requests; health check and smoke test confirm it answers as this robot",
                },
                slug: "robot-runtime",
            },
        ],
    },
    {
        id: "frontend",
        title: { ko: "③ 프런트엔드 · 3D 좌표 변환 검증", en: "③ Frontend and 3D coordinate validation" },
        stack: { ko: "TypeScript · React · Three.js", en: "TypeScript · React · Three.js" },
        tools: ["Vitest", "Testing Library", "jsdom", "node:test", "GLTFLoader", "tsc strict", "ESLint"],
        items: [
            // Inventory row 0.1 and layer 3 "RES GUI" (163 files, 27,353 lines, it/test 1,611 + it.each 6; fake
            // WebSocket and fake timers; tsc -b --noEmit strict with the tests); res.md:21-23,272.
            {
                project: { ko: "RES GUI", en: "RES GUI" },
                text: {
                    ko: "Vitest + Testing Library 163파일 · 27,353줄 · 1,600여 건, 가짜 WebSocket · 가짜 타이머로 실시간 스트림 시험, 테스트 코드까지 TypeScript strict 타입 검사",
                    en: "Vitest and Testing Library: 163 files, 27,353 lines, some 1,600 cases; live streams on a fake WebSocket and fake timers; strict TypeScript over the tests too",
                },
                brief: {
                    ko: "Vitest + Testing Library 1,600여 건 · 163파일 · 27,353줄, 가짜 WebSocket · 타이머로 스트림 시험",
                    en: "Vitest and Testing Library: some 1,600 cases, 163 files, 27,353 lines; streams on a fake WebSocket and timers",
                },
                slug: "res",
            },
            // VERDICTS 4 (12-10): robots 03 and 04 on one lap of the same route (100 s, about 47 m each), the pose the
            // screen's placement rule gives against the simulator's truth; 4.6 / 6.3 are the larger robot's p95,
            // 4.9 / 8.4 cm the maxima. Two robots, never "six".
            {
                project: { ko: "RES 화면 위치 배치 정확도", en: "RES screen pose placement" },
                text: {
                    ko: "시뮬레이션 로봇 2대가 같은 경로를 한 바퀴(100초, 약 47 m) 도는 동안 화면 배치 규칙으로 다시 계산한 위치와 시뮬레이터 참값의 차이 p95 3D 4.6 cm · 2D 6.3 cm(최대 4.9 · 8.4 cm), 0.5 m 넘는 위치 튐 0회",
                    en: "Two simulated robots on one lap of the same route (100 s, about 47 m): the pose recomputed with the screen's placement rule against the simulator's truth, p95 4.6 cm in 3D and 6.3 cm in 2D (at most 4.9 and 8.4 cm), no jump over 0.5 m",
                },
                brief: {
                    ko: "시뮬레이션 로봇 2대 한 바퀴(약 47 m), 배치 규칙 재계산 · 참값 대비 p95 3D 4.6 · 2D 6.3 cm, 0.5 m 넘는 튐 0회",
                    en: "2 simulated robots, one 47 m lap, placement rule recomputed: p95 4.6 cm 3D, 6.3 cm 2D vs truth; no jump over 0.5 m",
                },
                slug: "res",
            },
            // Inventory layer 3 "RES 월드 빌더" (node:test, 9 files, 28 tests; GLTFLoader round trip, byte-identical
            // output for the same input); res.md:140.
            {
                project: { ko: "RES 월드 빌더", en: "RES world builder" },
                text: {
                    ko: "node:test 28건, .glb를 three.js GLTFLoader로 다시 읽는 왕복 시험, 같은 입력에 바이트까지 같은 출력",
                    en: "28 node:test tests: the .glb read back with three.js GLTFLoader; the same input, byte-identical output",
                },
                slug: "res",
            },
        ],
    },
    {
        id: "platform",
        title: { ko: "④ 플랫폼 수동 점검 · 시각 QA", en: "④ Manual platform checks and visual QA" },
        stack: { ko: "Electron · Android · 3D 지도", en: "Electron · Android · 3D map" },
        tools: ["Chrome DevTools Protocol", "Electron", "Capacitor", "Android Emulator"],
        items: [
            // Inventory layer 4 "CDP 수동 점검" (Electron on Linux and the Android emulator only, by hand, 2026-10-26;
            // not the web, not iOS, no script); res.md:112-116.
            {
                project: { ko: "RES GUI", en: "RES GUI" },
                text: {
                    ko: "Electron(Linux) · Android 에뮬레이터에 CDP로 붙어 수동 점검 — 런처 로봇 목록, 출발 전 점검 REST, 딥링크 새로 고침, 2D 지도 실시간 스트림, 3D 텍스처 오류 0건",
                    en: "Electron (Linux) and the Android emulator checked by hand over CDP: launcher robots, REST with preflight, deep-link reload, live 2D map, 3D textures with 0 errors",
                },
                brief: {
                    ko: "Electron(Linux) · Android 에뮬레이터 CDP 수동 점검 — 로봇 목록 · REST · 딥링크 · 2D 지도 스트림 · 3D 텍스처 오류 0건",
                    en: "Electron (Linux) and Android emulator checked by hand over CDP: robots, REST, deep links, live 2D map, 0 texture errors",
                },
                slug: "res",
            },
            // Inventory layer 4 "화면 겹침 비교" (fixed in its own commit); src/profile.ts TROUBLESHOOTING[0].
            {
                project: { ko: "RCS", en: "RCS" },
                text: {
                    ko: "렌더링한 3D 지도를 실제 벽 좌표에 겹쳐 비교, 책상 이중 표시의 원인(화면 코드) 발견 · 수정",
                    en: "The rendered 3D map laid over the real wall coordinates: the doubled desks' cause (the screen code) found and fixed",
                },
                slug: "ros-rcs",
            },
        ],
    },
];

/**
 * The four layers as one diagram for the PDF, the base on the left: mermaid on a light card. (The site draws the
 * same four layers, title and stack, on its blueprint frame: Home.astro, Flow.) Short lines, as mermaid wraps a
 * label at about 200px.
 */
export const TESTING_DIAGRAM: Localized = {
    ko: `---
config:
  flowchart:
    rankSpacing: 30
---
flowchart LR
    l1["① 로우레벨 C++ · 로보틱스<br/>C++17 · ROS 2<br/>GoogleTest · 엄격 경고"]
    l2["② 백엔드 · API 계약<br/>C# .NET 9 · NestJS<br/>계약 시험 · supertest · API 요청"]
    l3["③ 프런트엔드 · 3D 좌표 변환 검증<br/>React · Three.js<br/>Vitest · Testing Library"]
    l4["④ 수동 점검 · 시각 QA<br/>Electron · Android<br/>CDP 수동 점검 · 화면 대조"]
    l1 --> l2 --> l3 --> l4`,
    en: `---
config:
  flowchart:
    rankSpacing: 30
---
flowchart LR
    l1["① Low-level C++ · robotics<br/>C++17 · ROS 2<br/>GoogleTest · strict flags"]
    l2["② Backend · API contract<br/>C# .NET 9 · NestJS<br/>contract tests · supertest · API requests"]
    l3["③ Frontend · 3D<br/>React · Three.js<br/>Vitest · Testing Library"]
    l4["④ Manual platform QA<br/>Electron · Android<br/>Manual CDP · overlays"]
    l1 --> l2 --> l3 --> l4`,
};

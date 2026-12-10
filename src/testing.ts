// How the work is tested, in four layers (jmkang 12-10): low-level C++ and robotics, backend and API contract,
// frontend and 3D round trip, multi-platform and visual QA. One source for the site's Engineering part
// (src/components/Home.astro, #how-testing) and the PDF's page (src/data/pdf-deck/testing.ts).
// The résumé's test words follow the same inventory (src/resume/data.ts).
//
// Every number is from the audited test inventory of 12-10 (its rows named per line below) and agrees with the
// project pages where they state it; nothing here is automated end to end, run in a public CI, or a visual
import type { Localized } from "./profile";

/** One project's tests in a layer: the project, what is tested and how much; its page where there is one. */
export interface TestingItem {
    readonly project: Localized;
    readonly text: Localized;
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

/** The one line the part opens on. */
export const TESTING_INTRO: Localized = {
    ko: "한 언어 · 한 프레임워크에 묶이지 않는 테스트 — 로봇 제어기 PC의 로우레벨 C++부터 C# .NET · NestJS 백엔드, React · Three.js 멀티플랫폼 UI까지 층마다 맞는 도구로 검증",
    en: "Not tied to one language or framework: low-level C++ on the robot controller PC, C# .NET and NestJS backends, React and Three.js UI on every platform",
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
                    ko: "응답 모양 · 오류 카탈로그 · 스트림 이름을 계약 타입으로 고정, 시험 103건 중 93건이 계약 JSON 모양 시험",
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
                    ko: "Bruno 요청 95개, 컨테이너 헬스체크 · 스모크 시험은 로봇 id 대조로 '이 로봇으로 답함' 확인",
                    en: "95 Bruno requests; the container health check and the smoke test check that it answers as this robot (its robot id)",
                },
                slug: "robot-runtime",
            },
        ],
    },
    {
        id: "frontend",
        title: { ko: "③ 프런트엔드 · 3D 왕복", en: "③ Frontend and 3D round trip" },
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
        title: { ko: "④ 멀티플랫폼 · 시각 UI/UX QA", en: "④ Multi-platform and visual UI/UX QA" },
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
    l2["② 백엔드 · API 계약<br/>C# .NET 9 · NestJS<br/>계약 시험 · supertest · Bruno"]
    l3["③ 프런트엔드 · 3D 왕복<br/>React · Three.js<br/>Vitest · Testing Library"]
    l4["④ 멀티플랫폼 · 시각 QA<br/>Electron · Android<br/>CDP 점검 · 겹침 비교"]
    l1 --> l2 --> l3 --> l4`,
    en: `---
config:
  flowchart:
    rankSpacing: 30
---
flowchart LR
    l1["① Low-level C++ · robotics<br/>C++17 · ROS 2<br/>GoogleTest · strict flags"]
    l2["② Backend · API contract<br/>C# .NET 9 · NestJS<br/>contract tests · supertest · Bruno"]
    l3["③ Frontend · 3D<br/>React · Three.js<br/>Vitest · Testing Library"]
    l4["④ Multi-platform QA<br/>Electron · Android<br/>CDP · overlays"]
    l1 --> l2 --> l3 --> l4`,
};

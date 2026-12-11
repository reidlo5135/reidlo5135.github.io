// The executive summary, pages p03-p05 (src/data/pdf-deck.ts PAGE_MAP): how I work - the spec chain, the
// design principles and the AI workflow (p03); what failed, what it taught, and the skills (p04); the products
// in order and the system they make up (p05). Every fact below is from the source named above its slide.
import type { GroupSlides } from "../pdf-deck";
import { submissionCases } from "../../modes";

export const slides: GroupSlides = {
    // p03. Sources: src/profile.ts SPEC_CHAIN (intro, links), PRINCIPLES (title, where), AI_TEAM_INTRO,
    // AI_PRACTICE (문서 기반 의사결정, 외부 영향 작업의 단계별 승인, 근거 기반 검증);
    // src/content/projects/ko/res-planning.md "기획 산출물" (정본 6종, 8종 ID; the counts table: 기능 ID 72,
    // 예외 ID 74), "결정 기록" (82건), "화면 설계 — Claude Design 브리프에서 구현까지" (불변 조건);
    // res.md frontmatter kpis (GUI 테스트 코드 27,353줄); ros-amr-navigation.md frontmatter (단독 설계 · ChatGPT Codex 협업 구현,
    // C++ 32,639줄, 테스트 제외); ros-vehicle-control.md frontmatter (can_manager 작성, 1,707줄).
    "exec-method": {
        layout: "two",
        title: { ko: "명세에서 코드까지 — 일하는 방식", en: "From spec to code — how I work" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "화면·기능·인터페이스·상태·예외를 8종 ID로 잇는 명세, 모든 결정과 근거는 문서와 커밋에 기록",
                    en: "Specs that tie screens, features, interfaces, states and exceptions with eight kinds of ID; every decision and its reason kept in documents and commits",
                },
            },
            {
                kind: "flow",
                steps: [
                    { label: { ko: "화면", en: "Screen" }, sub: "02 Dashboard" },
                    { label: { ko: "기능", en: "Feature" }, sub: "FNC-DASH-024" },
                    { label: { ko: "인터페이스", en: "Interface" }, sub: "POST …/command" },
                    { label: { ko: "상태", en: "State" }, sub: "STA ESTOP" },
                    { label: { ko: "예외", en: "Exception" }, sub: "EXC-COMM-003" },
                    { label: { ko: "코드", en: "Code" }, sub: "docs/06 → code", key: true },
                ],
            },
            {
                kind: "kpis",
                items: [
                    { value: { ko: "6종", en: "6" }, label: { ko: "기준 명세서 (화면·기능·REST·ROS·상태·예외)", en: "Baseline specs (screens to exceptions)" } },
                    { value: "72", label: { ko: "기능 ID (FNC)", en: "Feature IDs (FNC)" } },
                    { value: "74", label: { ko: "예외 ID (EXC)", en: "Exception IDs (EXC)" } },
                    { value: { ko: "82건", en: "82" }, label: { ko: "결정 기록 (RES)", en: "Decisions on record (RES)" } },
                ],
            },
        ],
        left: [
            {
                kind: "cards",
                columns: 2,
                items: [
                    {
                        tag: { ko: "설계 원칙 · RES 관리 서버", en: "Principle · RES server" },
                        title: { ko: "관리 서버는 로봇을 직접 제어하지 않음", en: "The management server never drives the robot" },
                        body: {
                            ko: "주행 명령·원격 운전 cmd_vel은 화면에서 각 로봇 런타임으로 직접 전송, 서버는 명령·스트림 중계 없음",
                            en: "Drive commands and teleop cmd_vel go from the screen straight to each robot's runtime; the server relays neither",
                        },
                    },
                    {
                        tag: { ko: "설계 원칙 · RES 대시보드", en: "Principle · RES dashboard" },
                        title: { ko: "확인되지 않은 것은 통과로 치지 않음", en: "Unverified never counts as a pass" },
                        body: {
                            ko: "출발 전 점검은 ok·fail·unknown 세 값, 위치 추정이 unknown이면 Start 잠금",
                            en: "Each preflight check is ok, fail or unknown; an unknown localization keeps Start disabled",
                        },
                    },
                    {
                        tag: { ko: "설계 원칙 · RES 원격 운전", en: "Principle · RES teleop" },
                        title: { ko: "기어 상태에 따른 명령 잠금", en: "Gear-based command interlocks" },
                        body: {
                            ko: "P에서 속도 명령 발행 없음, 후진 중 D·전진 중 R 거절, 인터록은 CSS가 아닌 상태 모델에",
                            en: "Nothing is sent in P, D is refused while rolling back and R while rolling forward; the interlock lives in a state model",
                        },
                    },
                    {
                        tag: { ko: "설계 원칙 · RES 화면", en: "Principle · RES screens" },
                        title: { ko: "틀린 정보를 확실한 것처럼 그리지 않음", en: "Never draw something wrong with confidence" },
                        body: {
                            ko: "위치를 모르면 로봇을 그리지 않음, 신원 충돌 경고를 정상(초록) 헬스보다 우선 표시",
                            en: "A robot with no pose is not drawn; an identity conflict shows before a green health",
                        },
                    },
                ],
            },
        ],
        right: [
            {
                kind: "bullets",
                title: { ko: "AI 협업 — 설계 명세와 테스트로 검증하는 개발 과정", en: "AI teamwork — held to specs, tests and proof" },
                items: [
                    // In the plan's order (P1-5, 12-10): the design is mine, the build with AI tools, then what proves it.
                    // The tools by project (jmkang 12-10). The spec IDs (SCR~EXC) are RES's alone (res-planning.md:69,
                    // profile.ts RES line); the runtime's is the decision records (robot-runtime.md:115~) and PRR's
                    // API spec (:232, :246) - so each is named with its own.
                    {
                        ko: "설계는 직접 — 요구사항·아키텍처·상태 모델과 검증 기준, RES는 명세 ID(SCR~EXC), Robot Runtime API는 결정 기록·PRR API 명세로 먼저 고정",
                        en: "Design mine: requirements, architecture, state models, acceptance criteria; fixed first in spec IDs (SCR to EXC) for RES, in decision records and PRR's API spec for the runtime",
                    },
                    {
                        ko: "구현은 AI 도구와 협업 — RES·Robot Runtime API는 Claude Code, RCS·AMR 스택은 ChatGPT Codex, 모빌리티네트웍스는 GitHub Copilot·ChatGPT Codex",
                        en: "Build with AI tools: Claude Code for RES and the runtime, ChatGPT Codex for RCS and the AMR stack, Copilot and Codex at Mobility Networks",
                    },
                    {
                        ko: "역할별 세션(FE·BE·비전)이 문서를 근거로 작업, 바뀐 결정과 근거는 문서·커밋에 반영, 실물 로봇 전송·공개 저장소 push 승인과 방향·최종 판단은 직접",
                        en: "One session per role (FE, BE, vision) works from the documents, changes go back into them and the commits; robot sends, public pushes and the final call are mine",
                    },
                    {
                        ko: "실데이터·판정 기준·불변 조건을 Claude Design 브리프에 명시하고, 기준을 충족한 시안만 채택",
                        en: "Claude Design briefs specify real data, acceptance criteria and invariants; only compliant mockups are accepted",
                    },
                    {
                        ko: "검증은 테스트와 시각 교차 확인, 스크린샷·실측·오버레이로 확인한 결과만 완료로 인정 — RES GUI 테스트 코드 27,353줄",
                        en: "Proof by tests and by eye: only what a screenshot, a measurement or an overlay shows counts as done (27,353 lines of RES GUI tests)",
                    },
                ],
            },
            {
                kind: "callout",
                tone: "note",
                title: { ko: "바탕은 로우레벨 로봇 코드", en: "On top of low-level robot code" },
                body: {
                    ko: "ros-amr-navigation C++ 32,639줄(테스트 제외) 단독 설계 · ChatGPT Codex 협업 구현 · SocketCAN can_manager 1,707줄 작성",
                    en: "ros-amr-navigation: 32,639 lines of C++ (tests excluded) · SocketCAN can_manager: 1,707 lines",
                },
            },
        ],
    },

    // p04. The strip on top, four figures each with its scope (the 2026 evaluation's numbers as verified 12-10,
    // VERDICTS): 2,600+ automated tests = the sum of src/testing.ts's items (598 + 175 + 28 + 103 + 91 + about 1,600
    // + 28 = 2,623; VERDICTS 7); 20,422 = every drive request in VRR's run table, 2026-08-13 ~ 11-23, seven robot ids,
    // 19,214 finished (VERDICTS 1 - never "completed 20,422"); 4,750 tuning trials in 567 runs, 2026-09-08 ~ 11-10
    // (VERDICTS 2); p95 4.6 cm in 3D, 6.3 cm in 2D, on two robots over one lap (VERDICTS 4 - two, never six).
    // Sources of the rest: src/profile.ts FAILURES (stage, period, slug, whatFailed, lesson, improvement), SKILL_GROUPS
    // (the skills block, its AI level line); each card closes on its lesson. Numbers: 다섯 가지 문제, 2026-10-23 6대 (FAILURES[0]); odom 389프레임 · map→odom 0프레임,
    // GUI 0.3.0, 3.63 MB·54.1 ms → 0.16 MB·4.4 ms (FAILURES[1]); 20 Hz, 600 ms, 500 ms (FAILURES[2]).
    "exec-proof": {
        layout: "one",
        title: { ko: "핵심 수치 · 실패와 개선 · 핵심 역량", en: "Key figures, failures, fixes and skills" },
        blocks: [
            {
                kind: "kpis",
                items: [
                    {
                        value: "2,600+",
                        label: { ko: "자동 시험", en: "automated tests" },
                        sub: { ko: "C++ SDK · VRR · PRR · RES · AMR 스택 · 월드 빌더", en: "C++ SDK, VRR, PRR, RES, AMR stack, world builder" },
                    },
                    {
                        value: "20,422",
                        label: { ko: "시뮬레이션 로봇 누적 주행 기록", en: "drive records, simulated robots" },
                        sub: { ko: "로봇 7대 · 2026-08-13~11-23 · 완주 19,214건", en: "7 robots · 2026-08-13 to 11-23 · 19,214 finished" },
                    },
                    // The default deck's third figure is the map stream's (round 2, 12-10: robot-runtime.md:147 - one
                    // 1006×1674 grid, JSON → deflate; 4.4 ms is the runtime's encoding time, not latency). 95.6% is
                    // arithmetic on those figures ((3.63 − 0.16) / 3.63), said as such (계산값) - a frame's size, never
                    // "전송량" (the plan's P1-1, 12-10); the robotics deck keeps the tuning trials.
                    {
                        value: "3.63 → 0.16 MB",
                        label: { ko: "지도 격자 스트림 프레임", en: "map grid stream frame" },
                        sub: { ko: "1006×1674 격자 1장 · 95.6% 축소(계산값) · 인코딩 54.1\u00a0→\u00a04.4\u00a0ms", en: "one 1006×1674 grid · 95.6% smaller (computed) · encoding 54.1 → 4.4 ms" },
                        mode: "default",
                    },
                    {
                        value: "4,750",
                        label: { ko: "자동 파라미터 튜닝 시도", en: "parameter-tuning trials" },
                        sub: { ko: "navigation2 컨트롤러 4종 · 567회 · 2026-09-08~11-10", en: "4 navigation2 controllers · 567 runs · 2026-09-08 to 11-10" },
                        mode: "robotics",
                    },
                    {
                        value: "4.6 cm",
                        label: { ko: "화면 위치 표시 오차 p95 (3D)", en: "on-screen pose error, p95 (3D)" },
                        sub: { ko: "시뮬레이션 로봇 2대 · 한 바퀴 약 47 m · 참값 대비, 2D 6.3 cm", en: "2 simulated robots · one 47 m lap · vs truth; 2D 6.3 cm" },
                    },
                ],
            },
            {
                kind: "lead",
                text: {
                    ko: "설계·구현에서 실패한 것, 그 일이 남긴 교훈, 그 뒤에 바꾼 것",
                    en: "What failed in design and build, what it taught, and what changed after",
                },
            },
            {
                kind: "cards",
                columns: 3,
                items: [
                    {
                        tag: { ko: "설계 · 2026.09.16 · Robot Runtime API", en: "Design · 2026.09.16 · Robot Runtime API" },
                        title: { ko: "공유 Gazebo 월드를 반나절 만에 폐기", en: "A shared Gazebo world, dropped in half a day" },
                        body: {
                            ko: "월드 컨테이너 하나를 함께 쓰자 하루에 문제 다섯 가지 — 참값 브리지의 월드 복제, 유령 몸체, 한 로봇의 플러그인 실패가 다른 로봇 navigation2까지 정지. 같은 날 오후 \"로봇 1대 = 컨테이너 1개 = 월드 1개\"로 전환해 다섯 문제 해소, 2026-10-23 6대 동시 주행. 교훈 — 장애 범위와 수명이 같은 구성 요소를 하나의 실행 단위로 격리",
                            en: "One shared world container brought five problems in a day: each ground-truth bridge copied the world, ghost bodies stayed, one robot's plugin failure took another's navigation2 down. That afternoon: one robot, one container, one world - all five gone; six robots drove at once on 2026-10-23. Lesson: what fails and lives together goes in one box",
                        },
                        tone: "fail",
                    },
                    {
                        tag: { ko: "설계 · 2026.08.18 · RES", en: "Design · 2026.08.18 · RES" },
                        title: { ko: "rosbridge가 대신 하던 일의 발견", en: "What rosbridge had been doing" },
                        body: {
                            ko: "새 stream이 늦게 붙은 화면에 지도·고정 TF를 주지 못해 odom 389프레임 동안 map→odom 0프레임. 런타임이 latched 보관·재전송과 간선별 TF 스로틀을 맡은 뒤 rosbridge 제거(GUI 0.3.0), 격자 deflate 전송으로 3.63 MB·54.1 ms → 0.16 MB·4.4 ms. 교훈 — 경로 교체 전, 기존 경로가 처리하던 기능부터 목록화",
                            en: "The new stream gave a late screen no map and no static transforms: 389 odom frames, zero map→odom. With latched streams kept and resent and transforms throttled per edge in the runtime, rosbridge went (GUI 0.3.0); deflated grids: 3.63 MB, 54.1 ms → 0.16 MB, 4.4 ms. Lesson: first list what the old transport did quietly",
                        },
                        tone: "fail",
                    },
                    {
                        tag: { ko: "구현 · 2026.09.15 · RES 원격 운전", en: "Build · 2026.09.15 · RES teleop" },
                        title: { ko: "원격 운전 탭 두 개의 0 명령 충돌", en: "Two teleop tabs fighting over zero" },
                        body: {
                            ko: "ARM 상태 탭이 20 Hz로 보낸 0 twist가 운전 탭 명령과 섞여 로봇이 울컥·정지. 0이 아닐 때만 발행, 정지 후 600 ms만 0 twist, 이후 명령 중단은 런타임의 500 ms 데드맨으로 처리. 다음 날 P·R·N·D 셀렉터 하나로 대체, P에서는 발행 없음. 교훈 — 명령은 실제 조작 중에만, 멈춤은 짧게 알린 뒤 조용히",
                            en: "An armed, idle tab's zero twist at 20 Hz mixed with the driving tab's commands and the robot lurched and stopped. Now: publish only a nonzero command, a zero twist for 600 ms after a stop, then the runtime's 500 ms deadman; next day one P·R·N·D selector, P sends nothing. Lesson: send only while driving; say stop briefly, then go quiet",
                        },
                        tone: "fail",
                    },
                ],
            },
            { kind: "skills" },
        ],
    },

    // p05. Sources: periods and scope from the frontmatter of src/content/projects/ko/ros-amr-navigation.md
    // (2026-03 ~ 07, C++17), ros-rcs.md (2026-04, MQTT.js), res.md (2026-08 ~ 10, React · NestJS),
    // robot-runtime.md (2026-08 ~, VRR · PRR); the diagram from
    // robot-runtime.md "02 설계 의도" (engineering PC / runtime server PC, one runtime per robot, Gazebo bridge,
    // bridge node · TCP, H/W Abstraction C++ SDK) and its PRR section (ASP.NET Core). The git-ignored group file
    // of the PDF-only build swaps in its own flow and adds a callout before the diagram (src/data/pdf-deck.ts).
    "exec-evolution": {
        layout: "one",
        title: { ko: "제품 흐름과 전체 구조", en: "The products and the whole system" },
        blocks: [
            {
                kind: "lead",
                text: {
                    ko: "자체 내비게이션 스택에서 운영 콘솔, 여러 로봇의 엔지니어링·운영 도구와 로봇 런타임까지 — 로봇 소프트웨어부터 화면까지",
                    en: "From an own navigation stack to an operations console, a multi-robot engineering tool and the robot runtime: from robot software to the screen",
                },
            },
            {
                kind: "flow",
                steps: [
                    { label: { ko: "AMR 내비게이션 스택", en: "AMR navigation stack" }, sub: "2026.03 – 07 · C++17" },
                    { label: { ko: "Robot Control System (RCS)", en: "Robot Control System (RCS)" }, sub: "2026.04 · MQTT.js" },
                    { label: { ko: "Robot Engineering Studio (RES)", en: "Robot Engineering Studio (RES)" }, sub: "2026.08 – 10 · React · NestJS", key: true },
                    { label: { ko: "Robot Runtime API", en: "Robot Runtime API" }, sub: "2026.08 – · VRR · PRR", key: true },
                ],
            },
            // What each product is: the summary and role lines of ros-amr-navigation.md, ros-rcs.md, res.md and
            // robot-runtime.md (frontmatter, lines 3 and 5 of each). The role first, and the Claude Code collaboration
            // (RES, the runtime) left to p03's AI lines (round 2, 12-10); AMR and RCS name ChatGPT Codex on the card,
            // without which they would read as built alone (jmkang 12-10: both built with Codex, not Claude Code).
            {
                kind: "cards",
                columns: 4,
                items: submissionCases([
                    {
                        slug: "ros-amr-navigation",
                        tag: { ko: "단독 설계 · ChatGPT Codex 협업 구현", en: "Designed alone · built with ChatGPT Codex" },
                        title: { ko: "AMR 내비게이션 스택", en: "AMR navigation stack" },
                        body: {
                            ko: "코스트맵·전역/지역 플래너·BT 내비게이터·복구·모션 제어를 C++17로 자체 구성",
                            en: "Costmaps, global and local planning, a BT navigator, recovery and motion control in C++17",
                        },
                    },
                    {
                        slug: "ros-rcs",
                        tag: { ko: "단독 설계 · ChatGPT Codex 협업 구현", en: "Designed alone · built with ChatGPT Codex" },
                        title: { ko: "RCS 운영 콘솔", en: "RCS operations console" },
                        body: {
                            ko: "MQTT 브로커에 WebSocket 직결, 지도·경로·LiDAR·TF 3D 시각화와 주행 명령",
                            en: "Straight to the MQTT broker over WebSocket: map, path, LiDAR and TF in 3D, and drive commands",
                        },
                    },
                    {
                        slug: "res",
                        tag: { ko: "단독 기획·설계 · 구현 주도", en: "Planned and designed alone" },
                        title: { ko: "RES 엔지니어링·운영 도구", en: "RES engineering and operations tool" },
                        body: {
                            ko: "여러 로봇의 관제·시운전·원격 운전, GUI 코드베이스 하나로 웹·데스크톱·Android",
                            en: "Supervising, commissioning and driving many robots; one GUI for web, desktop and Android",
                        },
                    },
                    {
                        slug: "robot-runtime",
                        tag: { ko: "기획·설계 · 구현 주도", en: "Planned and designed" },
                        title: { ko: "Robot Runtime API", en: "Robot Runtime API" },
                        body: {
                            ko: "로봇마다 하나, ROS 2 로봇을 REST·WebSocket·MQTT API로 제공 — 시뮬레이션 VRR, 실물 PRR",
                            en: "One per robot, a ROS 2 robot over REST, WebSocket and MQTT: VRR simulated, PRR real",
                        },
                    },
                ]),
            },
            {
                kind: "mermaid",
                source: {
                    ko: `flowchart LR
    subgraph eng["엔지니어링 PC"]
        res["RES<br/>GUI · 관리 서버"]
    end
    subgraph rt["런타임 서버 PC · 로봇마다 런타임 하나"]
        vrr["VRR · C++17<br/>시뮬레이션 로봇"]
        prr["PRR · ASP.NET Core<br/>실물 로봇"]
        ros["ROS 2 Jazzy<br/>navigation2 · slam_toolbox"]
    end
    subgraph robot["로봇"]
        sim["Gazebo 월드<br/>로봇마다 하나"]
        hw["로봇 제어기 PC<br/>H/W Abstraction C++ SDK"]
    end
    res -->|"REST · WebSocket"| vrr
    res -->|"REST · WebSocket"| prr
    vrr --> ros
    prr --> ros
    ros -->|"Gazebo 브리지"| sim
    ros -->|"브리지 노드 · TCP"| hw`,
                    en: `flowchart LR
    subgraph eng["Engineering PC"]
        res["RES<br/>GUI · management server"]
    end
    subgraph rt["Runtime server PC · one runtime per robot"]
        vrr["VRR · C++17<br/>simulated robots"]
        prr["PRR · ASP.NET Core<br/>real robots"]
        ros["ROS 2 Jazzy<br/>navigation2 · slam_toolbox"]
    end
    subgraph robot["Robot"]
        sim["Gazebo world<br/>one per robot"]
        hw["Robot controller PC<br/>H/W Abstraction C++ SDK"]
    end
    res -->|"REST · WebSocket"| vrr
    res -->|"REST · WebSocket"| prr
    vrr --> ros
    prr --> ros
    ros -->|"Gazebo bridge"| sim
    ros -->|"bridge node · TCP"| hw`,
                },
            },
        ],
    },
};

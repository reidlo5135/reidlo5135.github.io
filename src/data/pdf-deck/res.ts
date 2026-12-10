// Robot Engineering Studio, the five pages after its card (PAGE_MAP in src/data/pdf-deck.ts numbers them per
// build and mode): the three servers and the screen <-> state store <-> API map (res-structure), three screens
// (res-fleet: the launcher and its robot list, res-dashboard: the 2D/3D dashboard, res-teleop: the P·R·N·D
// cockpit with routes, history and statistics), and rendering, camera, degraded states, WebView with an ADR
// (res-rendering).
//
// Every fact comes from src/content/projects/{ko,en}/res*.md or src/profile.ts; the comment above each slide
// names the sections. The card page (card-res) opens on /projects/res/tour.webp, the dashboard with robot #03;
// the dashboard page shows dashboard-dark.webp, another capture of that screen (robot #05), so no picture repeats.
import type { GroupSlides } from "../pdf-deck";

export const slides: GroupSlides = {
    // p17/p12 - res.md "02 설계 의도" (the mermaid, the five bullets: three servers, the management server only
    // manages, REST in TanStack Query and streams in Zustand) and "결정 기록 > 관리 서버와 로봇 제어의 경계";
    // res-server.md "레벨 1 — 화면" DFD (G1-G5: 50 ms batched writes, cmd_vel 20 Hz, route/task on VRR core,
    // fleet/robots + fleet/executions, maps/annotation-sets/bake) and "2. 로봇 런처" (5 s snapshot, 10 s
    // feed); res-client.md "설정 — Form | YAML" (one override map) and "이력" (records read from the runtime).
    "res-structure": {
        layout: "two",
        ratio: "1:1",
        title: { ko: "세 서버 구조와 화면 · 상태 · API 연결", en: "Three servers, and each screen's state and API" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "빌드에 고정되는 주소는 관리 서버 하나, 로봇별 VRR 주소는 로봇 스냅샷으로 전달 · 관리 서버는 로봇에 명령하지 않음",
                    en: "One address fixed at build time, the management server's; each robot's VRR addresses come in the snapshot. The server never commands a robot.",
                },
            },
        ],
        left: [
            {
                kind: "mermaid",
                source: {
                    ko: `flowchart TB
    app("GUI · 웹 · 데스크톱 · Android")
    server("RES 관리 서버")
    resdb[("RES DB")]
    core("VRR core · 로봇마다")
    stream("VRR stream · 로봇마다")
    rundb[("VRR 주행 기록 DB")]
    app -->|"로봇 · 월드"| server
    app -->|"명령 · 이력"| core
    app <-->|"지도 · cmd_vel"| stream
    server -->|"생존 · 신원"| core
    server --> resdb
    server -->|"읽기 전용"| rundb`,
                    en: `flowchart TB
    app("GUI · web · desktop · Android")
    server("RES management server")
    resdb[("RES DB")]
    core("VRR core · per robot")
    stream("VRR stream · per robot")
    rundb[("VRR run DB")]
    app -->|"robots · worlds"| server
    app -->|"commands · history"| core
    app <-->|"map · cmd_vel"| stream
    server -->|"health · identity"| core
    server --> resdb
    server -->|"read only"| rundb`,
                },
            },
        ],
        right: [
            {
                kind: "table",
                title: { ko: "화면 · 상태 저장 · 연결 API", en: "Screen · state · API" },
                header: [
                    { ko: "화면", en: "Screen" },
                    { ko: "상태", en: "State" },
                    { ko: "연결 API", en: "API" },
                ],
                rows: [
                    [
                        { ko: "로봇 런처", en: "Launcher" },
                        { ko: "TanStack Query · 5초 스냅샷", en: "TanStack Query · 5 s snapshot" },
                        { ko: "관리 서버 로봇 스냅샷 · 10초 주행 피드", en: "Server robot snapshot · 10 s run feed" },
                    ],
                    [
                        { ko: "대시보드", en: "Dashboard" },
                        { ko: "Zustand · 50 ms 묶음 쓰기", en: "Zustand · writes batched every 50 ms" },
                        { ko: "VRR stream 구독 · VRR core 주행 명령", en: "VRR stream · VRR core drive commands" },
                    ],
                    [
                        { ko: "원격 운전", en: "Teleop" },
                        { ko: "Zustand · 미션 상태", en: "Zustand · mission state" },
                        { ko: "VRR stream cmd_vel 20 Hz", en: "VRR stream cmd_vel at 20 Hz" },
                    ],
                    [
                        { ko: "경로 · 태스크", en: "Routes · tasks" },
                        { ko: "TanStack Query", en: "TanStack Query" },
                        { ko: "VRR core 경로 · 태스크 API", en: "VRR core route and task API" },
                    ],
                    [
                        { ko: "이력", en: "History" },
                        { ko: "TanStack Query", en: "TanStack Query" },
                        { ko: "VRR core 주행 기록 (읽기만)", en: "VRR core run records (read only)" },
                    ],
                    [
                        { ko: "설정", en: "Config" },
                        { ko: "불러온 파일 + override 맵 하나", en: "Loaded file + one override map" },
                        { ko: "로봇 쪽 설정 API · 변경 묶음 적용", en: "Robot-side config API · one change set" },
                    ],
                    [
                        { ko: "월드 편집기", en: "World editor" },
                        { ko: "브라우저 world-builder 미리보기", en: "world-builder preview in the browser" },
                        { ko: "관리 서버 지도 · 주석 · Bake", en: "Server maps · annotations · bake" },
                    ],
                ],
            },
        ],
        bottom: [
            {
                kind: "adr",
                title: { ko: "결정 기록 · 관리 서버와 로봇 제어의 경계", en: "Decision · the server and robot control" },
                question: {
                    ko: "관리 서버가 주행 명령과 실시간 스트림을 중계해야 하는가",
                    en: "Should the management server relay drive commands and live streams?",
                },
                why: {
                    ko: "프록시는 로봇 고장처럼 보이는 실패 지점과 로봇 식별 오류 지점을 추가, 재시도 방식 차이로 VRR 실행 상태와 어긋남 · 스트림은 VRR이 이미 팬아웃",
                    en: "A proxy adds a failure that looks like a broken robot and one more place to mistake which robot, and its retries drift from the state VRR holds; VRR already fans streams out.",
                },
                tradeoff: {
                    ko: "GUI가 관리 서버 · VRR core · VRR stream 세 곳에 직접 연결, 접근 경계는 로봇 쪽 런타임 담당",
                    en: "The GUI connects to three places directly, and the access boundary sits in the robot-side runtime.",
                },
            },
        ],
    },

    // p18/p13 - res-client.md "화면 정의 > 런처 — /home" (three columns, summary chips as x/N, refresh 5 s /
    // 1 s / 10 s, badge order Conflict → Offline → Connecting → No Stream, one map subscription) and the
    // launcher figcaption (7 robots, 2 driving, 3 disconnected); res-client.md "설계 원칙" 3 and 9 (verdicts
    // in Korean, labels in English); res.md "관리 서버" (5 s health check, OFFLINE after 2 misses).
    "res-fleet": {
        layout: "showcase",
        title: { ko: "로봇 런처 · 로봇 목록", en: "The robot launcher and robot list" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "등록 로봇 전체의 상태 · 위치 · 활동을 모은 화면, 런처에서는 로봇 제어 명령 발행 없음",
                    en: "Every registered robot's state, place and activity on one screen; the launcher sends a robot nothing.",
                },
            },
        ],
        showcase: {
            kind: "showcase",
            src: "/projects/res/launcher-dark.webp",
            alt: { ko: "RES 로봇 런처 — 로봇 7대 중 2대 주행, 3대 연결 끊김", en: "RES robot launcher — 7 robots, 2 driving, 3 disconnected" },
            callouts: [
                {
                    title: { ko: "요약 칩은 전체 대비 x/N", en: "Summary chips as x/N" },
                    body: {
                        ko: "Driving · Attention · Offline을 분수로 표기해 합산 오독 방지, Attention 1 이상이면 강조",
                        en: "Driving, Attention and Offline as fractions of the whole, so nobody adds them up; Attention lights up from 1.",
                    },
                    at: { x: 50.5, y: 2.6 },
                },
                {
                    title: { ko: "배지 판정 우선순위", en: "Badge precedence" },
                    body: {
                        ko: "Conflict → Offline → Connecting → No Stream → 주행 상태 순, 스트림만 끊긴 로봇을 다운으로 오판하지 않음",
                        en: "Conflict, then Offline, Connecting, No Stream, then the drive state: a robot that only lost its stream is not shown as down.",
                    },
                    at: { x: 12.6, y: 37 },
                },
                {
                    title: { ko: "주의 목록 · 한국어 판정 문장", en: "Attention list in plain sentences" },
                    body: {
                        ko: "연결 끊긴 로봇 3대를 판정 문장으로 표시, 관리 서버가 5초마다 생존 확인 · 2회 연속 무응답 시 OFFLINE",
                        en: "The three disconnected robots as plain verdicts; the server checks health every 5 s and calls a robot OFFLINE after 2 misses in a row.",
                    },
                    at: { x: 86, y: 33.8 },
                },
            ],
        },
    },

    // p19/p14 - res-client.md "화면 정의 > 대시보드" (2D/3D panels, the camera monitor, six telemetry charts,
    // preflight ok·fail·unknown with the E-stop N/A exception, the state diagram: Pause·Resume wait for the
    // stream, Cancel is one click and rolls back on failure) and "설계 원칙" 2 and 8 (RViz navigation2
    // colours); "카메라 영상" (640×400, 15 fps); "2D 지도 렌더링" (charts written every 250 ms). The pose-accuracy
    // callout (the 2026 evaluation's number as verified 12-10, VERDICTS 4): robots 03 and 04 on one lap of the same
    // route, 100 s and about 47 m each, the pose the screen's placement rule gives against the simulator's truth;
    // 4.6 / 6.3 cm the larger p95, 4.9 / 8.4 cm the maxima, no jump over 0.5 m - two robots, never six. It takes
    // the preflight callout's place: the preflight rule is p03's principle card, and the flow under the screen
    // keeps BLOCKED.
    "res-dashboard": {
        layout: "showcase",
        title: { ko: "2D 지도 · 3D 월드 대시보드", en: "The 2D map and 3D world dashboard" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "로봇 한 대의 시운전 콘솔, 주행 상태는 버튼 클릭이 아닌 로봇 스트림으로 확정",
                    en: "A console to commission one robot; the drive state is settled by the robot's stream, not by a click.",
                },
            },
        ],
        showcase: {
            kind: "showcase",
            // The dark capture of the same screen (the slides around it are dark captures too).
            src: "/projects/res/dashboard-dark.webp",
            alt: { ko: "RES 로봇 대시보드 — 경로 주행 중", en: "RES robot dashboard — driving a route" },
            callouts: [
                {
                    title: { ko: "2D SLAM 지도 + 3D 월드", en: "2D SLAM map + 3D world" },
                    body: {
                        ko: "2D는 RViz navigation2 기본 설정과 같은 색 규칙, 3D는 URDF 로봇 모델 · 뒤따르기 카메라 · 카메라 영상(640×400, 15 fps)",
                        en: "The 2D map in RViz's navigation2 colours; the 3D world with the URDF model, a chase camera and the camera feed (640×400, 15 fps).",
                    },
                    at: { x: 47, y: 13 },
                },
                {
                    title: { ko: "화면 위치 표시 오차 p95 3D 4.6 cm · 2D 6.3 cm", en: "On-screen pose error, p95: 4.6 cm in 3D, 6.3 cm in 2D" },
                    body: {
                        ko: "시뮬레이션 로봇 2대가 같은 경로를 한 바퀴(100초, 약 47 m) 도는 동안 시뮬레이터 참값 대비, 최대 4.9 · 8.4 cm, 0.5 m 넘는 위치 튐 0회",
                        en: "Two simulated robots on one lap of the same route (100 s, about 47 m), against the simulator's truth: at most 4.9 and 8.4 cm, no jump over 0.5 m.",
                    },
                    tone: "result",
                    at: { x: 58.5, y: 40 },
                },
                {
                    title: { ko: "텔레메트리 차트 6개", en: "Six telemetry charts" },
                    body: {
                        ko: "선속도 · 각속도 · 경로 이탈 · 위치 추정 오차 · CPU · RAM, 차트용 값은 250 ms마다 갱신",
                        en: "Linear and angular speed, cross-track error, localization error, CPU and RAM, written every 250 ms.",
                    },
                    at: { x: 60, y: 72 },
                },
            ],
        },
        bottom: [
            {
                kind: "flow",
                steps: [
                    { label: { ko: "IDLE", en: "IDLE" }, sub: { ko: "점검 미통과 시 BLOCKED", en: "BLOCKED if a check fails" } },
                    { label: { ko: "RUNNING", en: "RUNNING" }, sub: { ko: "스트림 active", en: "stream active" }, key: true },
                    { label: { ko: "PAUSED", en: "PAUSED" }, sub: { ko: "스트림 paused로 확정", en: "settled by the stream: paused" } },
                    { label: { ko: "CANCELLING", en: "CANCELLING" }, sub: { ko: "한 번 클릭 · 실패 시 복귀", en: "one click · rolls back on failure" } },
                    { label: { ko: "IDLE", en: "IDLE" }, sub: { ko: "스트림 종료로 확정", en: "settled by the stream's end" } },
                ],
            },
        ],
    },

    // p20/p15 - res-client.md "화면 정의 > 원격 운전" (±135° wheel, pedal play, 0.5 m/s creep, 60% of the angular
    // limit, the publish status line) and "상호작용 설계 > 원격 운전 — 기어 상태에 따른 명령 잠금" (D refused while
    // rolling back, R while rolling forward, 1.8 s bounce, mission lock, 600 ms of zero twist, 500 ms
    // deadman); src/profile.ts lesson "원격 운전 탭 두 개가 0 명령으로 서로 부딪힌 일" (2026-09-15); res-client.md
    // "경로 & 태스크" (too-many-nodes warning, 50-step undo, straight / P / O course presets), "이력" (973 runs,
    // 0.22 m, recoveries on the map, 5000-row cap) and "통계" (three modes, no refetch on switching);
    // src/profile.ts RES shots ("ROUTE#144 67노드", "1,519회 주행 지표 카드").
    "res-teleop": {
        layout: "showcase",
        title: { ko: "원격 운전 콕핏 · 경로 · 이력 · 통계", en: "Teleop cockpit, routes, history and statistics" },
        showcase: {
            kind: "showcase",
            src: "/projects/res/teleop.webp",
            alt: { ko: "RES 원격 운전 콕핏 — P에 주차된 상태", en: "RES teleop cockpit — parked in P" },
            callouts: [
                {
                    title: { ko: "기어 상태로 명령 송신 제어", en: "Gear state controls command publishing" },
                    body: {
                        ko: "P에서 /cmd_vel 발행 없음, 후진 중 D · 전진 중 R 요청 시 기어를 유지하며 거절 사유를 1.8초 표시, 미션 중에는 P로 잠금",
                        en: "Nothing is sent in P; D while rolling back and R while rolling forward are refused, the selector bounces and says why for 1.8 s; a mission locks it in P.",
                    },
                    at: { x: 74, y: 70 },
                },
                {
                    title: { ko: "정지 후 600 ms만 0 twist", en: "Zero twist for 600 ms, then quiet" },
                    body: {
                        ko: "2026-09-15 켜 두기만 한 탭의 20 Hz 0 명령과 운전 중 탭의 충돌 뒤 수정, 이후 정지는 로봇 쪽 500 ms deadman 담당",
                        en: "Fixed after an idle tab's 20 Hz zeros fought the driving tab (2026-09-15); after that the robot-side 500 ms deadman holds the stop.",
                    },
                    tone: "result",
                    at: { x: 9, y: 92 },
                },
                {
                    title: { ko: "운전대 ±135° · 페달 유격 · 크리프", en: "±135° wheel, pedal play, creep" },
                    body: {
                        ko: "운전대 끝까지 돌려도 각속도 한계의 60%, D · R에서 페달을 놓으면 0.5 m/s 크리프, 두 페달 동시 입력 시 브레이크 우선",
                        en: "Full lock uses 60% of the angular limit; off the pedals D and R creep at 0.5 m/s; with both pedals down the brake wins.",
                    },
                    at: { x: 48, y: 80 },
                },
            ],
        },
        bottom: [
            {
                kind: "cards",
                columns: 3,
                items: [
                    {
                        tag: { ko: "경로 · 태스크", en: "Routes · tasks" },
                        title: { ko: "ROUTE#144 · 67노드", en: "ROUTE#144 · 67 nodes" },
                        body: {
                            ko: "노드가 너무 촘촘하면 지도 위 경고, 50단계 되돌리기, 직선 · P자 · O자 시험 코스 프리셋",
                            en: "Nodes packed too densely warned on the map, 50-step undo, straight, P and O test-course presets",
                        },
                    },
                    {
                        tag: { ko: "이력", en: "History" },
                        title: { ko: "Replay · 이탈 구간 · 복구 위치", en: "Replay · drift spans · recoveries" },
                        body: {
                            ko: "973건 중 한 건 상세, 위치 추정 오차 0.22 m 초과 구간 표시, 복구는 지도 위 자리로 표시",
                            en: "One of 973 runs opened, spans over 0.22 m of localization error marked, recoveries shown where they happened",
                        },
                    },
                    {
                        tag: { ko: "통계", en: "Statistics" },
                        title: { ko: "1,519회 주행 지표 카드", en: "Metric cards over 1,519 runs" },
                        body: {
                            ko: "Report · Charts · Comparison 세 모드, 모드 전환 시 재요청 없이 표현만 변경",
                            en: "Report, Charts and Comparison; switching modes changes the view, not the query",
                        },
                    },
                ],
            },
        ],
    },

    // p21/p16 - res-client.md "2D 지도 렌더링" (about 240 updates/s and the 5 s screen switch, 50 ms / 250 ms
    // writes; the 1006×1674 costmap: 8 ms and 6.4 MiB, now a copy and a quarter of the upload; deflate),
    // "3D 렌더링 성능" (joint_states: 2,330 clones/s, 9-17 ms blocked, now 0 and a 3.6 ms median; the leak:
    // 1,408 DOM nodes and 82 listeners, now 0 and 17; AMCL 1.2 Hz vs 28 Hz odometry, 23x), "카메라 영상"
    // (10 Hz cap let 7.5 frames/s through, 33 ms now; JPEG passed through; subscribed only while watched;
    // 64 frames / 8 MiB queue; "신호 없음" after 2 s), "끊김과 모르는 상태" (2 s reconnect, 6 s stale),
    // "하나의 React 코드베이스, 세 가지 실행 환경"; src/profile.ts lesson "rosbridge를 걷어내려다..." (3.63 MB · 54.1 ms
    // → 0.16 MB · 4.4 ms); res.md "결정 기록 > GUI와 ROS 사이의 전송 경로" (rosbridge removed 2026-08-18).
    "res-rendering": {
        layout: "two",
        ratio: "1:1",
        title: { ko: "2D/3D 렌더링 · 카메라 · 끊김 처리 · WebView", en: "2D/3D rendering, camera, degraded states, WebView" },
        left: [
            {
                kind: "table",
                // The title rides in the first header cell, so the GUI-tests callout fits under the table.
                header: [
                    { ko: "측정으로 확인한 개선", en: "Measured fix" },
                    { ko: "전", en: "Before" },
                    { ko: "후", en: "After" },
                ],
                rows: [
                    [
                        { ko: "코스트맵 다시 칠하기 (168만 칸)", en: "Costmap repaint (1.68M cells)" },
                        { ko: "메인 스레드 8 ms · 업로드 6.4 MiB", en: "8 ms on main · 6.4 MiB upload" },
                        { ko: "칸 복사만 · 업로드 1/4 (셰이더 색칠)", en: "Copy only · ¼ upload" },
                    ],
                    [
                        { ko: "격자 한 장 전송", en: "One grid on the wire" },
                        { ko: "3.63 MB · 인코딩 54.1 ms", en: "3.63 MB · 54.1 ms to encode" },
                        { ko: "0.16 MB · 4.4 ms (deflate)", en: "0.16 MB · 4.4 ms (deflate)" },
                    ],
                    [
                        { ko: "스트림 store 쓰기", en: "Stream writes to the store" },
                        { ko: "초당 약 240번 · 지도 화면 전환 5초", en: "~240/s · 5 s screen switch" },
                        { ko: "50 ms 묶음 · 차트 250 ms", en: "Every 50 ms · charts 250 ms" },
                    ],
                    [
                        { ko: "joint_states 반영", en: "Applying joint_states" },
                        { ko: "초당 복제 2,330번 · 9~17 ms 막힘", en: "2,330 clones/s · 9-17 ms stall" },
                        { ko: "복제 0 · 중앙값 3.6 ms", en: "0 clones · 3.6 ms median" },
                    ],
                    [
                        { ko: "대시보드 재방문 누수", en: "Leak per dashboard visit" },
                        { ko: "DOM 노드 1,408 · 리스너 82", en: "1,408 DOM nodes · 82 listeners" },
                        { ko: "노드 0 · 리스너 17", en: "0 nodes · 17 listeners" },
                    ],
                    [
                        { ko: "추정 위치 갱신", en: "Estimated pose updates" },
                        { ko: "AMCL 1.2 Hz", en: "AMCL at 1.2 Hz" },
                        { ko: "odometry 28 Hz · 23배", en: "Odometry at 28 Hz · 23x" },
                    ],
                    [
                        { ko: "카메라 프레임 도착", en: "Camera frames arriving" },
                        { ko: "10 Hz 제한 · 초당 7.5장", en: "10 Hz cap · 7.5 frames/s" },
                        { ko: "최소 간격 33 ms · 15 fps 전부", en: "33 ms minimum gap · all 15 fps" },
                    ],
                ],
            },
            // src/testing.ts (RES GUI; the audited inventory of 12-10: 163 files, 27,353 lines, it/test 1,611 + it.each
            // 6; fake WebSocket and fake timers; strict tsc over the tests too).
            {
                kind: "callout",
                tone: "note",
                title: { ko: "GUI 자동 시험 1,600여 건 · Vitest + Testing Library", en: "Some 1,600 GUI tests · Vitest and Testing Library" },
                body: {
                    ko: "163파일 · 27,353줄, 스트림 끊김 · 재연결은 가짜 WebSocket · 가짜 타이머로 시험",
                    en: "163 files, 27,353 lines; stream drops and reconnects tested on a fake WebSocket and timers",
                },
            },
        ],
        right: [
            {
                kind: "bullets",
                title: { ko: "카메라 영상 · 끊김과 모르는 상태", en: "Camera feed and degraded states" },
                items: [
                    {
                        ko: "JPEG 재인코딩 없이 그대로 전달, 보는 사람이 있을 때만 카메라 구독",
                        en: "JPEGs passed through untouched; the camera is subscribed only while someone watches",
                    },
                    {
                        ko: "송신 큐 64프레임 · 8 MiB 초과 시 오래된 프레임부터 폐기 · gap 알림, 2초 무신호 시 \"신호 없음\"",
                        en: "Past 64 frames or 8 MiB the oldest frames go and a gap is reported; 2 s without a frame shows \"no signal\"",
                    },
                    {
                        ko: "2초 간격 무제한 재연결, 6초 지난 프로세스 표시는 끊김으로 전환, unknown은 fail과 구분해 표시",
                        en: "Reconnects every 2 s without limit, a process report older than 6 s turns to lost, unknown drawn apart from fail",
                    },
                ],
            },
            {
                kind: "bullets",
                title: { ko: "하나의 React 코드베이스, 세 가지 실행 환경", en: "One React codebase, three verified environments" },
                items: [
                    {
                        ko: "src/ 플랫폼 분기 0줄, 웹 · Electron · Android 공용",
                        en: "Zero platform branches in src/, shared by web, Electron and Android",
                    },
                    {
                        ko: "Electron app:// origin의 CORS 헤더 보완, LAN http · ws mixed content 허용, 모바일 3D 텍스처용 앱 origin 3개 허용",
                        en: "CORS headers added for Electron's app:// origin, LAN http and ws allowed past mixed content, three app origins allowed for mobile 3D textures",
                    },
                ],
            },
            // res-client.md "3D 렌더링 성능" (one clock: 2.2 ms render, 50.0 ms pose gap, 0.2 ms occlusion; the
            // order was the problem, not the cost; robot -> camera -> occlusion fade -> draw in one useFrame).
            {
                kind: "callout",
                tone: "result",
                title: { ko: "3D는 비용이 아닌 순서 문제", en: "In 3D the order was the problem, not the cost" },
                body: {
                    ko: "창고 렌더 2.2 ms · 가림 판정 0.2 ms로 충분, 제각각이던 rAF를 useFrame 하나의 로봇 → 카메라 → 가림 페이드 → 그리기 순서로 통합",
                    en: "Render 2.2 ms, occlusion 0.2 ms; separate rAF loops → one useFrame: robot, camera, fade, draw",
                },
            },
        ],
        bottom: [
            {
                kind: "adr",
                title: { ko: "결정 기록 · GUI와 ROS 사이의 전송 경로", en: "Decision · the path between the GUI and ROS" },
                question: {
                    ko: "GUI가 ROS 토픽에 직접 연결해야 하는가 (rosbridge는 2026-08-18 제거)",
                    en: "Should the GUI talk to ROS topics directly? (rosbridge removed on 2026-08-18)",
                },
                why: {
                    ko: "QoS · 토픽 이름 · 메시지 타입은 VRR 소유, 브라우저는 서버가 정의한 스트림 이름과 2D payload만 수신 · 스로틀은 팬아웃 전 한 번",
                    en: "VRR owns QoS, topic names and message types; the browser gets only named streams with 2D payloads, throttled once before fan-out.",
                },
                tradeoff: {
                    ko: "새 데이터는 VRR stream에 스트림부터 추가, 밀린 클라이언트는 오래된 프레임을 버리고 gap으로 누적 표시",
                    en: "New data needs a new VRR stream first; a slow client drops old frames and counts them as gaps.",
                },
            },
        ],
    },
};

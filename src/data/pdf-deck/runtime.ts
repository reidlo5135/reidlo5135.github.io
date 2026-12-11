// Robot Runtime API, its card and three pages: VRR's core and stream with the per-robot isolation, the fix of the
// shared-world failure and what VRR ran - drive records, tuning, VO and EKF (runtime-vrr), PRR on .NET 9 with
// MSSQL (runtime-prr), the k3s layout with its decision (runtime-k3s).
//
// Every fact is from src/content/projects/ko/robot-runtime.md (cited per slide as md:<lines>) or src/profile.ts
// (RUNTIME_PROJECT, and the robot-runtime entry of FAILURES). There is no en page: the English is a plain
// rendering of the same Korean lines.
import type { GroupSlides } from "../pdf-deck";

export const slides: GroupSlides = {
    // p13 - VRR.
    // lead: md:144 (C++17 ament package, one static library, two processes, Boost.Beast router).
    // core / stream cards: md:136-137 (module table), md:146 (93 endpoints, 15 controllers), md:147 (23 streams,
    //   deflate 3.63 MB · 54.1 ms -> 0.16 MB · 4.4 ms, 64 frames / 8 MiB queue, `gap`), md:110-111 (/cmd_vel_nav,
    //   500 ms deadman).
    // split bullets: md:117-120 (decision record "core와 stream을 두 프로세스로").
    // wrong_robot bullet: md:103.
    // isolation table: md:156 (1 robot = 1 container = 1 world), md:166-173 (what must not overlap); bullets
    //   under it: md:160 (one image, robot chosen by env at start), md:162 (container = unit of failure, restart).
    // result callout: profile.ts FAILURES robot-runtime (whatFailed, improvement; the failure itself is told on
    //   p04), md:158, md:185 (2026-10-23: per-container median 2.6 cores, 1.25 GB; RTF median 1.009).
    // figures (the 2026 evaluation's numbers as verified 12-10, VERDICTS): 20,422 = every drive request in the run
    //   table, 2026-08-13 ~ 11-23, seven robot ids, 19,214 finished (1); 567 tuning runs and 4,750 trials,
    //   2026-09-08 ~ 11-10, on MPPI, RPP, Graceful and DWB (2); 12 recordings replayed as 72 VO, VIO and EKF
    //   estimates, the 0.1-1.0 % and < 0.2 degree figures VO alone (5-b); the share of runs over 0.3 m of position
    //   error, 44 % -> 7 % VO speed → EKF · cohort details unverified (5-c).
    "runtime-vrr": {
        layout: "two",
        title: { ko: "VRR — core · stream 두 프로세스 · 로봇별 격리 · 운용 실적", en: "VRR — core and stream apart, every robot isolated, and what it ran" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "C++17 ament 패키지 하나에서 공통 정적 라이브러리 하나와 프로세스 둘(core, stream) · HTTP는 Boost.Beast 위 자체 라우터",
                    en: "One C++17 ament package: a shared static library and two processes (core, stream); HTTP on a router of its own over Boost.Beast",
                },
            },
        ],
        left: [
            {
                kind: "cards",
                columns: 2,
                items: [
                    {
                        tag: { ko: "로봇 제어·주행 기록 담당", en: "Robot control and run records" },
                        title: { ko: "core", en: "core" },
                        body: {
                            ko: "REST 엔드포인트 93개(컨트롤러 15개) · 주행 기록 DB · navigation2 지휘 · 원격 조종 최종 검사와 500 ms 데드맨",
                            en: "93 REST endpoints (15 controllers), the run-log database, navigation2 command, the last teleop check and a 500 ms deadman",
                        },
                    },
                    {
                        tag: { ko: "클라이언트 스트리밍 담당", en: "Client streaming" },
                        title: { ko: "stream", en: "stream" },
                        body: {
                            ko: "WebSocket · MQTT 공통 스트림 23종 · rosbag2 캡처 · DB 연결 없음, navigation2 명령 기능 끈 채 기동",
                            en: "23 streams shared by WebSocket and MQTT, rosbag2 capture; starts with no database and navigation2 commands off",
                        },
                    },
                ],
            },
            {
                kind: "bullets",
                items: [
                    {
                        ko: "로봇 제어·기록과 스트리밍 책임 분리 · stream 부하로부터 주행 명령 처리 격리",
                        en: "Separate control / recording from streaming to isolate command processing from stream load",
                    },
                    {
                        ko: "지도 격자 deflate 전송 · 1006×1674 격자 3.63 MB · 54.1 ms에서 0.16 MB · 4.4 ms로 감소",
                        en: "Grids sent deflated: one 1006×1674 grid from 3.63 MB and 54.1 ms to 0.16 MB and 4.4 ms",
                    },
                    {
                        ko: "송신 큐 64프레임 또는 8 MiB 초과 시 오래된 프레임부터 버리고 버린 수를 gap으로 통지",
                        en: "Over 64 frames or 8 MiB queued: the oldest frames dropped, their count sent as a gap",
                    },
                    {
                        ko: "다른 로봇 ID가 지정된 요청은 wrong_robot으로 거절 · WebSocket 업그레이드보다 먼저 검사",
                        en: "A request for another robot refused as wrong_robot, before the WebSocket upgrade",
                    },
                    {
                        ko: "감수한 대가 · 두 프로세스 사이는 ROS 2 중계 토픽과 녹화 서비스로 통신, 인스턴스 id도 따로 생성",
                        en: "The cost: relayed ROS 2 topics and a recording service between them, an instance id each",
                    },
                    // md:154 / md:243 (who did what on the container side).
                    {
                        ko: "이미지 내용·빌드는 직접, 컨테이너 compose·네트워크(macvlan)·배포는 DevOps 담당",
                        en: "The image's contents and build mine; compose, the network (macvlan) and deployment DevOps's",
                    },
                ],
            },
        ],
        right: [
            {
                kind: "table",
                title: { ko: "로봇 1대 = 컨테이너 1개 = Gazebo 월드 1개 · 겹치지 않게 하는 장치", en: "One robot, one container, one Gazebo world: what keeps robots apart" },
                header: [
                    { ko: "겹치면 안 되는 것", en: "Must not overlap" },
                    { ko: "장치", en: "Kept apart by" },
                ],
                rows: [
                    [{ ko: "ROS 2 통신", en: "ROS 2 traffic" }, { ko: "로봇마다 다른 ROS_DOMAIN_ID", en: "A ROS_DOMAIN_ID per robot" }],
                    [{ ko: "Gazebo 통신", en: "Gazebo traffic" }, { ko: "로봇 id로 만든 고유 GZ_PARTITION", en: "A GZ_PARTITION made from the robot id" }],
                    [{ ko: "컨테이너 이름 · API 경로", en: "Container name, API path" }, { ko: "로봇 id", en: "The robot id" }],
                    [{ ko: "메시지 브로커 클라이언트", en: "Message broker client" }, { ko: "로봇별 client id", en: "A client id per robot" }],
                    [{ ko: "주행 녹화 파일(rosbag2)", en: "Run recordings (rosbag2)" }, { ko: "로봇별 이름이 붙은 볼륨", en: "A named volume per robot" }],
                    [{ ko: "네트워크 주소", en: "Network address" }, { ko: "macvlan · 로봇마다 고정 LAN 주소", en: "macvlan, a fixed LAN address per robot" }],
                ],
            },
            {
                kind: "bullets",
                items: [
                    {
                        ko: "이미지 하나 · 어느 로봇으로 뜰지는 실행 시 환경 변수로 결정",
                        en: "One image; which robot it becomes is set by environment variables at start",
                    },
                    {
                        ko: "컨테이너 하나가 로봇 전체의 고장 단위 · 종료 시 Docker가 로봇 전체 재기동",
                        en: "A container is the whole robot's unit of failure: when it ends, Docker restarts the whole robot",
                    },
                ],
            },
        ],
        bottom: [
            {
                kind: "callout",
                tone: "result",
                title: { ko: "공유 월드의 문제 다섯 가지 → 같은 날 오후 로봇마다 자기 월드", en: "Five problems of a shared world → one world per robot, the same afternoon" },
                body: {
                    ko: "Compose·스크립트 배치에서 2026-10-23 서버 한 대로 6대 동시 주행(컨테이너 중앙값 2.6코어 · 1.25 GB, 실시간 배율(RTF) 중앙값 1.009)",
                    en: "The start-up wait code removed; on 2026-10-23 six robots drove at once on one server (per container median 2.6 cores, 1.25 GB; median real-time factor (RTF) 1.009)",
                },
            },
            {
                kind: "kpis",
                items: [
                    {
                        value: "20,422",
                        label: { ko: "누적 주행 기록", en: "drive records" },
                        sub: { ko: "시뮬레이션 로봇 7대 · 2026-08-13~11-23 · 완주 19,214건", en: "7 simulated robots · 2026-08-13 to 11-23 · 19,214 finished" },
                    },
                    {
                        value: "4,750",
                        // pats_start_run.py: a run creates an optimization_run; each run has a trial budget.
                        // One run evaluates several parameter candidates; the two counts are different units.
                        label: { ko: "튜닝 시도(trial) · 최적화 실행 567회 내 후보 평가", en: "navigation2 tuning trials in 567 runs" },
                        sub: { ko: "MPPI · RPP · Graceful · DWB · 2026-09-08~11-10", en: "MPPI, RPP, Graceful, DWB · 2026-09-08 to 11-10" },
                    },
                    {
                        value: "72",
                        label: { ko: "VO · VIO · EKF 재생 추정 · 녹화 12건", en: "VO, VIO, EKF replays of 12 recordings" },
                        sub: { ko: "VO 단독 기준 직진 오차 0.1~1.0% · 1회전 0.2° 미만", en: "VO alone: 0.1-1.0 % on 5 m, < 0.2° a turn" },
                    },
                    {
                        value: "44% → 7%",
                        label: { ko: "위치 오차 0.3 m 초과 주행 비율", en: "runs over 0.3 m of position error" },
                        sub: { ko: "VO 진행 속도만 EKF 입력 · 집단별 분모·동일 조건 미확인", en: "VO speed → EKF · cohort details unverified" },
                    },
                ],
            },
        ],
    },

    // p14 - PRR.
    // lead: profile.ts RUNTIME_PROJECT.points[2]; md:230 (C# · .NET 9 · ASP.NET Core).
    // flow: md:226 (controller PC holds only the H/W layer; SDK over TCP to the bridge node; navigation2 through the
    //   in-process rclcpp C++ ROS 2 SDK), md:140.
    // command table: md:228 (drive enable / disable / fault reset; 200, 409 robot_refused, 504 robot_timeout, 503).
    // adr: md:122-125 (decision record "실물 안전 판단은 C++ SDK에").
    // recording flow + bullets: md:232 (one record channel, BatchWriter 500 ms / 500 rows, TVP, transaction,
    //   three stored procedures; the database down leaves control and streams running), md:129 (50 Hz telemetry,
    //   Microsoft.Data.SqlClient and Dapper, T-SQL, Docker Compose).
    // result callout (right column): md:230 (contract types, 103 tests, 93 of them contract JSON shape), md:246.
    "runtime-prr": {
        layout: "two",
        title: { ko: "PRR — .NET 9 실물 로봇 런타임", en: "PRR — the real-robot runtime on .NET 9" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "C# · ASP.NET Core · .NET 9 · MSSQL 실물 로봇 런타임 · 로봇 제어기 PC에는 H/W 층만 배치",
                    en: "The real-robot runtime in C#, ASP.NET Core, .NET 9 and MSSQL; the robot controller PC holds only the hardware layer",
                },
            },
            {
                kind: "flow",
                steps: [
                    { label: { ko: "PRR 서버", en: "PRR server" }, sub: "ASP.NET Core · .NET 9", key: true },
                    { label: { ko: "C++ ROS 2 SDK", en: "C++ ROS 2 SDK" }, sub: { ko: "rclcpp · 프로세스 안 호출", en: "rclcpp, in process" } },
                    { label: { ko: "navigation2 · 브리지 노드", en: "navigation2, bridge node" }, sub: { ko: "런타임 서버 PC", en: "Runtime server PC" } },
                    { label: { ko: "H/W Abstraction C++ SDK", en: "H/W Abstraction C++ SDK" }, sub: { ko: "로봇 제어기 PC · TCP", en: "Robot controller PC, TCP" }, key: true },
                    { label: { ko: "실물 장치", en: "Hardware" }, sub: { ko: "CAN 드라이브 · BMS · 원격 I/O", en: "CAN drives, BMS, remote I/O" } },
                ],
            },
        ],
        left: [
            {
                kind: "table",
                title: { ko: "실물 전용 명령 · 구동 활성화 · 비활성화 · 고장 해제", en: "Real-robot commands: drive enable, disable, fault reset" },
                header: [
                    { ko: "장치 쪽 결과", en: "On the device" },
                    { ko: "HTTP 응답", en: "HTTP response" },
                ],
                rows: [
                    [{ ko: "수락", en: "Accepted" }, { ko: "200", en: "200" }],
                    [{ ko: "거절", en: "Refused" }, { ko: "409 robot_refused", en: "409 robot_refused" }],
                    [{ ko: "응답 시간 초과", en: "No answer in time" }, { ko: "504 robot_timeout", en: "504 robot_timeout" }],
                    [{ ko: "장치 연결 없음", en: "No link to the device" }, { ko: "503 · 아무것도 보내지 않음", en: "503, nothing sent" }],
                ],
            },
            {
                kind: "adr",
                title: { ko: "결정 · 실물 안전 판단은 C++ SDK에", en: "Decision: real-robot safety lives in the C++ SDK" },
                question: { ko: "속도 상한 · 명령 임대 · 링크 판정의 위치", en: "Where speed limits, command leases and link checks belong" },
                why: {
                    ko: "장치에 가장 가까운 C++ SDK가 안전 값의 정본 · 그 위 층에서 안전 계층 재작성 불필요",
                    en: "The C++ SDK, nearest the device, owns the safety values; nothing above it rebuilds a safety layer",
                },
                tradeoff: {
                    ko: "SDK와 상위 층 사이의 경계 하나 · 양쪽 빌드 동시 정합",
                    en: "One more boundary between the SDK and the layer above, and both builds kept in step",
                },
            },
        ],
        right: [
            {
                kind: "bullets",
                title: { ko: "MSSQL 기록 · 묶음마다 왕복 한 번", en: "Recording into MSSQL: one round trip a batch" },
                items: [
                    {
                        ko: "텔레메트리(50 Hz ODOM 등) · 명령 이벤트 · 장치 거절(NACK) · 주행 시작 · 끝을 채널 하나로",
                        en: "Telemetry (50 Hz ODOM and more), command events, device refusals (NACK), run start and end: one channel",
                    },
                    {
                        ko: "묶음마다 텔레메트리는 테이블 값 매개변수(TVP)로 저장 프로시저 한 번, 이벤트 · NACK는 트랜잭션 한 번",
                        en: "Each batch: telemetry as a table-valued parameter (TVP) in one stored procedure call, events and NACKs in one transaction",
                    },
                    {
                        ko: "T-SQL 저장 프로시저 세 가지 · 일괄 적재, 주행 종료 KPI 집계, 이력 롤업 · 정리",
                        en: "Three T-SQL stored procedures: bulk load, end-of-run KPIs, history roll-up and cleanup",
                    },
                    {
                        ko: "DB 지연·장애가 로봇 제어 및 스트림 경로를 막지 않도록 분리",
                        en: "The database only takes records: missing, slow or down, control and streams carry on",
                    },
                    {
                        ko: "Microsoft.Data.SqlClient · Dapper 사용 · 공식 Linux 컨테이너를 Docker Compose로 기동",
                        en: "Microsoft.Data.SqlClient and Dapper keep it in the .NET ecosystem; the official Linux container runs under Docker Compose",
                    },
                ],
            },
            {
                kind: "flow",
                steps: [
                    { label: { ko: "기록 채널 하나", en: "One record channel" }, sub: { ko: "텔레메트리 · 이벤트 · NACK", en: "Telemetry, events, NACKs" } },
                    { label: { ko: "BatchWriter", en: "BatchWriter" }, sub: { ko: "500 ms 또는 500행", en: "500 ms or 500 rows" }, key: true },
                    { label: { ko: "MSSQL", en: "MSSQL" }, sub: { ko: "TVP · 저장 프로시저", en: "TVP, stored procedures" } },
                ],
            },
            {
                kind: "callout",
                tone: "result",
                title: { ko: "계약 기반 API 검증 (시험 103건)", en: "Contract-based API checks (103 tests)" },
                body: {
                    ko: "설계 문서와 API 명세 선행 · 응답 구조·오류 응답·스트림 이름을 공통 타입으로 정의, 103건 중 93건이 JSON 계약 검증",
                    en: "Design documents and the API spec first; response shapes, the error catalogue and stream names fixed as contract types; 93 of the 103 tests check the contract JSON",
                },
            },
        ],
    },

    // p15 - k3s.
    // lead + diagram: md:193, md:196-197 (one pod per robot, the same image; the figure k3s-pods.webp and its caption:
    //   one runtime server, one GPU with time-slicing, pods sim-tb3-01..06 each with the Runtime API, ROS 2,
    //   navigation2 and Gazebo; RES outside the cluster over REST · WebSocket at fixed per-robot addresses; drive
    //   records and messages to the shared DB and broker). Redrawn as a light mermaid card like every other
    //   detail page's diagram (round 2, 12-10; the site keeps the picture).
    // adr: md:200-202 (why k3s: declarative per-robot values, restarts, GPU, addresses; not the robot count),
    //   md:219-220 (shim kept, time-slicing shares compute time only).
    // table: md:206-216 (Docker Compose -> k3s), md:218 (replicas 1 per robot, Recreate / StatefulSet).
    "runtime-k3s": {
        layout: "two",
        title: { ko: "Multi-Robot Pods on k3s — 선언형 배치", en: "Multi-robot pods on k3s — a declarative layout" },
        top: [
            {
                kind: "lead",
                text: {
                    // robot-runtime.md:156,195,245: measured in Compose; image/server by the author,
                    // Compose/network/deployment by DevOps. The exact k3s transition date is not established.
                    ko: "6대 실측은 Compose 배치, k3s는 같은 이미지의 별도 구성 · 본인: 서버·이미지 구현, Compose·네트워크·배포: DevOps",
                    en: "The image of the Docker layout as it is: one pod per robot, with only manifests on top",
                },
            },
            {
                kind: "mermaid",
                source: {
                    ko: [
                        "flowchart LR",
                        '    res["RES<br/>GUI · 관리 서버<br/>클러스터 밖 호스트 프로세스"]',
                        '    subgraph k3s["k3s 클러스터 · 런타임 서버 1대 · GPU 1장 time-slicing<br/>Pod마다 Runtime API · ROS 2 · navigation2 · Gazebo"]',
                        "        direction LR",
                        '        p1["Pod sim-tb3-01"]',
                        '        p2["Pod sim-tb3-02"]',
                        '        p3["Pod sim-tb3-03"]',
                        '        p4["Pod sim-tb3-04"]',
                        '        p5["Pod sim-tb3-05"]',
                        '        p6["Pod sim-tb3-06"]',
                        "        p1 ~~~ p2 ~~~ p3",
                        "        p4 ~~~ p5 ~~~ p6",
                        "    end",
                        '    infra[("공용 인프라<br/>DB · 메시지 브로커")]',
                        '    res -->|"REST · WebSocket<br/>로봇마다 고정 주소"| k3s',
                        '    k3s -->|"주행 기록 · 메시지"| infra',
                    ].join("\n"),
                    en: [
                        "flowchart LR",
                        '    res["RES<br/>GUI · server<br/>host process"]',
                        '    subgraph k3s["k3s cluster · 1 runtime server · 1 GPU, time-slicing<br/>each pod: Runtime API · ROS 2 · navigation2 · Gazebo"]',
                        "        direction LR",
                        '        p1["Pod sim-tb3-01"]',
                        '        p2["Pod sim-tb3-02"]',
                        '        p3["Pod sim-tb3-03"]',
                        '        p4["Pod sim-tb3-04"]',
                        '        p5["Pod sim-tb3-05"]',
                        '        p6["Pod sim-tb3-06"]',
                        "        p1 ~~~ p2 ~~~ p3",
                        "        p4 ~~~ p5 ~~~ p6",
                        "    end",
                        '    infra[("Shared<br/>DB · broker")]',
                        '    res -->|"REST · WebSocket<br/>per-robot address"| k3s',
                        '    k3s -->|"records · messages"| infra',
                    ].join("\n"),
                },
            },
        ],
        left: [
            {
                kind: "adr",
                title: { ko: "결정 · 로봇 6대를 k3s 클러스터 하나로", en: "Decision: six robots in one k3s cluster" },
                question: { ko: "수십 대 기준에 못 미치는 규모에서 오케스트레이터 도입 여부", en: "An orchestrator below the tens-of-robots mark?" },
                why: {
                    ko: "대수가 아닌 선언형 관리가 이유 · 로봇별 설정, 재기동 · 상태 확인, GPU 공유, 로봇별 주소를 매니페스트로",
                    en: "Declarations, not the count: per-robot settings, restarts and health, GPU sharing and addresses as manifests",
                },
                tradeoff: {
                    ko: "macvlan 호스트 통신 제약으로 shim 유지 · time-slicing은 연산 시간만 분할, GPU 메모리는 공유",
                    en: "The macvlan host limit keeps the shim; time-slicing splits compute time only, GPU memory stays shared",
                },
            },
        ],
        right: [
            {
                kind: "table",
                header: [
                    { ko: "Docker Compose", en: "Docker Compose" },
                    { ko: "k3s", en: "k3s" },
                ],
                rows: [
                    [{ ko: "로봇 컨테이너 1개", en: "One robot container" }, { ko: "로봇마다 replicas 1 워크로드", en: "A replicas-1 workload per robot" }],
                    [{ ko: "로봇별 env 파일", en: "Per-robot env file" }, { ko: "로봇별 ConfigMap", en: "Per-robot ConfigMap" }],
                    [{ ko: "healthcheck(identity)", en: "healthcheck (identity)" }, { ko: "startup · readiness · liveness", en: "startup, readiness, liveness" }],
                    [{ ko: "macvlan 고정 주소", en: "macvlan fixed address" }, { ko: "Multus · static IPAM", en: "Multus, static IPAM" }],
                    [{ ko: "GPU 예약", en: "GPU reservation" }, { ko: "device plugin · time-slicing", en: "device plugin, time-slicing" }],
                ],
            },
        ],
        bottom: [{ kind: "webRef", slug: "robot-runtime" }],
    },
};

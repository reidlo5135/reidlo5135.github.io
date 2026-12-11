// What the résumé says (src/resume/schema.ts). Every line rests on the project's own pages
// (src/content/projects/ko) or its card in src/profile.ts, every test figure on the test audit of 2026-12-10
// (each count re-counted in its repository), and every evaluation figure on the evaluation audit of 2026-12-10
// (re-counted read-only, with the scope it states) - nothing here that the portfolio does not show. Rewritten
// 2026-12-10 for both modes: the lines are the same in both, only their order is the mode's (src/modes.ts) - and
// the page-1 figures, which are the résumé's own per mode (kpis).
// Each job line leads with what came of it (bold), then how; all noun-ended (개조식 명사형).
// Korean first: English is added later (an empty English line fails the build only once English is printed,
// RESUME_LANGS).
import type { Career, CareerProject, Localized } from "../profile";
import { CAREER } from "../profile";
import type { Bullet, Kpi, ResumeData, ResumeProject } from "./schema";

/**
 * A number and its unit never part at a line's end ("0.16 MB", "50 ms", "1.0 s", "50 Hz", "0.3 m", "6.3 cm"), nor
 * "ROS 2", nor "2D"/"3D" and its figure ("2D 6.3 cm"). (A figure's number range, "2026.09–11", is kept whole by
 * ResumePage.astro.)
 */
const units = (text: string): string =>
    text
        .replace(/(\d) (MB|ms|s|Hz|cm|m)(?![\w])/g, "$1\u00a0$2")
        .replace(/ROS 2(?!\d)/g, "ROS\u00a02")
        .replace(/\b([23]D) (\d)/g, "$1\u00a0$2");
/** A line in Korean, its English still to come. */
const ko = (text: string): Localized => ({ ko: units(text), en: "" });
/** A job's line: what came of it, then how. */
const line = (lead: string, how: string): Bullet => ({ lead: ko(lead), how: ko(how) });
/** A page-1 figure: the number, and what it counts. */
const kpi = (value: string, scope: string): Kpi => ({ value: ko(value), scope: ko(scope) });

// The page-1 figures. Their sources (each with the scope it is told with):
//   2,600+   test audit (598 SDK + 175 VRR + 103 PRR + 91 RES server + ~1,600 RES GUI + 28 AMR + 28 world builder
//            = 2,623; over 2,600 with the GUI at 1,577 or more) - the evaluation audit's public wording
//   3.63 → 0.16 MB  robot-runtime.md:147 (a 1006×1674 grid's frame, JSON → deflate; 54.1 → 4.4 ms the runtime's
//            encoding time, not latency). 95.6% and 91.9% are arithmetic on those figures, said as such (계산값):
//            (3.63 − 0.16) / 3.63 = 95.59%, (54.1 − 4.4) / 54.1 = 91.87% - a frame's size, never "전송량"
//   1,408 → 0  res-client.md:534 (default only): DOM nodes a left dashboard kept, six revisits, forced GC; after the
//            fix 0 (measured −43, noise). Nodes only - the listeners went 82 → 17, so never "누수 0" for both
//   20,422   evaluation audit ①: every drive request of the simulated robots (7 robot ids), 2026-08-13~11-23 -
//            drive records, never "completed" (19,214 finished)
//   4,750    evaluation audit ②: trials of 567 automatic tuning runs over four navigation2 controllers,
//            2026-09-08~11-10 (final). No per-controller split here
//   598    src/testing.ts: H/W Abstraction C++ SDK GoogleTest inventory, including fake devices and process-kill tests.
//          The 44% → 7% observation stays in the detailed portfolio only: cohort sizes/conditions are unverified.
//   32,639   ros-amr-navigation.md:5, :20, :274 (C++, tests excluded, designed alone, built with ChatGPT Codex)
//   p95 4.6 cm  evaluation audit ④ · res.md:187 · src/testing.ts: the on-screen pose error (3D; 2D 6.3 cm) of two
//            simulated robots over one lap (~47 m) against the simulator's truth, recomputed with the screen's
//            placement rule - two robots, never six (default only: the robotics mode uses drive/tuning records and SDK tests)
const KPIS: ResumeData["kpis"] = {
    default: [
        kpi("2,600+", "자동 테스트, SDK·런타임·RES 서버/화면·월드 빌더"),
        kpi("3.63 → 0.16 MB", "지도 격자 프레임 크기 95.6% 감소 · 인코딩 54.1 → 4.4 ms"),
        kpi("1,408 → 0", "대시보드 재방문 시 남던 DOM 노드, 강제 GC 측정"),
        kpi("3개 플랫폼", "공통 React 앱 실행 확인(웹, 데스크톱, Android)"),
    ],
    robotics: [
        kpi("20,422건", "시뮬레이션 로봇 7대 주행 기록, 2026.08–11, 완주 19,214건"),
        kpi("4,750회", "컨트롤러 4종 · 최적화 실행 567회 내 시도(trial), 2026.09–11"),
        kpi("598건", "H/W Abstraction C++ SDK GoogleTest, 가짜 장치·강제 종료 시험"),
        kpi("6대 동시 주행", "시뮬레이션 · 로봇별 컨테이너·월드 격리, RTF 중앙값 1.009"),
    ],
};

export const RESUME: ResumeData = {
    // The title, the summary (its first line is the headline) and the skill areas' order and names are the
    // mode's: src/modes.ts.
    kpis: KPIS,
    // The chips. Test tools only where the audit found them in use: Vitest · Testing Library (RES GUI 163 files),
    // supertest · OpenAPI snapshot · Bruno (RES server), GoogleTest (VRR · AMR · the H/W Abstraction C++ SDK).
    skills: [
        {
            area: "frontend",
            items: ["TypeScript", "React", "Three.js", "React Three Fiber", "Zustand", "TanStack Query", "Electron", "Capacitor", "Vitest", "Testing Library", "Qt 6", "MQTT.js"],
        },
        {
            area: "backend",
            items: ["C#", ".NET 9", "ASP.NET Core", "Dapper", "MSSQL", "NestJS", "Node.js", "PostgreSQL", "Python", "Pandas", "MQTT", "WebSocket", "TCP/IP", "OpenAPI", "supertest", "Bruno"],
        },
        {
            area: "robotics",
            items: ["C++17", "C", "ROS 2 (Foxy · Humble · Jazzy)", "rclc", "navigation2", "slam_toolbox", "BehaviorTree.CPP", "CMake", "SocketCAN", "UART", "epoll", "Gazebo", "GoogleTest"],
        },
        { area: "ai", items: ["Docker", "Kubernetes (k3s)", "Linux (Ubuntu)", "Git", "Claude Code", "ChatGPT Codex", "GitHub Copilot", "MCP", "Ollama"] },
    ],
    projects: [
        {
            slug: "res",
            bullets: [
                // res.md:5 (단독 기획·설계, Claude Code 협업 구현 - "단독" goes with planning and design only, and the
                // collaboration stays on the project's own line: the robotics summary does not name Claude Code) ·
                // res-planning.md:69 (8종 ID) · src/testing.ts and the test audit (1,600여 건: 1,611 it/test + 6 it.each) ·
                // res.md:24-26 (73편: 설계·구현 문서, not "ID spec") · res.md:272 (27,353줄, 163 files). Design, then the
                // AI's build, then what holds it; the line count last (the plan's P1-2).
                line(
                    "단독 기획·설계 후 Claude Code와 협업 구현, 8종 ID 명세와 GUI 자동 테스트 1,600여 건으로 품질 검증",
                    "설계·구현 문서 73편, GUI 테스트 코드 27,353줄(Vitest·Testing Library 163파일)",
                ),
                // res-client.md:510, :524 · res.md:178 · res.md:202 (973건) · profile.ts RES shot (1,519회) · res.md:187 and
                // evaluation audit ④ (p95 3D 4.6 cm · 2D 6.3 cm: two simulated robots, one lap, against the simulator's truth)
                line(
                    "P·R·N·D 기어 안전 잠금 원격 운전, 주행 973건 Replay·1,519회 통계",
                    "화면 위치 표시 오차 p95 3D 4.6 cm·2D 6.3 cm(시뮬레이션 로봇 2대 한 바퀴, 시뮬레이터 기준), 1바이트 DataTexture 점유 격자",
                ),
                // res.md:107, :112-113 · res.md:273 (Bruno 48) · audit (OpenAPI snapshot) · res.md:207
                line(
                    "하나의 React 코드베이스로 웹·데스크톱·Android 지원",
                    "NestJS·PostgreSQL 관리 서버(Bruno 요청 48개·OpenAPI 스냅샷), SLAM 지도 → .glb 월드 빌더",
                ),
            ],
        },
        {
            slug: "robot-runtime",
            bullets: [
                // The server architecture first (the plan's P1-4): robot-runtime.md:117-119 (core and stream, two processes;
                // a flooded stream never reaches the drive-command path) · :146-147 (93 · 23 · 1006×1674 grid 3.63 MB/54.1 ms →
                // 0.16 MB/4.4 ms) · :236 (127건) · audit (Bruno 95)
                line(
                    "core·stream 프로세스를 분리해 스트림 부하로부터 주행 명령 처리 격리",
                    "C++17 VRR(시뮬레이션) REST 93개·스트림 23종, 지도 프레임 3.63 → 0.16 MB·인코딩 54.1 → 4.4 ms, GoogleTest 127건·Bruno 요청 95개",
                ),
                // robot-runtime.md:164 (one container = one robot's unit of failure), :156, :187 (실시간 배율(RTF) 중앙값
                // 1.009, 2026-10-23). k3s left to the stack line (the room went to the glosses)
                line("로봇별 장애 격리·시뮬레이션 로봇 6대 동시 주행", "로봇당 컨테이너 1개, 실시간 배율(RTF) 중앙값 1.009"),
                // robot-runtime.md:129 (테이블 값 매개변수(TVP): one round trip a batch), :226-232 (PRR) · :232 (응답 모양·오류
                // 카탈로그를 계약 타입으로 고정, 103건 - no count of error codes: VERDICTS) · :87, :140 (the SDK: the device layer under PRR) · audit
                // (598 is the whole H/W Abstraction C++ SDK's, its ROS 2 bridge 49 of them - never "the bridge's")
                line(
                    "PRR의 ASP.NET Core·MSSQL 기록 경로 설계",
                    "50 Hz 텔레메트리를 500 ms/500행으로 배치, TVP 일괄 적재·T-SQL 저장 프로시저 3종, API 명세·공통 타입·시험 103건(계약 93)",
                ),
            ],
        },
        {
            slug: "ros-rcs",
            bullets: [
                // ros-rcs.md:3 (AMR 한 대, MQTT 직결) · :226-227 (29 · 10) · profile.ts RCS points. Told as what came
                // before RES in time, never as RES's ancestor (no page says so).
                line("ROS에 직접 의존하지 않는 AMR 1대용 운영 콘솔(웹·Electron)", "MQTT.js로 브로커에 직접 연결(토픽 29개), 3D 레이어 10개"),
                // profile.ts TROUBLESHOOTING (RCS 책상 이중 표시) · test audit (ghosts.py overlay → fix f77d22a)
                line("3D 지도 책상 이중 표시 원인 규명·수정", "렌더링 화면과 실제 벽면 좌표 겹침 비교, 격자 변경 시 메시 재생성"),
            ],
        },
        {
            slug: "ros-amr-navigation",
            bullets: [
                // The modules first, the line count after (the plan's P1-2): ros-amr-navigation.md:3, :70-71, :156, :167-171
                // (costmap · 8-way A* · BT · recovery), :5 (단독 설계 · ChatGPT Codex 협업 구현, jmkang 12-10), :20-25, :274
                // (32,639줄 · 17개), :3, :46, :131-134 (SLAM and localization left to slam_toolbox)
                line(
                    "Nav2에 의존하지 않는 자체 내비게이션 스택(코스트맵·A*·BT·복구·모션 제어) 단독 설계·ChatGPT Codex 협업 구현",
                    "C++17 32,639줄(테스트 제외)·17개 패키지, SLAM·위치 추정은 slam_toolbox",
                ),
                // ros-amr-navigation.md:171 · :278 (28 = 9 + 19)
                line("대기·후진·회전 순으로 복구 동작 수행, 복구 4회 시 목표 중단", "GoogleTest 28건(미지 목표 주행 9·공간 분할 19)"),
                // ros-amr-navigation.md:191-192 (21 · 9)
                line("Qt 6 운영 앱·MQTT 로봇 API(토픽 21개·명령 9종)", "규칙 우선 명령 처리기, LLM 응답은 안내 전용"),
            ],
        },
        {
            // The two Mobility Networks jobs as one (their pages stay apart): the analysis first, then the link on top of it.
            slug: "mn-transport-analysis",
            merged: {
                slugs: ["mn-fms-dispatch"],
                title: ko("K사 현금·의약품 수송 차량 효율성 분석·AI 배차 FMS 연동"),
                period: "2025.08 – 2026.01",
                stack: ["MSSQL", "Python", "Pandas", "JSON/JSONL"],
            },
            bullets: [
                // mn-transport-analysis.md:3, :52-55, :103-104 (quality rules in the ETL - no "schema")
                line("OEE·CTE·FEE 효율성 리포트 자동화", "MSSQL 운행 DB → Python·Pandas ETL(품질 검증 규칙)·JSON/JSONL"),
                // mn-fms-dispatch.md:91, :94
                line("K사 ↔ 모빌리티네트웍스 ↔ C사 3사 데이터 연동 구조 설계", "효율성 리포트의 C사 AI 배차 엔진 기초 자료 제공"),
                // mn-fms-dispatch.md:92-93
                line("운행 기록 → C사 엔진 입력 JSON Python ETL 개발", "2차 운행 DB ↔ 엔진 API 직접 연동 설계"),
            ],
        },
        {
            slug: "ros-vehicle-control",
            bullets: [
                // ros-vehicle-control.md:5, :22, :208 (1,707줄) · :114, :135 (50 ms · 1.0 s) · :58 (one status message) ·
                // profile.ts golf cart meta (골프장 실차 주행 시험) and points[0] (the
                // watchdog stops throttle and brake). Team codebase (:216-220): "작성", never "단독". Never "검증":
                // motion_validation was not finished (jmkang 12-10).
                line(
                    "골프장 실차 주행 시험까지 마친 SocketCAN CAN 매니저(can_manager 1,707줄) 작성",
                    "명령 50 ms 주기 재전송, 가속·제동 명령 1.0 s 끊김 시 해당 CAN 프레임 송신 중지, 상태 프레임 통합",
                ),
                // profile.ts golf cart points[2] (UART · epoll drivers) - jmkang 12-10: in the résumé
                line("GPS·IMU·물리 버튼 UART 입력의 ROS 2 토픽 발행", "epoll 기반 비동기 I/O 시리얼 드라이버"),
                // profile.ts golf cart points[3] (mode switching, path following, geofence) · ros-vehicle-control.md:57
                // (motion_controller refactored). Not motion_validation: never finished (jmkang 12-10).
                line(
                    "자율·추종 모드 전환·경로 추종 컨트롤러",
                    "지오펜스 진입 시 감속·정지 안전 판단, motion_controller(PID·Ackermann) 리팩터링",
                ),
            ],
        },
        {
            slug: "wavem-5g-vehicle",
            // The system's name has video collection in it; that part was not mine (wavem-5g-vehicle.md:16, :23).
            bullets: [
                line("관제 서버 MQTT 명령 → ROS 2 차량 제어 브리지 노드", "시작·정지·일시정지·재개 명령 변환, 수행 상태 회신"),
                line("ROS 2 노드·시스템 프로세스 통합 관리 노드", "단일 launch container로 상태 확인·재시작·종료 일원화"),
            ],
        },
        {
            slug: "wavem-delivery-trial",
            bullets: [
                // wavem-delivery-trial.md:31, :61, :79
                line("TCP/IP 관제 명령 → ROS 2 작업 변환 통합 컨트롤러", "상태 전이 관리, Docker 통합 실행·예외 처리·로깅"),
                // wavem-delivery-trial.md:33, :60
                line("차량 GPS 위치·작업 현황 실시간 React 관제 웹", "실내 시험용 MQTT 관제 인터페이스·메시지 규격 정의"),
            ],
        },
        {
            slug: "ros-gps-slam-conversion",
            bullets: [
                // ros-gps-slam-conversion.md:41, :59
                line("GPS ↔ SLAM 양방향 좌표 변환 노드", "지도 이미지 직접 로드 없이 지도 하단 양 끝점 경위도로 방위각, 기준점 2개로 축별 m/px 산출"),
                // ros-gps-slam-conversion.md:15, :123, :191
                line("현장별 YAML·launch 파일로 파라미터 16개 관리", "C++ 첫 구현 → Python 재작성(커밋 46개 중 41개 기여)"),
            ],
        },
        {
            slug: "wavem-ugv",
            bullets: [
                // wavem-ugv.md:118-120
                line("Android 태블릿 관제 ↔ ROS 2 Foxy 차량 MQTT 브리징 노드", "작업 명령·수동 조작 변환"),
                // wavem-ugv.md:129-135
                line("개발·시험·실차 기동 일원화", "goal 설정·피드백·완료/중단 보고 제어 노드, launch·파라미터 체계"),
            ],
        },
    ],
    side: [
        {
            // pictomaker.md:3, :15-27 (2,803줄 · 15개 · 3곳), :36 (입선, 학생 3인 팀), :38, :73-85 (JWT · Google · Kakao
            // · Naver OAuth2), :101, :117-119 (EC2 · RDS · S3; no deploy scripts kept, so never "운영")
            slug: "pictomaker",
            lines: [ko("몸 동작 픽토그램 웹 서비스, 학생 3인 팀 Spring Boot 백엔드 단독(REST API 15개, JWT, Google·Kakao·Naver OAuth2, AWS EC2·RDS·S3), 한이음 공모전 입선")],
        },
        {
            slug: "ros-mqtt-bridge",
            lines: [ko("ROS 그래프 2초 주기 스캔, 토픽(CDR 바이트)·서비스(request_id JSON 메시지)의 MQTT 자동 연결")],
        },
        {
            slug: "ros-follow-navigation",
            // ros-follow-navigation.md:196 (TEST 34)
            lines: [ko("navigation2·SLAM·지도 없이 LaserScan만으로 대상과 거리를 유지하는 추종 스택, GoogleTest 34건")],
        },
        { slug: "ros-slam-mapper", lines: [ko("외부 SLAM 라이브러리 없이 스캔 매칭·포즈 그래프를 C++17로 구현한 2D LiDAR 점유 격자 SLAM 매퍼")] },
        { slug: "ros-teleop-twist", lines: [ko("rclc·C·pthread로 구현한 키보드 원격 조종 노드")] },
    ],
};

// The résumé and the site never disagree: every work project with a page is told here, by its slug or in a
// merged entry, and only those.
const careerSlugs: string[] = CAREER.flatMap((career: Career): readonly CareerProject[] => career.projects)
    .map((project: CareerProject): string | undefined => project.slug)
    .filter((slug: string | undefined): slug is string => slug !== undefined);
const told: string[] = RESUME.projects.flatMap((entry: ResumeProject): string[] => [entry.slug, ...(entry.merged?.slugs ?? [])]);
for (const slug of careerSlugs) {
    if (!told.includes(slug)) throw new Error(`resume: the work project "${slug}" has no lines in src/resume/data.ts`);
}
for (const slug of told) {
    if (!careerSlugs.includes(slug)) throw new Error(`resume: "${slug}" is not a work project in CAREER`);
    if (told.indexOf(slug) !== told.lastIndexOf(slug)) throw new Error(`resume: "${slug}" is told twice`);
}
for (const entry of RESUME.projects) {
    for (const bullet of entry.bullets) {
        if (/:/.test(bullet.lead.ko) || /:/.test(bullet.how.ko)) throw new Error(`resume: "${entry.slug}" - a line's lead and how have no colon of their own (the page joins them with one)`);
    }
    if (entry.bullets.length < 2 || entry.bullets.length > 3) throw new Error(`resume: "${entry.slug}" has ${entry.bullets.length} lines - two to three`);
    if (entry.merged === undefined) continue;
    const companyOf = (slug: string): Career | undefined => CAREER.find((career: Career): boolean => career.projects.some((project: CareerProject): boolean => project.slug === slug));
    if (entry.merged.slugs.some((slug: string): boolean => companyOf(slug) !== companyOf(entry.slug))) throw new Error(`resume: "${entry.slug}" merges a job of another company`);
}
if (RESUME.side.length < 4 || RESUME.side.length > 5) throw new Error(`resume: ${RESUME.side.length} side projects - four or five`);
for (const entry of RESUME.side) {
    if (entry.lines.length < 1 || entry.lines.length > 2) throw new Error(`resume: side project "${entry.slug}" has ${entry.lines.length} lines - one or two`);
}

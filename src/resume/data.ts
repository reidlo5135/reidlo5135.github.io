// What the résumé says (src/resume/schema.ts). Every line rests on the project's own pages
// (src/content/projects/ko) or its card in src/profile.ts, and every test figure on the test audit of 2026-12-10
// (each count re-counted in its repository) - nothing here that the portfolio does not show. Rewritten
// 2026-12-10 for both modes: the lines are the same in both, only their order is the mode's (src/modes.ts).
// Korean first: English is added later (an empty English line fails the build only once English is printed,
// RESUME_LANGS).
import type { Career, CareerProject, Localized } from "../profile";
import { CAREER } from "../profile";
import type { ResumeData, ResumeProject } from "./schema";

/** A number and its unit never part at a line's end ("0.16 MB", "50 ms", "1.0 s", "50 Hz"). */
const units = (text: string): string => text.replace(/(\d) (MB|ms|s|Hz)(?![\w])/g, "$1\u00a0$2");
/** A line in Korean, its English still to come. */
const ko = (text: string): Localized => ({ ko: units(text), en: "" });

export const RESUME: ResumeData = {
    headline: ko("무엇을 만들지 정하는 기획부터 구현까지, 맡은 제품을 끝까지 책임지는 엔지니어 {name}입니다."),
    // The title, the summary and the skill areas' order and names are the mode's: src/modes.ts.
    emphasis: ([
        "설계·구현 문서 73편", "GUI 테스트 27,353줄", "1바이트 DataTexture", "P·R·N·D", "단일 React 소스",
        "3.63 → 0.16 MB", "54.1 → 4.4 ms", "6대 동시 주행", "RTF 중앙값 1.009", "C# .NET 9", "TVP", "T-SQL", "GoogleTest 598건",
        "C++17 32,639줄", "단독 설계·구현", "MQTT.js", "OEE·CTE·FEE", "3사 데이터 연동",
        "can_manager", "1,707줄", "TCP/IP", "React 관제 웹", "GPS ↔ SLAM", "MQTT 브리징 노드",
    ] as const).map(units),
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
            items: ["C++17", "C", "ROS 2 (rclcpp · rclpy)", "rclc", "navigation2", "slam_toolbox", "BehaviorTree.CPP", "CMake", "SocketCAN", "UART", "epoll", "Gazebo", "GoogleTest"],
        },
        { area: "ai", items: ["Docker", "Kubernetes (k3s)", "Linux (Ubuntu)", "Git", "Claude Code", "MCP", "Ollama"] },
    ],
    projects: [
        {
            slug: "res",
            bullets: [
                // res-planning.md:69 (8종 ID) · res.md:24-26 (73편: 설계·구현 문서) · res.md:5 (단독 기획·설계, Claude Code와
                // 협업 구현 - "단독" goes with planning and design only) · res.md:272 (27,353줄) · audit: Vitest + Testing Library
                ko("SCR~EXC 8종 ID 체계로 화면·기능·API·상태·예외를 잇는 설계·구현 문서 73편, 단독 기획·설계·Claude Code 협업 구현, Vitest·Testing Library GUI 테스트 27,353줄"),
                // res-client.md:510, :524 · res.md:178 · res.md:202 (973건) · profile.ts RES shot (1,519회)
                ko("2D 점유 격자 1바이트 DataTexture·셰이더 채색, 3D React Three Fiber frameloop=\"demand\", P·R·N·D 기어 안전 잠금 원격 운전, 주행 973건 Replay·1,519회 통계"),
                // res.md:273 (Bruno 48) · audit (OpenAPI snapshot) · res.md:207 · res.md:107, :112-113
                ko("NestJS·PostgreSQL 관리 서버(Bruno 요청 48개·OpenAPI 스냅샷 계약 시험), SLAM 지도 → .glb 월드 빌더, 단일 React 소스(플랫폼 분기 0줄)로 웹·Electron·Android"),
            ],
        },
        {
            slug: "robot-runtime",
            bullets: [
                // robot-runtime.md:146-147 (93 · 23 · 3.63 MB/54.1 ms → 0.16 MB/4.4 ms) · :236 (127건) · audit (Bruno 95)
                ko("C++17 VRR: core(REST 93개)·stream(스트림 23종) 프로세스 분리, 격자 deflate로 프레임 3.63 → 0.16 MB·인코딩 54.1 → 4.4 ms, GoogleTest 127건·Bruno 요청 95개"),
                // robot-runtime.md:156, :185 (RTF 1.009), :191-202 (k3s)
                ko("1 로봇 = 1 컨테이너 = 1 Gazebo 월드, 로봇 6대 동시 주행(RTF 중앙값 1.009), k3s 로봇별 Pod 선언형 배치"),
                // robot-runtime.md:129, :226-232 (PRR) · :230 (103건) · :87, :140 (the SDK: the device layer under PRR) · audit
                // (598 is the whole H/W Abstraction C++ SDK's, its ROS 2 bridge 49 of them - never "the bridge's")
                ko("PRR(C# .NET 9·ASP.NET Core·MSSQL): 50 Hz 텔레메트리 TVP 일괄 쓰기, T-SQL 저장 프로시저 집계·롤업, 구동 활성화·고장 해제 API, 시험 103건, 장치 층 H/W Abstraction C++ SDK GoogleTest 598건"),
            ],
        },
        {
            slug: "ros-rcs",
            bullets: [
                // ros-rcs.md:226-227 (29 · 10) · profile.ts RCS points
                ko("ROS 비종속 운영 콘솔: 브라우저 MQTT.js 브로커 직접 연결(토픽 29개), 3D 레이어 10개, 웹·Electron 공용"),
                // profile.ts TROUBLESHOOTING (RCS 책상 이중 표시)
                ko("3D 지도 책상 이중 표시: 렌더링 화면을 실제 벽면과 겹쳐 원인 규명, 격자 원점·해상도 변경 시 메시 재생성"),
            ],
        },
        {
            slug: "ros-amr-navigation",
            bullets: [
                // ros-amr-navigation.md:5, :20-25, :274 (32,639줄 · 17개) · :117 (Lifecycle)
                ko("navigation2 의존 없이 C++17 32,639줄(테스트 제외, 17개 패키지) 단독 설계·구현: 코스트맵·A*·BT 내비게이터·복구·모션 제어, Lifecycle 순차 기동"),
                // ros-amr-navigation.md:171 · :278 (28 = 9 + 19)
                ko("대기 → 후진 → 회전 단계 상승 복구, 4회 도달 시 목표 중단, GoogleTest 28건(미지 목표 주행 9·공간 분할 19)"),
                // ros-amr-navigation.md:191-192 (21 · 9)
                ko("Qt 6 운영 앱·MQTT 로봇 API(토픽 21개·명령 9종), 규칙 우선 명령 처리기(LLM 응답은 안내 전용)"),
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
                ko("MSSQL 운행 DB → Python·Pandas ETL(품질 검증 규칙)·JSON/JSONL 표준화, OEE·CTE·FEE 리포트 자동화"),
                // mn-fms-dispatch.md:91, :94
                ko("K사 ↔ 모빌리티네트웍스 ↔ C사 3사 데이터 연동 구조 설계, 효율성 분석 리포트를 C사 AI 배차·경로 최적화 엔진 기초 자료로 제공"),
                // mn-fms-dispatch.md:92-93
                ko("1차: 운행 기록 엑셀 → C사 엔진 입력 JSON Python ETL 개발, 2차: 운행 DB ↔ 엔진 API 직접 연동 설계"),
            ],
        },
        {
            slug: "ros-vehicle-control",
            bullets: [
                // ros-vehicle-control.md:5, :22, :208 (1,707줄) · :114, :135 (50 ms · 1.0 s) · team codebase (:216-220)
                ko("팀 코드베이스에서 SocketCAN CAN 매니저 can_manager 1,707줄 작성: 가속·조향·제동 명령 50 ms 주기 재전송, 1.0 s 넘게 새 명령 없으면 송신 중지"),
                // ros-vehicle-control.md:58, :66, :124
                ko("rpm·속도·기어·배터리·주행거리계 단일 상태 메시지 통합, 비공개 CAN 정의(DBC) 분리, CAN id·factor·offset YAML 파라미터화"),
                // ros-vehicle-control.md:5 (role), :57, :59, :218-221 (motion_controller refactored; can_utils rewritten as
                // Adaptor · Send · Dump). Not motion_validation: the page names no author for it (:222).
                ko("motion_controller(PID 속도·Ackermann 조향·지오펜스 감속) 리팩터링, 공유 라이브러리 can_utils의 CAN 수신과 콜백 코드를 Adaptor·Send·Dump로 재작성"),
            ],
        },
        {
            slug: "wavem-5g-vehicle",
            // The system's name has video collection in it; that part was not mine (wavem-5g-vehicle.md:16, :23).
            bullets: [
                ko("관제 서버 MQTT 명령(시작·정지·일시정지·재개) → ROS 2 차량 제어 브리지 노드, 수행 상태 회신"),
                ko("ROS 2 노드·시스템 프로세스 통합 관리 노드, 단일 launch container로 상태 확인·재시작·종료 일원화"),
            ],
        },
        {
            slug: "wavem-delivery-trial",
            bullets: [
                // wavem-delivery-trial.md:31, :61, :79
                ko("TCP/IP 관제 명령 → ROS 2 작업 변환·상태 전이 관리 통합 컨트롤러, Docker 통합 실행·예외 처리·로깅"),
                // wavem-delivery-trial.md:33, :60
                ko("실내 시험용 MQTT 관제 인터페이스·메시지 규격 정의, 차량 GPS 위치·작업 진행 실시간 React 관제 웹"),
            ],
        },
        {
            slug: "ros-gps-slam-conversion",
            bullets: [
                // ros-gps-slam-conversion.md:41, :59
                ko("지도 파일 없이 기준점 2개·지도 하단 경위도로 회전각·축별 m/px 산출, GPS ↔ SLAM 양방향 변환 노드"),
                // ros-gps-slam-conversion.md:15, :123, :191
                ko("현장 파라미터 16개 YAML·launch 한 쌍 분리, C++ 첫 구현 → Python 재작성(커밋 46개 중 41개 기여)"),
            ],
        },
        {
            slug: "wavem-ugv",
            bullets: [
                // wavem-ugv.md:118-120
                ko("Android 태블릿 관제 ↔ ROS 2 Foxy 차량 양방향 MQTT 브리징 노드, 작업 명령·수동 조작 ROS 2 명령 변환"),
                // wavem-ugv.md:129-135
                ko("goal 설정·피드백·완료/중단 보고 제어 노드, launch 자동화·파라미터 체계로 개발·시험·실차 기동 일원화"),
            ],
        },
    ],
    side: [
        {
            slug: "ros-mqtt-bridge",
            lines: [ko("ROS 그래프를 2초마다 스캔해 토픽·서비스를 MQTT와 자동 연결"), ko("토픽은 CDR 바이트 그대로, 서비스는 request_id를 붙인 JSON 봉투로 전달")],
        },
        {
            slug: "ros-follow-navigation",
            // ros-follow-navigation.md:196 (TEST 34)
            lines: [ko("navigation2·SLAM·지도 없이 단일 LaserScan만으로 반응하는 국소 물체 추종 스택"), ko("선택한 대상과 일정 거리를 유지하는 ROS 2 패키지, GoogleTest 34건")],
        },
        { slug: "ros-slam-mapper", lines: [ko("2D LiDAR와 휠 오도메트리로 점유 격자 지도를 그리는 SLAM 매퍼"), ko("외부 SLAM 라이브러리 없이 스캔 매칭·포즈 그래프를 C++17로 구현")] },
        { slug: "ros-teleop-twist", lines: [ko("키보드 원격 조종 노드: rclcpp 대신 micro-ROS용 rclc 위에 순수 C·pthread로 구현")] },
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
    if (entry.bullets.length < 2 || entry.bullets.length > 3) throw new Error(`resume: "${entry.slug}" has ${entry.bullets.length} lines - two to three`);
    if (entry.merged === undefined) continue;
    const companyOf = (slug: string): Career | undefined => CAREER.find((career: Career): boolean => career.projects.some((project: CareerProject): boolean => project.slug === slug));
    if (entry.merged.slugs.some((slug: string): boolean => companyOf(slug) !== companyOf(entry.slug))) throw new Error(`resume: "${entry.slug}" merges a job of another company`);
}
if (RESUME.side.length !== 4) throw new Error(`resume: ${RESUME.side.length} side projects - four`);
for (const entry of RESUME.side) {
    if (entry.lines.length < 1 || entry.lines.length > 2) throw new Error(`resume: side project "${entry.slug}" has ${entry.lines.length} lines - one or two`);
}

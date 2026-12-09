// What the résumé says (src/resume/schema.ts). Every line rests on the project's own pages
// (src/content/projects/ko) or its card in src/profile.ts - drafted from them and checked against them line by
// line on 2026-12-08; nothing here that the portfolio does not show. Korean first: English is added later
// (an empty English line fails the build only once English is printed, RESUME_LANGS).
import type { Career, CareerProject, Localized } from "../profile";
import { CAREER } from "../profile";
import type { ResumeData, ResumeProject } from "./schema";

/** A line in Korean, its English still to come. */
const ko = (text: string): Localized => ({ ko: text, en: "" });

const FMS: readonly Localized[] = [
    ko("K사 운행 데이터를 C사 AI 배차·경로 최적화 엔진에 연결하는 3사 데이터 연동 구조 설계"),
    ko("C사 엔진 입력 규격 JSON으로 운행 기록 엑셀을 변환하는 Python ETL 개발(1차 연동)"),
    ko("엑셀 변환·전달 단계를 없애기 위한 K사 운행 DB ↔ C사 엔진 API 직접 연동 설계(설계 단계까지 수행)"),
];
const FIVE_G: readonly Localized[] = [
    ko("주행 시작·정지·일시정지·재개 명령 실시간 전달·차량 상태 회신 MQTT ↔ ROS 2 브리지 노드 구현"),
    ko("관리 노드·단일 launch container 구성으로 노드·프로세스 상태 확인·재시작·종료 일원화"),
];
const GPS_SLAM: readonly Localized[] = [
    ko("지도 파일 없이 기준점 2개·지도 하단 양 끝점 경위도로 GPS ↔ SLAM 상호 변환, 보정 노드 설계·구현"),
    ko("현장 파라미터 16개 YAML 분리·C++→Python 재작성, 신규 현장은 YAML·launch 한 쌍만으로 대응"),
];

export const RESUME: ResumeData = {
    title: { ko: "Product Engineer", en: "Robotics Product Engineer" },
    headline: ko("무엇을 만들지 정하는 기획부터 구현까지, 맡은 제품을 끝까지 책임지는 엔지니어 {name}입니다."),
    summary: ko("로봇·모빌리티 소프트웨어 경력 {years}입니다. ROS 2 로봇 런타임부터 NestJS·PostgreSQL 관리 서버, React·Three.js 관제·원격 운전 화면까지 기획·설계·구현을 End-to-End로 맡고 있습니다. 수송 차량 운행 데이터를 AI 배차 엔진에 연결하는 3사 FMS 연동 구조를 설계하고 연동 ETL을 개발했습니다. 혼자 기획·설계한 제품을 Claude Code와 협업해 구현하며, 역할별 멀티 세션 협업을 운영합니다."),
    skillOrder: ["frontend", "backend", "robotics", "ai"],
    emphasis: [
        "End-to-End", "NestJS", "PostgreSQL", "React", "Three.js", "관제·원격 운전", "3사 FMS 연동", "Claude Code", "멀티 세션", "{years}",
        "3사 데이터 연동", "Python ETL", "OEE·CTE·FEE", "CAN 매니저", "TCP/IP", "React 관제 웹", "MQTT ↔ ROS 2", "GPS ↔ SLAM", "MQTT 브리징 노드",
    ],
    skills: [
        { area: "robotics", label: { ko: "Robotics & Embedded", en: "Robotics & Embedded" }, items: ["ROS 2 (rclcpp · rclpy)", "rclc", "navigation2", "slam_toolbox", "BehaviorTree.CPP", "C++17", "C", "CMake", "SocketCAN", "UART", "epoll", "Gazebo", "GoogleTest"] },
        { area: "backend", label: { ko: "Backend & Data", en: "Backend & Data" }, items: ["NestJS", "Node.js", "PostgreSQL", "Vitest", "Python", "Pandas", "MSSQL", "MQTT", "WebSocket", "TCP/IP"] },
        { area: "frontend", label: { ko: "Frontend & 3D", en: "Frontend & 3D" }, items: ["TypeScript", "React", "Three.js", "React Three Fiber", "Zustand", "TanStack Query", "Electron", "Capacitor", "Qt 6", "MQTT.js"] },
        { area: "ai", label: { ko: "AI & Infra", en: "AI & Infra" }, items: ["Claude Code", "MCP", "Ollama", "Docker", "Linux (Ubuntu)", "Git"] },
    ],
    projects: [
        {
            slug: "robot-runtime",
            bullets: [
                ko("로봇별 C++17 런타임 VRR: core(REST 93개·navigation2 제어)와 stream(스트림 23종) 프로세스 분리"),
                ko("실물 로봇 런타임 PRR(C#·ASP.NET Core·MSSQL): 구동 활성화·고장 해제 명령 API 명세, 계약 타입·시험 103건"),
            ],
        },
        {
            slug: "res",
            bullets: [
                ko("다수 로봇 생존·신원 확인: 5초 폴링·2회 연속 실패 OFFLINE·전체 로봇 대조 신원 판정 NestJS 서버 개발"),
                ko("단일 React 소스(플랫폼 분기 코드 0줄)로 웹·Electron(Linux)·Android 에뮬레이터 실행 검증"),
                ko("단독 기획·설계 후 Claude Code 협업 구현: 커밋 676개 중 601개 공동 작성, 설계·구현 문서 73편"),
            ],
        },
        {
            slug: "ros-rcs",
            bullets: [
                ko("ROS 비종속 운영 콘솔 개발: 브라우저 MQTT.js로 브로커 직접 연결, 지도·경로·스캔 3D 시각화"),
                ko("단일 React 화면을 웹·Electron 공용으로 제공, Electron은 preload·IPC 없는 셸로 한정"),
                ko("3D 지도 책상 이중 표시 해결: 실제 벽면 오버레이로 원인 규명, 격자 원점·해상도 변경 시 메시 재생성"),
            ],
        },
        {
            slug: "ros-amr-navigation",
            bullets: [
                ko("navigation2 의존 없이 코스트맵·A*·BT 내비게이터·복구·모션 제어를 C++17로 직접 구현(17개 패키지)"),
                ko("Qt 6 운영 앱과 MQTT 로봇 API(텔레메트리 21개·명령 9종) 개발, 원격 콘솔 RCS와 연동"),
                ko("규칙 우선 자연어 명령 처리기 개발: 로컬 LLM 응답은 안내 전용, 직접 속도 명령 기본 비활성화"),
            ],
        },
        {
            slug: "mn-fms-dispatch",
            bullets: FMS,
        },
        {
            slug: "mn-transport-analysis",
            bullets: [
                ko("OEE·CTE·FEE 산출과 리포트 생성 자동화로 운행 효율 분석의 재현성·일관성 확보"),
                ko("검증 규칙 내장 Python·Pandas ETL로 MSSQL 운행 기록 JSON/JSONL 표준화, 반복 분석 기반 마련"),
            ],
        },
        {
            slug: "ros-vehicle-control",
            bullets: [
                ko("M사 골프 카트(골프장 실차 시험) 팀 개발에서 SocketCAN 기반 CAN 매니저(can_manager) 작성"),
                ko("모터·배터리·구동·주행거리계 프레임 4종을 단일 차량 상태 토픽으로 통합, 가속·조향·제동 CAN 인코딩"),
                ko("비공개 차량 CAN 정의를 코드에서 분리, CAN id·factor·offset YAML 파라미터 수신 구조 설계"),
            ],
        },
        {
            slug: "wavem-delivery-trial",
            bullets: [
                ko("TCP/IP 관제 명령을 ROS 2 작업으로 변환해 지시부터 완료 보고까지 연결하는 통합 컨트롤러 개발"),
                ko("MQTT 관제 인터페이스·메시지 포맷 정의로 실내 시험에서 실외와 같은 작업 흐름 재현"),
                ko("차량 GPS 위치와 작업 진행 상태를 실시간 시각화하는 React 관제 웹 개발"),
            ],
        },
        {
            slug: "wavem-5g-vehicle",
            bullets: FIVE_G,
        },
        {
            slug: "ros-gps-slam-conversion",
            bullets: GPS_SLAM,
        },
        {
            slug: "wavem-ugv",
            bullets: [
                ko("Android 태블릿 관제와 ROS 2 Foxy 차량 간 양방향 제어용 MQTT 브리징 노드 설계·구현"),
                ko("launch 자동화·파라미터 관리 체계 도입으로 개발·시험·실차 운영 환경 기동 일원화"),
            ],
        },
    ],
    side: [
        {
            slug: "ros-follow-navigation",
            lines: [ko("navigation2·SLAM·지도 없이 단일 LaserScan만으로 실시간 반응하는 국소 물체 추종 스택"), ko("선택한 대상과 일정 거리를 유지하며 추종하는 ROS 2 패키지")],
        },
        { slug: "ros-slam-mapper", lines: [ko("2D LiDAR와 휠 오도메트리로 점유 격자 지도를 그리는 SLAM 매퍼"), ko("외부 SLAM 라이브러리 없이 스캔 매칭·포즈 그래프를 C++17로 구현")] },
        {
            slug: "ros-mqtt-bridge",
            lines: [ko("ROS 그래프를 2초마다 스캔해 토픽·서비스를 MQTT와 자동 연결"), ko("토픽은 CDR 바이트 그대로, 서비스는 request_id를 붙인 JSON 봉투로 전달")],
        },
        { slug: "ros-teleop-twist", lines: [ko("키보드 원격 조종 노드: rclcpp 대신 micro-ROS용 rclc 위에 순수 C·pthread로 구현")] },
    ],
};

// The résumé and the site never disagree: every work project with a page has its lines here, and only those.
const careerSlugs: string[] = CAREER.flatMap((career: Career): readonly CareerProject[] => career.projects)
    .map((project: CareerProject): string | undefined => project.slug)
    .filter((slug: string | undefined): slug is string => slug !== undefined);
for (const slug of careerSlugs) {
    if (!RESUME.projects.some((entry: ResumeProject): boolean => entry.slug === slug)) {
        throw new Error(`resume: the work project "${slug}" has no lines in src/resume/data.ts`);
    }
}
for (const entry of RESUME.projects) {
    if (!careerSlugs.includes(entry.slug)) throw new Error(`resume: "${entry.slug}" is not a work project in CAREER`);
    if (entry.bullets.length < 2 || entry.bullets.length > 3) throw new Error(`resume: "${entry.slug}" has ${entry.bullets.length} lines - two to three`);
}
if (RESUME.side.length !== 4) throw new Error(`resume: ${RESUME.side.length} side projects - four`);
for (const entry of RESUME.side) {
    if (entry.lines.length < 1 || entry.lines.length > 2) throw new Error(`resume: side project "${entry.slug}" has ${entry.lines.length} lines - one or two`);
}

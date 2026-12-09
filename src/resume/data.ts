// What the résumé says, per job track (src/resume/schema.ts). Every line rests on the project's own pages
// (src/content/projects/ko) or its card in src/profile.ts - drafted from them and checked against them line by
// line on 2026-12-08; nothing here that the portfolio does not show. Korean first: English is added later
// (an empty English line fails the build only once English is printed, RESUME_LANGS).
import type { Career, CareerProject, Localized } from "../profile";
import { CAREER } from "../profile";
import type { ResumeData, ResumeProject, SideEntry, Track } from "./schema";
import { TRACKS, forTrack } from "./schema";

/** A line in Korean, its English still to come. */
const ko = (text: string): Localized => ({ ko: text, en: "" });

/** Lines shared by product and embedded; game takes the first of them (two for the dispatch link). */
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
    tracks: {
        product: {
            title: { ko: "Product Engineer", en: "Robotics Product Engineer" },
            headline: ko("무엇을 만들지 정하는 기획부터 구현까지, 맡은 제품을 끝까지 책임지는 엔지니어 {name}입니다."),
            summary: ko("로봇·모빌리티 소프트웨어 경력 {years}입니다. ROS 2 로봇 런타임부터 NestJS·PostgreSQL 관리 서버, React·Three.js 관제·원격 운전 화면까지 기획·설계·구현을 End-to-End로 맡고 있습니다. 수송 차량 운행 데이터를 AI 배차 엔진에 연결하는 3사 FMS 연동 구조를 설계하고 연동 ETL을 개발했습니다. 혼자 기획·설계한 제품을 Claude Code와 협업해 구현하며, 역할별 멀티 세션 협업을 운영합니다."),
            skillOrder: ["frontend", "backend", "robotics", "ai"],
            emphasis: [
                "End-to-End", "NestJS", "PostgreSQL", "React", "Three.js", "관제·원격 운전", "3사 FMS 연동", "Claude Code", "멀티 세션", "{years}",
                "3사 데이터 연동", "Python ETL", "OEE·CTE·FEE", "CAN 매니저", "TCP/IP", "React 관제 웹", "MQTT ↔ ROS 2", "GPS ↔ SLAM", "MQTT 브리징 노드",
            ],
        },
        embedded: {
            title: { ko: "Robotics Software Engineer (ROS 2 · Embedded Control)", en: "Robotics Software Engineer (ROS 2 · Embedded Control)" },
            headline: ko("ROS 2 기반 로봇과 실차의 내비게이션·제어를 직접 구현하는 엔지니어 {name}입니다."),
            summary: ko("로봇·모빌리티 소프트웨어 경력 {years}이며, 그중 실차·시뮬레이션 ROS 2 개발이 3년 이상입니다. navigation2 없이 코스트맵·경로 계획·BT 내비게이터를 C++17로 직접 구현한 AMR 내비게이션 스택(C++ 32,639줄)을 혼자 개발했습니다. 팀 개발 골프 카트에서는 SocketCAN CAN 매니저(1,707줄, 50ms 재전송·1초 워치독)를 작성했고, 이 제어 파이프라인으로 골프장 실차 주행 시험을 진행했습니다. GPS\u00a0↔\u00a0SLAM 좌표 정합 노드도 설계·구현했습니다."),
            skillOrder: ["robotics", "backend", "frontend", "ai"],
            emphasis: [
                "C++17", "ROS 2", "navigation2 없이", "SocketCAN", "CAN", "워치독", "epoll", "UART", "실차 주행 시험", "{years}",
                "50ms 재전송", "Ackermann", "TCP/IP", "MQTT ↔ ROS 2", "GPS ↔ SLAM", "MQTT 브리징 노드", "Python ETL",
            ],
            // By when each ended, newest first: the robot runtimes (going on), RES (2026.10), the navigation stack (2026.07), RCS (2026.04).
            currentOrder: ["robot-runtime", "res", "ros-amr-navigation", "ros-rcs"],
        },
        game: {
            title: { ko: "Product Engineer (Full-Stack · Real-Time 2D/3D)", en: "" },
            headline: ko("실시간 2D·3D 관제 화면부터 관리 서버, 데이터 ETL까지 맡은 제품을 끝까지 설계·구현하는 엔지니어 {name}입니다."),
            summary: ko("로봇·모빌리티 소프트웨어 경력 {years}입니다. 단일 React 소스로 웹·Electron·Android를 지원하는 다수 로봇 관제·2D/3D 시각화 도구 RES를 단독 기획·설계하고 Claude Code와 협업해 구현했습니다. REST 응답은 TanStack Query 캐시에, 로봇별 WebSocket 실시간 스트림은 Zustand store에 나눠 관리하고, NestJS·PostgreSQL 관리 서버도 개발했습니다. 실무에서는 K사 MSSQL 운행 DB 데이터를 Python ETL로 정제해 OEE·CTE·FEE 지표와 리포트를 자동 산출했고, 학생 때는 Spring Boot·AWS 웹 서비스의 백엔드를 전담했습니다."),
            skillOrder: ["frontend", "backend", "robotics", "ai"],
            emphasis: [
                "Three.js", "TanStack Query", "Zustand", "WebSocket", "NestJS", "PostgreSQL", "궤적 재생", "MQTT.js", "메시 재생성",
                "3사 데이터 연동", "Python ETL", "OEE·CTE·FEE", "MSSQL", "React 관제 웹", "CAN 매니저", "Spring Boot", "AWS", "{years}",
            ],
            sideSlugs: ["pictomaker"],
        },
    },
    skills: [
        { area: "robotics", label: { ko: "Robotics & Embedded", en: "Robotics & Embedded" }, items: ["ROS 2 (rclcpp · rclpy)", "rclc", "navigation2", "slam_toolbox", "BehaviorTree.CPP", "C++17", "C", "CMake", "SocketCAN", "UART", "epoll", "Gazebo", "GoogleTest"] },
        { area: "backend", label: { ko: "Backend & Data", en: "Backend & Data" }, items: ["NestJS", "Node.js", "PostgreSQL", "Vitest", "Python", "Pandas", "MSSQL", "MQTT", "WebSocket", "TCP/IP"] },
        { area: "frontend", label: { ko: "Frontend & 3D", en: "Frontend & 3D" }, items: ["TypeScript", "React", "Three.js", "React Three Fiber", "Zustand", "TanStack Query", "Electron", "Capacitor", "Qt 6", "MQTT.js"] },
        { area: "ai", label: { ko: "AI & Infra", en: "AI & Infra" }, items: ["Claude Code", "MCP", "Ollama", "Docker", "Linux (Ubuntu)", "Git"] },
    ],
    projects: [
        {
            slug: "robot-runtime",
            bullets: {
                product: [
                    ko("로봇별 C++17 런타임 VRR: core(REST 93개·navigation2 제어)와 stream(스트림 23종) 프로세스 분리"),
                    ko("실물 로봇 런타임 PRR(C#·ASP.NET Core·MSSQL): 구동 활성화·고장 해제 명령 API 명세, 계약 타입·시험 103건"),
                ],
                embedded: [
                    ko("로봇별 C++17·ROS 2 런타임 VRR: 제어(core)와 스트리밍(stream) 프로세스 분리"),
                    ko("로봇 1대 = 컨테이너 1개, ROS_DOMAIN_ID·GZ_PARTITION 분리로 시뮬레이션 로봇 6대 동시 운용"),
                    ko("실물 로봇 런타임 PRR(C#·ASP.NET Core): H/W Abstraction C++ SDK(CAN 드라이브·BMS·원격 I/O)를 브리지 노드로 ROS 2에 연결"),
                ],
                game: [
                    ko("로봇별 REST·WebSocket 런타임 VRR(C++17): API 93개·스트림 23종, 시뮬레이션 로봇 6대 동시 운용"),
                ],
            },
        },
        {
            slug: "res",
            bullets: {
                product: [
                    ko("다수 로봇 생존·신원 확인: 5초 폴링·2회 연속 실패 OFFLINE·플리트 단위 신원 판정 NestJS 서버 개발"),
                    ko("단일 React 소스(플랫폼 분기 코드 0줄)로 웹·Electron(Linux)·Android 에뮬레이터 실행 검증"),
                    ko("단독 기획·설계 후 Claude Code 협업 구현: 커밋 676개 중 601개 공동 작성, 설계·구현 문서 73편"),
                ],
                embedded: [
                    ko("rosbridge 제거 후 VRR stream WebSocket 전환, QoS·토픽·메시지 타입을 VRR 소유로 일원화"),
                    ko("P·R·N·D 기어 게이트로 cmd_vel 20Hz 발행 제어, 정지 후 600ms만 0 twist 발행해 명령 충돌 방지"),
                ],
                game: [
                    ko("2D 지도·3D 월드(Three.js) 실시간 관제: REST는 TanStack Query, 로봇별 WebSocket 스트림은 Zustand로 분리"),
                    ko("주행 이력 화면: 궤적 재생(Replay) 슬라이더·지도 위 복구 위치 표시·여러 건 지표 비교·CSV 내보내기"),
                    ko("NestJS 관리 서버: 5초 폴링·2회 연속 실패 OFFLINE 판정, unknown은 통과로 치지 않는 출발 전 점검"),
                ],
            },
        },
        {
            slug: "ros-rcs",
            bullets: {
                product: [
                    ko("ROS 비종속 운영 콘솔 개발: 브라우저 MQTT.js로 브로커 직접 연결, 지도·경로·스캔 3D 시각화"),
                    ko("단일 React 화면을 웹·Electron 공용으로 제공, Electron은 preload·IPC 없는 셸로 한정"),
                    ko("3D 지도 책상 이중 표시 해결: 실제 벽면 오버레이로 원인 규명, 격자 원점·해상도 변경 시 메시 재생성"),
                ],
                embedded: [
                    ko("로봇 측 MQTT 서버 v2 규격 정합: 명령·결과 토픽 /amr/{robot_id} 통일, 명령별 수락·거부 수신"),
                    ko("가상 조이스틱 motion/command 발행: 상한 0.18m/s·1.2rad/s, 미세 조작용 1.35제곱 곡선 적용"),
                ],
                game: [
                    ko("지도·코스트맵·경로·LiDAR·TF 3D 운영 콘솔: 브라우저 MQTT.js로 브로커 직접 연동, 웹·Electron 공용"),
                    ko("3D 지도 책상 이중 표시 규명: 실제 벽면과 겹쳐 비교해 원인 파악, 격자 원점·해상도 변경 시 메시 재생성"),
                ],
            },
        },
        {
            slug: "ros-amr-navigation",
            bullets: {
                product: [
                    ko("navigation2 의존 없이 코스트맵·A*·BT 내비게이터·복구·모션 제어를 C++17로 직접 구현(17개 패키지)"),
                    ko("Qt 6 운영 앱과 MQTT 로봇 API(텔레메트리 21개·명령 9종) 개발, 원격 콘솔 RCS와 연동"),
                    ko("규칙 우선 자연어 명령 처리기 개발: 로컬 LLM 응답은 안내 전용, 직접 속도 명령 기본 비활성화"),
                ],
                embedded: [
                    ko("navigation2 의존 없이 코스트맵·A*·BT 내비게이터·복구·모션 제어를 C++17로 직접 구현(17개 패키지)"),
                    ko("Gazebo 실시간 매핑 중 7개 경유점 순환 주행 확인: Lifecycle 순차 기동·코스트맵 재구성"),
                    ko("주행 경로 막힘 시 보고 주체별 단계적 복구 전략(최대 4회)·전방 0.22m 스캔 안전 게이트 구현"),
                ],
                game: [
                    ko("navigation2 의존 없이 코스트맵·A*·BT 내비게이터·복구·모션 제어를 C++17로 직접 구현(17개 패키지)"),
                    ko("Qt 6 운영 앱과 MQTT 로봇 API(텔레메트리 21개·명령 9종) 개발, 원격 콘솔 RCS와 연동"),
                ],
            },
        },
        {
            slug: "mn-fms-dispatch",
            bullets: {
                product: FMS,
                embedded: FMS,
                game: FMS.slice(0, 2),
            },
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
            bullets: {
                product: [
                    ko("M사 골프 카트(골프장 실차 시험) 팀 개발에서 SocketCAN 기반 CAN 매니저(can_manager) 작성"),
                    ko("모터·배터리·구동·주행거리계 프레임 4종을 단일 차량 상태 토픽으로 통합, 가속·조향·제동 CAN 인코딩"),
                    ko("비공개 차량 CAN 정의를 코드에서 분리, CAN id·factor·offset YAML 파라미터 수신 구조 설계"),
                ],
                embedded: [
                    ko("가속·제동 명령 1초 끊김 시 송신 중단, 50ms 재전송·워치독 CAN 송신 루프 설계·구현"),
                    ko("커널 ID 필터 수신·장치 오류 시 2초 뒤 재연결, 노드 3개 공용 SocketCAN 라이브러리 재작성"),
                    ko("/cmd_vel → PID 속도·Ackermann 조향각 모션 컨트롤러 리팩터링, 조향각 변환 클래스 작성"),
                ],
                game: [ko("M사 골프 카트 팀 개발: SocketCAN CAN 매니저 작성, 50ms 재전송·1초 명령 끊김 시 송신 중단")],
            },
        },
        {
            slug: "wavem-delivery-trial",
            bullets: {
                product: [
                    ko("TCP/IP 관제 명령을 ROS 2 작업으로 변환해 지시부터 완료 보고까지 연결하는 통합 컨트롤러 개발"),
                    ko("MQTT 관제 인터페이스·메시지 포맷 정의로 실내 시험에서 실외와 같은 작업 흐름 재현"),
                    ko("차량 GPS 위치와 작업 진행 상태를 실시간 시각화하는 React 관제 웹 개발"),
                ],
                embedded: [
                    ko("TCP/IP 관제 명령을 ROS 2 작업으로 변환해 지시부터 완료 보고까지 연결하는 통합 컨트롤러 개발"),
                    ko("MQTT 관제 인터페이스·메시지 포맷 정의로 실내 시험에서 실외와 같은 작업 흐름 재현"),
                    ko("명령 처리·전송·결과 보고 단계별 예외 처리·로깅 구조 수립, Docker 통합 실행 환경 설계"),
                ],
                game: [
                    ko("차량 GPS 위치와 작업 진행 상태를 실시간 시각화하는 React 관제 웹 개발"),
                    ko("TCP/IP 관제 명령을 ROS 2 작업으로 변환해 지시부터 완료 보고까지 연결하는 통합 컨트롤러 개발"),
                ],
            },
        },
        {
            slug: "wavem-5g-vehicle",
            bullets: { product: FIVE_G, embedded: FIVE_G, game: FIVE_G.slice(0, 1) },
        },
        {
            slug: "ros-gps-slam-conversion",
            bullets: { product: GPS_SLAM, embedded: GPS_SLAM, game: GPS_SLAM.slice(0, 1) },
        },
        {
            slug: "wavem-ugv",
            bullets: {
                product: [
                    ko("Android 태블릿 관제와 ROS 2 Foxy 차량 간 양방향 제어용 MQTT 브리징 노드 설계·구현"),
                    ko("launch 자동화·파라미터 관리 체계 도입으로 개발·시험·실차 운영 환경 기동 일원화"),
                ],
                embedded: [
                    ko("Android 태블릿 관제와 ROS 2 Foxy 차량 간 양방향 제어용 MQTT 브리징 노드 설계·구현"),
                    ko("goal·피드백·결과 흐름으로 완료뿐 아니라 중단·예외도 관제에 보고하는 자율주행 제어 노드 구성"),
                ],
                game: [ko("Android 태블릿 관제와 ROS 2 Foxy 차량 간 양방향 제어용 MQTT 브리징 노드 설계·구현")],
            },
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
        {
            slug: "pictomaker",
            lines: [
                ko("2022 한이음 ICT 멘토링 3인 팀(공모전 입선): Spring Boot·Java 11 백엔드 2,803줄 단독 개발"),
                ko("Spring Security·JWT·OAuth2 소셜 로그인, REST API 15개, AWS EC2·RDS·S3 배포"),
            ],
            tracks: ["game"],
        },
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
    for (const track of TRACKS) {
        const lines: readonly Localized[] = forTrack(entry.bullets, track);
        const min: number = track === "game" ? 1 : 2;
        if (lines.length < min || lines.length > 3) throw new Error(`resume: "${entry.slug}" (${track}) has ${lines.length} lines - ${min === 1 ? "one" : "two"} to three`);
    }
}
/** The side projects one track shows: its own pick (sideSlugs) in that order, else every one meant for it. */
export function sideFor(track: Track): readonly SideEntry[] {
    const picked: readonly string[] | undefined = RESUME.tracks[track].sideSlugs;
    if (picked === undefined) return RESUME.side.filter((entry: SideEntry): boolean => (entry.tracks ?? ["product", "embedded"]).includes(track));
    return picked.map((slug: string): SideEntry => {
        const entry: SideEntry | undefined = RESUME.side.find((side: SideEntry): boolean => side.slug === slug);
        if (entry === undefined) throw new Error(`resume: ${track}'s sideSlugs names "${slug}", which has no side lines`);
        return entry;
    });
}
for (const track of TRACKS) {
    const count: number = sideFor(track).length;
    const [min, max]: readonly [number, number] = track === "game" ? [1, 4] : [4, 4];
    if (count < min || count > max) throw new Error(`resume: ${track} shows ${count} side projects - ${min === max ? String(min) : `${min} to ${max}`}`);
}
for (const entry of RESUME.side) {
    if (entry.lines.length < 1 || entry.lines.length > 2) throw new Error(`resume: side project "${entry.slug}" has ${entry.lines.length} lines - one or two`);
}
for (const track of TRACKS) {
    const order: readonly string[] | undefined = RESUME.tracks[track].currentOrder;
    const current: string[] = (CAREER[0]?.projects ?? []).flatMap((project: CareerProject): string[] => (project.slug === undefined ? [] : [project.slug]));
    if (order !== undefined && [...order].sort().join() !== [...current].sort().join()) {
        throw new Error(`resume: ${track}'s currentOrder must list the current company's jobs - ${current.join(", ")}`);
    }
}

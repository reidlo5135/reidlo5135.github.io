// Research & side projects, page p38: every project of the site's research & side grid (src/projects.ts
// sideProjectsIn - the non-draft pages no work card owns: ros-follow-navigation, ros-slam-mapper,
// ros-teleop-twist, ros-mqtt-bridge, pictomaker) on one page. Every fact is from the page named above its card.
import type { GroupSlides } from "../pdf-deck";

export const slides: GroupSlides = {
    "side-summary": {
        layout: "one",
        title: { ko: "연구 / 사이드 프로젝트", en: "Research / side projects" },
        blocks: [
            {
                kind: "lead",
                text: {
                    ko: "단독 설계·구현 ROS 2 패키지 넷과 3인 학생 팀 웹 서비스의 백엔드",
                    en: "Four ROS 2 packages designed and built alone, and the back end of a three-student team's web service",
                },
            },
            {
                kind: "cards",
                columns: 3,
                items: [
                    // src/content/projects/ko/ros-follow-navigation.md: frontmatter (period 2026-07, role, kpis 3,251줄 ·
                    // 6개 · 63개), "결정 기록" (스캔마다 반응하는 국소 추종; 비용순 탐욕 배정으로 ID 잇기; _core 분리),
                    // "추종 제어와 안전 장치" (the six-row table: 0.18 m/s, 0.22 m among them).
                    {
                        slug: "ros-follow-navigation",
                        tag: { ko: "2026.07 · C++17 · ROS 2 Humble · 단독", en: "2026.07 · C++17 · ROS 2 Humble · solo" },
                        title: { ko: "ros-follow-navigation — LaserScan 하나로 하는 물체 추종", en: "ros-follow-navigation — object following on one LaserScan" },
                        body: {
                            ko: "navigation2·SLAM·지도 없이 스캔마다 검출·ID 추적·P 제어. ID는 등속 예측 + 비용순 탐욕 배정, 대상 상실 시 0.5초 뒤 재획득·2.0초 초과 시 중단. 속도 상한 0.18 m/s·전방 안전 영역 0.22 m 등 안전 장치 6종, 로직은 _core 라이브러리로 떼어 GoogleTest. C++ 3,251줄 · 패키지 6개 · 파라미터 63개",
                            en: "No navigation2, SLAM or map: detection, ID tracking and P control per scan; a lost target reacquired after 0.5 s, aborted past 2.0 s. Six safety guards (0.18 m/s cap, 0.22 m front zone); logic in _core libraries under GoogleTest. 3,251 lines of C++ · 6 packages · 63 parameters",
                        },
                    },
                    // src/content/projects/ko/ros-slam-mapper.md: frontmatter (period 2026-04, kpis 2,705줄 · 6개 · 94개),
                    // "무엇을 위한 패키지인가" (SlamMapper 1,621줄), "결정 기록" (AMR 0.14.4 기준선 고정),
                    // "키프레임과 루프 클로저" (거짓 루프 방지 우선), "포즈 그래프 최적화와 다시 그리기" (반복 완화 20번).
                    {
                        slug: "ros-slam-mapper",
                        tag: { ko: "2026.04 · C++17 · ROS 2 Humble · 단독", en: "2026.04 · C++17 · ROS 2 Humble · solo" },
                        title: { ko: "ros-slam-mapper — 외부 SLAM 라이브러리 없는 2D LiDAR SLAM", en: "ros-slam-mapper — 2D LiDAR SLAM with no SLAM library" },
                        body: {
                            ko: "AMR 스택 안 1,621줄 SlamMapper 클래스 하나를 slam_ 패키지 6개로 분리, 0.14.4 기준선 고정 후 개선. 스캔 매칭 프론트엔드와 포즈 그래프 백엔드(외부 그래프 라이브러리 없는 반복 완화 20회) 직접 구현, 루프 클로저는 거짓 루프 방지를 재현율보다 우선. C++ 2,705줄 · 파라미터 94개",
                            en: "The AMR stack's single 1,621-line SlamMapper class split into six slam_ packages, the 0.14.4 behaviour pinned as the baseline first. Scan-matching front end and pose-graph back end written by hand (20 relaxation passes, no graph library); loop closure puts rejecting false loops before recall. 2,705 lines of C++ · 94 parameters",
                        },
                    },
                    // src/content/projects/ko/ros-teleop-twist.md: frontmatter (period 2026-03, kpis 1,215줄 · 3개 · 6개),
                    // the opening paragraphs (rclc, micro-ROS, pthread), "무엇을 위한 패키지인가" (three threads),
                    // "범위와 제약" (isatty).
                    {
                        slug: "ros-teleop-twist",
                        tag: { ko: "2026.03 · C · rclc · 단독", en: "2026.03 · C · rclc · solo" },
                        title: { ko: "ros-teleop-twist — 순수 C로 짠 키보드 원격 조종", en: "ros-teleop-twist — keyboard teleop in plain C" },
                        body: {
                            ko: "rclcpp·rclpy 대신 micro-ROS에서도 쓰는 C 클라이언트 라이브러리 rclc 위에 작성. 메인·키보드 리스너·rclc executor 세 스레드를 pthread로 직접 분리하고 mutex로 속도 상태 공유, isatty로 터미널·로그 출력 모드 구분. C 1,215줄 · 파라미터 6개",
                            en: "Built on rclc, the C client library micro-ROS also uses, instead of rclcpp or rclpy. Main, keyboard-listener and rclc executor threads split by hand with pthread, the velocity state behind a mutex, and isatty choosing terminal or log output. 1,215 lines of C · 6 parameters",
                        },
                    },
                ],
            },
            {
                kind: "cards",
                columns: 2,
                items: [
                    // src/content/projects/ko/ros-mqtt-bridge.md: frontmatter (period 2026-04, kpis 1,000줄 · 19개),
                    // "무엇을 위한 패키지인가" (2초마다 스캔, CDR 바이트, base64 JSON 봉투), "결정 기록".
                    {
                        slug: "ros-mqtt-bridge",
                        tag: { ko: "2026.04 · Python · rclpy · MQTT 3.1.1 · 단독", en: "2026.04 · Python · rclpy · MQTT 3.1.1 · solo" },
                        title: { ko: "ros-mqtt-bridge — ROS 그래프를 탐색해 MQTT와 잇는 동적 브리지", en: "ros-mqtt-bridge — a dynamic bridge that finds the ROS graph and joins it to MQTT" },
                        body: {
                            ko: "이을 대상을 설정 파일이 아닌 그래프가 결정, 2초마다 탐색해 찾은 토픽·서비스의 연결 생성·삭제. 토픽은 JSON 변환 없이 ROS 직렬화(CDR) 바이트 그대로, 서비스는 request_id를 붙인 JSON 봉투. 소스 1,000줄 · 파라미터 19개",
                            en: "The graph, not a config file, decides what is bridged: a scan every 2 s creates and removes links for the topics and services found. Topics carry the ROS-serialized (CDR) bytes untouched, services a JSON envelope with a request_id. 1,000 lines · 19 parameters",
                        },
                    },
                    // src/content/projects/ko/pictomaker.md: frontmatter (period 2022-03 ~ 2022-11, role, summary 입선,
                    // kpis 2,803줄 · 15개 · 3곳), "한눈에 보는 구조" (jar 하나, STATELESS JWT, AWS RDS · S3).
                    {
                        slug: "pictomaker",
                        tag: { ko: "2022.03 – 11 · Java · Spring Boot · 3인 팀 백엔드 단독", en: "2022.03 – 11 · Java · Spring Boot · back end alone in a team of three" },
                        title: { ko: "picTOMaker — 몸 동작으로 픽토그램을 만드는 웹 서비스", en: "picTOMaker — a web service that turns a pose into a pictogram" },
                        body: {
                            ko: "세션 없는 JWT 인증과 Google·Kakao·Naver OAuth2, REST API 15개, React 빌드까지 jar 하나로 배포, AWS EC2·RDS·S3 운영. 백엔드 Java 2,803줄 전부 직접 작성, 한이음 ICT 멘토링 공모전 입선",
                            en: "Stateless JWT auth with Google, Kakao and Naver OAuth2, 15 REST APIs, the React build shipped in the same jar, run on AWS EC2, RDS and S3. All 2,803 lines of back-end Java written by me; an honorable mention in the Hanium ICT mentoring contest",
                        },
                    },
                ],
            },
            // The decisions and trade-offs, from each page's "결정 기록": ros-follow-navigation.md (비용순 탐욕 배정으로
            // ID 잇기), ros-slam-mapper.md (다음 개선 대상을 포즈에서 지도 그리기로), ros-mqtt-bridge.md (토픽 페이로드는
            // JSON이 아닌 직렬화 바이트), ros-teleop-twist.md (키 입력은 /dev/tty부터).
            {
                kind: "table",
                title: { ko: "결정과 감수한 트레이드오프", en: "Decisions and the trade-offs taken" },
                header: [
                    { ko: "프로젝트", en: "Project" },
                    { ko: "결정", en: "Decision" },
                    { ko: "감수한 트레이드오프", en: "Trade-off" },
                ],
                rows: [
                    [
                        { ko: "ros-follow-navigation", en: "ros-follow-navigation" },
                        { ko: "Hungarian 할당·칼만 필터 대신 등속 예측 + 비용순 탐욕 배정으로 스캔마다 ID 연결", en: "Constant-velocity prediction and greedy cheapest-first matching, over Hungarian and Kalman" },
                        { ko: "물체가 엇갈리거나 몰릴 때 ID 교체 가능성", en: "IDs may swap when objects cross or crowd" },
                    ],
                    [
                        { ko: "ros-slam-mapper", en: "ros-slam-mapper" },
                        { ko: "0.2.2 점수 모델 조정 2회 되돌림, 0.2.1을 포즈 기준선으로 고정하고 작업 지도·표시 지도 분리", en: "0.2.2's two score-model changes reverted; 0.2.1 pinned as the pose baseline, working and shown maps split" },
                        { ko: "포즈 기준선이 굳을 때까지 점수 모델 실험 보류", en: "Score-model work held until the pose baseline is firm" },
                    ],
                    [
                        { ko: "ros-mqtt-bridge", en: "ros-mqtt-bridge" },
                        { ko: "토픽 페이로드는 JSON 대신 ROS 직렬화 바이트, 어떤 타입이든 같은 코드로 전달", en: "Topic payloads as ROS-serialized bytes, not JSON: every type goes through the same code" },
                        { ko: "MQTT 쪽 클라이언트도 같은 직렬화와 토픽별 타입 정보 필요", en: "MQTT clients must know the serialization and each topic's type" },
                    ],
                    [
                        { ko: "ros-teleop-twist", en: "ros-teleop-twist" },
                        { ko: "/dev/tty를 먼저 열고 표준 입력은 대체로, ros2 launch에서도 키 입력", en: "/dev/tty first, standard input as fallback: keys read under ros2 launch too" },
                        { ko: "직접 연 /dev/tty는 터미널 복원 때 닫도록 별도 관리", en: "The /dev/tty it opens must be closed on terminal restore" },
                    ],
                ],
            },
        ],
    },
};

// Robot Control System, page p23 (p22 is its card): the MQTT.js structure (left) and the doubled-desk
// troubleshooting on the 3D map (right). No before/after stills of the desks exist, so the case is told in
// callouts, not keyframes.
import type { GroupSlides } from "../pdf-deck";

export const slides: GroupSlides = {
    // Left - structure: src/content/projects/ko/ros-rcs.md, "02 설계 의도" (mermaid and its bullets, lines
    // 69-100) and "03 구현 과정" module table (lines 123-128); 29 topics = 12 + 9 + 8 (lines 97, 128, 226).
    // Right - the case: src/profile.ts TROUBLESHOOTING[0] "RCS 지도에서 책상이 이중으로 보인 문제"
    // (symptom, trace, cause, fix, result), also src/resume/data.ts line 62; the principle from src/profile.ts
// "근거 기반 검증" (line 399). Left bullets 5-6: ros-rcs.md lines 99 (on-demand rendering) and 108 (trade-off).
    // Lead: ros-rcs.md lines 47-49 ("01 기획 의도": no ROS knowledge needed, the same console in a browser and on the
    // desktop) and the TROUBLESHOOTING trace.
    "rcs-structure": {
        layout: "two",
        ratio: "3:2",
        title: { ko: "MQTT.js 직결 구조와 3D 지도 책상 이중 표시 해결", en: "MQTT.js straight to the broker, and the doubled desks on the 3D map" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "ROS 환경 없이 브라우저·데스크톱에서 같은 화면으로 쓰는 단일 React 콘솔, 렌더링 결함은 실제 벽면과 겹쳐 보며 추적",
                    en: "One React console, the same in a browser or on the desktop, with no ROS knowledge needed; a rendering fault traced by laying the screen over the real walls",
                },
            },
        ],
        left: [
            {
                kind: "mermaid",
                title: { ko: "구조", en: "Structure" },
                source: {
                    ko: [
                        "flowchart LR",
                        '    desktop["apps/desktop<br/>Electron 셸"]',
                        '    web["apps/web<br/>브라우저"]',
                        '    ui["packages/ui<br/>React · Three.js · MQTT.js"]',
                        '    proto["packages/protocol<br/>토픽 29개"]',
                        '    broker["MQTT 브로커"]',
                        '    robot["로봇 측<br/>MQTT 서버 · ROS 2"]',
                        "    desktop --> ui",
                        "    web --> ui",
                        "    ui --> proto",
                        '    ui <-->|"WebSocket"| broker',
                        "    broker <--> robot",
                    ].join("\n"),
                    en: [
                        "flowchart LR",
                        '    desktop["apps/desktop<br/>Electron shell"]',
                        '    web["apps/web<br/>browser"]',
                        '    ui["packages/ui<br/>React · Three.js · MQTT.js"]',
                        '    proto["packages/protocol<br/>29 topics"]',
                        '    broker["MQTT broker"]',
                        '    robot["Robot-side<br/>MQTT server · ROS 2"]',
                        "    desktop --> ui",
                        "    web --> ui",
                        "    ui --> proto",
                        '    ui <-->|"WebSocket"| broker',
                        "    broker <--> robot",
                    ].join("\n"),
                },
            },
            // ros-rcs.md lines 226-227 (규모: 토픽 29개 = 12 · 9 · 8, 토글 레이어 10개, 카메라 모드 3개).
            {
                kind: "kpis",
                items: [
                    { value: { ko: "29개", en: "29" }, label: { ko: "MQTT 토픽 (시각화 12 · 명령 9 · 결과 8)", en: "MQTT topics (12 visual, 9 command, 8 result)" } },
                    { value: { ko: "10개", en: "10" }, label: { ko: "3D 장면의 개별 토글 레이어", en: "3D scene layers, each toggled" } },
                    { value: { ko: "3개", en: "3" }, label: { ko: "카메라 모드", en: "Camera modes" } },
                ],
            },
            {
                kind: "bullets",
                items: [
                    {
                        ko: "화면은 ROS에 직접 연결하지 않음: MQTT.js가 WebSocket으로 브로커에 접속, ROS 2 연동은 로봇 측 MQTT 서버 담당",
                        en: "The screen never touches ROS: MQTT.js reaches the broker over WebSocket; the robot-side MQTT server handles ROS 2",
                    },
                    {
                        ko: "Electron은 창 하나만 띄우는 얇은 셸: preload·IPC 없이 웹과 같은 화면 로드",
                        en: "Electron is a thin shell with one window: no preload, no IPC, the same page as the web app",
                    },
                    {
                        ko: "토픽은 한 표에 /amr/{robot_id}/... 패턴으로 통일",
                        en: "Every topic in one table, on the /amr/{robot_id}/... pattern",
                    },
                    {
                        ko: "수신 메시지는 프레임당 한 번 반영, 3D 장면은 카메라 이동·데이터 갱신 때만 그리고 바뀐 레이어만 재구성",
                        en: "Messages batched into one update a frame; the 3D scene draws only on camera moves or new data and rebuilds only changed layers",
                    },
                    {
                        ko: "감수한 트레이드오프: 데스크톱 앱의 파일 접근·로컬 설정 저장 미사용, 토픽 설정은 브라우저 저장소에만 보관",
                        en: "Trade-off: the desktop app gives up file access and local settings; topic settings stay in browser storage",
                    },
                ],
            },
        ],
        right: [
            {
                kind: "callout",
                tone: "fail",
                title: { ko: "증상", en: "Symptom" },
                body: {
                    ko: "주행 녹화 중 RCS 3D 화면의 지도에서 책상이 두 겹으로 표시",
                    en: "While a drive was recorded, the desks on the RCS 3D map showed up twice",
                },
            },
            {
                kind: "bullets",
                title: { ko: "추적 · 원인", en: "Trace and cause" },
                items: [
                    {
                        ko: "SLAM 지도(/map)만으로는 설명 불가, 렌더링 화면을 월드의 실제 벽면과 겹쳐 비교",
                        en: "The SLAM map (/map) alone did not explain it, so the rendered screen was laid over the world's real walls",
                    },
                    {
                        ko: "지도 자체는 정상, 원인은 SLAM이 아닌 화면 코드",
                        en: "The map itself was right: the cause was the screen code, not SLAM",
                    },
                    {
                        ko: "같은 크기의 격자가 들어오면 픽셀만 교체하는 구조",
                        en: "A grid of the same size only had its pixels swapped",
                    },
                    {
                        ko: "크기가 고정된 채 따라 움직이는 지역 코스트맵 창이 처음 받은 자리에 계속 그려짐",
                        en: "So the fixed-size rolling local costmap stayed drawn where it first arrived",
                    },
                ],
            },
            {
                kind: "callout",
                tone: "note",
                title: { ko: "수정", en: "Fix" },
                body: {
                    ko: "격자의 원점이나 해상도가 바뀌면 메시를 다시 생성",
                    en: "The mesh is rebuilt when the grid's origin or resolution changes",
                },
            },
            {
                kind: "callout",
                tone: "result",
                title: { ko: "결과", en: "Result" },
                body: {
                    ko: "다시 녹화한 주행에서 지역 코스트맵이 로봇을 따라 그려지고 책상도 한 겹으로 표시",
                    en: "In the drive recorded again, the local costmap followed the robot and each desk showed once",
                },
            },
            {
                kind: "callout",
                tone: "note",
                title: { ko: "원칙: 근거 기반 검증", en: "Principle: proof, not reports" },
                body: {
                    ko: "텍스트 보고가 아닌 스크린샷·실측 데이터·오버레이 비교로 확인한 결과만 완료로 인정",
                    en: "Only what a screenshot, a measurement or an overlay shows counts as done",
                },
            },
        ],
        bottom: [{ kind: "webRef", slug: "ros-rcs" }],
    },
};

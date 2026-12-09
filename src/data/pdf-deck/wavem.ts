// (주)웨이브엠, the detail pages after each project card: the golf cart's CAN manager (p31) and its control
// and safety logic (p32), the delivery trial (p34), and client H's two unmanned vehicles - GPS <-> SLAM and the
// UGV - as one page (p36). The 5G project (p37) is its card alone.
//
// Sources (fact check): src/content/projects/ko/{ros-vehicle-control, ros-vehicle-control-design,
// wavem-delivery-trial, ros-gps-slam-conversion, wavem-ugv}.md (no en pages for these) and the (주)웨이브엠 entry
// of CAREER plus the golf cart and GPS <-> SLAM cases of TROUBLESHOOTING in src/profile.ts. The client's
// screens and footage are withheld (NDA "footage"), and the vehicle's CAN ids and factors are not public: none
// of them is named here. The cards' own pictures (wavem/mgc, wavem/kec) are not shown again.
import type { GroupSlides } from "../pdf-deck";

export const slides: GroupSlides = {
    // p31 - the CAN manager, the part I wrote (can_manager: "작성", team codebase).
    // KPIs: ros-vehicle-control.md front matter kpis (1,707줄 · 10개 파일), "규모" (can_manager 76 parameters),
    //       ros-vehicle-control-design.md "한눈에" (50ms loop and status, 20Hz, 1.0s).
    // Table: ros-vehicle-control-design.md "ROS ↔ CAN 브리지" table + "인코딩과 디코딩", "한눈에" CAN row
    //        (송신 프레임 3종 · 수신 프레임 4종);
    //        ros-vehicle-control.md "03 · ROS와 CAN 사이의 다리".
    // ADRs: ros-vehicle-control.md "결정 기록 · 명령 프레임의 송신 시점", "비공개 CAN 정의의 처리".
    // Callouts: ros-vehicle-control.md "ROS와 CAN 사이의 다리" (no frame before the first command, loop.trigger),
    //           "설계 의도" 실행기 bullet (2 s retry) and "CAN 공용 라이브러리" (2 s reopen, two channels on one epoll).
    "golfcart-can": {
        layout: "two",
        ratio: "3:2",
        title: { ko: "CAN 매니저 — ROS 2 ↔ 차량 CAN 양방향 브리지", en: "The CAN manager — a two-way bridge between ROS 2 and the vehicle's CAN" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "상위 모듈은 /cmd_vel 발행만, CAN 프레임 변환과 차량 상태 수집은 CAN 소켓을 여는 노드 한 곳",
                    en: "Upper modules only publish /cmd_vel; one node, the only one that opens the CAN socket, encodes frames and gathers the vehicle's state",
                },
            },
            {
                kind: "kpis",
                items: [
                    { value: { ko: "1,707줄", en: "1,707 lines" }, label: { ko: "can_manager C++ 작성 · 파일 10개", en: "can_manager C++ written · 10 files" } },
                    { value: "50ms", label: { ko: "명령 송신 루프 · 상태 발행(20Hz)", en: "Command loop · status at 20 Hz" } },
                    { value: "1.0s", label: { ko: "명령 끊김 판정 워치독", en: "Lost-command watchdog" } },
                    { value: { ko: "76개", en: "76" }, label: { ko: "can_manager 파라미터 · CAN id·factor·offset", en: "can_manager parameters: id, factor, offset" } },
                ],
            },
        ],
        left: [
            {
                kind: "table",
                title: { ko: "R2C · C2R — 두 방향 모두 캐시 경유", en: "R2C and C2R — both ways through a cache" },
                header: [
                    { ko: "", en: "" },
                    { ko: "R2C · ROS → CAN", en: "R2C · ROS → CAN" },
                    { ko: "C2R · CAN → ROS", en: "C2R · CAN → ROS" },
                ],
                rows: [
                    [
                        { ko: "입구", en: "In" },
                        { ko: "가속·조향·제동·본체 명령 토픽 4개", en: "Four command topics: throttle, steering, brake, body" },
                        { ko: "상태 프레임 4종, 커널 CAN 필터에 등록한 id만", en: "Four status frames; kernel-filtered ids only" },
                    ],
                    [
                        { ko: "처리", en: "Work" },
                        { ko: "명령 저장 → 50ms 루프, raw = (값 − offset) / factor", en: "Kept; the 50 ms loop: raw = (value − offset) / factor" },
                        { ko: "16비트 바이트 순서 정리 → raw × factor + offset", en: "Byte swap, then raw × factor + offset" },
                    ],
                    [
                        { ko: "출구", en: "Out" },
                        { ko: "8바이트 클래식 CAN 프레임 3종, 조향각 ±30° 제한", en: "Three 8-byte CAN frames, steering clamped to ±30°" },
                        { ko: "50ms마다 VehicleStatus 하나로 발행", en: "One VehicleStatus every 50 ms" },
                    ],
                ],
            },
            {
                kind: "adr",
                title: { ko: "비공개 CAN 정의(DBC)의 처리", en: "The private CAN definition (DBC)" },
                question: { ko: "공개할 수 없는 DBC와 거기서 만든 패키지의 저장소 위치", en: "Where do the DBC and the packages made from it live?" },
                why: {
                    ko: "can_msgs·can_dbc는 공개 저장소에서 제외, CAN id·factor·offset은 코드 대신 YAML 파라미터",
                    en: "can_msgs and can_dbc kept out of the public repo; CAN ids, factors, offsets in YAML",
                },
                tradeoff: {
                    ko: "공개 저장소만으로는 빌드 불가, 차량별 can_msgs·can_dbc를 함께 넣어야 빌드",
                    en: "The public repo alone does not build: each vehicle's can_msgs and can_dbc go in with it",
                },
            },
        ],
        right: [
            {
                kind: "adr",
                title: { ko: "명령 프레임의 송신 시점", en: "When command frames go out" },
                question: { ko: "메시지 도착마다 송신 vs 정해진 주기 송신", en: "Send on every message, or on a fixed tick?" },
                why: {
                    ko: "도착에 맡기면 메시지가 끊길 때 프레임도 끊기고 알아챌 곳 부재 — 50ms 루프의 마지막 명령 재송신, 1.0s 넘게 새 명령이 없으면 송신 중지",
                    en: "Waiting on messages, frames would stop unnoticed: the 50 ms loop resends the last command, stopping after 1.0 s without a new one",
                },
            },
            {
                kind: "callout",
                tone: "note",
                title: { ko: "첫 명령 전 · 즉시 송신 모드", en: "Before the first command · send-at-once mode" },
                body: {
                    ko: "첫 명령 도착 전에는 프레임 송신 없음, 루프 모드(loop.trigger)를 끄면 구독 콜백에서 즉시 송신",
                    en: "No frame goes out before the first command; with the loop mode (loop.trigger) off, the callback sends at once",
                },
            },
            {
                kind: "callout",
                tone: "result",
                title: { ko: "CAN 장치 오류 복구", en: "Recovering from CAN device errors" },
                body: {
                    ko: "채널이 열릴 때까지 2초마다 재시도, 장치 오류 시 소켓을 닫고 2초 뒤 재연결 — 채널 두 개까지 epoll 하나로 수신",
                    en: "Retries every 2 s until the channel opens; on a device error the socket is closed and reopened 2 s later; up to two channels on one epoll",
                },
            },
        ],
        bottom: [{ kind: "webRef", slug: "ros-vehicle-control" }],
    },
    // p32 - motion control, the geofence slow-down and the distance check.
    // Left: ros-vehicle-control.md "03 · /cmd_vel을 차량 명령으로", "비상정지"; ros-vehicle-control-design.md
    //       "오류 처리와 안전 장치" (제동 우선, 조향 제한); ADR: ros-vehicle-control.md "결정 기록 · 지오펜스
    //       감속 명령의 경로". Right: ros-vehicle-control.md "지오펜스 자동 감속" table and the line under it.
    // Right callout and bottom: ros-vehicle-control.md "주행 거리 검증" (0.1 km/h start and stop, the table, the
    //       Kalman line and what the report holds).
    "golfcart-control": {
        layout: "two",
        title: { ko: "모션 컨트롤러 · 지오펜스 자동 감속 · 주행 거리 검증", en: "Motion control, the geofence slow-down and the distance check" },
        left: [
            {
                kind: "bullets",
                title: { ko: "/cmd_vel → 속도·조향 명령 (motion_controller 리팩터링)", en: "/cmd_vel → speed and steering (motion_controller, refactored)" },
                items: [
                    {
                        ko: "선속도 1.2m/s 상한 → km/h 목표, PID(Kp 0.5 · Ki 0.1 · Kd 0.01, dt 0.1) 출력 누적의 속도 명령",
                        en: "Linear speed capped at 1.2 m/s, turned into km/h; the speed command accumulates a PID output (Kp 0.5, Ki 0.1, Kd 0.01, dt 0.1)",
                    },
                    {
                        ko: "속도 명령 ±6km/h 제한, 0.5km/h 이하 0, 명령 부호로 전진·후진 기어 선택",
                        en: "Command clamped to ±6 km/h, zero at 0.5 km/h or less; its sign picks forward or reverse",
                    },
                    {
                        ko: "각속도 → Ackermann 앞바퀴 조향각(도), 입력과 프레임 전송 직전 두 번의 ±30° 제한",
                        en: "Angular speed → an Ackermann front-wheel angle, clamped to ±30° twice: at input and just before the frame goes out",
                    },
                    {
                        ko: "비상정지 = 제동 명령, 제동 중에는 50ms마다 속도 0 프레임과 제동 프레임 우선 송신",
                        en: "Emergency stop = a brake command; while braking, a zero-speed frame and the brake frame go first every 50 ms",
                    },
                ],
            },
            {
                kind: "adr",
                title: { ko: "지오펜스 감속 명령의 경로", en: "How the geofence slow-down is sent" },
                question: { ko: "감속 명령의 별도 발행 vs /cmd_vel 명령과 같은 길", en: "Publish the slow-down on its own, or send it the way /cmd_vel goes?" },
                why: {
                    ko: "감속도 같은 토픽·같은 50ms 루프로 차량에 전달, 비상정지도 같은 제동 함수",
                    en: "Same topics, same 50 ms loop as /cmd_vel; the emergency stop uses the same brake call",
                },
                tradeoff: {
                    ko: "감속 중 속도 명령도 PID 경유 — 0이 아닌 목표 0으로 갱신한 값 송신",
                    en: "Slow-down commands go through the PID too: updated towards 0, not 0 at once",
                },
            },
        ],
        right: [
            {
                kind: "table",
                title: { ko: "지오펜스 자동 감속 — 사람이 운전하던 카트에 스스로 개입", en: "Geofence slow-down — stepping in on a cart a person is driving" },
                header: [
                    { ko: "단계", en: "Step" },
                    { ko: "하는 일", en: "What it does" },
                    { ko: "상태 코드", en: "Status" },
                ],
                rows: [
                    [
                        { ko: "제어권 가져오기", en: "Take control" },
                        { ko: "유효 플래그를 내린 속도 0 명령, 최대 10번", en: "A zero-speed command with the valid flag off, up to 10 times" },
                        { ko: "—", en: "—" },
                    ],
                    [
                        { ko: "감속", en: "Slow down" },
                        { ko: "D 기어에서 속도 0 명령과 제동, rpm이 기준 아래면 완료", en: "In D, zero speed and the brake until rpm drops below the threshold" },
                        { ko: "1 → 2", en: "1 → 2" },
                    ],
                    [
                        { ko: "유지", en: "Hold" },
                        { ko: "지오펜스 안에서 D 기어로 바퀴가 돌면 다시 제동", en: "Inside the fence, brake again if the wheels turn in D" },
                        { ko: "−1", en: "−1" },
                    ],
                    [
                        { ko: "해제", en: "Release" },
                        { ko: "감속이 필요 없어지면 상태 초기화", en: "Back to the start when no slow-down is needed" },
                        { ko: "3", en: "3" },
                    ],
                ],
            },
            {
                kind: "bullets",
                items: [
                    {
                        ko: "미션 수행 중·도로 구역·지오펜스 밖 후진 중에는 개입 없음",
                        en: "No intervention during a mission, in a road area, or when reversing outside the fence",
                    },
                    {
                        ko: "/motion/deceleration/activate로 기능 전체 켜기·끄기, 상태 코드는 /motion/deceleration/status",
                        en: "/motion/deceleration/activate turns it on and off; the status goes out on /motion/deceleration/status",
                    },
                ],
            },
            {
                kind: "callout",
                tone: "note",
                title: { ko: "주행 한 번 = 거리 검증 한 번", en: "One drive, one distance check" },
                body: {
                    ko: "속도 0.1km/h 초과에서 기록 시작, 0.1km/h 이하로 멈추면 보고서 — 세 거리와 칼만 필터 거리, 그 차이",
                    en: "Recording starts above 0.1 km/h; at 0.1 km/h or less a report: the three distances, the Kalman distance and the gaps",
                },
            },
        ],
        bottom: [
            {
                kind: "cards",
                columns: 4,
                items: [
                    {
                        tag: { ko: "주행 거리 검증 ①", en: "Distance check ①" },
                        title: { ko: "GPS", en: "GPS" },
                        body: { ko: "/gps/fix 사이 하버사인 거리 누적", en: "Haversine distance between /gps/fix points, summed" },
                    },
                    {
                        tag: { ko: "주행 거리 검증 ②", en: "Distance check ②" },
                        title: { ko: "CAN 주행거리계", en: "CAN odometer" },
                        body: { ko: "출발과 정지 때 주행거리계 값의 차이", en: "The odometer at stop minus the odometer at start" },
                    },
                    {
                        tag: { ko: "주행 거리 검증 ③", en: "Distance check ③" },
                        title: { ko: "바퀴 rpm", en: "Wheel rpm" },
                        body: { ko: "상태 메시지마다 rpm의 시간 적분", en: "rpm integrated over time at each status message" },
                    },
                    {
                        tag: { ko: "합치기", en: "Fused" },
                        title: { ko: "2상태 칼만 필터", en: "Two-state Kalman filter" },
                        body: { ko: "위치·속도, Q = 0.1·I · R = 5, GPS 누적 거리로 갱신", en: "Position and speed, Q = 0.1·I, R = 5, updated with the GPS distance" },
                        tone: "result",
                    },
                ],
            },
        ],
    },
    // p34 - the delivery trial's control pipeline (my part of the trial: the control side).
    // Lead/flow: wavem-delivery-trial.md "무엇을 위한 시스템인가", "흐름" (sequence diagram, step for step).
    // Diagram: its "02 설계 의도 · 구성" mermaid (the web app's edge label moved into its box). ADR: its "결정 기록 · 실내 테스트용 MQTT 관제 진입점".
    // Bullets: its "맡은 일" and "결과".
    "delivery-detail": {
        layout: "two",
        ratio: "3:2",
        title: { ko: "작업 지시부터 완료 보고까지 — 통합 컨트롤러 관제 파이프라인", en: "From work order to completion report — the integrated controller" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "TCP/IP 외부 관제 서버와 ROS 2 GPS 실외 자율주행 차량 사이, 실증 사업의 관제 영역 담당",
                    en: "Between an external TCP/IP control server and a ROS 2 outdoor GPS vehicle: the trial's control side",
                },
            },
            {
                kind: "flow",
                steps: [
                    { label: { ko: "작업 지시", en: "Work order" }, sub: "TCP/IP" },
                    { label: { ko: "ROS 2 작업 변환", en: "To a ROS 2 task" }, sub: { ko: "통합 컨트롤러", en: "integrated controller" }, key: true },
                    { label: { ko: "주행 명령", en: "Drive command" }, sub: { ko: "실행 순서·상태 전이", en: "order · state transitions" }, key: true },
                    { label: { ko: "완료", en: "Done" }, sub: { ko: "차량 주행", en: "vehicle" } },
                    { label: { ko: "완료 보고", en: "Completion report" }, sub: "TCP/IP", key: true },
                ],
            },
        ],
        left: [
            {
                kind: "mermaid",
                title: { ko: "구성 — 관제 진입점 둘, 작업 흐름 하나", en: "Two control entry points, one task flow" },
                source: {
                    ko: `flowchart LR
    EXT["외부 관제 서버<br/>TCP/IP"]
    MQ["실내 테스트 관제<br/>MQTT"]
    APP["모바일 앱"]
    subgraph ROS["ROS 2 Humble"]
        CTRL["통합 컨트롤러<br/>작업·상태 전이"]
        DRV["차량 주행"]
    end
    WEB["관제 웹 앱 · React<br/>GPS 위치 · 작업 상태"]
    EXT <-->|"작업 지시·완료 보고"| CTRL
    MQ <-.->|"같은 작업 흐름"| CTRL
    APP <-.->|"연동"| ROS
    CTRL -->|"주행 명령"| DRV
    DRV -->|"상태"| CTRL
    ROS -.-> WEB`,
                    en: `flowchart LR
    EXT["External control server<br/>TCP/IP"]
    MQ["Indoor test control<br/>MQTT"]
    APP["Mobile app"]
    subgraph ROS["ROS 2 Humble"]
        CTRL["Integrated controller<br/>tasks · state transitions"]
        DRV["Vehicle driving"]
    end
    WEB["Control web app · React<br/>position · task state"]
    EXT <-->|"work order · report"| CTRL
    MQ <-.->|"same task flow"| CTRL
    APP <-.->|"link"| ROS
    CTRL -->|"drive command"| DRV
    DRV -->|"state"| CTRL
    ROS -.-> WEB`,
                },
            },
        ],
        right: [
            {
                kind: "adr",
                title: { ko: "실내 테스트용 MQTT 관제 진입점", en: "An MQTT entry point for indoor tests" },
                question: { ko: "실내 테스트 환경의 관제 작업 흐름 재현 수단", en: "How to reproduce the control flow in indoor tests?" },
                why: {
                    ko: "실외와 같은 TCP/IP 외부 관제 서버 대신 진입점만 TCP/IP·MQTT 두 가지, 통합 컨트롤러의 작업 흐름은 동일",
                    en: "Not the outdoor TCP/IP server indoors too: two entry points, TCP/IP and MQTT, and one task flow in the controller",
                },
                tradeoff: {
                    ko: "실내 테스트용 MQTT 관제 인터페이스와 메시지 포맷의 별도 정의",
                    en: "A separate MQTT interface and message format for indoor tests",
                },
            },
            {
                kind: "bullets",
                title: { ko: "맡은 일", en: "My part" },
                items: [
                    { ko: "ROS 2 기반 관제 서버·스케줄러, 타사 TCP/IP 서버·모바일 앱 연동", en: "The ROS 2 control server and scheduler; links to the third-party TCP/IP server and the mobile app" },
                    { ko: "React 관제 웹 — 차량 GPS 위치·작업 수행 상태 실시간 표시", en: "A React control web app: live vehicle GPS position and task state" },
                    { ko: "명령 처리·메시지 전송·결과 리포트 단계별 예외 처리와 로깅", en: "Error handling and logging at each step: command, message, report" },
                    { ko: "시스템 전체의 Docker 통합 실행 환경", en: "One Docker environment for the whole system" },
                ],
            },
        ],
        bottom: [{ kind: "webRef", slug: "wavem-delivery-trial" }],
    },
    // p36 - client H's two unmanned vehicles: GPS <-> SLAM alignment (the card on p35) and the UGV.
    // KPIs: ros-gps-slam-conversion.md front matter kpis and "규모" (16 parameters, 910 lines, 1,499 lines),
    //       "목표" (a new site = one YAML and launch pair), "기준점 두 개로 하는 현장 보정" (calibrated once at start,
    //       restart on change). Flow: its "목표" mermaid, node for node; heading from the map's bottom edge:
    //       profile.ts H사 생산성 향상 과제 points.
    // ADR: its "결정 기록 · 지도 범위와 축척을 구하는 보정 방식"; 0.05 m/px from the profile.ts TROUBLESHOOTING
    //       GPS <-> SLAM case `trace`.
    // Right: wavem-ugv.md "02 설계 의도 · 구성" bullets, "무엇을 위한 시스템인가" table, "결정 기록", and
    //        "GPS → SLAM 좌표 정합" (the converter's vehicle branch; site name left out).
    "unmanned-detail": {
        layout: "two",
        eyebrow: { ko: "H사 무인 이동체 2건 · 프로젝트 상세", en: "Client H: two unmanned vehicles · Project page" },
        title: { ko: "GPS ↔ SLAM 좌표 정합 · 무인 지상 차량 태블릿 관제", en: "GPS ↔ SLAM alignment · tablet control for a ground vehicle" },
        top: [
            {
                kind: "kpis",
                items: [
                    { value: { ko: "16개", en: "16" }, label: { ko: "현장 지도별 YAML 파라미터", en: "Parameters, one YAML per site map" } },
                    { value: { ko: "1쌍", en: "1 pair" }, label: { ko: "새 현장 = YAML·launch 파일 한 쌍 + 노드 재기동", en: "New site: one YAML + launch pair, node restart" } },
                    { value: { ko: "910줄", en: "910 lines" }, label: { ko: "Python 코드 (launch·setup.py 포함, C++ 시절 최대 1,499줄)", en: "Python, launch and setup.py included (C++ version: 1,499 at its largest)" } },
                    { value: "MQTT ↔ ROS 2", label: { ko: "Android 태블릿 관제 양방향 브리지", en: "Two-way bridge to the Android tablet" } },
                ],
            },
        ],
        left: [
            {
                kind: "bullets",
                title: { ko: "H사 생산성 향상 과제 — 지도 파일 없는 좌표 변환", en: "Productivity project — conversion without reading the map file" },
                items: [
                    {
                        ko: "노드 시작 때 YAML 파라미터 16개로 한 번 보정 — 회전각, 축별 m/px, 정렬 사각형 귀퉁이 경위도(LB·RT)",
                        en: "Calibrated once at start from 16 YAML values: rotation, m/px per axis, corners (LB, RT)",
                    },
                    {
                        ko: "지도 하단 양 끝점의 경위도로 방위각, 역방향은 역보간 → 오프셋 빼기 → −θ 회전",
                        en: "Heading from the bottom edge's two ends; back: inverse interpolation, − offset, rotate −θ",
                    },
                ],
            },
            {
                kind: "flow",
                steps: [
                    { label: { ko: "SLAM 좌표", en: "SLAM pose" }, sub: { ko: "미터", en: "meters" } },
                    { label: { ko: "SLAM 지도 픽셀", en: "Map pixels" }, sub: { ko: "× 1/해상도", en: "× 1/resolution" } },
                    { label: { ko: "정렬 사각형", en: "North-up box" }, sub: { ko: "θ 회전 + 오프셋", en: "rotate θ + offset" }, key: true },
                    { label: { ko: "경도·위도", en: "Lon · lat" }, sub: { ko: "LB ~ RT 선형 보간", en: "LB ~ RT linear" }, key: true },
                ],
            },
            {
                kind: "adr",
                title: { ko: "지도 범위와 축척을 구하는 보정 방식", en: "How the map's extent and scale are calibrated" },
                question: { ko: "기운 SLAM 지도의 귀퉁이 경위도와 축척의 산출 근거", en: "What gives the tilted map's corner coordinates and its scale?" },
                why: {
                    ko: "C++ 버전의 기준점 하나·고정 축척(0.05m/px) 대신 두 기준점의 측량 거리를 x·y축 성분으로 나눈 축별 m/px — 축척의 현장 측량값 기반",
                    en: "Not one reference point and a fixed 0.05 m/px as in the C++ version: two surveyed points split along the map's x and y axes, m/px per axis",
                },
                tradeoff: {
                    ko: "두 번째 기준점은 지도 이미지에서 첫째의 오른쪽 위, x 픽셀이 다른 자리에 잡는 것이 전제",
                    en: "The second point goes up and to the right of the first, at a different x pixel",
                },
            },
        ],
        right: [
            {
                kind: "flow",
                steps: [
                    { label: { ko: "태블릿 관제", en: "Tablet console" }, sub: "Android · MQTT" },
                    { label: { ko: "브리징 노드", en: "Bridge node" }, sub: "MQTT ↔ ROS 2", key: true },
                    { label: { ko: "자율주행 제어", en: "Driving control" }, sub: { ko: "goal · 피드백 · 결과", en: "goal · feedback · result" }, key: true },
                ],
            },
            {
                kind: "table",
                title: { ko: "H사 무인 지상 차량(UGV) — 양방향 MQTT", en: "Client H's UGV — MQTT both ways" },
                header: [
                    { ko: "방향", en: "Way" },
                    { ko: "오가는 것", en: "What travels" },
                ],
                rows: [
                    [
                        { ko: "차량 → 관제", en: "Vehicle → console" },
                        { ko: "센서·위치 데이터, 주행 상태, 완료·중단 결과", en: "Sensor and position data, driving state, reached or aborted" },
                    ],
                    [
                        { ko: "관제 → 차량", en: "Console → vehicle" },
                        { ko: "작업 명령, 수동 제어 입력", en: "Work orders, manual control" },
                    ],
                ],
            },
            {
                kind: "adr",
                title: { ko: "차량과 관제 사이의 MQTT 경계", en: "MQTT between the vehicle and the console" },
                question: { ko: "ROS 2 Foxy 차량과 외부 Android 태블릿 관제의 연결 방식", en: "How to join a ROS 2 Foxy vehicle and an Android tablet console?" },
                why: {
                    ko: "ROS 2 직접 연결 대신 관제 측은 MQTT만, ROS 2 ↔ MQTT 변환은 브리징 노드 한 곳",
                    en: "The console speaks MQTT only; one bridge node does all ROS 2 ↔ MQTT conversion",
                },
            },
            {
                kind: "bullets",
                items: [
                    {
                        ko: "같은 변환기의 차량용 브랜치 — /ublox/fix → /gps_to_slam, /robot_pose → /slam_to_gps",
                        en: "Same converter, vehicle branch: /ublox/fix → /gps_to_slam, /robot_pose → /slam_to_gps",
                    },
                    {
                        ko: "goal 하나의 처음과 끝 — 완료뿐 아니라 중단·예외 종료도 관제에 회신",
                        en: "One goal from start to end: aborted and failed runs are reported back too, not only arrivals",
                    },
                ],
            },
        ],
        bottom: [{ kind: "webRef", slug: "ros-gps-slam-conversion" }],
    },
};

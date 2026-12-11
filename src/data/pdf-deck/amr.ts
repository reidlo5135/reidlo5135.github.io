// The in-house AMR navigation stack, pages p25-p26 (p24 is its card): the stack in two layers, its words at
// 13px or more (p25); the lifecycle start-up, recovery and the rule-first command processor that keeps the
// local LLM out of the commands (p26).
import type { GroupSlides } from "../pdf-deck";

/** p25's diagram: the operations layer over the navigation core, the robot and slam_toolbox beneath. */
const layers = (lang: "ko" | "en"): string => {
    const ko: boolean = lang === "ko";
    return [
        "flowchart TB",
        `    subgraph ops["${ko ? "운영 · 연동 계층" : "Operations and integration layer"}"]`,
        "        direction TB",
        `        gui["amr_visualization<br/>${ko ? "Qt 6 운영 앱" : "Qt 6 operations app"}"]`,
        `        rviz["rviz_bridge<br/>${ko ? "RViz2 목표" : "RViz2 goals"}"]`,
        `        mqtt["amr_mqtt_server<br/>${ko ? "MQTT 로봇 API" : "MQTT robot API"}"]`,
        `        mcp["amr_mcp_server<br/>${ko ? "규칙 기반 명령 처리기" : "rule-based commands"}"]`,
        "    end",
        `    subgraph core["${ko ? "내비게이션 코어 계층 · Lifecycle 노드" : "Navigation core layer · lifecycle nodes"}"]`,
        "        direction LR",
        `        ft["ft_navigator<br/>${ko ? "미지 목표" : "unknown goals"}"]`,
        `        bt["bt_navigator<br/>${ko ? "BT · 복구 지휘" : "BT · runs recovery"}"]`,
        `        rc["recovery_server<br/>wait · backup · spin"]`,
        `        cm["costmap_server<br/>${ko ? "전역 · 지역 코스트맵" : "costmaps"}"]`,
        `        gp["global_planner<br/>A*"]`,
        `        ctrl["controller_server<br/>${ko ? "지역 경로 · 모션 제어" : "local path · motion"}"]`,
        "        ft --> bt",
        "        bt --> rc",
        "        bt --> gp",
        "        cm --> gp",
        "        gp --> ctrl",
        "        bt --> ctrl",
        "    end",
        `    subgraph ext["${ko ? "저장소 외부" : "Outside the repository"}"]`,
        "        direction TB",
        `        slam["slam_toolbox<br/>/map · map → odom"]`,
        `        bringup["${ko ? "로봇 bringup" : "Robot bringup"}<br/>/scan · /odom · TF"]`,
        "    end",
        `    ops -->|"${ko ? "내비게이션 액션" : "navigation actions"}"| core`,
        '    ext -->|"/map · /scan · TF"| core',
    ].join("\n");
};

export const slides: GroupSlides = {
    // src/content/projects/ko/ros-amr-navigation.md: lead from line 40 ("navigation2를 설정해 쓰지 않고 코스트맵
    // 생성부터 /cmd_vel 출력까지 ... 직접 구현", slam_toolbox lines 3, 50); the diagram from "02 설계 의도"
    // (mermaid lines 58-111) and the package table of ros-amr-navigation-design.md lines 37-57 (layers 코어 /
    // 연동 / 운영); cards from ros-amr-navigation.md lines 113-116 and 122-124 (ROS interfaces only, TF lookup
    // only, amr_msgs 16 = 3 + 7 + 6 per line 275, command_id; "코드 5곳" line 113), design.md lines 23-29 (TF 발행 0)
    // and line 59 (code shared only through amr_msgs and amr_geometry).
    "amr-layers": {
        layout: "one",
        title: { ko: "운영 계층과 내비게이션 코어, 2계층 구성", en: "Two layers: operations over the navigation core" },
        blocks: [
            {
                kind: "lead",
                text: {
                    ko: "navigation2를 설정해 쓰지 않고 코스트맵부터 /cmd_vel 출력까지 ChatGPT Codex와 협업 구현, 지도·위치 추정은 slam_toolbox에 위임",
                    en: "From costmaps to /cmd_vel, implemented with ChatGPT Codex without configuring navigation2; mapping and localization left to slam_toolbox",
                },
            },
            { kind: "mermaid", source: { ko: layers("ko"), en: layers("en") } },
            {
                kind: "cards",
                columns: 4,
                items: [
                    {
                        title: { ko: "ROS 인터페이스로만 통신", en: "ROS interfaces only" },
                        body: {
                            ko: "런타임 패키지 간 C++ 링크 없음, 공용 코드는 amr_msgs · amr_geometry",
                            en: "No C++ links between runtime packages; shared code is amr_msgs and amr_geometry",
                        },
                    },
                    {
                        title: { ko: "인터페이스 16종 자체 정의", en: "16 interfaces of its own" },
                        body: {
                            ko: "액션 3 · 메시지 7 · 서비스 6, 액션 이름과 결과·피드백은 navigation2 호환",
                            en: "3 actions, 7 messages, 6 services; action names, results and feedback compatible with navigation2",
                        },
                    },
                    {
                        title: { ko: "TF 조회 전용 (발행 책임 분리)", en: "Publishes no TF" },
                        body: {
                            ko: "포즈는 토픽이 아닌 TF, 코드 5곳에서 map → base_footprint 조회만",
                            en: "Pose comes from TF, not a topic: map → base_footprint is only looked up, in 5 places",
                        },
                    },
                    {
                        title: { ko: "명령은 하향, 상태는 상향", en: "Commands down, status up" },
                        body: {
                            ko: "/motion_command와 /motion_status · /local_plan_status를 같은 command_id로 매칭",
                            en: "/motion_command matched to /motion_status and /local_plan_status by one command_id",
                        },
                    },
                ],
            },
        ],
    },
    // Lifecycle flow: ros-amr-navigation-design.md "라이프사이클 기동" (lines 265-304: order, 5000ms wait, 200ms
    // check, stop on failure, goal takers last, map late / changed, TF failure); ros-amr-navigation.md line 117.
    // Recovery: ros-amr-navigation-algorithms.md "복구 정책" (lines 546-643: 500 / 300 / 900 ms, the ladder table
    // lines 621-631, attempts 4, wait 1.2 s, backup 0.18 m at 0.05 m/s, spin 70°); design.md lines 744-747.
    // Rule-first processor: ros-amr-navigation-client.md "AI 명령 처리기" (lines 717-823: rule order, 안전 장치
    // table - LLM reply never run, enable_direct_cmd_vel off, 0.12 m/s · 0.8 rad/s and a 0 Twist after
    // 500 ms, no coordinates no motion, dry_run; Ollama off still answers by rules, line 840);
    // ros-amr-navigation.md lines 142-146 (decision record).
    "amr-lifecycle": {
        layout: "two",
        ratio: "1:1",
        title: { ko: "기동 순서 · 복구 · 규칙 우선 명령 처리", en: "Start-up order, recovery and rule-first commands" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "지도가 늦게 오거나 바뀌어도 유지되는 기동, 4회에서 끝나는 복구, 규칙에 맞는 문장만 실행하는 명령 처리",
                    en: "A start-up that holds when the map is late or changes, recovery that ends at four attempts, and commands run only when a rule fits",
                },
            },
            {
                kind: "flow",
                steps: [
                    { label: { ko: "costmap_server", en: "costmap_server" }, sub: { ko: "/map 없으면 대기", en: "waits for /map" } },
                    { label: { ko: "global_planner", en: "global_planner" }, sub: "A*" },
                    { label: { ko: "local_planner · motion_controller", en: "local_planner · motion_controller" }, sub: "100ms" },
                    { label: { ko: "recovery_server", en: "recovery_server" }, sub: "wait · backup · spin" },
                    {
                        label: { ko: "bt_navigator · ft_navigator", en: "bt_navigator · ft_navigator" },
                        sub: { ko: "목표 수신 노드는 마지막", en: "goal takers come last" },
                        key: true,
                    },
                ],
            },
        ],
        left: [
            {
                kind: "bullets",
                title: { ko: "Lifecycle 기동", en: "Lifecycle start-up" },
                items: [
                    {
                        ko: "자체 매니저가 순서대로 configure · activate, 200ms마다 상태 확인, 한 단계라도 실패하면 거기서 정지",
                        en: "Own manager: configure and activate in order, check every 200 ms, stop at the first failure",
                    },
                    {
                        ko: "지도 크기·원점·해상도가 바뀌면 최신 /map으로 코스트맵 재생성, TF 조회 실패는 해당 요청만 실패 처리",
                        en: "New map size, origin or resolution: costmap rebuilt; a TF lookup failure fails only that request",
                    },
                ],
            },
            {
                kind: "table",
                title: { ko: "복구: 보고 주체별 단계, 4회 도달 시 중단", en: "Recovery: steps by who reports, abort at 4 attempts" },
                header: [
                    { ko: "보고 · 판정", en: "Reported by" },
                    { ko: "복구 단계", en: "Steps" },
                ],
                rows: [
                    [
                        { ko: "컨트롤러 · 막힘 또는 정체", en: "Controller · blocked or stalled" },
                        { ko: "wait → backup → spin → 새 전역 경로", en: "wait → backup → spin → new global path" },
                    ],
                    [
                        { ko: "지역 플래너 · 완전 차단", en: "Local planner · hard blocked" },
                        { ko: "지역 탈출 1회 → backup → spin → 새 전역 경로", en: "one local escape → backup → spin → new global path" },
                    ],
                    [
                        { ko: "지역 플래너 · 목표 근처 막힘", en: "Local planner · blocked near goal" },
                        { ko: "wait 후 기존 경로 재발행", en: "wait, then resend the current path" },
                    ],
                    [
                        { ko: "지역 플래너 · 새 전역 경로 필요", en: "Local planner · new global path needed" },
                        { ko: "중간 동작 없이 바로 새 전역 경로", en: "a new global path at once, no step between" },
                    ],
                ],
            },
            {
                kind: "bullets",
                items: [
                    {
                        ko: "명령 직후 500ms 무시, 300ms 이어져야 복구 진입, 복구 뒤 900ms 재획득 창",
                        en: "500 ms ignored after a command, 300 ms to enter recovery, a 900 ms window to reacquire",
                    },
                    {
                        ko: "복구 서버는 상태 없이 명령만 반환(wait 1.2s · backup 0.18m · spin 70°), 발행은 내비게이터 한 곳",
                        en: "Stateless recovery server (wait 1.2 s, backup 0.18 m, spin 70°); only the navigator publishes",
                    },
                ],
            },
        ],
        right: [
            {
                kind: "bullets",
                title: { ko: "규칙 우선 AI 명령 처리기, LLM 격리", en: "Rule-first AI command processor, LLM kept apart" },
                items: [
                    {
                        ko: "해석은 LLM이 아닌 규칙: 취소 → 맵 저장 → 초기 위치 → 경유 → 좌표 이동 → 전후진·회전 → 상태 순서로 첫 일치 하나",
                        en: "Rules, not the LLM: cancel → save map → initial pose → route → go to → move → status, first match",
                    },
                    {
                        ko: "일치하는 규칙이 없을 때만 로컬 Ollama 질의, 답은 텍스트로만 반환하고 명령으로 해석하지 않음",
                        en: "Local Ollama only when no rule fits; its reply is text, never read as a command",
                    },
                    {
                        ko: "좌표가 없으면 이동·경유·초기 위치 모두 실행하지 않고 오류 반환",
                        en: "Without coordinates, go to, route and initial pose all return an error instead of moving",
                    },
                    {
                        ko: "Ollama가 꺼져도 상태·취소·초기 위치·좌표 이동은 규칙으로 그대로 응답",
                        en: "With Ollama off, status, cancel, initial pose and go to still answer by the rules",
                    },
                ],
            },
            {
                kind: "adr",
                title: { ko: "결정: 직접 속도 명령은 기본 꺼짐", en: "Decision: direct velocity commands off by default" },
                question: {
                    ko: "자연어 문장 가운데 무엇을 실제 로봇 동작으로 실행할 것인가",
                    en: "Which of an operator's sentences become real robot motion?",
                },
                why: {
                    ko: "내비게이션 액션 우선, 모르거나 모호한 요청은 로봇 명령으로 실행하지 않음",
                    en: "Navigation actions first; an unknown or ambiguous request is never run as a robot command",
                },
                tradeoff: {
                    ko: "켜도 0.12 m/s · 0.8 rad/s 제한 후 500ms 뒤 정지 명령, 규칙 밖 문장은 텍스트 안내만",
                    en: "Even when on: 0.12 m/s and 0.8 rad/s, a stop 500 ms later; other sentences get text only",
                },
            },
        ],
        bottom: [{ kind: "webRef", slug: "ros-amr-navigation" }],
    },
};

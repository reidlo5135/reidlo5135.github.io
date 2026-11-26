---
title: "ros-amr-navigation · 화면 · 연동"
summary: "Qt6 운영 앱 AMR Visualization 의 화면 정의와, 스택이 바깥과 이어지는 세 길 — RViz 목표 브리지, MQTT 로봇 API, 로컬 LLM 을 곁에 둔 AI 명령 처리기(MCP) — 의 설계."
period: 2026-03 ~ 2026-07
role: 혼자 설계 · 구현 (Qt 운영 화면 · MQTT 로봇 API · AI 명령 처리기)
kind: personal
stack: [C++17, Qt 6 Widgets, QPainter, ROS 2 Humble, rclcpp_action, Eclipse Paho MQTT C, MQTT, libcurl, Ollama, qwen3]
order: 303
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-amr-navigation
parent: ros-amr-navigation
tab: 화면 · 연동
---

이 탭은 사람과 다른 프로그램이 스택을 다루는 자리를 정리한다. 운영 PC 의 Qt6 앱 AMR Visualization, RViz 의 목표 도구를 액션으로 잇는 브리지, ROS 밖의 프로그램이 붙는 MQTT 로봇 API, 문장을 주행 명령으로 바꾸는 AI 명령 처리기다. 코스트맵 · 플래너 · 행동 트리 같은 내비게이션 코어는 다른 탭에서 다룬다.

기준은 `humble/develop/0.19.5` 브랜치의 마지막 커밋(2026-07-15)의 코드다. README 와 코드가 다른 곳은 코드를 따랐다.

## 한눈에

| 항목 | 값 |
|---|---|
| 패키지 | `amr_visualization` 0.19.4 · `amr_mqtt_server` 0.6.0 · `amr_mcp_server` 0.1.0 · `amr_rviz` 0.1.0 |
| 운영 화면 | Qt 6 Widgets 창 하나, 모드 둘(MANUAL · AI), 대화상자 하나. 그리기는 QPainter 만 쓴다. QML · OpenGL 은 없다 |
| 화면의 ROS 연결 | 구독 21개, 발행 2개, 서비스 클라이언트 1개, 액션 클라이언트 3개, 파라미터 36개 |
| 레이어 토글 | 15개, 셋은 구독까지 끊는다 |
| MQTT 로봇 API | 텔레메트리 엔드포인트 21개, 들어오는 명령 · 요청 토픽 9개 |
| AI 명령 처리기 | 명령 종류 12개, 그중 문장으로 닿는 것 8개. LLM 은 규칙이 맞지 않을 때만 부른다 |
| C++ 규모 | 화면 13개 파일 6,254줄 · MQTT 3개 파일 2,401줄 · AI 처리기 12개 파일 1,505줄 · RViz 브리지 1개 파일 221줄 |
| 커밋 | 이 네 패키지를 건드린 커밋 13 · 11 · 2 · 5개 |

## 바깥과 이어지는 길

```mermaid
flowchart LR
    OP["운영자"]
    REMOTE["원격 운영 앱<br/>ros-rcs"]
    BROKER["MQTT 브로커"]
    LLM["로컬 Ollama<br/>qwen3"]
    subgraph PC["운영 PC"]
        GUI["AMR Visualization<br/>Qt 6 + ROS 노드"]
        RVIZ["RViz2<br/>amr_light.rviz"]
        RB["rviz_bridge"]
    end
    subgraph ROSG["ROS 2 그래프"]
        NAV["내비게이션 스택<br/>액션 · 토픽"]
        MCP["amr_mcp_server<br/>/mcp/chat"]
        MQ["mqtt_server"]
    end
    OP --> GUI
    OP --> RVIZ
    GUI <-->|"토픽 구독 · 액션 3개"| NAV
    GUI -->|"AiChat 서비스"| MCP
    MCP -->|"액션 · /initialpose"| NAV
    MCP -.->|"규칙이 안 맞을 때만"| LLM
    RVIZ -->|"/rviz/goal · /rviz/goals"| RB
    RB -->|"NavigateToPose · NavigateToPoses"| NAV
    REMOTE <--> BROKER
    BROKER <-->|"JSON · QoS 0"| MQ
    MQ <-->|"텔레메트리 21개 · 명령 9개"| NAV
```

- **운영 화면은 그 자체가 ROS 노드다.** 앱 안에 `amr_visualization` 노드가 있고, 토픽 · 액션 · 서비스로 스택과 바로 이야기한다. 가운데 중계 서버가 없다.
- **MQTT 는 로봇 쪽 경계다.** ROS 밖의 프로그램이 붙는 자리이고, 별도 운영 앱 [ros-rcs](/projects/ros-rcs/) 가 이 계약으로 붙는다. 내비게이션 launch 의 `mqtt` 인자로 켜고, 기본은 꺼져 있다.
- **AI 명령 처리기도 ROS 노드다.** 화면과는 `AiChat` 서비스 하나로만 이야기한다. 내비게이션 launch 의 `mcp` 인자나 화면 launch 의 `with_mcp_server` 인자로 켠다. 둘 다 기본은 꺼짐이다.
- **RViz 는 가벼운 두 번째 길이다.** 목표 도구가 내는 토픽을 액션 목표로 바꿔 줄 뿐이다.

연동 계약은 이렇게 쌓였다.

| 날짜 | 내용 |
|---|---|
| 2026-03-20 | 첫 MQTT 브리지. `cmd_vel` 을 MQTT 로 받기 시작 |
| 2026-03-31 | MQTT 토픽을 로봇 ID 아래로 나눔 |
| 2026-04-13 | MQTT 에 `navigate_to_poses` 계약과 JSON 피드백 · 상태 · 응답 |
| 2026-04-14 | 브리지를 `amr_mqtt_server` 로 이름을 바꾸고 rclcpp 노드로 |
| 2026-05-07 | Qt6 `amr_visualization` 과 `amr_rviz` 패키지 |
| 2026-07-03 | `amr_mcp_server`, `AiChat.srv`, AI 패널, 조이스틱, MANUAL · AI 전환 — 한 커밋에 파일 31개, +3,321 / −63줄 |
| 2026-07-14 | AI 처리기의 ROS 이름을 `/amr_mcp/*` 에서 `/mcp/*` 로 |

## 화면 정의 — AMR Visualization

[//]: # "그림: MANUAL 모드 전체 창. 경유점 5개 경로를 주행 중, 왼쪽 경유점 목록, 가운데 지도 · 코스트맵 · 경로, 오른쪽 NAVIGATION STATUS · 이벤트 · 조이스틱"

로봇 한 대의 지도와 주행 상태를 보면서 목표를 주고, 필요하면 직접 몰고, 문장으로 시키는 창이다. 창은 `AMR Visualization` 하나이고 처음 크기는 1500 × 900 이다. 메뉴, 툴바, 상태 표시줄, 도킹 창, 키보드 단축키는 없다. 탭처럼 보이는 것은 모드 전환 두 버튼뿐이고, 따로 뜨는 창은 AI 연결 설정 대화상자 하나뿐이다.

### 창의 영역

```mermaid
flowchart TB
    subgraph TOP["상단 막대"]
        direction LR
        B1["AMR"] ~~~ B2["MANUAL · AI"] ~~~ B3["Fixed Frame · Pose · 배터리"]
    end
    subgraph ROW["본문 줄 · 간격 6px"]
        direction LR
        AIP["AI MISSION CONTROL<br/>AI 모드에서만<br/>520–820px"]
        LP["COMMAND<br/>VISUALIZATION<br/>MANUAL 모드에서만 · 268px"]
        SC["장면<br/>나머지 폭 · 최소 620px"]
        RP["NAVIGATION STATUS<br/>EVENTS / FEEDBACK<br/>JOYSTICK<br/>MANUAL 모드에서만 · 330px"]
        AIP ~~~ LP ~~~ SC ~~~ RP
    end
    TOP ~~~ ROW
```

| 영역 | 크기 | 내용 |
|---|---|---|
| 상단 막대 | 전체 폭 | 왼쪽 브랜드 `AMR`, 가운데 MANUAL · AI 전환, 오른쪽 `Fixed Frame: map` · Pose · 배터리 알약 |
| AI 패널 | AI 모드에서 창 폭의 절반을 520–820px 로 자른 값 | AI MISSION CONTROL. MANUAL 모드에서는 폭 0 으로 숨는다 |
| 왼쪽 패널 | 268px | COMMAND(경유점 편집, 주행 버튼 넷), VISUALIZATION(레이어 15개) |
| 장면 | 나머지, 최소 620 × 480px | 지도 · 코스트맵 · 경로 · 스캔 · TF · 로봇. 오른쪽 위에 카메라 버튼 둘 |
| 오른쪽 패널 | 330px | NAVIGATION STATUS 7줄, EVENTS / FEEDBACK 목록, JOYSTICK |

### 상단 막대

| 자리 | 컨트롤 | 보이는 것 |
|---|---|---|
| 왼쪽 | `AMR` | 브랜드 글자. 주황 굵은 15px |
| 가운데 | `MANUAL` · `AI` | 두 칸짜리 전환. 누른 쪽이 켜지고 화면 구성이 바뀐다 |
| 오른쪽 | `Fixed Frame: map` | 기준 프레임 |
| 오른쪽 | `Pose x, y, yaw` | 로봇 포즈와 조준 포즈 가운데 마지막으로 들어온 유효한 값. 소수 둘째 자리. 유효한 값이 없으면 `Pose --, --, --` |
| 오른쪽 | 배터리 | 30 × 12px 막대와 `NN%`. `/battery_state` 의 비율이 1 이하면 100 을 곱한다. 80 이상 high, 30 이상 mid, 그 아래 low, 값이 없으면 `--%` |

로봇 포즈는 `/pose` 를 구독하되, 그 토픽이 없으면 TF 에서 만든다. `base_footprint`, `base_link`, 이름이 `/base_footprint` · `/base_link` 로 끝나는 프레임 순으로 찾는다. 화면은 tf2 버퍼를 쓰지 않는다. `/tf` 와 `/tf_static` 을 자식 프레임별로 담아 두고 평면 포즈를 직접 합성한다. 합성 깊이는 16단에서 멈춘다.

### 왼쪽 패널 — COMMAND

| 컨트롤 | 하는 일 | 보내는 것 |
|---|---|---|
| `+ Add Waypoint` | 장면을 경유점 추가 모드로. 주행 중에는 꺼지고 비활성 | — |
| 경유점 목록 | 행마다 `i  x X.XX  y Y.YY  yaw Z.ZZ`. 행을 고르면 장면에서도 선택되고, 장면에서 고르면 행이 따라온다 | — |
| `Up` · `Down` | 고른 경유점의 순서를 한 칸 바꾼다 | — |
| `Delete` | 고른 경유점을 지운다 | — |
| `Send` | 경유점 수에 따라 액션 하나를 보낸다. 아래 그림 | `/navigate_to_unknown_pose` · `/navigate_to_pose` · `/navigate_to_poses` |
| `Cancel` | 세 액션 클라이언트의 목표를 모두 취소하고 편집 잠금을 푼다 | 액션 취소 |
| `Clear` | 조준 포즈와 경유점을 모두 지운다 | — |
| `Init Pose` | 장면의 조준 포즈를 초기 위치로 보낸다 | `/initialpose` (`PoseWithCovarianceStamped`, 공분산 x 0.25 · y 0.25 · yaw 0.0685) |

```mermaid
flowchart TD
    A["Send"] --> N{"경유점 수"}
    N -->|"0개"| Z["조준 포즈 하나"]
    N -->|"1개"| U{"/navigate_to_unknown_pose<br/>100 ms 안에 준비됐나"}
    N -->|"2개 이상"| P["/navigate_to_poses<br/>NavigateToPoses"]
    Z --> U
    U -->|"예"| F["NavigateToUnknownPose<br/>조정값은 모두 0 = 서버 기본값"]
    U -->|"아니오"| G["/navigate_to_pose<br/>NavigateToPose"]
```

목표가 하나면 먼저 미지 목표 액션을 쓴다. 이 액션은 지도에서 아직 모르는 칸에 놓인 목표도 받는다. 그 서버가 없으면 일반 `NavigateToPose` 로 내려간다. 보낸 뒤에는 Goal 줄이 `Sending` → `Accepted` 또는 `Rejected` → `Running i/n`(경유 경로) 또는 `Frontier <단계> #k`(미지 목표) → `Finished (<코드>)` 로 바뀐다. 주행이 성공하면 경로 · frontier 오버레이 · 경유점 · 조준 포즈를 지우고 "Navigation overlays cleared" 를 남긴다.

### 경유점 만들기

`+ Add Waypoint` 를 켜면 마우스 왼쪽 버튼이 지도 이동 대신 경유점 찍기가 된다. 기존 경유점 12px 안을 누르면 그 점을 고른다. 빈 곳을 누르면 그 자리에 조준 포즈를 놓고, 끄는 방향으로 머리를 돌리고(`yaw = atan2(Δy, Δx)`), 놓으면 경유점 하나가 붙는다. `Send` 를 누르면 추가 모드가 꺼진다.

주행 중에는 경유점을 더하지 못한다. `/motion_status` 가 active 이고 도착 · 완료 · 정체 · 막힘이 모두 아니면 `+ Add Waypoint` 를 끄고 잠근다. 취소, 주행 결과, 또는 실행 관찰의 `action_status` 가 aborted · canceled · succeeded 이거나 `runtime_state` 가 idle 이 되면 풀린다. `Up` · `Down` · `Delete` 는 잠그지 않는다.

```mermaid
stateDiagram-v2
    state "끔 · 왼쪽 드래그는 이동" as OFF
    state "켬 · 대기" as ON
    state "조준 중" as AIM
    state "잠김 · 주행 중" as LOCK
    [*] --> OFF
    OFF --> ON: Add Waypoint 체크
    ON --> AIM: 빈 곳을 누름
    AIM --> AIM: 끌어서 방향을 정함
    AIM --> ON: 놓으면 경유점 추가
    ON --> ON: 기존 경유점을 누르면 선택
    ON --> OFF: Send 또는 체크 해제
    OFF --> LOCK: 주행 시작
    ON --> LOCK: 주행 시작
    LOCK --> OFF: 취소 · 결과 · idle
```

### 왼쪽 패널 — VISUALIZATION

레이어 15개가 체크박스, 그린 16px 아이콘, 이름 한 줄씩이다. 처음에는 모두 켜져 있다. 세 레이어는 끄면 그리기만 멈추지 않고 ROS 구독을 없앤다. 다시 켜면 구독을 새로 만든다. 코스트맵 두 장과 스캔이 그 셋이다. 나머지 열둘은 그리기만 끈다.

| # | 라벨 | 그리는 것 | 끄면 |
|---|---|---|---|
| 1 | Grid | 미터 격자 | 그리기만 |
| 2 | Map | `/map` | 그리기만 |
| 3 | Global Costmap | `/global_costmap` | 구독도 끊음 |
| 4 | Local Costmap | `/local_costmap` | 구독도 끊음 |
| 5 | Exact Footprint | 로봇 외곽 대시 사각형 | 그리기만 |
| 6 | Robot | URDF 로 만든 로봇 모형 | 그리기만 |
| 7 | Global Plan | `/global_plan` | 그리기만 |
| 8 | Local Plan | `/local_plan` | 그리기만 |
| 9 | Spatial Overlay | `/spatial_segment_markers` 의 복도 · 영역 · 문 | 그리기만 |
| 10 | Original Goal | `/frontier/unknown_goal` | 그리기만 |
| 11 | Known/Staging Goal | `/frontier/known_goal` | 그리기만 |
| 12 | Frontier Global Plan | `/frontier/global_plan` | 그리기만 |
| 13 | Frontier Local Plan | `/frontier/local_plan` | 그리기만 |
| 14 | LaserScan | `/scan` | 구독도 끊고 점을 지움 |
| 15 | TF | 프레임 축과 이름 | 그리기만 |

구독을 끊고 다시 만들 때마다 이벤트 목록에 "… subscription disabled" · "… subscription enabled" 가 남는다.

### 장면

[//]: # "그림: 장면만 확대한 캡처. 회색 바탕, 흰 지도, 하늘색 · 분홍 코스트맵, 노란 대시 경유점 경로와 번호 붙은 경유점, TF 축"

RViz 의 위에서 내려다보는 2D 뷰를 QPainter 로 다시 그렸다. 카메라는 yaw · pitch · 배율 · 초점을 갖는 2.5D 투영이다. 화면 좌표는 초점에서의 변위를 카메라의 오른쪽 · 위쪽 축에 내적해 배율을 곱한다. 클릭은 카메라 평면에서 쏜 광선을 z = 0 바닥과 만나게 해 지도 좌표로 바꾼다.

| 입력 | 동작 |
|---|---|
| Shift + 끌기 | 궤도 회전. 픽셀당 0.006 rad, pitch 0.15 ~ π/2 |
| 오른쪽 · 가운데 끌기, 추가 모드가 아닐 때 왼쪽 끌기 | 이동. 로봇 따라가기가 꺼진다 |
| 휠 | 한 칸에 ×1.12 또는 ×0.89. 18–540 px/m |
| 추가 모드에서 왼쪽 누르기 · 끌기 · 놓기 | 경유점과 방향 |
| `F` 버튼 (Follow robot) | 로봇 따라가기 켬 · 끔 |
| `R` 버튼 (Reset camera) | 90 px/m, 원점, yaw 0, 바로 위(pitch π/2), 따라가기 끔 |

그리는 순서와 색은 다음과 같다. 코드의 RGB 값을 16진으로 옮겼고, α 는 0–255 불투명도다.

| 순서 | 레이어 | 색 · 모양 |
|---|---|---|
| 0 | 바탕 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#303030;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#303030` RViz 와 같은 회색 |
| 1 | 지도 | 빈 칸 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffffff`, 점유(50 초과) <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#000000;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#000000`, 미지 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(128 128 128 / 36%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#808080` α92 |
| 2 | 전역 코스트맵 | 아래 램프, 불투명도 0.74 |
| 3 | 지역 코스트맵 | 같은 램프, 불투명도 0.82 |
| 4 | 격자 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(160 160 164 / 25%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#a0a0a4` α64 1px. 1 m 간격, 150 px/m 를 넘게 확대하면 0.5 m |
| 5 | 레이저 스캔 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(156 255 92 / 86%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#9cff5c` α220 2px 둥근 점. 스캔 프레임의 TF 로 지도 좌표에 옮긴 점 |
| 6 | 전역 경로 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff6040;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff6040` 3.5px 실선 |
| 7 | 지역 경로 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#00c8ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#00c8ff` 3.5px 실선 |
| 8 | frontier 전역 경로 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff46d2;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff46d2` 3px 대시 |
| 9 | frontier 지역 경로 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#5fff98;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#5fff98` 3px 점선 |
| 10 | 공간 분할 | 흰 6px(α135) 테두리 위에 검은 3.4px(α245) 선. 점은 4.5px 검은 점 |
| 11 | 실제 footprint | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(88 150 255 / 82%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#5896ff` α210 1.5px 대시. `base_footprint` 둘레 x ±0.10 m · y ±0.09 m |
| 12 | 로봇 | 상자 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(205 209 214 / 51%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#cdd1d6` α130, 원기둥 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(182 188 196 / 47%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#b6bcc4` α120, 구 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(168 196 224 / 51%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#a8c4e0` α130, 바퀴 · 라이다 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(24 28 32 / 92%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#181c20` α235. 높이 있는 부품은 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(62 110 255 / 47%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#3e6eff` α120 대시로 바닥까지 내려 긋는다 |
| 13 | 경유점 경로 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(255 210 64 / 90%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffd240` α230 2.5px 대시 꺾은선 |
| 14 | 경유점 | 반지름 7px 원. 보통 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff6040;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff6040`, 고른 점 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffb400;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffb400` 3px. 0.22 m 방향 눈금과 번호 |
| 15 | 조준 포즈 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffb400;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffb400` 화살표, 길이 0.22 m |
| 16 | 원래 목표 · 아는 목표 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff46d2;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff46d2` · <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#5fff98;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#5fff98` 화살표 |
| 17 | TF | 프레임마다 0.18 m 축. X <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#e63c30;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#e63c30` · Y <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#50be60;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#50be60` · Z <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#3e6eff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#3e6eff` 4px, 가운데 점 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(70 125 255 / 86%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#467dff` α220, 이름 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(255 214 102 / 90%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffd666` α230 |

코스트맵은 비용을 다섯 구간으로 나눠 칠한다.

| 비용 | 색 |
|---|---|
| 99 이상 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(0 252 252 / 96%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#00fcfc` α245 |
| 85 이상 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(0 235 255 / 86%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#00ebff` α220 |
| 70 이상 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(255 126 150 / 80%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff7e96` α205 |
| 50 이상 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(244 151 178 / 70%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#f497b2` α178 |
| 0 초과 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(184 160 232 / 57%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#b8a0e8` α145 |
| 0 이하 · 미지 | 투명 |

로봇 모형은 `/robot_description` 의 URDF 를 `QXmlStreamReader` 로 읽어 만든다. 링크마다 `<visual>` 을, 없으면 `<collision>` 을 쓰고, 상자 · 원기둥 · 구 · 메시를 구분한다. 링크 위치는 TF 에서, 없으면 조인트 사슬(32단까지)에서 얻는다. 이름에 `base_link` · `base_footprint` · `base_plate`, `wheel` · `tire`, `scan` · `lidar` · `lds`, `caster` 가 들어간 프레임은 정해 둔 모양으로 그린다. STL 메시를 읽어 면을 그리는 코드도 있지만 상수 하나로 꺼 두었고, 지금은 기본 도형만 그린다.

공간 분할 오버레이는 마커 이름공간 넷(`spatial_corridors`, `spatial_area_boxes`, `spatial_doors`, `spatial_labels`)만 받는다. 모든 마커로 만든 서명이 지난번과 같으면 변환을 다시 하지 않는다.

### 오른쪽 패널 — NAVIGATION STATUS

| 줄 | 처음 | 값 | 출처 |
|---|---|---|---|
| Motion | `Idle` | Reached → Stalled → Blocked → Running → Idle, 앞의 것이 이김 | `/motion_status` |
| Remaining | `-- m` | `0.00 m` | `remaining_distance` |
| Heading | `-- rad` | `0.00 rad` | `heading_error` |
| Goal | `Idle` | 액션 진행 문구. 실행 관찰의 `action_status`(없으면 `runtime_state`). frontier 가 돌면 그 단계 | 액션 · `/observation/runtime/summary` · `/frontier/status` |
| Blocked Source | `Clear` | Safety Gate → Costmap → Obstacle → Stalled → Blocked → Local Plan → Clear 순. 실행 관찰이 `blocked_context` 를 주면 그 값 | `/motion_status` · `/observation/runtime/summary` |
| Recovery | `idle` | `recovery_phase` | `/observation/runtime/summary` |
| Frontier | `IDLE` | 단계, 반복 횟수 `#n`, 원래 목표가 알려졌으면 `known`, 남은 거리 `X.XX m`, 멈췄으면 `inactive` | `/frontier/status` |

Motion 은 도착(`goal_reached` 또는 `command_completed`)을 가장 먼저 본다. 정체와 막힘은 그다음이다. 라벨은 값이 바뀔 때만 다시 쓴다.

### 오른쪽 패널 — EVENTS / FEEDBACK

한 줄에 `HH:mm:ss  <요약>` 이다. 줄을 감싸고, 100줄을 넘으면 오래된 줄부터 버리고, 새 줄이 오면 아래로 내려간다. 실행 관찰의 JSON 이벤트는 `event_type`, `runtime_state`, `action_status_label`, `goal i/n`, `blocked_context`, `recovery_phase`, `local_escape`, `recoveries n` 을 세로 막대로 이어 한 줄로 줄인다.

| 이벤트 | 언제 |
|---|---|
| `ROS connected` · `ROS stopped` | 노드를 만들고 스레드를 돌렸을 때 · 멈췄을 때 |
| `Robot description loaded: N visual(s)` | URDF 를 읽었을 때 |
| `Goal sent` · `Route sent: N waypoint(s)` · `Route accepted` | 목표 · 경로를 보내고 받아들여졌을 때 |
| `Route Finished (4)` | 결과가 왔을 때. 괄호 안은 액션 결과 코드 |
| `Cancel requested` | `Cancel` |
| `Navigation overlays cleared` | 성공한 뒤 오버레이를 지웠을 때 |
| `… action server is not ready` | 액션 서버가 100 ms 안에 준비되지 않았을 때 |
| `… subscription disabled` · `enabled` | 레이어 토글로 구독을 끊거나 만들었을 때 |
| `ROS executor stopped: <이유>` | 실행기가 예외로 멈췄을 때 |

### 오른쪽 패널 — JOYSTICK

동그란 패드 하나와 `Linear X 0.000 m/s`, `Angular Z 0.000 rad/s` 두 줄이다. 패드는 168 × 168px 를 원하고 136 × 136px 까지 줄어든다.

- 누른 점을 패드 중심에서의 변위로 바꾸고 반지름으로 나눈다. 길이가 1 을 넘으면 1 로 자른다. 0.05 안쪽은 0 이다.
- `linear.x = −n.y × 0.22`, `angular.z = −n.x × 1.8` 이다. 위가 전진, 왼쪽이 반시계 회전이다. 두 최댓값과 주기는 노드 파라미터에서 온다.
- 누르는 순간 명령 하나를 보내고, 끄는 동안 20 Hz 정밀 타이머로 보낸다. 받는 쪽은 최댓값으로 한 번 더 자르고, 유한하지 않은 값은 0 으로 바꿔 `/cmd_vel` 에 발행한다.
- 놓을 때, 포인터가 패드를 벗어날 때, 패드가 꺼질 때, AI 모드로 바꿀 때, 창을 닫을 때, ROS 를 멈출 때 0 Twist 를 한 번 보낸다.

```mermaid
sequenceDiagram
    participant Op as 운영자
    participant Pad as JoystickWidget
    participant W as RosWorker
    participant Base as 로봇 /cmd_vel
    Op->>Pad: 패드 안을 누름
    Pad->>W: 첫 명령, 바로
    loop 50 ms 마다, 20 Hz
        Op->>Pad: 끌기
        Pad->>W: commandRequested, 큐 연결
        W->>Base: Twist, 최댓값으로 다시 자름
    end
    Op->>Pad: 놓음 또는 패드 밖으로
    Pad->>W: stopRequested
    W->>Base: 0 Twist 한 번
```

### MANUAL · AI 모드

처음에는 MANUAL 이다. 두 모드는 같은 장면을 쓰고, 옆 패널만 바뀐다. MANUAL 은 왼쪽 268px · 오른쪽 330px 패널을 펴고 AI 패널을 0 으로 접는다. AI 는 그 반대다. 폭은 230 ms 동안 OutCubic 곡선으로 함께 움직이고, 0 이 된 패널은 숨긴다. 애니메이션이 끝나면 창 크기와 위치를 원래대로 돌린다.

```mermaid
stateDiagram-v2
    [*] --> MANUAL: 창을 열 때, 애니메이션 없이
    MANUAL --> AI: AI 를 누름
    AI --> MANUAL: MANUAL 을 누름
    note right of MANUAL
        왼쪽 268px, 오른쪽 330px
        AI 패널 0px
    end note
    note right of AI
        AI 패널은 창 폭의 절반, 520–820px
        양쪽 패널 0px, 숨김
        들어올 때 조이스틱 정지 1회
    end note
```

### AI 모드 — AI MISSION CONTROL

[//]: # "그림: AI 모드 창. 왼쪽 AI MISSION CONTROL 패널(상태 알약, 도구 줄, 추천 문장, 대화 말풍선, 입력칸)과 오른쪽 장면"

운영자가 문장으로 시키는 패널이다. 코드 주석에 따르면 [ros-rcs](/projects/ros-rcs/) 앱의 AI 패널을 Qt 로 다시 만든 것이다. 추천 문장도 그쪽에서 옮겨 왔다. 패널은 문장을 해석하지 않는다. 문장을 그대로 AI 명령 처리기에 넘기고 답을 말풍선으로 보인다.

| 자리 | 컨트롤 | 하는 일 |
|---|---|---|
| 머리 | `AI MISSION CONTROL` | 22px 제목 |
| 머리 | 상태 알약 `OFFLINE` · `ONLINE` | 처리기 서비스가 준비됐는지 |
| 머리 | `Clear` | 대화를 지우고 첫 안내 말풍선을 다시 넣는다 |
| 머리 | `⚙` | AI Connection Settings 대화상자 |
| 요약 | 한 줄 | 로봇 ID, 기준 프레임, MCP 서비스(준비됐으면 `서비스 준비됨`, 아니면 서비스 이름), provider |
| 도구 줄 | `맵에서 좌표 가져오기` 와 버튼 다섯 | 장면의 상태를 그대로 쓴다. 아래 표 |
| 추천 | `추천 AI Prompt` 버튼 둘 | 누르면 문장을 입력칸에 옮기고 초점을 준다. 바로 보내지는 않는다 |
| 대화 | 말풍선 목록 | 머리줄 SYSTEM · YOU · provider. 최대 폭 680px, 내 말은 오른쪽. 글자를 고를 수 있다 |
| 입력 | 여러 줄 입력칸, 높이 92–112px | 서식 없는 글만 받는다 |
| 보내기 | `Ollama에게 보내기` | 버튼 글자에 provider 이름이 들어간다 |

| 도구 버튼 | 하는 일 |
|---|---|
| `초기 위치` | 왼쪽 `Init Pose` 와 같다. 조준 포즈를 `/initialpose` 로 |
| `목표` | 왼쪽 `Send` 와 같다 |
| `경유` | 조준 포즈를 경유점으로 더한다. 편집이 잠겼으면 하지 않는다 |
| `취소` | 주행을 취소하고 편집 잠금을 푼다. 위험 색 |
| `지우기` | 조준 포즈와 경유점을 지운다 |

추천 문장은 둘이다. "로봇을 map 기준 x=0.00, y=0.00으로 보내줘." 와 "주행을 취소해줘." 이다. 입력칸의 자리표시 문장은 "활성 로봇에 대해 Ollama에게 물어보거나, 실행할 작업을 적어보세요." 이다.

말풍선은 셋으로 나뉜다.

- **YOU** — 운영자가 보낸 문장.
- **assistant** — 처리기의 응답. 머리에 `[amr-mcp-1 | NavigateToPose executed]` 처럼 요청 ID 와 명령 종류를 붙이고, 실행했으면 `executed` 를 단다.
- **SYSTEM** — 첫 안내, 연결 오류, 실패한 응답, 그리고 `/mcp/feedback` 으로 온 주행 결과(`MCP EVENT` 머리).

상태 알약은 주기적으로 묻지 않는다. 노드를 시작할 때, 보낼 때마다, 서비스 이름을 바꿀 때 서비스 준비 여부로 정하고, 응답이 오면 요청 ID 가 있을 때 `ONLINE` 으로 둔다. 보낼 때 서비스가 준비되지 않았으면 요청을 보내지 않고 "amr_mcp_server가 실행 중인지 확인하세요." 라는 실패 말풍선을 바로 띄운다.

AI Connection Settings 대화상자에는 칸이 넷 있다.

| 칸 | 기본값 |
|---|---|
| AMR MCP chat service | `/mcp/chat` |
| Provider | `ollama` |
| Robot ID | 기본 로봇 ID |
| Default frame | `map` |

`Apply` 는 값을 저장하고(빈 칸은 기본값), 요약 줄을 고치고, 서비스 클라이언트를 새 이름으로 다시 만든 뒤 `MCP service 설정: <이름>` 말풍선을 남긴다. `Close` 는 닫기만 한다.

### 색과 스타일

전체가 어두운 테마 하나이고, 앱 전체에 QSS 한 벌을 건다. 글꼴은 "Noto Sans", "DejaVu Sans", sans-serif 13px 이다. 버튼 색은 바탕 / 테두리 / 글자 순으로 적었다.

| 요소 | 색 |
|---|---|
| 앱 바탕 · 글자 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#101312;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#101312` · <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#c2cfca;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#c2cfca`, 라벨 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#b8c5c0;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#b8c5c0` |
| 상단 막대 | 바탕 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#171b1f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#171b1f`, 아래 선 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#303a3a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#303a3a`, 브랜드 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#f0a321;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#f0a321` |
| 모드 전환 | 틀 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0a1118;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0a1118` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#26384f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#26384f`, 글자 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#91a0ad;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#91a0ad` 12px 800. MANUAL 켜짐 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#14624f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#14624f` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#e5fff5;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#e5fff5`, AI 켜짐 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#24438e;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#24438e` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffffff` |
| 양쪽 패널 | 바탕 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#07110f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#07110f`, 테두리 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#24534c;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#24534c`, 제목 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#94d8c7;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#94d8c7` 12px 굵게, 구분선 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2f5a52;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2f5a52` |
| 알약 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#111923;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#111923` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#26384f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#26384f` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#a9b8c6;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#a9b8c6` |
| 기본 버튼 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#20252d;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#20252d` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#40504e;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#40504e` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#d8e0dd;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#d8e0dd`, 모서리 5px |
| `+ Add Waypoint` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#142653;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#142653` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#264b96;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#264b96` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#9fc2ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#9fc2ff`. 켜짐 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#24438e;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#24438e` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#86b0ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#86b0ff` |
| `Send` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0c4b21;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0c4b21` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#1c7d3c;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#1c7d3c` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#75f49d;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#75f49d` |
| `Cancel` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#581617;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#581617` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#8a2f32;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#8a2f32` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff8588;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff8588` |
| `Init Pose` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0c4a4b;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0c4a4b` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#1a7476;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#1a7476` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#64f4ee;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#64f4ee` |
| `Delete` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#411215;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#411215` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#753135;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#753135` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff9292;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff9292` |
| 목록 | 바탕 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#030505;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#030505`, 테두리 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#32433e;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#32433e`, 고른 경유점 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#1c355f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#1c355f` |
| 카메라 버튼 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#132028;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#132028` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#4a6575;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#4a6575` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#dce8ee;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#dce8ee`. 켜짐 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#14443d;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#14443d` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#45b899;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#45b899` |
| 배터리 글자 | high <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#62f58b;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#62f58b` · mid <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffd65a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffd65a` · low <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff6b6b;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff6b6b` |
| 배터리 막대 | high <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2ee66f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2ee66f` · mid <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#f0c83a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#f0c83a` · low <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ef4b4b;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ef4b4b` · unknown <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#d7dde6;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#d7dde6` |
| AI 패널 | 바탕 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#050a1d;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#050a1d`, 오른쪽 선 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#18356e;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#18356e`, 제목 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#cfe1ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#cfe1ff`, 알약 테두리 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2b5cb8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2b5cb8`. ONLINE <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2f8b63;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2f8b63` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#081b18;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#081b18` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#8ff3c8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#8ff3c8` |
| 말풍선 | SYSTEM <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#141c2b;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#141c2b` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#384a65;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#384a65`. YOU <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#122a23;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#122a23` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2e8460;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2e8460` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#e0fff0;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#e0fff0`. assistant <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#14203a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#14203a` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#3d70d0;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#3d70d0` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#e2edff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#e2edff`. 모서리 12px |
| AI 입력 · 보내기 | 입력 바탕 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#03050b;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#03050b`, 테두리 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2d62c8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2d62c8`(초점 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#4f8fb8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#4f8fb8`). 보내기 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#123d30;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#123d30` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2a8565;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2a8565` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#8ff3c8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#8ff3c8` |

조이스틱 패드는 QSS 가 아니라 직접 그린다.

| 부분 | 색 |
|---|---|
| 판 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#08101a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#08101a` |
| 테두리 (1.4px) | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2e4c80;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2e4c80` |
| 십자 대시 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#223754;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#223754` |
| 0 구역 원 (반지름의 5%) | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#3f6eb0;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#3f6eb0` |
| 벡터 선 (2px) | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffbc55;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffbc55` |
| 손잡이 (반지름 13px) · 안쪽 점 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff9917;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff9917` · <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffe2a6;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffe2a6` |

### 갱신 주기

화면은 고정 프레임률로 돌지 않는다. 데이터 시그널이 오면 `update()` 를 부르고, 다시 그리기는 Qt 가 모아서 한다.

| 대상 | 주기 |
|---|---|
| 전역 · 지역 코스트맵 | 각각 1000 ms 에 한 번까지만 화면에 넘김 (`costmap_emit_period_ms`) |
| 조이스틱 | 끄는 동안 20 Hz (`joystick_publish_rate_hz`) |
| 지도 · 경로 · 스캔 · TF · 상태 | 올 때마다 |
| 상태 라벨 | 값이 바뀔 때만 다시 씀 |
| 공간 분할 오버레이 | 마커 서명이 바뀔 때만 다시 변환 |
| 이벤트 목록 | 최대 100줄 |

### ROS 스레드와 화면 스레드

```mermaid
flowchart LR
    subgraph SPIN["ROS 스레드 · MultiThreadedExecutor"]
        CB["구독 콜백"]
        CONV["Qt 값 타입으로 변환<br/>GridMap · PathData · ScanData"]
        TFC["TF 캐시<br/>/tf · /tf_static"]
    end
    subgraph GUIT["GUI 스레드 · Qt 이벤트 루프"]
        SW["SceneWidget"]
        MW["MainWindow<br/>상태 · 이벤트"]
        AIC["AiChatPanel"]
        SL["RosWorker 슬롯<br/>목표 · 취소 · cmd_vel · 채팅"]
    end
    ROS["ROS 2 그래프"]
    ROS --> CB
    CB --> CONV
    CB --> TFC
    TFC --> CONV
    CONV -->|"시그널, 큐로 전달"| SW
    CONV -->|"시그널, 큐로 전달"| MW
    CONV -->|"시그널, 큐로 전달"| AIC
    SW -->|"경유점 · 조준 포즈"| MW
    MW --> SL
    AIC --> SL
    SL -->|"발행 · 액션 · 서비스"| ROS
```

`RosWorker` 가 ROS 를 모두 맡는다. 노드와 `MultiThreadedExecutor` 를 갖고 실행기를 `std::thread` 하나에서 돌린다. 콜백은 ROS 메시지를 Qt 값 타입으로 바꿔 시그널로 내보낸다. 받는 위젯은 GUI 스레드에 있어서 Qt 가 시그널을 큐로 옮긴다. 조이스틱에서 `RosWorker` 로 가는 연결은 처음부터 `Qt::QueuedConnection` 으로 적었다. `RosWorker` 에는 시그널 26개와 공개 슬롯 11개가 있고, `MainWindow` 가 `connect` 70번으로 전체를 잇는다.

### 화면의 ROS 입출력

토픽 · 액션 · 서비스 이름은 모두 노드 파라미터다. 파라미터는 36개이고 launch 는 파라미터 파일 없이 기본값으로 띄운다.

| 묶음 | 토픽 | 타입 | QoS |
|---|---|---|---|
| 지도 | `/map` | `OccupancyGrid` | 1, reliable, transient_local |
| 코스트맵 | `/global_costmap` · `/local_costmap` | `OccupancyGrid` | 전역은 1 reliable transient_local, 지역은 1 best_effort volatile |
| 센서 | `/scan` | `LaserScan` | SensorDataQoS |
| 경로 | `/global_plan` · `/local_plan` | `Path` | 시스템 기본 |
| 포즈 | `/pose` | `PoseStamped` | 시스템 기본 |
| frontier | `/frontier/unknown_goal` · `known_goal` · `global_plan` · `local_plan` · `status` | `PoseStamped` · `Path` · `FrontierNavigationStatus` | 목표와 상태는 1 reliable transient_local |
| 공간 분할 | `/spatial_segment_markers` | `MarkerArray` | 1 reliable transient_local |
| 주행 상태 | `/motion_status` | `MotionStatus` | 시스템 기본 |
| 실행 관찰 | `/observation/runtime/summary` · `events` | `String`(JSON) | 시스템 기본 |
| AI 피드백 | `/mcp/feedback` | `String` | 시스템 기본 |
| 배터리 | `/battery_state` | `BatteryState` | 시스템 기본 |
| 로봇 모델 | `/robot_description` | `String`(URDF) | 1 reliable transient_local |
| TF | `/tf` · `/tf_static` | `TFMessage` | 시스템 기본 · 1 reliable transient_local |

| 나가는 것 | 이름 | 타입 |
|---|---|---|
| 발행 | `/initialpose` | `PoseWithCovarianceStamped` |
| 발행 | `/cmd_vel` | `Twist`, depth 10 |
| 서비스 클라이언트 | `/mcp/chat` | `amr_msgs/AiChat` |
| 액션 클라이언트 | `/navigate_to_pose` · `/navigate_to_poses` · `/navigate_to_unknown_pose` | `NavigateToPose` · `NavigateToPoses` · `NavigateToUnknownPose` |

| 파라미터 | 기본값 | 쓰임 |
|---|---|---|
| `max_linear_speed` | 0.22 | 조이스틱 최대 선속도 m/s. 유한하지 않거나 0 이하면 0.22 |
| `max_angular_speed` | 1.8 | 조이스틱 최대 각속도 rad/s. 같은 규칙 |
| `joystick_publish_rate_hz` | 20 | 조이스틱 발행 주기. 같은 규칙 |
| `costmap_emit_period_ms` | 1000 | 코스트맵을 화면에 넘기는 최소 간격 |
| `subscribe_global_costmap` · `subscribe_local_costmap` · `subscribe_scan` · `subscribe_frontier_overlay` | true | 처음에 구독할지 |
| `ai_chat_service_name` | `/mcp/chat` | AI 처리기 서비스 |

## RViz 연결 — `amr_rviz`

RViz2 로 다루고 싶은 사람을 위한 짧은 길이다. `rviz.launch.py` 가 `rviz_bridge` 노드와 `amr_light.rviz` 설정의 RViz2 를 함께 띄운다.

| RViz 쪽 | 브리지가 하는 일 |
|---|---|
| `2D Goal Pose` 도구 → `/rviz/goal` (`PoseStamped`) | `/navigate_to_pose` 목표로 보낸다 |
| `/rviz/goals` (`PoseArray`) | `/navigate_to_poses` 목표로 보낸다 |
| 프레임이 비어 있음 | `map` 으로 채운다 |
| 시각이 0 | 지금 시각으로 채운다 |
| 액션 서버 | 1초까지 기다린다 |

`amr_light.rviz` 는 위에서 내려다보는 직교 뷰 하나다. 격자, TF, 지도(`/map`, `/map_updates`), 추정 포즈(`/pose`), 전역 경로, 지역 경로를 보이고, 도구는 초기 위치(`/initialpose`), 목표(`/rviz/goal`), 점 찍기(`/clicked_point`)다.

## MQTT 로봇 API — `amr_mqtt_server`

로봇 쪽에서 도는 `mqtt_server` 노드 하나다. ROS 토픽을 MQTT 로 내보내고, MQTT 로 온 명령을 ROS 발행 · 서비스 호출 · 액션으로 바꾼다. 클라이언트는 Eclipse Paho MQTT C 의 동기 API 다. 이 API 는 ROS 를 모르는 원격 앱과 로봇 사이의 계약이다.

### 토픽 구조

모든 토픽은 `<root>/<robot_id>/<이름>` 이다. `root` 의 기본값은 `/navigation` 이다. 앞의 `/` 는 하나로 맞추고 끝의 `/` 는 뗀다. 로봇 ID 는 `[A-Za-z0-9_-]+` 만 받는다.

```mermaid
flowchart LR
    ROOT["/navigation/robot_id"]
    ROOT --> VIZ["viz/ 아래 21개<br/>JSON, 언제나"]
    ROOT --> RAW["telemetry/ 아래 21개<br/>CDR 바이트, 켰을 때만"]
    ROOT --> MO["motion/command"]
    ROOT --> PO["pose/set → pose/result"]
    ROOT --> NA["navigation/command · cancel<br/>→ result · feedback · status"]
    ROOT --> MA["map/save → map/result"]
    ROOT --> SY["system/ping · robot<br/>→ system/result"]
    ROOT --> SE["segment/request → segment/response"]
    ROOT --> RO["route/request → route/response"]
```

- **텔레메트리는 두 갈래다.** `viz/<이름>` 에는 JSON 을 언제나 보낸다. `telemetry/<이름>` 에는 `rclcpp::Serialization` 으로 만든 CDR 바이트를 보내는데, `mqtt.raw_telemetry_enabled` 가 켜졌을 때만이다. 기본은 꺼짐이다.
- **QoS 는 모두 0 이다.** 텔레메트리 · 명령 · 서비스 셋을 따로 정할 수 있지만 기본값은 모두 0 이다. retained 는 지도, `tf_static`, `robot_description` 셋뿐이다.
- **간격은 엔드포인트마다 따로 자른다.** 단조 시계의 ms 로 마지막 발행 뒤 최소 간격을 지킨다.

### 텔레메트리 (ROS → MQTT)

| 이름 | ROS 토픽 | 최소 간격 | 비고 |
|---|---|---|---|
| `map` | `/map` | — | 처음 한 번, retained |
| `robot_pose` | `/pose` | 50 ms | |
| `global_path` | `/global_plan` | 200 ms | |
| `local_path` | `/local_plan` | 100 ms | |
| `global_costmap` | `/global_costmap` | 300 ms | |
| `local_costmap` | `/local_costmap` | 150 ms | |
| `motion_status` | `/motion_status` | 100 ms | |
| `scan` | `/scan` | 100 ms | |
| `odom` | `/odom` | 매번 | |
| `imu` | `/imu` | 매번 | |
| `tf` | `/tf` | 50 ms | |
| `tf_static` | `/tf_static` | — | 처음 한 번, retained |
| `joint_states` | `/joint_states` | 매번 | |
| `robot_description` | `/robot_description` | — | 처음 한 번, retained. footprint 다각형을 덧붙임 |
| `battery_state` | `/battery_state` | 1000 ms | |
| `temp_map/raw` | `/slam/map/temp/raw` | 1000 ms | |
| `temp_map/refined` | `/slam/map/temp/refined` | 700 ms | 맵 저장에 쓰려고 마지막 지도를 들고 있음 |
| `mapping_pose` | `/slam/mapper/pose` | 100 ms | |
| `slam_graph` | `/slam/mapper/graph_debug` | 700 ms | JSON 을 그대로 |
| `observation/runtime/summary` | `/observation/runtime/summary` | 200 ms | JSON 을 그대로 |
| `observation/runtime/events` | `/observation/runtime/events` | 50 ms | JSON 을 그대로 |

`map` 은 처음 한 번만 보내고 retained 로 남긴다. 계속 바뀌는 지도는 `temp_map/*` 두 엔드포인트로 흐른다.

JSON 은 메시지 타입마다 `snprintf` 로 직접 쓴다. 숫자는 소수 여섯 자리다. 쿼터니언이 있는 곳에는 `yaw` 를 계산해 덧붙인다.

```text
PoseStamped      {"frame", "position":{x,y,z}, "orientation":{x,y,z,w,yaw}}
Path             {"frame", "pose_count", "poses":[PoseStamped ...]}
OccupancyGrid    {"frame", "info":{width, height, resolution, origin:{position, orientation+yaw}}, "data":[int8 ...]}
MotionStatus     {"frame", "command_id", "active", "goal_reached", "obstacle_detected", "blocked", "stalled",
                  "local_plan_valid", "costmap_blocked", "safety_gate_blocked", "has_blocked_pose",
                  "remaining_distance", "heading_error", "current_pose", "blocked_pose"}
LaserScan        {"frame", "angle_min", "angle_max", "angle_increment", "range_min", "range_max",
                  "ranges_count", "ranges":[float 또는 null]}
Odometry         {"frame", "child_frame", "pose":{position, orientation}, "twist":{linear, angular}}
Imu              {"frame", "orientation", "angular_velocity", "linear_acceleration"}
JointState       {"frame", "name":[], "position":[], "velocity":[], "effort":[]}
TFMessage        {"transforms":[{"header":{"stamp":{sec,nanosec}, "frame_id"}, "child_frame_id",
                  "translation", "rotation":{x,y,z,w,yaw}}]}
robot_description {"data": URDF 문자열, "footprint_polygon":[x0, y0, ...]}
BatteryState     {"frame", "voltage", "current", "percentage", "power_supply_status",
                  "power_supply_health", "power_supply_technology", "present"}
```

- 스캔의 무한대 · NaN 거리는 `null` 이 된다.
- 배터리 `percentage` 는 1 이하면 100 을 곱하고, 유한하지 않으면 −1 이다.
- `String` 으로 오는 JSON 토픽은 손대지 않고 넘긴다.

### 명령과 요청 (MQTT → ROS)

| 들어오는 토픽 | 페이로드 | 로봇 쪽 동작 | 응답 토픽 |
|---|---|---|---|
| `motion/command` | `{"linear":{x,y,z},"angular":{x,y,z}}` 또는 평평한 `linear_x` … `angular_z`. 첫 바이트가 `{` 가 아니면 CDR `Twist` 로 읽음 | `/cmd_vel` 발행 | 없음 |
| `pose/set` | `request_id`, `frame` 또는 `frame_id`(기본 `map`), `x`, `y`, `yaw`, 선택 `covariance_x` · `covariance_y` · `covariance_yaw` | `/initialpose` 발행. 공분산 기본 0.25 · 0.25 · 0.0685 | `pose/result` |
| `navigation/command` | `request_id`, `goal_poses[]` | `/navigate_to_poses` 목표 | `navigation/result` · `feedback` · `status` |
| `navigation/cancel` | `request_id` | 진행 중인 목표 취소 | `navigation/result` |
| `map/save` | `request_id`, `basename` | 마지막 정제 지도를 PGM + YAML 로 저장 | `map/result` |
| `system/ping` | `request_id`, `sent_at_ms` | 없음 | `system/result` — `sent_at_ms` 를 되돌리고 `bridge_time_ms`, `pong` |
| `system/robot` | `request_id`, `robot_id` | 200 ms 타이머가 토픽을 다시 짓고 브로커에 다시 붙음. 실패하면 되돌림 | `system/result` |
| `segment/request` | `request_id`, `start`, `goal` | `/plan_segment` 비동기 호출 (서비스를 1초 기다림) | `segment/response` — 보냈다는 확인 |
| `route/request` | `request_id`, `start`, `waypoints[]` | `/plan_route` 비동기 호출 | `route/response` — 보냈다는 확인 |

응답은 모두 `request_id`, `success`, `message` 를 갖는다. 필수 키가 없거나, 로봇 ID · 파일 이름이 허용 문자를 벗어나면 `success: false` 와 이유를 돌려준다.

### 경로 주행 세션

MQTT 로 시작한 주행은 한 번에 하나다. 주행 중에 새 `navigation/command` 가 오면 거절한다.

```mermaid
sequenceDiagram
    participant C as 원격 앱
    participant B as MQTT 브로커
    participant M as mqtt_server
    participant N as /navigate_to_poses
    C->>B: navigation/command, request_id와 goal_poses
    B->>M: 20 ms 폴링에서 꺼냄
    alt 목표가 비었거나, 이미 주행 중이거나, 서버가 1초 안에 없음
        M->>B: navigation/result, success false
    else 정상
        M->>N: NavigateToPoses 목표
        N-->>M: 수락 또는 거절
        M->>B: navigation/result, goal accepted 또는 goal rejected
        loop 주행하는 동안
            N-->>M: 피드백과 액션 상태
            M->>B: navigation/feedback, navigation/status
        end
        N-->>M: 결과
        M->>B: navigation/result, status_code 4 · 5 · 6, completed_goals
    end
    B->>C: 응답 토픽들
```

- **피드백** 은 `goal_id`(32자리 16진), `current_goal_index`, `goal_count`, `distance_remaining`, `number_of_recoveries`, `navigation_time`, `estimated_time_remaining`, `current_pose` 다.
- **상태** 는 `status_list: [{goal_id, status}]` 이고, MQTT 로 시작한 목표가 살아 있는 동안만 보낸다.
- **결과** 의 `status_code` 는 4 성공, 5 취소, 6 중단 · 기타다. `success` 는 SUCCEEDED 이고 `error_code` 가 NONE 일 때만 참이다. `error_msg` 가 비면 메시지는 `succeeded` · `canceled` · `aborted` 다.

### 맵 저장

`map/save` 는 `temp_map/refined` 로 들어온 마지막 지도를 파일 둘로 쓴다. 파일 이름은 `[A-Za-z0-9_.-]+` 만 받고, 저장 폴더는 설정 파일의 `ros.save.directory` 다. 폴더가 없으면 권한 0775 로 만든다.

| 파일 | 내용 |
|---|---|
| `<basename>.pgm` | P5 바이너리, 행을 뒤집어 씀. 칸 값 0 → 254(빈 칸), 50 이상 → 0(점유), 나머지 → 205(미지) |
| `<basename>.yaml` | `image`, `resolution`(소수 아홉 자리), `origin: [x, y, yaw]`, `negate: 0`, `occupied_thresh: 0.65`, `free_thresh: 0.196` |

### 연결과 수신

- **연결.** 클라이언트 ID 는 `<접두어>_<robot_id>` 다. keep-alive 300초, clean session 꺼짐, 영속 저장 없음. 사용자 이름 · 비밀번호 칸은 있다.
- **재연결.** 발행과 폴링 전마다 연결을 확인한다. 끊겼으면 1초에 한 번까지만 다시 붙고, 붙으면 명령 토픽을 다시 구독한다.
- **발행.** 메시지를 보내고 완료를 1000 ms 까지 기다린다. 실패하면 끊긴 것으로 본다.
- **수신.** 20 ms 타이머가 한 번에 최대 8개 메시지를 꺼내 처리한다. 노드는 단일 스레드로 돈다.

## AI 명령 처리기 — `amr_mcp_server`

이 저장소의 MCP 는 Mission/Command Processor 다. Model Context Protocol 이 아니다. JSON-RPC 도, 도구 레지스트리도, stdio · SSE 전송도 없다. "도구"는 `RosToolExecutor` 의 C++ 메서드다. README 는 이것을 예전의 TypeScript · WebSocket · MQTT 방식 설계와 견준다. 지금 것은 Node.js 런타임 없이 ROS 그래프 안에서 바로 토픽 · 액션 · 서비스를 부르는 rclcpp 노드다.

### 인터페이스

| 종류 | 이름 | 타입 |
|---|---|---|
| 서비스 서버 | `/mcp/chat` | `amr_msgs/AiChat` |
| 발행 | `/mcp/events` | `String`, JSON `{"event_type", "message"}` |
| 발행 | `/mcp/feedback` | `String`, 사람이 읽는 한 줄 |
| 발행 | `/initialpose` · `/cmd_vel` | 도구가 쓸 때만 |
| 액션 클라이언트 | `/navigate_to_pose` · `/navigate_to_poses` | |
| 스냅샷 구독 | `/battery_state` · `/pose` · `/motion_status` · `/observation/runtime/summary` · `/observation/runtime/events` | 최신값을 뮤텍스로 보관 |

```text
# AiChat.srv 요청
string provider
string robot_id
string default_frame
string message
---
# 응답
bool   accepted
bool   command_executed
string command_type
string response
string request_id
string error_message
```

요청 ID 는 `amr-mcp-<n>` 이다. 처리기는 요청을 받을 때마다 `chat.request`, 답할 때 `chat.response` 이벤트를 낸다. 도구는 `navigate_to_pose.goal_response`, `navigate_to_pose.result`, `navigate_route.goal_response`, `navigate_route.result`, `cancel_navigation`, `set_initial_pose`, `send_motion_command` 를 낸다. 주행 결과는 `/mcp/feedback` 에도 "NavigateToPose 주행 결과: 성공" 처럼 한 줄로 나간다. 결과 낱말은 성공 · 실패 · 취소 · 알 수 없음이다.

```mermaid
classDiagram
    class AmrMcpNode {
        handleChat(request, response)
        nextRequestId() string
    }
    class PromptInterpreter {
        parse(message) AiCommand
    }
    class RosToolExecutor {
        execute(command, snapshot) ExecutionResult
    }
    class TopicSnapshot {
        data() SnapshotData
    }
    class OllamaClient {
        ask(message, snapshot) string
    }
    class AiCommandType {
        <<enumeration>>
        ChatOnly
        RequestStatus
        NavigateToPose
        NavigateRoute
        CancelNavigation
        SetInitialPose
        SaveMap
        SendMotionCommand
        RequestPlanSegment
        RequestPlanRoute
        ChangeRobotId
        Unknown
    }
    AmrMcpNode *-- PromptInterpreter
    AmrMcpNode *-- TopicSnapshot
    AmrMcpNode *-- OllamaClient
    AmrMcpNode *-- RosToolExecutor
    PromptInterpreter ..> AiCommandType : 만든다
    RosToolExecutor ..> AiCommandType : 실행한다
```

### 문장이 명령이 되는 길

해석은 LLM 이 아니라 규칙이 한다. 문장을 소문자로 바꾸고, 아래 순서로 처음 맞는 규칙 하나를 고른다.

```mermaid
flowchart TD
    IN["운영자 문장"] --> R0{"rule_based_first"}
    R0 -->|"false"| LLM["ChatOnly → Ollama"]
    R0 -->|"true"| R1{"취소 · 멈춰 · 중지 · cancel"}
    R1 -->|"예"| T1["CancelNavigation"]
    R1 -->|"아니오"| R2{"맵 저장 · save map"}
    R2 -->|"예"| T2["SaveMap"]
    R2 -->|"아니오"| R3{"초기 위치 · initial pose"}
    R3 -->|"예"| T3["SetInitialPose"]
    R3 -->|"아니오"| R4{"경유 · waypoint · route<br/>그리고 좌표 2개 이상"}
    R4 -->|"예"| T4["NavigateRoute"]
    R4 -->|"아니오"| R5{"좌표 1개 이상, 그리고<br/>보내 · 목표 · 이동 · go to · x="}
    R5 -->|"예"| T5["NavigateToPose"]
    R5 -->|"아니오"| R6{"앞으로 · 전진 · 뒤로<br/>후진 · 좌회전 · 우회전"}
    R6 -->|"예"| T6["SendMotionCommand"]
    R6 -->|"아니오"| R7{"상태 · 요약 · 배터리 · 현재<br/>어때 · 막힘 · 장애물"}
    R7 -->|"예"| T7["RequestStatus"]
    R7 -->|"아니오"| LLM
```

| 순서 | 낱말 (하나라도 있으면) | 추가 조건 | 명령 |
|---|---|---|---|
| 1 | 취소, 멈춰, 중지, cancel, stop navigation, 목표 취소 | — | `CancelNavigation` |
| 2 | 맵 저장, save map | — | `SaveMap` |
| 3 | 초기 위치, initial pose, init pose | 좌표가 있으면 첫 좌표 | `SetInitialPose` |
| 4 | 경유, waypoint, route | 좌표 2개 이상 | `NavigateRoute` |
| 5 | 보내, 목표, 이동, navigate, go to, x= | 좌표 1개 이상 | `NavigateToPose` |
| 6 | 앞으로 · 전진(+0.08 m/s), 뒤로 · 후진(−0.08 m/s), 좌회전(+0.5 rad/s), 우회전(−0.5 rad/s) | — | `SendMotionCommand` |
| 7 | 상태, 요약, 배터리, 현재, 어때, 막힘, 장애물 | — | `RequestStatus` |
| 8 | 어느 것도 아님 | — | `ChatOnly` → Ollama |

좌표는 정규식으로 뽑는다. 먼저 `x=1.0, y=0.5, yaw=0.0` 처럼 키가 붙은 좌표를 문장에서 모두 찾는다. 대소문자는 가리지 않고 `yaw` 는 없어도 된다. 키 붙은 좌표가 하나도 없고 문장에 `x=` 도 없으면, `1.0, 0.5` 같은 숫자 두세 개 묶음을 좌표로 받는다. 취소 규칙이 맨 앞이라서, "목표 취소" 처럼 이동 낱말 "목표" 가 함께 있어도 취소가 먼저 맞는다.

### 도구

| 명령 | 문장으로 닿나 | 하는 일 |
|---|---|---|
| `RequestStatus` | 예 | 스냅샷만으로 한국어 상태 보고를 만든다. 받은 적 없는 값은 "수신된 데이터 없음" |
| `NavigateToPose` | 예 | `/navigate_to_pose` 목표. 프레임은 요청 값, yaw 는 문장의 값 또는 0. 보내자마자 "목표 좌표로 이동 명령을 전송했습니다." 로 답한다 |
| `NavigateRoute` | 예 | 좌표 2개 이상으로 `/navigate_to_poses` 목표 |
| `CancelNavigation` | 예 | 두 액션 클라이언트의 목표를 모두 취소 |
| `SetInitialPose` | 예 | `/initialpose` 발행, 공분산 0.25 · 0.25 · 0.0685 |
| `SendMotionCommand` | 예 | 기본은 꺼짐. 켜면 속도를 잘라 발행하고, 500 ms 뒤 0 Twist |
| `SaveMap` | 예 | 아직 placeholder. 맵 저장 서비스 연결이 필요하다는 안내만 돌려준다 |
| `ChatOnly` | 예 | Ollama 에 묻고 답을 글로만 돌려준다 |
| `RequestPlanSegment` · `RequestPlanRoute` | 아니오 | placeholder |
| `ChangeRobotId` | 아니오 | 요청을 확인했다는 문장만 |
| `Unknown` | — | `ChatOnly` 와 같이 Ollama 로 |

### 한 문장이 주행이 되기까지

```mermaid
sequenceDiagram
    participant Op as 운영자
    participant P as AI 패널
    participant W as RosWorker
    participant S as amr_mcp_server
    participant A as /navigate_to_pose
    participant L as Ollama
    Op->>P: 문장 입력, 보내기
    P->>P: YOU 말풍선
    P->>W: chatRequested
    alt 서비스가 준비되지 않음
        W-->>P: 실패 응답, 처리기 실행 확인 안내
    else 준비됨
        W->>S: AiChat 요청, 비동기
        S->>S: request_id 발급, 스냅샷 복사, 규칙 해석
        alt 좌표 이동 규칙이 맞음
            S->>A: NavigateToPose 목표
            S-->>W: command_executed true
        else 맞는 규칙이 없음
            S->>L: chat 요청, stream false, 30초 제한
            L-->>S: 답 문장
            S-->>W: accepted true, 실행 없음
        else 직접 속도 명령이고 꺼져 있음
            S-->>W: 안전 정책상 비활성 안내
        end
        W-->>P: 응답 말풍선, 알약 ONLINE
        opt 목표를 보낸 경우
            A-->>S: 결과
            S-->>W: /mcp/feedback 주행 결과
            W-->>P: MCP EVENT 말풍선
        end
    end
```

`NavigateToPose` 도구는 목표를 보내고 바로 답한다. 주행이 끝나기를 기다리지 않는다. 결과는 나중에 `/mcp/feedback` 을 거쳐 같은 대화창에 시스템 말풍선으로 붙는다. 그동안 장면은 평소의 토픽으로 경로와 상태를 그린다.

### 안전 장치

| 장치 | 어떻게 |
|---|---|
| 규칙이 먼저 | `rule_based_first: true`. 규칙에 맞은 문장만 도구가 된다 |
| LLM 의 답은 실행하지 않는다 | Ollama 의 답은 명령으로 해석하지 않고 글로만 돌려준다 |
| 직접 속도 명령은 꺼 둔다 | `enable_direct_cmd_vel: false`. 그러면 "목표 좌표 기반 navigation 명령을 사용하세요" 라고 답한다 |
| 켜도 짧고 느리게 | 0.12 m/s · 0.8 rad/s 로 자르고, 500 ms 뒤 0 Twist 를 보낸다 |
| 모르는 값은 모른다고 | 스냅샷에 없는 값은 "수신된 데이터 없음". LLM 에도 스냅샷 한 줄만 준다 |
| 서버가 없으면 보내지 않는다 | 액션 서버가 준비되지 않았으면 목표를 보내지 않고 오류 문장을 돌려준다 |
| 좌표가 없으면 움직이지 않는다 | 이동 · 경유 · 초기 위치에 좌표가 없으면 "목표 좌표 x/y를 찾지 못했습니다." 같은 오류 |
| 리허설 | `dry_run: true` 면 로봇에 닿는 동작을 모두 건너뛰고 "dry_run 모드" 라고 답한다 |
| 화면 쪽 문 | 서비스가 준비되지 않았으면 화면이 요청을 보내지 않는다 |

README 의 안전 정책도 같은 말을 한다. 내비게이션 액션을 직접 속도 명령보다 앞세우고, 모르거나 모호한 요청은 로봇 명령으로 실행하지 않는다.

### 로컬 LLM — Ollama

| 항목 | 값 |
|---|---|
| 모델 | `qwen3` (코드 기본값과 설정 파일 모두) |
| 호출 | libcurl 로 Ollama 의 chat API 에 POST, `stream: false` |
| 제한 시간 | 30000 ms (`ollama_timeout_ms`) |
| 끄기 | `ollama_enable: false` 면 "Ollama is disabled by parameter." |
| 메시지 | system 하나 + user 하나 |
| 응답 | 본문의 첫 `content` 문자열. 없으면 본문 전체 |

user 메시지는 두 줄이다. 첫 줄은 스냅샷을 한 줄로 줄인 `topic snapshot: battery=…, pose=…, motion_active=…, blocked=…, runtime_state=…` 이고, 둘째 줄이 `operator request: <문장>` 이다.

system 메시지는 소스에 한국어로 박혀 있다. 요지는 이렇다. ROS 2 Humble AMR 의 운영 보조로서 한국어로 짧게 답한다. 로봇 명령은 허용된 명령 틀 안에서만 판단한다. 좌표는 따로 말이 없으면 map 프레임이다. 불확실한 좌표나 위험한 직접 속도 명령은 거절하고 확인을 구한다. 상태 질문에는 주어진 스냅샷으로만 답하고 센서 값이나 토픽 상태를 지어내지 않는다.

JSON 라이브러리는 쓰지 않는다. 요청 본문은 문자열을 이어 붙여 만들고, 응답은 첫 `"content"` 를 찾아 이스케이프를 풀며 읽는다. 오류는 curl 의 오류 문장이나 `Ollama HTTP status <코드>` 로 돌아와, 화면에 "Ollama 응답을 가져오지 못했습니다: …" 시스템 말풍선이 된다. README 에 따르면 Ollama 가 꺼져 있어도 상태 · 취소 · 초기 위치 · 좌표 이동은 규칙으로 그대로 답한다.

## 아직 없는 것

저장소가 스스로 적어 둔 것만 옮겼다.

- **AI 처리기의 맵 저장 · 경로 계획 도구.** 코드의 응답 문장이 placeholder 라고 말한다. 맵 저장은 MQTT 의 `map/save` 로만 된다.
- **RViz 와 MQTT 브리지 기본값 확인.** 새 토픽 계약에 맞는지 확인하는 일이 `TODO.md` 에 남아 있다.
- **시각화용 `/pose` 발행.** `TODO.md` 의 후속 항목이다. 지금 화면은 TF 로 로봇 포즈를 만든다.
- **ROS 쪽 다중 로봇 이름공간.** MQTT 토픽은 로봇 ID 로 나뉘지만, `TODO.md` 는 ROS 쪽 이름공간을 한 대 기준 계약이 안정된 뒤로 미뤄 두었다.

## 돌아보며

[//]: # "채울 것: 운영 화면을 웹 앱에서 별도 앱 ros-rcs 와 Qt 앱으로 나눈 이유, AI 처리기에서 LLM 을 실행 경로 밖에 둔 판단, 실제 로봇에서 써 본 소감"

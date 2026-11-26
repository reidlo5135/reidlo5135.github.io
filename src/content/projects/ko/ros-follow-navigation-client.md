---
title: "ros-follow-navigation · 화면 정의"
summary: "LiDAR 물체 추종 스택을 다루는 Qt6 창 하나의 화면 정의 — 영역, 컨트롤마다 보내는 것, 표시 상태와 색, 갱신 주기, 빈 상태 · 오류 상태, 그리고 RViz 마커."
period: 2026-07
role: 혼자 설계 · 구현 (Qt6 GUI · RViz 마커)
kind: personal
stack: [Qt6 Widgets, QPainter, C++17, ROS 2 Humble, rclcpp, rclcpp_action, std_srvs, visualization_msgs, RViz]
order: 402
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-follow-navigation
parent: ros-follow-navigation
tab: 화면 정의
---

`follow_visualization` 은 물체 추종 스택을 사람이 다루는 창 하나다. 로봇 위에서 내려다본 LiDAR 평면도에 스캔 점과 검출 물체를 그린다. 사람은 물체 하나를 고르고, 거리와 속도를 정하고, 추종을 시작하거나 멈춘다. 메뉴 · 툴바 · 대화상자는 없다. 뷰 하나와 패널 하나뿐이다.

기준은 `follow_visualization` 0.1.0 의 코드다. 저장소에 화면 캡처가 없어서, 이 페이지의 크기 · 색 · 문구는 모두 코드에서 읽은 값이다.

[//]: # "그림: Follow Viz 창 와이어프레임 — 왼쪽 3/4 LiDAR 평면도(거리 링, 하늘색 스캔 점, 초록 · 노랑 · 빨강 물체 원과 라벨, 가운데 아래 로봇 표식), 오른쪽 1/4 패널(Detected Objects 목록, Clear Selection, Follow Goal 폼, Start Follow, 빨간 Stop Follow, 상태 라벨 · 지표 라벨)"

[//]: # "채울 것: 실제 실행 화면 캡처 — 물체 선택 · 추종 중 · TEMPORARILY_LOST 세 장면"

## 한눈에

| 항목 | 값 |
|---|---|
| 창 | `QMainWindow` 하나. 제목 `Follow Viz`, 처음 크기 1600×800 |
| 영역 | LiDAR 뷰 : 패널 = 3 : 1 (`QSplitter` 늘림 비율) |
| 화면 갱신 | `QTimer` 66 ms (약 15.15 Hz) |
| 입력 위젯 | 스핀 박스 5개, 체크 박스 1개, 버튼 3개, 목록 1개 |
| 받는 것 | 토픽 4개, 액션 피드백 · 결과 |
| 보내는 것 | 액션 목표 · 취소 1개, 서비스 요청 1개 |
| 단축키 · 메뉴 · 대화상자 | 없음 |
| 스타일 파일 | 없음. `.ui` · `.qss` 없이 코드에서 칠한다 |

## 영역

```mermaid
flowchart LR
    subgraph WIN["Follow Viz 창 · 처음 1600×800"]
        direction LR
        subgraph LEFT["LiDAR 뷰 · 늘림 3 · 최소 560×560"]
            V1["평면도<br/>링 · 축 · 스캔 점 · 물체 · 로봇"]
        end
        subgraph RIGHT["패널 · 늘림 1"]
            direction TB
            P1["Detected Objects<br/>목록 + Clear Selection"]
            P2["Follow Goal<br/>스핀 박스 5개 + Allow reverse"]
            P3["Start Follow"]
            P4["Stop Follow · 빨강"]
            P5["상태 라벨<br/>Action · Tracking · Target ID · Selected ID"]
            P6["지표 라벨<br/>Target · Command · Scan"]
            P1 ~~~ P2 ~~~ P3 ~~~ P4 ~~~ P5 ~~~ P6
        end
    end
```

| 영역 | 크기 | 내용 |
|---|---|---|
| LiDAR 뷰 | 늘림 3, 최소 560×560 | 로봇 중심 평면도. 스캔 점, 검출 물체 원과 라벨, 로봇 표식. 클릭으로 물체를 고른다 |
| Detected Objects | 패널 안 늘림 1. 남는 높이를 다 쓴다 | 물체 목록(한 줄에 하나), Clear Selection 버튼 |
| Follow Goal | 내용 높이 | 목표 값 스핀 박스 4개, 뷰 범위 스핀 박스 1개, Allow reverse 체크 박스 |
| 버튼 | 한 줄씩 | Start Follow, Stop Follow |
| 상태 라벨 | 4줄, 줄바꿈 허용 | 액션 상태, 추종 상태, 추종 중인 ID, 고른 ID |
| 지표 라벨 | 3줄, 줄바꿈 허용 | 표적 거리 · 방위 · 신뢰도, 속도 명령, 스캔 주기 · 물체 수 · 마지막 수신 경과 |

가름대는 `QSplitter` 라서 끌어서 뷰와 패널의 폭을 바꿀 수 있다.

## 받는 것과 보내는 것

```mermaid
flowchart LR
    subgraph IN["받는 것"]
        I1["/scan<br/>sensor_msgs/LaserScan"]
        I2["/follow/objects<br/>follow_msgs/DetectedObjectArray"]
        I3["/follow/target_state<br/>follow_msgs/TargetState"]
        I4["/cmd_vel<br/>geometry_msgs/Twist"]
    end
    subgraph GUI["follow_visualization"]
        V["LiDAR 뷰"]
        L["목록 · 라벨"]
        B["Start · Stop"]
    end
    subgraph OUT["보내는 것"]
        O1["/follow/follow_object<br/>FollowObject 목표 · 취소"]
        O2["/follow/stop<br/>std_srvs/Trigger"]
    end
    I1 --> V
    I2 --> V
    I2 --> L
    I3 --> V
    I3 --> L
    I4 --> L
    B --> O1
    B --> O2
    O1 -.->|"피드백 · 결과"| L
```

이름은 모두 노드 파라미터다. 여섯 개 중 하나라도 비어 있으면 노드를 만들 때 예외를 던진다.

| 파라미터 | 기본값 | 쓰임 |
|---|---|---|
| `scan_topic` | `/scan` | 스캔 점, 스캔 주기 |
| `objects_topic` | `/follow/objects` | 물체 원, 목록, 물체 수 |
| `target_state_topic` | `/follow/target_state` | 추종 상태, 표적 강조, Target 줄 |
| `cmd_vel_topic` | `/cmd_vel` | Command 줄 |
| `follow_action_name` | `/follow/follow_object` | Start · Stop |
| `stop_service_name` | `/follow/stop` | Stop |

창은 `follow_navigation.launch.py` 가 다른 노드 셋과 함께 띄운다(`use_visualization` 기본 `true`). `follow_visualization.launch.py` 로 창만 따로 띄울 수도 있다. 두 launch 모두 `/scan` 과 `/cmd_vel` 을 launch 인자로 바꿔 붙인다.

## LiDAR 뷰

### 좌표와 축척

로봇은 늘 뷰 가운데에서 조금 아래에 있고, 로봇의 앞이 화면 위다. 지도와 TF 없이 `LaserScan` 의 프레임을 그대로 그린다.

| 항목 | 값 |
|---|---|
| 원점(로봇) | (폭 × 0.5, 높이 × 0.53) |
| 쓰는 반지름 | `usable = 0.45 × min(폭, 높이)` 픽셀 |
| 축척 | `usable / Display range` 픽셀/m |
| 방향 | 로봇 +x(앞) → 화면 위, 로봇 +y(왼쪽) → 화면 왼쪽 |
| 변환 | `screen = (원점.x − y × scale, 원점.y − x × scale)` |
| 범위 | Display range 0.5–10.0 m, 기본 3.0 m. 0.5 m 아래로는 내려가지 않는다 |

Display range 를 바꾸면 축척만 바뀐다. 확대 · 이동 · 회전 조작은 없다.

### 그리는 순서

`paintEvent` 한 번에 아래 순서로 칠한다. 뒤에 그린 것이 위에 온다.

```mermaid
flowchart LR
    A["배경<br/>뷰 전체"] --> B["거리 링 · 축<br/>1px"]
    B --> C["스캔 점<br/>2px"]
    C --> D["검출 물체<br/>원 · 속도 선 · 라벨"]
    D --> E["로봇 표식<br/>원 · 진행 방향 선"]
```

| 층 | 무엇을 | 모양 |
|---|---|---|
| 배경 | 뷰 전체 | 단색 |
| 거리 링 | Display range 가 2.0 m 이하면 0.5 m 마다, 넘으면 1.0 m 마다 | 1px 원. 링 위쪽에 `1.0 m` 꼴 라벨(소수 첫째 자리) |
| 축 | 원점을 지나는 세로 · 가로 선, 길이 ±`usable` | 링과 같은 색 |
| 스캔 점 | `/scan` 의 빔마다. 값이 유한하고, 스캔의 `range_min`–`range_max` 안이고, Display range 이하인 것만 | 2px 점 |
| 검출 물체 | `/follow/objects` 의 물체마다 | 원, 속도 선, 라벨 (아래) |
| 로봇 | 원점 | 반지름 8px 채운 원, 위로 22px 진행 방향 선 |

### 물체 표시

- 원의 반지름은 물체 폭의 절반을 뷰 축척으로 바꾼 값이다. 6–30px 로 자른다.
- 원 중심에서 `중심 + 속도` 까지 선을 긋는다. 1초 뒤 예상 위치를 가리키는 선이다.
- 라벨은 중심에서 오른쪽 10px, 위 10px 에 `ID <id>  <거리>m  <방위>deg  c=<신뢰도>` 꼴로 쓴다. 거리와 신뢰도는 소수 둘째 자리, 방위는 도 단위 소수 첫째 자리다.
- 속도 선과 라벨 글자도 테두리와 같은 색으로 그린다.

물체마다 색은 아래 순서로 정한다. 고른 물체가 표적이기도 하면 노랑이 이긴다.

```mermaid
flowchart TB
    O["물체 하나"] --> Q1{"고른 ID 와 같은가"}
    Q1 -->|"예"| Y["노랑 테두리 4px"]
    Q1 -->|"아니오"| Q2{"추종 상태가 TRACKING 또는 TEMPORARILY_LOST 이고<br/>ID 가 target_id 와 같은가"}
    Q2 -->|"예"| R["빨강 테두리 4px"]
    Q2 -->|"아니오"| G["초록 테두리 2px"]
```

| 경우 | 테두리 | 채움 (알파 80/255) | 선 굵기 |
|---|---|---|---|
| 고른 물체 | `#FFC440` | `#785214` | 4px |
| 추종 중인 표적 (고르지 않음) | `#FF695A` | `#7D231E` | 4px |
| 그 밖의 물체 | `#4CEC91` | `#145037` | 2px |

추종 상태와 `target_id` 는 `/follow/target_state` 의 마지막 메시지에서 읽는다.

## 패널

### Detected Objects

- `/follow/objects` 의 물체를 한 줄에 하나씩 쓴다. object server 가 ID 오름차순으로 보내므로 목록도 ID 순이다.
- 행 문구는 `ID <id> | <거리> m | <방위> deg | c=<신뢰도>` 다. 자릿수는 뷰 라벨과 같다.
- 한 번에 한 행만 고른다. 행을 클릭하면 그 물체를 고르고, 이미 고른 행을 다시 클릭하면 해제한다.
- 목록은 갱신 때마다 지우고 다시 만든다. 그동안 시그널을 막고, 고른 ID 가 새 목록에 있으면 그 행을 다시 선택해 둔다.
- 고른 ID 가 새 목록에 없으면 선택을 0 으로 되돌린다. 사라진 물체를 고른 채로 남겨 두지 않는다.
- **Clear Selection** 은 선택을 0 으로 되돌린다.

### Follow Goal

| 행 | 위젯 | 범위 | 기본 | 단위 | 가는 곳 |
|---|---|---|---|---|---|
| Desired distance | `QDoubleSpinBox` | 0.1–3.0 | 0.7 | m | 목표 `desired_distance` |
| Distance tolerance | `QDoubleSpinBox` | 0.0–0.5 | 0.05 | m | 목표 `distance_tolerance` |
| Max linear velocity | `QDoubleSpinBox` | 0.01–0.22 | 0.15 | m/s | 목표 `max_linear_velocity` |
| Max angular velocity | `QDoubleSpinBox` | 0.05–2.0 | 0.8 | rad/s | 목표 `max_angular_velocity` |
| Display range | `QDoubleSpinBox` | 0.5–10.0 | 3.0 | m | LiDAR 뷰 축척. ROS 로는 가지 않는다 |
| Allow reverse | `QCheckBox` | — | 꺼짐 | — | 목표 `allow_reverse` |

- 목표 값은 Start Follow 를 누를 때 한 번 읽는다. 추종 중에 바꿔도 이미 보낸 목표는 그대로다.
- 속도 상한은 세 겹이다. 스핀 박스 범위가 먼저 자르고, 그 값이 목표로 가고, 컨트롤러가 목표 값과 자기 상한(`max_linear_velocity` 0.18 m/s, `max_angular_velocity` 0.9 rad/s) 중 작은 쪽을 쓴다.
- 후진은 이 체크 박스와 컨트롤러 파라미터 `allow_reverse`(기본 `false`)가 둘 다 켜져야 한다.

### 버튼

| 컨트롤 | 보내는 것 | 화면 변화 |
|---|---|---|
| 뷰의 물체 클릭 · 목록 행 클릭 | 없음 (화면 안의 선택) | 노랑 테두리, 목록 행 선택, `Selected ID` |
| Clear Selection | 없음 | 선택 0 |
| Display range | 없음 | 축척, 링 간격 |
| **Start Follow** | `follow_msgs/action/FollowObject` 목표 하나. `target_id` = 고른 ID, 나머지 다섯 값은 Follow Goal 폼 | Action 줄이 `Sending goal` 부터 바뀌어 간다 |
| **Stop Follow** | 진행 중인 목표가 있으면 취소 요청, `/follow/stop` 서비스가 준비됐으면 `std_srvs/srv/Trigger` 요청. 둘 다 보낸다 | Action 줄 `Stopping` |
| 창 닫기 | Qt 루프가 끝난 뒤 Stop Follow 와 같은 `stopFollow()` 를 한 번 부르고 ROS 를 내린다 | — |

- Stop Follow 버튼만 스타일시트를 쓴다. `background-color: #9d3030; color: white; font-weight: bold;`
- 두 버튼은 상태에 따라 꺼지지 않는다. 언제든 누를 수 있다.
- Start Follow 는 보내기 전에 두 가지를 본다. 고른 물체가 없으면 보내지 않고 상태 라벨에 `Select a detected object first.` 를 쓴다. 액션 서버가 준비되지 않았으면 보내지 않고 `Action server unavailable` 로 바꾼다.
- 목표를 받을지는 navigator 가 정한다. 다른 목표가 돌고 있거나, 값이 잘못됐거나(유한하지 않거나, 목표 거리 · 속도 상한이 0 이하이거나, 허용 오차가 음수), 물체 데이터가 0.3 s 보다 오래됐거나, 고른 ID 가 보이지 않으면 거절한다. 그때 화면에는 `Goal rejected` 가 뜬다.
- `/follow/stop` 과 취소 요청은 navigator 에서 모두 비활성 `TargetCommand` 를 낸다. 컨트롤러는 그것을 받는 즉시 `/cmd_vel` 에 0 을 낸다.

### 상태 라벨

```text
Action: <액션 상태>
Tracking: <추종 상태>
Target ID: <id>
Selected ID: <id>
```

| 줄 | 출처 |
|---|---|
| Action | GUI 노드의 `action_status` 문자열. 처음 값은 `Idle` (아래 상태도) |
| Tracking | `/follow/target_state` 의 `state` 를 이름으로. 0–6 이 `IDLE` `TRACKING` `TEMPORARILY_LOST` `LOST` `CANCELED` `SUCCEEDED` `ABORTED`, 그 밖은 `UNKNOWN` |
| Target ID | `/follow/target_state` 의 `target_id` |
| Selected ID | 화면 안의 선택. 없으면 0 |

### 지표 라벨

```text
Target: <거리> m, <방위> deg, confidence <신뢰도>
Command: linear <v> m/s, angular <w> rad/s
Scan: <주기> Hz | Objects: <개수> | Last age: <경과> s
```

| 값 | 출처 | 자릿수 |
|---|---|---|
| Target 거리 · 방위 · 신뢰도 | `/follow/target_state` | 소수 2 · 1(도) · 2 |
| Command | `/cmd_vel` 마지막 `Twist` 의 `linear.x`, `angular.z` | 소수 3 |
| Scan | `/scan` 도착 간격의 역수를 지수 평균. 새 값 0.2, 이전 값 0.8 | 소수 1 |
| Objects | 마지막 `/follow/objects` 의 물체 수 | 정수 |
| Last age | 네 토픽 중 무엇이든 마지막으로 받은 뒤 지난 시간. 첫 메시지를 받은 뒤부터 잰다 | 소수 2 |

## 갱신 주기

화면은 들어온 메시지를 쌓아 두지 않는다. 토픽마다 마지막 값 하나만 들고 있다가, 66 ms 마다 그것을 그린다.

| 대상 | 주기 | 근거 |
|---|---|---|
| 화면 전체 | 66 ms (약 15.15 Hz) | `QTimer` → `MainWindow::refresh` |
| `/scan` | LiDAR 가 내는 대로. 받을 때 저장만 한다 | `SensorDataQoS` 구독 |
| `/follow/objects` | 스캔 한 장에 한 번 | object server 는 타이머 없이 스캔마다 낸다 |
| `/follow/target_state` | 목표가 살아 있는 동안 20 Hz. 그 밖에는 시작 · 취소 · 정지 · 종료 때 | navigator `lifecycle_frequency` 20.0 |
| 액션 피드백 | 목표가 살아 있는 동안 20 Hz | navigator 의 같은 틱 |
| `/cmd_vel` | 20 Hz. 추종하지 않을 때도 0 을 낸다 | controller `control_frequency` 20.0 |

ROS 콜백과 그리기는 다른 스레드에서 돈다. ROS 쪽은 `MultiThreadedExecutor` 를 `std::thread` 하나에서 돌리고, 콜백은 뮤텍스 안에서 스냅샷에 복사만 한다. `QPainter` 그리기는 모두 Qt GUI 스레드에서 한다.

```mermaid
sequenceDiagram
    participant DDS as ROS 토픽
    participant EX as ROS 스레드
    participant SN as 스냅샷 뮤텍스 보호
    participant QT as Qt GUI 스레드
    DDS->>EX: /scan, /follow/objects, /follow/target_state, /cmd_vel
    EX->>SN: 메시지 복사, 수신 시각 기록
    loop 66 ms 마다
        QT->>SN: snapshot 요청
        SN-->>QT: 복사본과 Last age
        QT->>QT: 뷰 다시 그리기, 목록 다시 만들기, 라벨 갱신
    end
```

## 빈 상태와 오류 상태

| 상황 | 화면 |
|---|---|
| 막 켰을 때 | 링 · 축 · 로봇 표식만. `Action: Idle`, `Tracking: IDLE`, ID 둘 다 0, `Scan: 0.0 Hz`, `Objects: 0` |
| `/scan` 이 아직 없음 | 스캔 점을 그리지 않는다. 링과 로봇은 그린다 |
| 물체가 없음 | 목록이 비고 뷰에 원이 없다. `Objects: 0` |
| 고른 물체가 사라짐 | 다음 갱신에서 선택이 0 으로 돌아간다 |
| 선택 없이 Start Follow | 목표를 보내지 않는다. `Select a detected object first.` |
| 액션 서버 없음 | `Action server unavailable`, 로그에 경고 |
| 목표 거절 | `Goal rejected` |
| 목표 종료 | navigator 가 보낸 결과 문구를 그대로 쓴다. 결과가 비어 있으면 `Goal ended` |
| 정지 서비스 없음 | 취소만 보내고 로그에 `Stop service is not available` 경고 |
| 표적이 잠깐 사라짐 | `Tracking: TEMPORARILY_LOST`. 같은 ID 가 목록에 있으면 빨강으로 그린다 |
| 인터페이스 이름이 비어 있음 | 노드 생성에서 예외. 창이 뜨지 않는다 |

결과 문구는 navigator 가 정한다. 코드에 있는 것은 `Target lost timeout exceeded`, `Follow goal canceled`, `Stopped by /follow/stop`, `Target disappeared before goal activation` 넷이다.

## 키보드 · 마우스

| 입력 | 동작 |
|---|---|
| LiDAR 뷰에서 마우스 누름 | 누른 점에서 22px 안의 가장 가까운 물체 중심을 고른다. 같은 물체거나 빈 곳이면 해제 |
| 목록 행 클릭 | 그 물체를 고른다. 이미 고른 행이면 해제 |
| Clear Selection | 해제 |
| 가름대 끌기 | 뷰와 패널의 폭 조절 |
| 휠 · 끌기 (뷰 안) | 없음 |
| 단축키 | 없음. `QShortcut` · `keyPressEvent` 를 쓰지 않는다 |

뷰는 누르는 순간(`mousePressEvent`) 판정하고 `objectSelected(id)` 시그널을 낸다. 해제는 ID 0 을 보내는 것으로 같은 시그널을 쓴다.

## 화면 상태

### 선택

```mermaid
stateDiagram-v2
    state "선택 없음 · ID 0" as NONE
    state "물체 선택 · ID n" as PICKED
    [*] --> NONE
    NONE --> PICKED: 원 클릭 또는 목록 행 클릭
    PICKED --> PICKED: 다른 물체 클릭
    PICKED --> NONE: 같은 물체 다시 클릭
    PICKED --> NONE: 빈 곳 클릭
    PICKED --> NONE: Clear Selection
    PICKED --> NONE: ID 가 목록에서 사라짐
```

### 액션 상태 (Action 줄)

```mermaid
stateDiagram-v2
    state "Idle" as IDLE
    state "Action server unavailable" as UNAVAIL
    state "Sending goal" as SENDING
    state "Goal accepted" as ACCEPTED
    state "Goal rejected" as REJECTED
    state "Following target N" as FOLLOWING
    state "결과 문구 또는 Goal ended" as ENDED
    state "Stopping" as STOPPING
    [*] --> IDLE
    IDLE --> UNAVAIL: Start, 서버 없음
    IDLE --> SENDING: Start, 서버 준비됨
    SENDING --> ACCEPTED: 목표 수락
    SENDING --> REJECTED: 목표 거절
    ACCEPTED --> FOLLOWING: 피드백 도착
    FOLLOWING --> FOLLOWING: 피드백 20 Hz
    ACCEPTED --> ENDED: 결과 도착
    FOLLOWING --> ENDED: 결과 도착
    FOLLOWING --> STOPPING: Stop
    STOPPING --> ENDED: 결과 도착
    UNAVAIL --> SENDING: Start 다시
    REJECTED --> SENDING: Start 다시
    ENDED --> SENDING: Start 다시
```

`Following target N` 의 N 은 피드백의 `target_id` 다. navigator 가 표적을 다시 잡아 ID 가 바뀌면 N 도 바뀐다.

### Start Follow 한 번

```mermaid
sequenceDiagram
    actor OP as 운용자
    participant MW as MainWindow
    participant GN as FollowVisualizationNode
    participant NAV as follow_navigator
    OP->>MW: 물체 클릭 후 Start Follow
    MW->>MW: 고른 ID 확인
    MW->>GN: startFollow, ID 와 폼 값 다섯 개
    alt 액션 서버 준비 안 됨
        GN->>GN: action_status Action server unavailable
    else 준비됨
        GN->>GN: action_status Sending goal
        GN->>NAV: FollowObject 목표
        NAV-->>GN: 수락 또는 거절
        GN->>GN: action_status Goal accepted 또는 Goal rejected
        loop 목표가 살아 있는 동안 20 Hz
            NAV-->>GN: 피드백 target_id
            GN->>GN: action_status Following target N
        end
        NAV-->>GN: 결과 message
        GN->>GN: action_status 결과 문구
    end
    Note over MW,GN: MainWindow 는 66 ms 마다 action_status 를 읽어 Action 줄에 쓴다
```

### Stop Follow 한 번

```mermaid
sequenceDiagram
    actor OP as 운용자
    participant GN as FollowVisualizationNode
    participant NAV as follow_navigator
    participant CTL as follow_controller_server
    OP->>GN: Stop Follow
    GN->>GN: action_status Stopping
    opt 진행 중인 목표가 있음
        GN->>NAV: 목표 취소 요청
        NAV->>CTL: 비활성 TargetCommand
    end
    opt /follow/stop 서비스 준비됨
        GN->>NAV: Trigger 요청
        NAV->>CTL: 비활성 TargetCommand
    end
    CTL->>CTL: 받는 즉시 /cmd_vel 에 0
    opt 목표가 있었음
        NAV-->>GN: 목표 결과
        GN->>GN: action_status 결과 문구
    end
```

## RViz 마커

GUI 와 따로, object server 가 같은 물체를 RViz 용 마커로도 낸다. `publish_markers` 가 켜져 있으면(기본 `true`) 스캔 한 장마다 `/follow/object_markers` 에 `visualization_msgs/msg/MarkerArray` 하나를 보낸다. 프레임은 스캔의 프레임이다. 저장소에 `.rviz` 설정 파일은 없다.

```mermaid
flowchart LR
    S["/scan 한 장"] --> T["추적된 물체 목록"]
    T --> M0["DELETEALL<br/>배열 맨 앞"]
    T --> M1["물체마다 CYLINDER<br/>ns follow_objects"]
    T --> M2["물체마다 TEXT_VIEW_FACING<br/>ns follow_object_ids"]
    M0 --> A["MarkerArray<br/>/follow/object_markers"]
    M1 --> A
    M2 --> A
    A --> R["RViz"]
```

| 마커 | ns · id | 종류 | 위치 · 크기 | 색 | 수명 |
|---|---|---|---|---|---|
| 지우기 | — | `DELETEALL` | 배열 맨 앞 | — | — |
| 몸통 | `follow_objects` · 물체 ID | `CYLINDER` | 중심 (x, y, 0.05), 지름 `max(0.04, 폭)` m, 높이 0.10 m | r = 1 − 신뢰도, g = 신뢰도, b = 0.2, a = 0.85 | 0.25 s |
| 라벨 | `follow_object_ids` · 물체 ID | `TEXT_VIEW_FACING` | z = 0.25, 글자 높이 0.14 m, 문구 `ID <id>` | 흰색, a = 0.85 | 0.25 s |

GUI 와 RViz 는 색이 뜻하는 바가 다르다. GUI 의 색은 선택과 표적 여부이고, RViz 의 색은 신뢰도다. 신뢰도 1 이면 초록, 0 이면 빨강에 가깝다.

## 색

| 쓰임 | RGB | Hex |
|---|---|---|
| 뷰 배경 | 12, 16, 22 | `#0C1016` |
| 링 · 축 · 링 라벨 | 50, 61, 72 | `#323D48` |
| 스캔 점 | 110, 205, 255 | `#6ECDFF` |
| 물체 테두리 · 속도 선 · 라벨 | 76, 236, 145 | `#4CEC91` |
| 물체 채움 | 20, 80, 55 (알파 80) | `#145037` |
| 고른 물체 테두리 | 255, 196, 64 | `#FFC440` |
| 고른 물체 채움 | 120, 82, 20 (알파 80) | `#785214` |
| 표적 테두리 | 255, 105, 90 | `#FF695A` |
| 표적 채움 | 125, 35, 30 (알파 80) | `#7D231E` |
| 로봇 표식 | 230, 230, 235 | `#E6E6EB` |
| Stop Follow 버튼 | — | `#9D3030`, 흰 굵은 글자 |

뷰만 어두운 배경을 직접 칠한다. 패널 위젯은 Stop Follow 버튼 말고는 Qt 기본 스타일을 그대로 쓴다.

## 아직 없는 것

- README 는 GUI 그리기 자체가 단위 테스트 대상이 아니라고 적는다.
- README 는 이번 구현에서 빌드 · 테스트 명령을 실행하지 않았다고 적는다. 저장소에 화면 캡처도 없다.

---
title: "ros-amr-navigation · 주행 알고리즘"
summary: "지도와 스캔이 cmd_vel 이 되기까지의 계산을 코드에 적힌 식과 amr.yaml 값 그대로 옮겼다. 코스트맵 부풀리기, A* 전역 경로, 지역 경로 다듬기, 목표점 추종 제어, 행동 트리와 복구 정책, 미지 목표 주행, 공간 분할을 다룬다."
period: 2026-03 ~ 2026-07
role: 혼자 설계 · 구현 (코스트맵 · 경로 계획 · 모션 제어 · 행동 트리 · 복구)
kind: personal
stack: [ROS 2 Humble, C++17, rclcpp_lifecycle, BehaviorTree.CPP v3, tf2, nav_msgs, slam_toolbox, GoogleTest]
order: 302
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-amr-navigation
parent: ros-amr-navigation
tab: 주행 알고리즘
---

지도와 스캔이 `/cmd_vel` 이 되기까지 각 단계가 무엇을 계산하는지 정리한다. 기준은 `humble/develop/0.19.5` 브랜치의 코드다. 숫자는 `amr_bringup/params/amr.yaml` 의 값이고, 식은 코드에 적힌 그대로 옮겼다. 노드 구성과 토픽 연결은 [이 프로젝트의 다른 탭](/projects/ros-amr-navigation/)에서 다룬다.

이 페이지의 알고리즘은 모두 저장소 안에 직접 짰다. Nav2 플러그인은 하나도 불러오지 않는다. 지도와 위치는 바깥의 `slam_toolbox` 가 만들고, 이 스택은 `/map` 과 TF `map → base_footprint` 를 읽기만 한다.

## 한눈에

| 단계 | 노드 | 방식 | 도는 때 |
| --- | --- | --- | --- |
| 코스트맵 | `/costmap_server` | 정적 지도 + 일정 비용 부풀림, 로봇 중심 창 + 스캔 장애물 | `/map` · `/scan` 이 올 때마다 |
| 전역 경로 | `/global_planner` | 축 정렬 직선, 안 되면 풋프린트 A* | `/plan_segment` 요청마다 |
| 지역 경로 | `/local_planner` | 전역 경로 자르기, 막히면 우회 A*, 다듬기, 막힘 판정 | 100 ms 마다, 새 명령마다 |
| 모션 제어 | `/motion_controller` | 전방 목표점 헤딩 제어 + RPP 식 선속도 조절 | 10 Hz |
| 주행 조율 | `/bt_navigator` | BehaviorTree.CPP 트리 두 개 + 복구 사다리 | 감시 tick 약 100 ms |
| 복구 명령 | `/recovery_server` | wait · backup · spin 명령 만들기 | `/plan_recovery` 요청마다 |
| 미지 목표 | `/ft_navigator` | 알려진 빈칸의 경유 목표로 바꿔 위임 | 목표마다, 100 ms 폴링 |
| 공간 분할 | `/spatial_segmenter` | 규칙 기반 복도 · 열린 공간 오버레이 | 5 s 마다 |

### 기준 로봇

TurtleBot3 Burger 급 로봇에 맞춘 값이다(`CHANGELOG.rst` 0.18.0).

| 항목 | 값 |
| --- | --- |
| 풋프린트 | 0.20 m × 0.18 m 직사각형 `[-0.10,-0.09, 0.10,-0.09, 0.10,0.09, -0.10,0.09]`, 여유 0.02 m |
| 최고 속도 | 선속도 0.10 m/s, 각속도 0.65 rad/s |
| 가속 한계 | 선 0.10 m/s², 각 0.8 rad/s² |
| 장애물 문턱 | 코스트맵 값 50 이상 |
| 제어 주기 | 10 Hz (100 ms) |

## 코스트맵

### 층 세 개

`/costmap_server` 에는 플러그인이 없다. 층 세 개를 코드에 고정해 두었다.

| 층 | 입력 | 다시 만드는 때 | 칸 값 |
| --- | --- | --- | --- |
| 정적 | 마지막 유효 `/map` 의 복사 | `/map` 마다 | 지도 값 그대로 |
| 전역 부풀림 | 정적 층 | `/map` 마다 (`publish.global_on_scan: false`) | 장애물 둘레를 80 으로 |
| 지역 창 + 스캔 장애물 | 전역 코스트맵, `/scan`, TF | `/scan` 마다 | 스캔 끝점 둘레를 90 으로 |

크기가 0 이거나, 해상도가 0 이하이거나, 데이터 길이가 맞지 않는 지도는 받지 않는다. 그때는 코스트맵을 비우고 5초에 한 번 경고한다.

```mermaid
flowchart LR
    MAP["/map<br/>nav_msgs/OccupancyGrid"] --> ST["정적 층<br/>마지막 유효 지도 복사"]
    ST --> INF["전역 부풀림<br/>R 0.20 m · 비용 80"]
    INF --> GC["/global_costmap"]
    GC --> WIN["로봇 중심 창<br/>반경 2.5 m"]
    TF["TF map → base_footprint"] --> WIN
    SCAN["/scan<br/>sensor_msgs/LaserScan"] --> FIL["빔 거르기<br/>1.8 m 이내 · 정면 ±50°"]
    TF --> FIL
    FIL --> SUP["정적 억제<br/>지도 벽 4칸 이내 끝점 버림"]
    SUP --> DYN["끝점 부풀림<br/>R 0.18 m · 비용 90"]
    WIN --> DYN
    DYN --> LC["/local_costmap<br/>발행 간격 100 ms 이상"]
```

[//]: # "그림: 같은 장면의 전역 코스트맵(일정 비용 띠)과 지역 코스트맵(로봇 중심 창 + 스캔 장애물)을 나란히 보인 캡처"

### 전역 부풀림

```text
r_fp     = max_i hypot(x_i, y_i)                        풋프린트 꼭짓점의 외접 반지름
         = hypot(0.10, 0.09) = 0.1345 m
R_global = max(inflation.global.radius, r_fp + footprint.padding)
         = max(0.20, 0.1345 + 0.02) = 0.20 m
cells    = ceil(R_global / res)

값 ≥ 50 인 칸 s 마다
  sqrt(dx² + dy²) ≤ cells 인 이웃 n 마다
    n 이 모르는 칸(-1)도 장애물(≥ 50)도 아니면
      cost[n] = max(cost[n], 80)
```

- 비용 모양은 계단 하나다. 거리에 따라 줄어드는 곡선이 없다.
- 80 은 플래너의 장애물 문턱 50 보다 크다. 그래서 부풀린 칸은 A* 에게 그대로 벽이다.
- A* 는 이 지도 위에서 로봇 풋프린트 다각형을 한 번 더 검사한다.
- 모르는 칸과 원래 장애물 칸은 덮어쓰지 않는다.

### 지역 창과 스캔 장애물

```text
창         로봇 중심 정사각형 (2 · ceil(2.5 / res) + 1)² 칸을 전역 코스트맵에서 잘라냄, 지도 밖은 -1
빔 거르기   유한하지 않음, range < range_min, range > min(1.8, range_max), |bearing| > 100° / 2 이면 버림
끝점       x = x_r + range · cos(yaw_r + bearing)
           y = y_r + range · sin(yaw_r + bearing)
정적 억제   끝점에서 4칸 안에 /map 값 ≥ 50 인 칸이 있으면 버림
부풀림     R_local = max(inflation.local.radius, r_fp + padding) = max(0.18, 0.1545) = 0.18 m, 비용 90
```

- 포즈와 스캔이 둘 다 있을 때만 스캔 장애물을 찍는다. 모르는 칸에는 찍지 않는다.
- 지우는 단계가 따로 없다. 스캔마다 지역 코스트맵을 전역 코스트맵에서 새로 만든다. 그래서 스캔 장애물은 다음 스캔까지만 남는다.
- 정적 억제는 이미 지도에 있는 벽을 스캔이 다시 찍지 않게 한다.
- `/clear_costmap` 은 `local_only: true` 면 마지막 스캔을 버리고 지역 코스트맵을 전역 코스트맵 사본으로 되돌린다. `false` 면 두 장을 모두 다시 만든다. 복구 사이클이 앞의 것을 부른다.

## 전역 경로 계획

`/global_planner` 는 `/plan_segment` 요청 하나를 이렇게 처리한다.

```mermaid
flowchart TB
    REQ["/plan_segment<br/>start · goal"] --> READY{"A* 준비 · 전역 코스트맵 있음?"}
    READY -->|"아니오"| FAIL1["실패 메시지로 응답"]
    READY -->|"예"| GRID["월드 좌표 → 칸"]
    GRID --> NEAR["막힌 start · goal 은<br/>링 1..4 안의 빈칸으로 옮김"]
    NEAR -->|"못 찾음"| FAIL2["Start or goal cell is occupied"]
    NEAR --> AXIS{"축 정렬 후보?"}
    AXIS -->|"아니오"| ASTAR["풋프린트 A*<br/>8방향 · octile"]
    AXIS -->|"예"| LOS{"선분 위 샘플마다<br/>풋프린트 충돌 없음?"}
    LOS -->|"예"| LINE["직선 경로<br/>0.10 m 간격 · 선분 방향"]
    LOS -->|"아니오"| ASTAR
    ASTAR -->|"여는 집합 소진"| FAIL3["No path found"]
    ASTAR -->|"찾음"| CELLS["칸 중심을 잇는 경로<br/>방향 없음"]
    LINE --> OUT["응답 + /global_plan 발행"]
    CELLS --> OUT
```

### 시작 · 목표 칸

- 월드 → 칸은 `floor((p − origin) / res)` 다. 지도 밖이면 실패한다.
- 시작이나 목표 칸이 막혀 있으면 정사각형 링을 r = 1 부터 4 까지 넓힌다. 링마다 (2r+1)² 칸을 행 순서로 훑어, 그 포즈의 yaw 로 놓은 풋프린트가 충돌하지 않는 첫 칸으로 옮긴다.

### 축 정렬 직선

출발과 목표가 거의 같은 행이나 열에 있으면 A* 보다 직선을 먼저 시도한다.

```text
가로 후보   |Δrow| ≤ 1칸  또는  |Δy| ≤ 0.05 m
세로 후보   |Δcol| ≤ 1칸  또는  |Δx| ≤ 0.05 m
둘 다      |Δx| ≥ |Δy| 이면 가로, 아니면 세로
시선 검사   선분을 max(max(1e-3, 0.10), res) m 간격으로 샘플, 샘플마다 선분 방향 풋프린트가 충돌 없음
통과       0.10 m 간격 직선 경로, 모든 포즈의 방향 = 선분 방향
```

`CHANGELOG.rst` 0.18.1 에 이유가 있다. 같은 y 의 안전한 목표는 A* 의 행 벌점이 경로를 굽히기 전에 직선 경로를 쓰게 했다.

### A* 비용과 휴리스틱

```text
f(n)  = g(n) + h(n)

g(n') = g(n) + step + turn + row
  step = 1                         상하좌우
       = √2                        대각
  turn = 0.5                       부모→n 방향과 n→n' 방향이 다를 때
  row  = 0                         |goal.x − start.x| ≤ |goal.y − start.y| 일 때
       = 1.25 · |n'.y − start.y|   |goal.x − n'.x| > 6칸 일 때   (시작 행 유지)
       = 1.75 · |n'.y − goal.y|    |goal.x − n'.x| ≤ 6칸 일 때   (목표 행 맞추기)

h(n)  = min(dx, dy) · √2 + (max(dx, dy) − min(dx, dy))     8방향 (octile)
h(n)  = dx + dy                                             4방향 (Manhattan)
```

- 여는 집합은 `std::priority_queue` 다. f 가 가장 작은 칸을 꺼내고, 이미 닫힌 칸은 꺼낼 때 건너뛴다.
- 이웃은 8방향이다(`planner.connectivity: 8`).
- 벌점은 g 에만 붙는다. h 는 기하 거리만 보므로 실제 비용을 넘지 않는다.
- 행 벌점은 가로로 긴 요청에만 걸린다. 경로는 시작 행을 지키다가 목표 6칸 앞에서 목표 행으로 맞춘다.
- 충돌은 칸 하나가 아니라 로봇 모양으로 본다. 이웃 칸 중심에 풋프린트 다각형을 이동 방향(`atan2(이동)`)으로 놓는다. 다각형의 경계 상자 안에서 막힌 칸(값 ≥ 50, `allow_unknown: false` 라서 모르는 칸도)과 다각형의 교차를 정확히 계산한다. 지도 밖은 충돌이다.
- 모서리를 깎지 않는다. 대각 이동은 옆의 두 칸 중 하나라도 풋프린트(yaw 0)가 충돌하면 버린다.
- 출발과 목표가 같은 칸이면 칸 하나로 성공한다. 여는 집합이 비면 `No path found` 로 실패한다.

### 경로 출력

- 칸 중심 `origin + (i + 0.5) · res` 를 그대로 잇는다. 방향은 넣지 않는다(`w = 1`). 다듬기는 지역 플래너가 맡는다.
- 경로마다 최대 행 편차와 최대 횡 편차 `|dx·Ly − dy·Lx| / |L|` 을 `plan_quality` 로그로 남긴다.
- `/plan_route` 는 경유지마다 같은 계산을 이어 붙이고, 이음매의 중복 포즈를 뺀다.

## 지역 경로 계획

`/local_planner` 는 원본 경로에서 로봇 앞 짧은 구간을 잘라 `/local_plan` 으로 낸다. 그 구간이 막혔는지 판정해 `/local_plan_status` 로 알린다. 100 ms 마다, 그리고 새 `/motion_command` 가 올 때마다 돈다.

```mermaid
flowchart TB
    TICK["100 ms 마다 · 새 명령마다"] --> SRC["원본 경로<br/>명령의 plan → /global_plan → 목표 하나"]
    SRC --> NEARG{"목표까지 0.15 m 이하?"}
    NEARG -->|"예"| SINGLE["목표 포즈 하나 · OK"]
    NEARG -->|"아니오"| PROG["진행 인덱스<br/>지난 위치부터 앞으로만"]
    PROG --> PROBE["1.2 m 조각에서<br/>첫 충돌 포즈 찾기"]
    PROBE --> BLK{"막힘?"}
    BLK -->|"아니오"| SLICE["0.55 m 조각"]
    BLK -->|"예"| GP{"목표까지 0.45 m 이하?"}
    GP -->|"예"| SLICE2["1.2 m 조각 그대로"]
    GP -->|"아니오"| DET["우회 A*<br/>양쪽 탈출점 중 점수 최소"]
    SLICE --> COL{"결과 경로가 충돌?"}
    SLICE2 --> COL
    DET --> COL
    COL -->|"예"| DEC["막힘 판정 · 연속 주기 세기"]
    COL -->|"아니오"| CLR["OK"]
    DEC --> GUARD["경로 가드 · 대체 조각"]
    CLR --> GUARD
    GUARD --> REF["다듬기 refiner"]
    SINGLE --> REF
    REF --> PUB["/local_plan · /local_plan_status"]
```

### 자르기

- 원본 경로는 명령에 실린 `plan` 이다. 없으면 마지막 `/global_plan`, 그것도 없으면 목표 포즈 하나다.
- 목표가 0.15 m 안이면 목표 포즈 하나짜리 경로를 OK 로 낸다.
- 진행 인덱스는 지난번 인덱스부터 앞으로만 찾는다. 로봇이 경로의 지나온 포즈에 다시 붙지 않는다.
- 가장 가까운 포즈에서 경로 길이를 누적해 전방 거리만큼 자르고, 마지막 포즈는 보간한다.
- 먼저 1.2 m 를 잘라 지역 코스트맵 위에서 풋프린트로 첫 충돌 포즈를 찾는다. 충돌이 없으면 전방 거리는 0.55 m, 있으면 1.2 m 다.

### 막혔을 때 우회

목표가 0.45 m 안이면 우회하지 않고 조각을 그대로 낸다. 그 밖이면 지역 코스트맵 위에서 A* 로 옆을 돈다. 전역 A* 와 같은 octile · 회전 벌점 · 풋프린트 규칙이고, 행 벌점만 없다.

```text
θ         = 현재 위치에서 조각 끝(rejoin 포즈)을 향한 방향
f         = max(escape_forward_distance, d_block + 0.15) = max(0.55, d_block + 0.15)
l         = escape_lateral_distance = 0.22 m
escape    = p + f · (cosθ, sinθ) + s · l · (−sinθ, cosθ)        s ∈ {preferred, −preferred}

side      = cosθ · dy_b − sinθ · dx_b                            장애물이 왼쪽이면 양수
preferred = side ≥ 0 ? −1 : +1                                   장애물 반대쪽
|occ_left − occ_right| > 0.25 이면 preferred 를 덜 막힌 쪽으로 바꿈
  occ     = 앞으로 0.10 .. f (0.10 간격) × 옆으로 0.05 .. l (0.05 간격) 샘플의 합
            지도 밖 5, 모르는 칸 1, 그 밖은 칸 값 / 100

경로      = A*(현재 → escape) + A*(escape → rejoin)
score     = 칸 경로 길이 + 2 · |rejoin 기준 escape 의 옆 방향 오프셋|
```

- 두 쪽 중 점수가 낮은 경로를 쓴다. 두 쪽 모두 실패하면 현재 위치에서 rejoin 포즈로 바로 A* 를 돌린다. 그것도 실패하면 조각을 그대로 낸다.
- 결과 경로는 현재 포즈 뒤에 칸 중심을 이은 것이다.
- 같은 계산을 `/plan_local_escape` 서비스로도 연다. 복구 사이클이 부른다.

[//]: # "그림: 지역 경로(주황)가 경로 위 장애물을 옆으로 돌아 다시 전역 경로에 붙는 화면"

### 막힘 판정

우회까지 마친 경로가 아직 충돌하면 판정을 올린다. 바로 올리지 않고 연속 주기를 센다.

| 판정 | 조건 | 확정까지 연속 주기 (10 Hz) |
| --- | --- | --- |
| `GOAL_PROXIMITY_BLOCKED` | 충돌, 목표까지 0.45 m 이하 | 2 (0.2 s) |
| `GLOBAL_REPLAN_REQUIRED` | 충돌, 막힌 곳이 0.75 m 이상 앞 | 5 (0.5 s) |
| `GLOBAL_REPLAN_REQUIRED` | 충돌, 그 밖 | 3 (0.3 s) |
| `HARD_BLOCKED` | 원본 경로 없음, 프레임 불일치, 대체 조각도 못 만듦 | 세지 않음 (`recovery_required` 를 올리지 않음) |

- 확정 전에는 OK 로 보고한다. 확정되면 `recovery_required` 를 켠다.
- 판정 종류가 바뀌면 연속 수를 1부터 다시 센다.
- 깨끗해지면 그 주기부터 OK 로 보고한다. 저장한 판정은 깨끗한 주기가 2번 이어져야 지운다.
- 새 `command_id` 가 오면 진행 인덱스와 막힘 상태를 처음으로 돌린다.

`CHANGELOG.rst` 0.16.x 에 이유가 있다. 멀리 앞의 복도 · 문간 충돌은 더 오래 이어져야 올리고, 가까운 충돌에는 빠르게 반응한다. 좁은 통로 깊은 곳의 거짓 막힘 판정을 줄이려는 것이다.

```mermaid
stateDiagram-v2
    state "OK" as OK
    state "막힘 후보 · 보고는 OK" as PENDING
    state "확정 · recovery_required" as CONFIRMED
    state "HARD_BLOCKED · 경로 비움" as HARD
    [*] --> OK
    OK --> PENDING: 다듬은 경로의 풋프린트가 충돌
    PENDING --> PENDING: 같은 판정, 연속 수 증가
    PENDING --> CONFIRMED: 목표 근처 2주기, 0.75 m 이상 앞 5주기, 그 밖 3주기
    PENDING --> OK: 깨끗한 주기 2번
    CONFIRMED --> OK: 깨끗한 주기 2번
    OK --> HARD: 원본 경로 없음, 프레임 불일치, 퇴화 경로
    HARD --> OK: 다음 주기에 유효한 경로
```

### 경로 가드

- 포즈가 2개 미만이거나, 원본은 2개 이상인데 결과가 1개 이하이거나, 길이가 0.05 m 미만이면 퇴화한 경로로 본다. 목표 XY 에 닿았으면 한 점을 허용한다.
- 퇴화했으면 대체 조각(포즈 2개 이상, 전방 `max(0.20, lookahead)`)을 만든다. 충돌이 없고 퇴화하지 않았으면 OK(`fallback_local_path`)로 낸다. 아니면 `HARD_BLOCKED` 로 경로를 비운다.

### 다듬기 (refiner)

유효한 경로에만 순서대로 적용한다.

1. **시선 단순화.** 각 포즈에서 다음 8개 포즈 중, 직선이 충돌 없는(0.05 m 간격 검사) 가장 먼 포즈로 건너뛴다.
2. **일직선 점 빼기.** 꺾인 각 `acos(û_in · û_out)` 가 0.08 rad 이하이고, 현에서 벗어난 거리가 0.015 m 이하이고, 현이 충돌 없으면 가운데 포즈를 뺀다. 결과가 충돌하면 이 단계를 통째로 되돌린다.
3. **정리와 보간.** 0.03 m 보다 가까운 포즈를 빼고, 0.15 m 마다 보간한다.
4. **방향 붙이기.** 각 포즈의 yaw 는 다음 포즈를 향한다. 마지막 포즈는 앞 포즈의 yaw 를 따른다(`preserve_goal_orientation: false`).
5. **코너 다듬기.** 꺾인 각이 0.50 rad 보다 큰 코너 C 에 아래 식을 쓴다.
6. **받아들이기.** 아래 표를 모두 통과해야 다듬은 경로를 쓴다. 하나라도 어기면 다듬기 전 경로로 돌아간다.

```text
o     = min(0.06, 0.45 · min(|in|, |out|))        o ≤ 0.03 이면 이 코너는 건너뜀
E     = C − û_in · o                               진입점
X     = C + û_out · o                              진출점
B(t)  = (1 − t)² · E + 2(1 − t)t · C + t² · X      t = 1/3, 2/3  (2차 베지어 샘플 2개)
```

| 받아들이는 조건 | 값 |
| --- | --- |
| 충돌 없음 | 0.05 m 간격 풋프린트 검사 |
| 길이 | 다듬기 전의 1.08 배 이하 |
| 직선 유지 | 다듬기 전 경로가 거의 직선(곡률 점수 ≤ 0.08, 횡 오차 ≤ 0.015 m)이면 횡 오차가 늘면 안 됨 |
| 벗어남 | 다듬은 포즈가 모두 다듬기 전 경로에서 0.04 m 이내 |

곡률 점수는 구간 방향과 현 방향 차의 최댓값, 횡 오차는 시작–끝 현에서 가장 먼 점의 거리다. 둘 다 `local_path_quality` 로그로 남긴다. `CHANGELOG.rst` 0.15.7 은 코너 다듬기를 보수적으로 넣고, 안전하지 않으면 다듬지 않은 경로로 돌아가게 했다고 적는다.

## 모션 제어

### 무엇이라고 부르나

README 는 이 제어기를 Pure Pursuit 에 RPP 식 조절을 더한 것으로 소개한다. 코드가 하는 일은 조금 다르다.

- 각속도는 전방 목표점을 향한 헤딩 오차의 비례 제어다: `ω = clamp(k · e)`.
- Pure Pursuit 곡률 `κ = 2·y_r / (x_r² + y_r²)` 는 계산한다. 하지만 `ω = v · κ` 로 조향하지 않고, 선속도를 줄이는 RPP 식 조절에만 쓴다.

그래서 이 페이지에서는 "전방 목표점 헤딩 제어 + RPP 식 속도 조절"이라고 부른다.

```mermaid
flowchart TB
    IN["명령 · /local_plan · TF 포즈 · /scan"] --> LA["전방 거리 L"]
    LA --> TGT["목표점 고르기<br/>되감기 2 · 히스테리시스 0.08 m"]
    TGT --> ERR["헤딩 오차 e"]
    TGT --> KAP["곡률 κ = 2·y_r / (x_r² + y_r²)"]
    subgraph ANG["각속도"]
        STR{"직선 구간?"}
        FLT["저역 필터 α 0.20"]
        HYS["조향 히스테리시스"]
        OMG["ω = clamp k·e"]
    end
    subgraph LIN["선속도"]
        V0["v0 = min 0.10, 목표 거리"]
        SCL["헤딩 감속 · rejoin 게이트 · 접근 램프"]
        CUR["곡률 조절 R 0.80 m 미만"]
        APP["접근 조절 0.60 m 미만"]
        OBS["스캔 장애물 조절 0.45 → 0.22 m"]
        PRJ["충돌 투영 0.8 s"]
    end
    ERR --> STR
    STR -->|"예"| FLT
    STR -->|"아니오"| HYS
    FLT --> HYS
    HYS --> OMG
    IN --> V0
    V0 --> SCL
    HYS --> SCL
    SCL --> CUR
    KAP --> CUR
    CUR --> APP
    APP --> OBS
    OBS --> PRJ
    OMG --> PID["축별 PID · 가속 한계"]
    PRJ --> PID
    GATE["안전 게이트 래치"] -->|"막힘이면 v 0"| PID
    PID --> OUT["/cmd_vel"]
```

### 전방 거리와 목표점

```text
L = clamp(max(|v_now|, linear_speed) · lookahead_time, L_min, L_max)
  = clamp(max(|v_now|, 0.10) · 1.2, 0.20, 0.80)
L = min(L, 목표까지 거리)
```

최고 선속도가 0.10 m/s 라서 실제로는 L = 0.20 m 다.

- 가장 가까운 포즈는 지난번 진행 인덱스에서 2개 뒤까지만 되감아 찾는다.
- 후보는 가까운 포즈 다음에서 누적 경로 길이가 L 이상이고, 로봇에서 0.08 m 이상 떨어진 첫 포즈다. 없으면 다음 포즈, 그다음은 명령 목표로 물러난다.
- 지난번 목표점이 아직 경로 위(0.35 m 안)에 있고, 앞쪽이고, 너무 가깝지 않고, 새 후보가 0.08 m 넘게 더 가깝지 않으면 지난번 목표점을 지킨다.
- 목표점이 0.28 m 이상 튀면 rejoin 문맥을 켠다. 복구 명령 다음의 첫 NAVIGATE 도 rejoin 문맥으로 시작한다. 2.5 s 가 지나거나 0.45 m 를 가면 끈다.
- 앞 0.45 m 창에서 구간 방향 차가 0.12 rad 이하이고 횡 편차가 0.035 m 이하이면 직선 구간이다. rejoin · 최종 정렬 · 목표 근처는 뺀다. 직선 구간에서는 L 을 0.45 m 이상으로 늘린다.

`CHANGELOG.rst` 0.18.0 은 목표점이 앞으로만 나아가게 하고 히스테리시스를 넣은 이유를 직선 구간과 목표 접근의 흔들림을 줄이기 위해서라고 적는다.

### 각속도

```text
e       = normalize(atan2(target − pose) − yaw)       최종 정렬 단계에서는 normalize(goal_yaw − yaw)
e_f     = 0.20 · e + 0.80 · e_f_prev                  직선 구간에서만
e_steer = 히스테리시스를 거친 오차 (조향이 꺼져 있으면 0)
ω       = clamp(k · e_steer, −ω_max, ω_max)
```

| 상황 | k | ω_max |
| --- | --- | --- |
| 보통 | 2.0 | 0.65 rad/s |
| 직선 구간, 필터한 오차가 0.18 rad 이하 | 0.75 | 0.14 rad/s |
| 최종 정렬 | 2.0 | 0.35 rad/s |
| rejoin 문맥에서 명령 직후 0.7 s | 그대로 | 0.14 rad/s |

조향 히스테리시스는 작은 오차에 핸들을 쓰지 않게 한다. 꺼진 상태에서는 오차가 해제 문턱을 넘어야 켜지고, 켜진 상태에서는 불감대 안으로 들어와야 꺼진다.

| 구간 | 꺼지는 문턱 (불감대) | 켜지는 문턱 (해제) |
| --- | --- | --- |
| 보통 | 0.06 rad | 0.11 rad |
| 직선 구간 | 0.12 rad | 0.18 rad |

최종 정렬 단계는 늘 조향한다. 오차가 0.06 rad 안에 0.30 s 머물면 조향을 멈춘다. `CHANGELOG.rst` 0.16.3 은 이 장치를 직선 주행에서 눈에 띄게 꼬리를 흔들던 작은 헤딩 보정을 누르려고 넣었다고 적는다.

### 선속도

```text
v0    = max(0, min(linear_speed, d_goal))                          linear_speed = 0.10
scale = 1
|e_steer| > 0.16                     →  scale = 1 − (|e_steer| − 0.16) / (π − 0.16)
rejoin, 목표점 ≥ 0.12 m, |e_steer| > 0.28
                                     →  scale *= clamp(1 − (|e_steer| − 0.28) / (π − 0.28), 0.25, 1)
rejoin 문맥에서 명령 직후 0.7 s        →  scale *= 0.25
D_a   = max(2 · 0.16, 0.10 + 0.04) = 0.32 m
d_goal ≤ D_a                         →  scale *= clamp(d_goal / D_a, 0.20, 1)
scale = clamp(scale, 0.18, 1)
v     = v0 · scale
d_goal > D_a                         →  v = max(min(0.06, v0), v)

RPP 식 조절 (이 순서로)
곡률    R = 1 / |κ|,  R < 0.80                →  v = min(v, max(0.06, v · R / 0.80))
접근    rem = max(d_goal, 지역 경로 남은 길이),  rem < 0.60
                                              →  v = min(v, max(0.05, v · rem / 0.60))
장애물  d_obs = 정면 ±10° 안 유효 스캔의 최소 거리,  s = min(0.22, 0.45)
        d_obs < 0.45 이고 d_obs ≤ s           →  v = 0
        d_obs < 0.45 이고 d_obs > s           →  v = min(v, max(0.05, v · (d_obs − s) / (0.45 − s)))
투영    P = v · 0.8,  k = 1 .. ceil(P / 0.05) 중 하나라도 d_obs ≤ s + k · 0.05  →  v = 0
```

정렬이 필요하고 목표 0.16 m 안에서 오차가 0.55 rad 를 넘으면, 또는 제자리 정렬 중이면 선속도를 계산하지 않는다. 제자리에서 돈다.

### 속도 다듬기

목표 속도를 바로 내지 않고 축마다 PID 와 가속 한계를 거친다(`velocity_controller.mode: "pid"`).

```text
Δ    = kp · (target − current) + ki · ∫err dt + kd · d(err)/dt
Δ    = clamp(Δ, −a_max · dt, a_max · dt)
next = current + Δ,  target 을 넘지 않게 자름
|target| ≤ 1e-6 이면 적분을 지우고 바로 0
```

| 축 | kp | ki | kd | 적분 한계 | 한 주기 최대 변화 |
| --- | --- | --- | --- | --- | --- |
| 선속도 | 0.35 | 0 | 0.04 | 0.20 | 0.10 · 0.1 = 0.01 m/s |
| 각속도 | 0.45 | 0 | 0 | 0.30 | 0.8 · 0.1 = 0.08 rad/s |

목표가 0 이면 램프 없이 바로 0 을 낸다.

### 도착 판정과 안전 래치

- **XY 래치.** 목표까지 0.10 m 이하면 걸리고, 0.14 m(0.10 + 히스테리시스 0.04)를 넘어야 풀린다.
- **방향 정렬.** `align = (respect_goal_yaw || command.align_heading_at_goal) && !ignore_yaw`. 정렬할 때 헤딩 허용치는 0.08 rad 다. 행동 트리는 단일 목표와 경유지 경로의 마지막 점에만 `align_heading_at_goal` 을 켠다.
- **최종 정렬.** XY 가 걸리면 제자리에서 0.35 rad/s 이하로 돈다. 오차가 0.06 rad 안에 0.30 s 머물면 `goal_reached` 와 `command_completed` 를 한 번 보내고 명령을 내려놓는다.
- **안전 게이트.** 정면 ±10° 안 0.22 m 이내 스캔 점이 3개 이상인 주기가 3번 이어지면 `blocked` 다. 명령 직후 0.7 s 와 최종 정렬 중에는 세지 않는다. 깨끗한 주기 3번이면 풀린다. 막힌 동안 선속도는 0 이고, 오차가 0.20 rad 를 넘으면 제자리 회전은 허용한다.
- **정체.** 4.0 s 동안 0.03 m 미만으로 움직인 판정이 2주기 이어지면 `stalled` 다.

```mermaid
stateDiagram-v2
    state "tracking" as TRACK
    state "goal_approach" as APPROACH
    state "final_heading_align · 제자리 회전" as ALIGN
    state "reached · command_completed" as REACHED
    state "blocked · 선속도 0" as BLOCKED
    state "stalled" as STALLED
    [*] --> TRACK: NAVIGATE 명령
    TRACK --> APPROACH: 목표까지 0.16 m 이하
    APPROACH --> REACHED: XY 래치, 방향 정렬 없음
    APPROACH --> ALIGN: XY 래치, 방향 정렬 있음
    ALIGN --> APPROACH: 0.14 m 넘게 밀려남
    ALIGN --> REACHED: 오차 0.06 rad 이하로 0.30 s
    TRACK --> BLOCKED: 안전 게이트 3주기 연속
    BLOCKED --> TRACK: 깨끗한 3주기
    TRACK --> STALLED: 4.0 s 동안 0.03 m 미만, 2주기
    STALLED --> TRACK: 복구 뒤 새 명령
    REACHED --> [*]: 명령 내려놓음
```

### 복구 명령 실행

`MotionCommand` 에는 정지 모드가 따로 없다. 정지는 `MODE_WAIT` 에 시간 0 이다.

| 모드 | 움직임 | 끝나는 때 |
| --- | --- | --- |
| `MODE_BACKUP` | `v = −max(recovery_speed, min_linear_speed)` | `max(0, recovery_distance − 간 거리) ≤ distance_tolerance`, 또는 `recovery_duration` 이 지남 |
| `MODE_SPIN` | 목표 yaw = 시작 yaw + `recovery_angle`, `ω = clamp(2.0 · e, ±0.65)` | 오차 0.12 rad 이하 |
| `MODE_WAIT` | 정지 | `recovery_duration` 이 지남 |

## 행동 트리 내비게이터

`/bt_navigator` 는 BehaviorTree.CPP v3(`behaviortree_cpp_v3`)로 트리 두 개를 돌린다. 트리는 `config/navigate_to_pose.xml` 에 있고, `behavior_tree.xml_path` 로 바꿔 끼울 수 있다. 복구 정책 자체는 XML 이 아니라 `HandleRecoveryCycle` 노드의 C++ 안에 있다.

```mermaid
flowchart TB
    subgraph T1["PlanAndDispatch · 목표마다 한 번 tick"]
        S1["Sequence plan_and_dispatch"]
        A1("CheckNavigatorReady")
        A2("CheckCurrentPose")
        A3["WaitForPlannerService"]
        A4["RequestGlobalPlan"]
        A5["PublishMotionCommand"]
        S1 --> A1
        S1 --> A2
        S1 --> A3
        S1 --> A4
        S1 --> A5
    end
    subgraph T2["MonitorExecution · 약 100 ms 마다 tick"]
        F1{{"Fallback monitor_execution"}}
        Q1["Sequence cancel_sequence"]
        Q2["Sequence goal_reached_sequence"]
        Q3["Sequence obstacle_recovery_sequence"]
        W1["WaitFeedbackPeriod"]
        C1("CheckCancelRequested")
        P1["PublishStopCommand"]
        M1["MarkCanceled"]
        C2("CheckGoalReached")
        P2["PublishStopCommand"]
        M2["MarkSucceeded"]
        C3("CheckRecoveryNeeded")
        H1["HandleRecoveryCycle"]
        F1 --> Q1
        F1 --> Q2
        F1 --> Q3
        F1 --> W1
        Q1 --> C1
        Q1 --> P1
        Q1 --> M1
        Q2 --> C2
        Q2 --> P2
        Q2 --> M2
        Q3 --> C3
        Q3 --> H1
    end
    T1 -->|"SUCCESS 이면"| T2
```

둥근 상자가 조건, 네모가 동작이다. 노드 종류는 13개(조건 5, 동작 8)이고, XML 의 잎은 14개다. `PublishStopCommand` 를 두 번 쓴다.

- 목표 포즈마다 `BehaviorTreeFactory` 와 blackboard 를 새로 만든다. 두 트리는 같은 blackboard 를 쓴다.
- `PlanAndDispatch` 를 한 번 tick 한다. 실패하면 `status_message` 와 함께 9000(UNKNOWN)으로 끝난다. 트리를 못 읽으면 9001 이다.
- 그다음 `MonitorExecution` 을 돌린다. 매번 액션 피드백을 내고, `current_pose` 를 blackboard 에 쓰고, tick 한 뒤 `bt_outcome` 을 읽는다. 성공 · 취소 · 중단이면 빠져나온다.
- Fallback 순서가 곧 우선순위다. 취소 > 도착 > 복구 > 대기. 앞의 Sequence 가 성공하면 그 tick 에는 기다리지 않는다.
- 피드백의 남은 시간은 `remaining_distance / 0.075` 다(`execution.nominal_linear_speed`).
- 컨트롤러는 도착을 한 번만 알린다. 그래서 내비게이터는 도착 플래그를 `command_id` 마다 붙잡아 두고, 새 명령을 낼 때 지운다.
- blackboard 키는 18개다. `navigator`, `goal_pose`, `route_id`, `current_goal_index`, `goal_count`, `align_heading_at_goal`, `is_cancel_requested`, `planned_path`, `active_command`, `active_command_dispatch_ns`, `recovery_condition_since_ns`, `recovery_reacquire_until_ns`, `recovery_reacquire_command_id`, `local_escape_dispatched`, `status_message`, `bt_outcome`, `recovery_attempts`, `current_pose`.

경유지 경로(`/navigate_to_poses`)는 경유지마다 같은 트리를 돌린다. 마지막이 아닌 경유지의 방향은 다음 경유지를 향하게 바꾸고, 방향 정렬은 마지막 경유지에만 켠다. `CHANGELOG.rst` 0.16.3 은 중간 경유지는 방향을 따지지 않고 마지막 목표에만 정렬을 남겼다고 적는다.

## 복구 정책

### 누가 복구를 요청하나

복구 요청은 두 곳에서 온다. 어느 쪽이 요청했는지가 사다리를 고른다.

| 요청한 쪽 | 신호 | 활성 명령과 맞아야 하는 것 |
| --- | --- | --- |
| 컨트롤러 | `/motion_status` 의 `blocked` 또는 `stalled` | `command_id` |
| 지역 플래너 | `/local_plan_status` 의 `recovery_required` 와 `decision` | `command_id`, `active` |

`CheckRecoveryNeeded` 는 바로 반응하지 않는다.

```text
settle   = max(250, 5 · feedback_period_ms) = 500 ms     명령을 낸 직후 이 시간 동안은 보지 않음
debounce = max(300, 3 · feedback_period_ms) = 300 ms     조건이 이만큼 이어져야 복구
reacquire = max(250, reacquire_settle_ms)  = 900 ms      복구 명령을 낸 뒤 다시 잡는 창
```

재획득 창 안에서는 새 명령에 대해 컨트롤러와 지역 플래너가 모두 정상(같은 `command_id`, 활성, NAVIGATE, 막힘 · 정체 없음, 지역 경로 유효, 복구 요청 없음)이 되면 바로 창을 닫는다. 창이 끝날 때까지 잡지 못하면 다시 평가한다.

```mermaid
stateDiagram-v2
    state "SETTLING · 발행 뒤 500 ms 보지 않음" as SETTLING
    state "CLEAR" as CLEAR
    state "CANDIDATE · 처음 본 시각 기록" as CANDIDATE
    state "HandleRecoveryCycle" as HANDLE
    state "REACQUIRE · 최대 900 ms" as REACQ
    [*] --> SETTLING: 명령 발행
    SETTLING --> CLEAR: 500 ms 지남
    CLEAR --> CANDIDATE: blocked, stalled 또는 recovery_required
    CANDIDATE --> CLEAR: 조건 사라짐
    CANDIDATE --> HANDLE: 300 ms 넘게 이어짐
    HANDLE --> REACQ: 새 명령 발행
    REACQ --> CLEAR: 새 명령으로 정상 주행
    REACQ --> CANDIDATE: 창 만료, 다시 평가
    HANDLE --> [*]: 재시도 초과, 서비스 없음, 취소
```

### 한 번의 복구

`HandleRecoveryCycle` 은 한 번 불릴 때 시도 하나를 한다.

```mermaid
flowchart TB
    S0["HandleRecoveryCycle"] --> X0{"취소 요청?"}
    X0 -->|"예"| CAN["취소로 끝냄"]
    X0 -->|"아니오"| X1{"이미 다시 잡았나?"}
    X1 -->|"예"| SKIP["이번 시도 건너뜀"]
    X1 -->|"아니오"| STOP["정지 명령<br/>MODE_WAIT 0 s"]
    STOP --> SRV{"/plan_recovery · /plan_local_escape<br/>/clear_costmap 각 2000 ms 안에 준비?"}
    SRV -->|"아니오"| ABT["중단"]
    SRV -->|"예"| CLRC["/clear_costmap local_only"]
    CLRC --> E1{"지역 플래너 요청 · HARD_BLOCKED<br/>탈출을 아직 안 냈나?"}
    E1 -->|"예"| ESC["/plan_local_escape<br/>탈출 경로를 NAVIGATE 로 발행"]
    E1 -->|"아니오"| G1{"지역 플래너 요청 ·<br/>GLOBAL_REPLAN_REQUIRED?"}
    G1 -->|"예"| RP1["/plan_segment 재계획<br/>attempts 증가 · 발행"]
    G1 -->|"아니오"| BEH["사다리 표에서 동작 고르기<br/>index = attempts mod 3"]
    BEH --> RUN["/plan_recovery → 복구 명령 발행<br/>완료 기다림"]
    RUN --> R1{"GOAL_PROXIMITY 이고<br/>wait 를 마쳤나?"}
    R1 -->|"예"| RD["기존 경로 다시 발행<br/>attempts 증가"]
    R1 -->|"아니오"| INC["attempts 증가"]
    INC --> LIM{"attempts ≥ 4?"}
    LIM -->|"예"| ABT
    LIM -->|"아니오"| RP2["현재 위치에서<br/>새 전역 경로 발행"]
    ESC --> WIN["재획득 창 900 ms"]
    RP1 --> WIN
    RD --> WIN
    RP2 --> WIN
```

- attempts 를 늘리는 갈래는 모두 4 에 닿으면 정지 명령을 내고 중단한다. 액션 결과는 9000 과 "Recovery retries exceeded. Navigator aborted." 다.
- 마지막 재계획이 실패하면 `retry_delay_ms`(1000 ms)를 쉬고 돌아간다. 다음 tick 이 다시 평가한다.
- attempts 는 `PlanAndDispatch` 가 명령을 낼 때마다 0 으로 돌아간다. 경유지마다 새로 센다.

### 사다리

| 요청 · 판정 | 먼저 하는 일 | index 0 | index 1 | index 2 |
| --- | --- | --- | --- | --- |
| 컨트롤러 (`blocked` · `stalled`) | – | wait | backup | spin |
| 지역 플래너 · `GOAL_PROXIMITY_BLOCKED` | wait 를 마치면 기존 경로 다시 발행 | wait | wait | backup |
| 지역 플래너 · `HARD_BLOCKED` | 지역 탈출 한 번 | backup | spin | spin |
| 지역 플래너 · `GLOBAL_REPLAN_REQUIRED` | 중간 동작 없이 바로 재계획 | – | – | – |
| 지역 플래너 · 그 밖 | – | wait | backup | spin |

index 는 `attempts mod 3` 이다. 시도 상한이 4 라서 index 는 0, 1, 2, 0 순으로 돈다. `CHANGELOG.rst` 0.16.x 에 적은 의도도 이 표와 같다. 완전히 막히면 지역 탈출 한 번 → backup → spin → 새 전역 경로, 목표 근처는 탈출 없이 wait 하고 현재 경로를 다시 낸다. 전역 재계획 판정은 중간 복구 없이 시도 하나를 쓴다. 컨트롤러가 알린 막힘 · 정체는 wait → backup → spin → 새 전역 경로다.

### 복구 명령 만들기

`/recovery_server` 는 이름 하나를 받아 `MotionCommand` 를 돌려준다. `command_id` 와 시각은 행동 트리가 붙인다.

| 이름 | 모드 | 값 |
| --- | --- | --- |
| `wait` | `MODE_WAIT` | `recovery_duration` 1.2 s |
| `backup` | `MODE_BACKUP` | 거리 0.18 m, 속도 0.05 m/s, `recovery_duration` = 0.18 / 0.05 = 3.6 s |
| `spin` | `MODE_SPIN` | `recovery_angle` 1.2217304763960306 rad (70°), 목표 yaw = 현재 + 각도 |
| 그 밖 | – | 실패, "Unknown recovery behavior" |

## 미지 목표 주행

`/ft_navigator` 는 자율 탐사가 아니다. 사용자가 지도 밖이나 아직 모르는 곳에 준 목표를, 지금 갈 수 있는 알려진 빈칸의 경유 목표(staging goal)로 바꿔 `/navigate_to_pose` 에 넘긴다. `slam_toolbox` 가 지도를 넓혀 원래 목표가 알려지면 원래 목표로 바꾼다. 모르는 목표를 행동 트리에 그대로 넘기는 일은 없다.

### 칸 분류

`/map` 원본 값으로 나눈다. 지도 원점의 yaw 도 좌표 변환에 반영한다.

| 상태 | 값 |
| --- | --- |
| 모름 | -1, 또는 지도 밖 |
| 빈칸 | 0 ~ 25 (`resolver.free_threshold`) |
| 막힘 | 그 밖 (26 ~ 100) |

### 반복

목표 하나에 대한 흐름이다. 목표에 넣은 `max_iterations`, `goal_known_wait_timeout_sec`, `max_staging_search_radius_m`, `min_staging_progress_m` 이 0 이면 노드 기본값(8회, 2.0 s, 3.0 m, 0.15 m)을 쓴다.

```mermaid
flowchart TB
    GOAL["/navigate_to_unknown_pose"] --> TFX["목표를 map 좌표로<br/>TF 0.05 s"]
    TFX -->|"실패"| ETF["TF_ERROR"]
    TFX --> WMAP{"5.0 s 안에 유효한 /map?"}
    WMAP -->|"아니오"| EMAP["MAP_NOT_READY"]
    WMAP -->|"예"| CLS{"원래 목표 칸은?"}
    CLS -->|"막힘"| EOCC["OCCUPIED_GOAL<br/>위임하지 않음"]
    CLS -->|"빈칸"| FINAL["원래 목표 · 원래 방향으로<br/>/navigate_to_pose"]
    FINAL -->|"성공"| SUC["SUCCEEDED"]
    FINAL -->|"실패"| EFIN["FINAL_NAVIGATION_FAILED"]
    CLS -->|"모름 · 지도 밖"| ITER{"반복 8번을 다 썼나?"}
    ITER -->|"예"| ETO["TIMEOUT"]
    ITER -->|"아니오"| RES["경유 목표 고르기"]
    RES -->|"없음"| ENR["NO_REACHABLE_STAGING_GOAL"]
    RES -->|"있음"| STG["경유 목표로<br/>/navigate_to_pose"]
    STG -->|"가는 중 원래 목표가 빈칸이 됨"| PRE["중첩 목표 취소<br/>끝날 때까지 최대 2 s 대기"]
    PRE --> CLS
    STG -->|"실패"| ESTG["STAGING_NAVIGATION_FAILED"]
    STG -->|"도착"| EXP["지도 확장 대기<br/>최대 2.0 s · 100 ms 폴링"]
    EXP --> CLS
```

- 원래 목표로 갈아탈 때는 경유 목표를 취소하고 그 결과가 끝날 때까지 기다린다. 그래서 위임한 목표는 언제나 하나뿐이다.
- 상태는 `/frontier/status` 의 phase 로 낸다. `STARTING` → `WAITING_FOR_MAP` → `GOAL_ALREADY_KNOWN` 또는 `RESOLVING_STAGING_GOAL` → `NAVIGATING_TO_STAGING_GOAL` → `WAITING_FOR_MAP_EXPANSION` → … → `NAVIGATING_TO_ORIGINAL_GOAL` → `SUCCEEDED`. 실패와 취소는 `FAILED` · `CANCELED` 다.
- 진행 중에는 `/frontier/unknown_goal`, `/frontier/known_goal`, `/frontier/global_plan`, `/frontier/local_plan` 을 겹쳐 그릴 수 있게 낸다. 끝나면 모두 빈 값으로 지운다.
- 다른 목표가 진행 중이거나 위임한 목표가 아직 끝나지 않았으면 새 목표를 받지 않는다. 취소하면 위임한 목표를 취소하고 끝나기를 기다린 뒤 CANCELED(9104)로 끝낸다.

### 경유 목표 고르기

```mermaid
flowchart TB
    DISC["원래 목표 칸 중심의 원판<br/>R = max(res, 3.0 m)"] --> FREE{"빈칸?"}
    FREE -->|"아니오"| DROP["버림"]
    FREE -->|"예"| CLRN{"0.20 m 안에 막힌 칸이 없나?"}
    CLRN -->|"아니오"| DROP
    CLRN -->|"예"| PRG{"이전 경유 목표보다 원래 목표에<br/>0.15 m 이상 가까운가?"}
    PRG -->|"아니오"| DROP
    PRG -->|"예 · 첫 반복은 검사 없음"| SORT["원래 목표까지 거리순 정렬"]
    SORT --> VAL["앞에서부터 최대 500개<br/>현재 위치에서 /plan_segment 검증"]
    VAL --> SCORE["score 계산"]
    SCORE --> ANY{"검증된 후보가 있나?"}
    ANY -->|"예"| PICK["score 최소 후보<br/>yaw 는 원래 목표 쪽"]
    ANY -->|"아니오"| MAPW["지도 전체에서 모르는 칸과<br/>닿은 빈칸, 원판에서 본 칸은 빼고"]
    MAPW --> AGAIN["같은 거르기 · 정렬 · 검증 · score"]
    AGAIN --> ANY2{"후보가 있나?"}
    ANY2 -->|"예"| PICK
    ANY2 -->|"아니오"| NONE["경유 목표 없음"]
```

```text
score             = distance_to_original + 0.20 · plan_length + (frontier_adjacent ? 0 : 0.75)
frontier_adjacent = 1칸 안에 모르는 칸이나 지도 밖 칸이 있음
```

- 낮을수록 좋다. 원래 목표에 가깝고, 가는 길이 짧고, 미지 영역에 맞닿은 칸을 고른다.
- 후보마다 `/plan_segment` 를 실제로 불러 갈 수 있는지 확인한다(`use_plan_segment_validation: true`).
- 플래너가 "not ready", "timed out", "not configured", "response failed" 로 답하면 더 찾지 않고 멈춘다.
- 원래 목표의 방향은 마지막 위임에서만 쓴다. 경유 목표의 방향은 원래 목표를 향한다.

### 테스트

`amr_frontier_navigator` 에 GoogleTest 9개가 있다. 칸 분류 · 좌표 변환 · 장애물 여유 · 지도 가장자리를 보는 단위 테스트 4개와, 가짜 `/map` 퍼블리셔 · `/plan_segment` 서비스 · `/navigate_to_pose` 액션 서버를 띄운 통합 테스트 5개다. 통합 테스트는 12 × 12 칸, 0.5 m 지도에서 돈다. 경유 목표를 취소하고 끝나기를 기다린 뒤 원래 목표로 가는 테스트는 취소가 정확히 한 번이고 동시에 위임한 목표가 하나를 넘지 않는지 확인한다.

## 공간 분할

`/spatial_segmenter` 는 `/map` 을 5초마다 읽어 복도와 열린 공간을 나눈 오버레이를 낸다. README 는 의미 인식 AI 가 아니라 규칙 기반이라고 적는다. 경로 계획은 이 결과를 읽지 않는다.

```mermaid
flowchart TB
    MAP["/map<br/>5 s 마다 · 처리 간격 3 s 이상"] --> CLS["칸 나누기<br/>빈칸 ≤ 25 · 막힘 ≥ 65<br/>모름 · 애매한 칸은 막힘으로"]
    CLS --> DM["막힌 칸까지 거리 지도<br/>8이웃 · 한 걸음 res 또는 √2·res"]
    DM --> TR["통행 가능 마스크<br/>빈칸이고 거리 ≥ 0.18 + 0.10 m"]
    CLS --> SL["가로 · 세로 scanline<br/>빈 구간 띠"]
    SL --> COR["복도 후보<br/>길이 ≥ 1.0 m · 폭 0.45 ~ 2.20 m"]
    TR -->|"통행 못 하는 후보 버림"| COR
    COR --> DOOR["폭이 급히 좁아지는 곳<br/>문 후보"]
    CLS --> CD["boustrophedon 셀 분해<br/>가로 · 세로 양쪽 sweep"]
    CD --> AREA["열린 공간 후보"]
    COR --> POST["후처리<br/>NMS IoU 0.20 · 인접 띠 병합 · 포함 상자 제거"]
    AREA --> POST
    DOOR --> OUT
    POST --> OUT["/spatial_segment_map 라벨<br/>마커 · SpatialSegmentArray"]
```

- 영역 경계와 복도 중심선은 지도의 원래 빈칸 · 막힌 칸으로 정한다. 깎아 낸 통행 가능 마스크는 로봇이 실제로 지나갈 수 없는 복도 후보를 버리는 데만 쓴다.
- 통행 가능 거리는 막힌 칸에서 시작하는 우선순위 큐 거리 변환으로 잰다. 기준은 로봇 반지름 0.18 m 에 여유 0.10 m 다.
- 복도는 `scanline_band`, 열린 공간은 `cell_decomposition`(`boustrophedon_scanline`, `sweep_axis: both`) 방식이다.

| 라벨 | 뜻 |
| --- | --- |
| -1 | 모름 |
| 0 | 나누지 않은 빈칸 |
| 10 | 열린 공간 |
| 20 | 복도 |
| 30 · 40 · 50 | 교차로 · 문 후보 · 좁은 통로 (예약) |
| 100 | 막힘, 또는 분할에서 막힘으로 본 애매한 칸 |

`amr_spatial_segmenter` 에는 GoogleTest 19개가 있다. 단순 복도 찾기, 대각 복도 거르기, 복도 위 문 병목 찾기, boustrophedon 셀 분해, NMS 겹침 제거 같은 경우를 본다.

## 아직 없는 것

저장소가 스스로 적어 둔 것 가운데 이 페이지의 알고리즘에 걸린 것만 옮겼다. 전체 목록은 [개요 탭](/projects/ros-amr-navigation/)에 있다.

- 미지 목표 주행의 실제 로봇 검증. 검증 문서의 상태는 `NOT RUN — hardware unavailable` 이고, 자동 테스트는 가짜 지도 · 플래너 · 액션 서버로만 돈다고 문서가 밝혀 둔다.
- `NavigateToUnknownPose` 의 `allow_final_unknown_retry` 는 이후 정책을 위해 자리만 잡아 둔 필드다.
- 공간 분할의 교차로 · 문 후보 · 좁은 통로 라벨(30 · 40 · 50)은 예약 값이다. 복도는 가로 · 세로만 찾고, 모르는 칸과 애매한 칸은 막힌 것으로 본다(README 의 Current Limitations).
- 온라인 매핑으로 `/map` 이 바뀌는 동안의 지역 코스트맵 튜닝(`TODO.md`).

## 돌아보며

[//]: # "채울 것: 주행 알고리즘에서 잘한 것 / 다시 한다면 바꿀 것 / 배운 것"

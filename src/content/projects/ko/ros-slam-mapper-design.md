---
title: "ros-slam-mapper · 설계 · 알고리즘"
summary: "패키지 · 노드 구성, 레이저 전처리, 거친-세밀 2단 스캔 매처, 반복 이완 포즈 그래프와 루프 클로저 정책, 점유 격자 누적을 코드 기준으로 정리한 페이지. 상태 기계 · 시나리오 · DFD · 클래스 그림과 0.1.0–0.3.x 알고리즘 이력을 함께 싣는다."
period: 2026-04
role: 혼자 설계 · 구현 (스캔 매처 · 포즈 그래프 · 점유 격자)
kind: personal
stack: [C++17, ROS 2 Humble, rclcpp, rclcpp_lifecycle, tf2_ros, sensor_msgs, nav_msgs, geometry_msgs, ament_cmake, launch_ros]
order: 501
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-slam-mapper
parent: ros-slam-mapper
tab: 설계 · 알고리즘
---

`humble/develop/0.3.1` 브랜치의 마지막 커밋(`d5083bb`, 2026-04-09) 코드를 기준으로 썼다. 외부 SLAM · 수학 라이브러리 없이 C++17 과 ROS 2 Humble 표준 패키지만으로 짠 2D LiDAR SLAM 이다. Karto, Ceres, g2o, Eigen, `slam_toolbox` 어느 것도 의존성에 없다.

알고리즘 뼈대는 [ros-amr-navigation](/projects/ros-amr-navigation/) 저장소의 `amr_slam_mapper` 에서 왔다. 그곳에서는 1,621줄짜리 클래스 하나(`SlamMapper`)였다. 이 저장소에서 같은 이름의 함수들을 `ScanMatcher` · `SubmapServer` · `PoseGraphServer` · `SlamPGraphServer` 네 클래스로 나눴다.

## 한눈에

| 항목 | 값 |
| --- | --- |
| 기준 | `humble/develop/0.3.1` · `d5083bb` |
| 패키지 | 6개 — 코드 4 · launch/파라미터 1 · 메타 1 |
| 실행 파일 | 4개. SLAM 계산은 `slam_pgraph_server` 하나가 한다 |
| C++ | `.cpp` 11개 2,705줄 · `.hpp` 7개 683줄 |
| ROS 파라미터 | `declare_parameter` 94곳. 그중 76개가 `slam_pgraph_server` 에 선언된다 |
| 사용자 정의 메시지 | 없다. `sensor_msgs` · `nav_msgs` · `geometry_msgs` · `std_msgs` · `tf2` 만 쓴다 |
| 지도 | 고정 격자 400 × 400 셀, 0.05 m/셀 (20 m × 20 m) |
| 출력 주기 | 250 ms 벽시계 타이머 (4 Hz) |
| 실행기 | 모든 노드가 단일 스레드 실행기 |

## 패키지

| 패키지 | 종류 | 하는 일 | C++ 줄 |
| --- | --- | --- | --- |
| `slam_mapper` | 메타패키지 | 나머지 다섯을 `exec_depend` 로 묶는다 | – |
| `slam_bringup` | launch · 파라미터 | `slam.launch.py`, `slam.yaml` 하나씩 | – |
| `slam_laser_filter` | 라이브러리 + `rclcpp::Node` | 스캔 전처리 | 217 |
| `slam_scan_matcher` | 라이브러리 + lifecycle 노드 | `Pose2D`, 모션 프라이어, 스캔-지도 점수, 거친-세밀 탐색, SE(2) 연산 | 1,000 |
| `slam_submap_server` | 라이브러리 + lifecycle 노드 | 점유 점수 격자, 레이트레이스, 정제, 재구성 | 772 |
| `slam_pgraph_server` | 라이브러리 + lifecycle 노드 | 키프레임 · 루프 클로저 · 최적화, 그리고 위 둘을 묶어 도는 실행 노드 | 1,399 |

코드 패키지 넷은 모양이 같다. `add_library` 로 라이브러리를 만들고, `<pkg>_node` 실행 파일을 `OUTPUT_NAME` 으로 패키지 이름과 같게 바꾼다. 빌드는 모두 `ament_cmake` 다.

`slam_scan_matcher` 와 `slam_submap_server` 실행 파일은 파라미터를 선언 · 로드해 로그로 남기는 lifecycle 노드다. 퍼블리셔 · 구독 · 타이머는 없다. 실제 계산은 두 패키지의 라이브러리(`ScanMatcher`, `SubmapServer`)가 `slam_pgraph_server` 안에 링크되어 한다.

```mermaid
flowchart LR
    META["slam_mapper<br/>메타패키지"]
    subgraph ALL["exec_depend 로 묶이는 패키지"]
        BRING["slam_bringup<br/>launch · slam.yaml"]
        LF["slam_laser_filter"]
        SM["slam_scan_matcher<br/>ScanMatcher · Pose2D"]
        SUB["slam_submap_server<br/>SubmapServer"]
        PG["slam_pgraph_server<br/>PoseGraphServer · 실행 노드"]
    end
    META -.->|"exec_depend"| ALL
    BRING -->|"노드 실행"| LF
    BRING -->|"노드 실행"| SM
    BRING -->|"노드 실행"| SUB
    BRING -->|"노드 실행"| PG
    SUB -->|"Pose2D 헤더"| SM
    PG -->|"라이브러리 링크"| SM
    PG -->|"라이브러리 링크"| SUB
```

## 노드와 토픽

모든 노드는 네임스페이스 `slam` 에서 돈다. 노드 이름은 `/slam/<노드>` 이고 `slam.yaml` 의 키도 같다.

```mermaid
flowchart LR
    LIDAR["LiDAR 드라이버"]
    WHEEL["휠 오도메트리"]
    IMUS["IMU"]
    subgraph NS["네임스페이스 /slam"]
        LF["slam_laser_filter<br/>rclcpp::Node"]
        PG["slam_pgraph_server<br/>LifecycleNode"]
        SMN["slam_scan_matcher<br/>파라미터만 읽음"]
        SUBN["slam_submap_server<br/>파라미터만 읽음"]
    end
    MAPS["/slam/map/temp<br/>/slam/map/temp/raw<br/>/slam/map/temp/refined<br/>nav_msgs/OccupancyGrid"]
    ODO["/slam/mapper/odometry<br/>nav_msgs/Odometry"]
    POSE["/slam/mapper/pose<br/>geometry_msgs/PoseStamped"]
    DBG["/slam/mapper/graph_debug<br/>std_msgs/String JSON"]
    TF["TF map → odom"]

    LIDAR -->|"/scan · LaserScan"| LF
    LF -->|"/slam/mapper/scan/filtered"| PG
    WHEEL -->|"/odom · Odometry"| PG
    IMUS -->|"/imu · Imu"| PG
    PG --> MAPS
    PG --> ODO
    PG --> POSE
    PG --> DBG
    PG --> TF
```

### 입력

| 토픽 | 타입 | QoS | 받는 곳 |
| --- | --- | --- | --- |
| `/scan` | `sensor_msgs/LaserScan` | SensorDataQoS | `slam_laser_filter` |
| `/slam/mapper/scan/filtered` | `sensor_msgs/LaserScan` | SensorDataQoS | `slam_pgraph_server`. 코드 기본값은 `/scan` 이고 YAML 이 바꾼다 |
| `/odom` | `nav_msgs/Odometry` | SystemDefaultsQoS | `slam_pgraph_server`. 최신 메시지 하나만 들고 있고, 처음 받은 요를 시작 요로 잡는다 |
| `/imu` | `sensor_msgs/Imu` | SensorDataQoS | `slam_pgraph_server`. 자세에서 요만 꺼내 들고 있는다 |

### 출력

모두 `slam_pgraph_server` 가 250 ms 타이머 틱마다 낸다.

| 토픽 | 타입 | QoS | 내용 |
| --- | --- | --- | --- |
| `/slam/map/temp` | `nav_msgs/OccupancyGrid` | KeepLast 1 · transient_local · reliable | 정제한 표시용 지도 |
| `/slam/map/temp/refined` | `nav_msgs/OccupancyGrid` | 같음 | `/slam/map/temp` 와 같은 지도 |
| `/slam/map/temp/raw` | `nav_msgs/OccupancyGrid` | 같음 | 스캔 매칭에 쓰는 작업 격자 그대로 |
| `/slam/mapper/odometry` | `nav_msgs/Odometry` | KeepLast 10 · reliable | `map` → `base_link` 보정 포즈. 포즈만 채운다 |
| `/slam/mapper/pose` | `geometry_msgs/PoseStamped` | KeepLast 10 · reliable | `map` 기준 보정 포즈 |
| `/slam/mapper/graph_debug` | `std_msgs/String` | KeepLast 1 · transient_local · reliable | 포즈 그래프 전체를 JSON 으로 |
| TF `map → odom` | tf2 | – | `mapping.publish_map_to_odom_tf` 가 true(기본)일 때 |

TF 는 내보내기만 하고 읽지 않는다. 로봇의 움직임은 `/odom` 메시지의 포즈로 받는다. 서비스와 액션은 없다.

### 파라미터

파라미터 파일은 `slam_bringup/params/slam.yaml`(164줄) 하나다. 라이브러리 클래스가 자기 파라미터를 직접 선언하고 읽는다(`declare_parameters` · `load_parameters`). 그래서 같은 이름이 유틸리티 노드 쪽과 `slam_pgraph_server` 쪽 YAML 에 함께 있다.

| 묶음 | 선언하는 곳 | 개수 |
| --- | --- | --- |
| `frames.*`, `topics.*`, `publish_period_ms`, `mapping.publish_map_to_odom_tf` | `SlamPGraphServer` | 14 |
| `motion_prior.*`, `mapping.range.*`, `scan_matching.*` | `ScanMatcher` | 27 |
| `mapping.resolution` · `width` · `height` · `origin.*`, `occupancy.*`, `refinement.*` | `SubmapServer` | 15 |
| `pose_graph.*` | `PoseGraphServer` | 20 |
| `topics.*`, `filters.*` | `SlamLaserFilter` | 6 |

`slam_pgraph_server` 한 노드에 14 + 27 + 15 + 20 = 76개가 선언된다. 아래 각 절에 그 절의 파라미터와 기본값을 붙였다.

## 스캔 한 장이 지나가는 길

1. `slam_laser_filter` 가 정해 둔 각도 구간과(켰다면) 최대 거리 근처의 빔을 지운다.
2. 최신 `/odom` 으로 오도메트리 포즈를 만든다. 켜 두었다면 회전 중에 IMU 요를 조금 섞는다.
3. 지금의 `map → odom` 으로 지도 위 포즈를 예측한다.
4. 예측 포즈 둘레를 거친 격자, 이어서 세밀한 격자로 찾아 작업 격자에 가장 잘 맞는 포즈를 고른다. 게이트를 통과할 때만 그 보정을 쓴다.
5. 보정 포즈로 `map → odom` 을 다시 계산한다.
6. 스캔을 작업 격자에 레이트레이스해 쌓는다.
7. 거리 · 회전 기준을 넘었으면 키프레임을 추가하고 루프 후보를 찾는다.
8. 루프를 받아들이면 그래프를 최적화하고, 모든 키프레임으로 작업 격자를 다시 그리고, `map → odom` 을 다시 계산한다.

이와 별도로 250 ms 타이머가 모든 키프레임을 그래프 포즈로 렌더 격자에 다시 그리고, 정제해서 내보낸다.

## 레이저 전처리 — `slam_laser_filter`

README 에 적은 방침은 이렇다. 기본은 잡음만 지운다. 그리는 거리는 지킨다. 창 · 유리로 새는 빔은 고정 각도 마스크로 먼저 막는다. 최대 거리 근처 제거는 필요할 때만 켠다.

```
effective_max = max(range_min, range_max − max_range_margin)
빔 i 마다:
    angle    = angle_min + i · angle_increment
    masked   = angle 이 마스크 구간 [start, end] 중 하나에 들어감   (도 → 라디안, 뒤집힌 쌍은 바꿔 읽음)
    near_max = reject_near_max_range 이고, range 가 유한하고, range ≥ effective_max
    masked 또는 near_max 이면 range = +inf (설정에 따라 NaN), intensity = 0
```

| 파라미터 | 기본값 | 뜻 |
| --- | --- | --- |
| `topics.scan_in` · `topics.scan_out` | `/scan` · `/slam/mapper/scan/filtered` | 입력 · 출력 |
| `filters.reject_near_max_range` | false | 최대 거리 근처 빔 지우기 |
| `filters.max_range_margin` | 0.05 m | `range_max` 에서 뺄 여유 |
| `filters.replace_with_infinity` | true | 지운 빔을 +inf 로 (false 면 NaN) |
| `filters.masked_angle_ranges_deg` | `[9999.0, 9999.0]` | [시작, 끝] 도 단위 쌍의 목록 |

마스크 기본값 `[9999.0, 9999.0]` 은 "마스크 없음" 표시다. 값이 유한하지 않거나 절댓값이 360 을 넘는 쌍은 건너뛴다. 지운 빔이 있으면 5초에 한 번 로그를 남긴다. 토픽 · 타이머 · TF 는 더 없다.

## 모션 프라이어와 SE(2) 연산

포즈는 `Pose2D {x, y, yaw}` 하나로 모든 패키지가 같이 쓴다. 연산은 세 가지다.

```
a ⊕ b      = (a.x + cos a.yaw · b.x − sin a.yaw · b.y,
              a.y + sin a.yaw · b.x + cos a.yaw · b.y,
              norm(a.yaw + b.yaw))
inverse(p) : yaw' = norm(−p.yaw),  x' = −(cos yaw' · p.x − sin yaw' · p.y),  y' = −(sin yaw' · p.x + cos yaw' · p.y)
relative(a, b) = inverse(a) ⊕ b
norm(θ)    = θ 를 [−π, π] 로 감음
```

오도메트리 포즈와 예측은 이렇게 만든다.

```
raw = (odom.x, odom.y, yaw(odom.q))
use_imu_heading 이고, IMU 와 시작 요가 모두 있고, |odom 각속도| ≥ 0.25 rad/s 이면:
    imu_yaw = norm(start_odom_yaw + (latest_imu_yaw − start_imu_yaw))
    delta   = clamp(norm(imu_yaw − raw.yaw), −4°, +4°)
    raw.yaw = norm(raw.yaw + 0.35 · delta)
predicted = map_to_odom ⊕ raw
```

| 파라미터 | 기본값 |
| --- | --- |
| `motion_prior.use_imu_heading` | false |
| `motion_prior.imu_heading_rotation_threshold` | 0.25 rad/s |
| `motion_prior.imu_heading_blend_gain` | 0.35 ([0, 1] 로 자름) |
| `motion_prior.imu_heading_max_delta_deg` | 4.0° |

IMU 섞기는 기본으로 꺼져 있다. 켜면 회전이 빠를 때만 요를 섞는다. IMU 와 오도메트리의 요 차이를 ±4° 로 자르고 그 0.35 만큼만 더한다.

보정이 끝나면 `map_to_odom = corrected ⊕ inverse(raw)` 로 다시 계산한다. 스캔마다 한 번, 루프를 받아들여 그래프를 다시 그린 뒤 한 번 더 한다.

## 스캔 매처 — 프런트엔드

### karto 계열이라는 말

Karto 라이브러리는 쓰지 않는다. 로드맵 문서(`TODO.md`)는 "karto 계열"을 방식으로 정의한다. 오도메트리(와 제한된 IMU) 프라이어에서 시작한다. 예측 포즈 둘레를 찾는다. 점유 격자 지도에 스캔을 맞춰 점수를 매긴다. 보수적인 보정만 포즈 그래프로 넘긴다. 한 패키지를 그대로 따라 하는 뜻이 아니라고 문서에 적어 두었다.

### 점수

후보 포즈 하나의 점수는 빔을 솎아서 매긴다. 간격은 `max(1, ⌊N / 32⌋)` 이라 빔 수가 N 이면 32개 남짓을 본다. 빔 끝점이 떨어진 셀에 따라 점수를 더한다.

| 빔 끝점이 떨어진 셀 | 점수 |
| --- | --- |
| 점유 (값 ≥ 50) | +3.0 |
| 아니면, 반경 4셀 안 가장 가까운 점유 셀까지 거리 d (셀) | +(2.0 − 0.45 · d), 양수일 때만 |
| 아니면, 반경 1셀 안에 점유 셀이 있음 | +1.5 (점유 점수의 절반) |
| 아니면, 알려진 빈칸 (값 0) | −1.0 |
| 그 밖 (미지) | 0 |

거리가 유한하지 않거나, `max(0.05, range_min)` 보다 짧거나, `min(8.0, range_max)` 보다 긴 빔은 건너뛴다. 끝점이 격자 밖이어도 건너뛴다. 남은 빔이 8개보다 적으면 점수는 −∞ 다.

| 파라미터 (`scan_matching.*`) | 기본값 |
| --- | --- |
| `max_beams` · `min_valid_beams` | 32 · 8 |
| `occupied_match_score` | 3.0 |
| `distance_match_radius_cells` · `distance_match_score` · `distance_penalty_per_cell` | 4 · 2.0 · 0.45 |
| `occupied_search_radius_cells` | 1 |
| `free_space_penalty` | 1.0 |
| `minimum_occupied_cells` | 50 |
| `mapping.range.min` · `max` | 0.05 m · 8.0 m |

### 탐색 창과 정규화

한 창 안의 탐색은 모든 격자점을 다 본다. 중심에서 멀어질수록 점수를 깎는다.

```
best = (center, score(center))
dx, dy ∈ [−W, W] 간격 s,  dθ ∈ [−A, A] 간격 a   (셋 다 0 인 점은 건너뜀)
    cand = (cx + dx, cy + dy, norm(cyaw + dθ))
    reg  = score(cand) − 5.0 · hypot(dx, dy) − 0.75 · |dθ|(도)
    reg > best 이면 best = (cand, reg)
```

이 탐색을 두 번 한다.

| 단계 | 중심 | 위치 창 · 간격 | 요 창 · 간격 | 후보 |
| --- | --- | --- | --- | --- |
| 예측 | 예측 포즈 | – | – | 1 |
| 거친 | 예측 포즈 | ±0.15 m · 0.15 m | ±12° · 9° | 27 (3 × 3 × 3) |
| 세밀 | 거친 단계의 최고 포즈 | ±0.075 m · 0.05 m | ±6° · 3° | 80 (4 × 4 × 5) |

거친 간격은 기본 간격(0.05 m, 3°)의 3배다. 세밀 창은 기본 창(±0.15 m, ±12°)의 0.5배다. 스캔 한 장에 점수 계산은 많아야 110번(1 + 1 + 27 + 1 + 80)이다. 0.2.0 전에는 ±0.15 m · 0.05 m, ±12° · 3° 한 단계 격자였고 후보가 440개였다. 정규화의 기준점은 단계마다 다르다. 거친 단계는 예측 포즈, 세밀 단계는 거친 단계의 최고 포즈에서 잰다.

[//]: # "그림: 예측 포즈 둘레의 거친 3 × 3 위치 격자(0.15 m)와 그 최고점 둘레의 세밀 4 × 4 격자(0.05 m), 받아들이는 보정 한계 0.08 m 원"

| 파라미터 (`scan_matching.*`) | 기본값 |
| --- | --- |
| `linear_window` · `linear_step` | 0.15 m · 0.05 m (간격 하한 0.01 m) |
| `angular_window_deg` · `angular_step_deg` | 12.0° · 3.0° (간격 하한 1°) |
| `coarse_linear_step_multiplier` · `coarse_angular_step_multiplier` | 3.0 · 3.0 |
| `fine_window_scale` | 0.5 ([0.1, 1] 로 자름) |
| `translation_regularization_weight` · `yaw_regularization_weight` | 5.0 (m 당) · 0.75 (도 당) |

### 받아들이는 조건

세밀 단계 결과는 아래 순서로 검사한다. 하나라도 걸리면 보정을 버리고 예측 포즈를 그대로 쓴다. 걸린 이유는 `ScanMatchRejectReason` 에 남는다.

```mermaid
flowchart TB
    INP["예측 포즈 · 작업 격자 · 스캔"]
    C0{"점유 셀이 50개 이상인가"}
    SRCH["거친 탐색 27 후보<br/>→ 세밀 탐색 80 후보"]
    C1{"최종 점수가 유한한가"}
    C2{"예측 대비 개선이 2.0 이상인가"}
    C3{"위치 보정이 0.08 m 이하인가"}
    C4{"요 보정이 6° 이하인가"}
    APPLY["보정 포즈 사용<br/>correction_applied"]
    R0["insufficient_map"]
    R1["non_finite_score"]
    R2["insufficient_score_improvement"]
    R3["translation_limit"]
    R4["yaw_limit"]
    KEEP["예측 포즈 그대로 사용"]
    INP --> C0
    C0 -->|"아니오"| R0
    C0 -->|"예"| SRCH
    SRCH --> C1
    C1 -->|"아니오"| R1
    C1 -->|"예"| C2
    C2 -->|"아니오"| R2
    C2 -->|"예"| C3
    C3 -->|"아니오"| R3
    C3 -->|"예"| C4
    C4 -->|"아니오"| R4
    C4 -->|"예"| APPLY
    R0 --> KEEP
    R1 --> KEEP
    R2 --> KEEP
    R3 --> KEEP
    R4 --> KEEP
```

두 창을 합치면 탐색은 축마다 위치 0.225 m, 요 18° 까지 닿는다. 받아들이는 보정은 그보다 좁은 0.08 m, 6° 까지다. 보정을 버려도 스캔은 버리지 않는다. 예측 포즈로 격자에 쌓는다. 지도가 비어 있는 첫 스캔들은 `insufficient_map` 으로 이 길을 타서 지도를 시작한다.

| 파라미터 (`scan_matching.*`) | 기본값 |
| --- | --- |
| `min_score_improvement` | 2.0 |
| `max_translation_correction` | 0.08 m |
| `max_yaw_correction_deg` | 6.0° |

판정마다 `ScanMatchDebugInfo` 를 채운다. 점유 셀 수, 예측 · 거친 · 세밀 단계의 유효 빔 수와 점수, 개선량, 보정 크기, 적용 여부, 거절 사유다. 이 값은 토픽이 아니라 2초 간격 로그로 나온다.

## 점유 격자

### 격자 두 장

`slam_pgraph_server` 는 `SubmapServer` 인스턴스를 둘 갖는다.

| 인스턴스 | 언제 바뀌나 | 쓰는 곳 |
| --- | --- | --- |
| 작업 격자 `submap_server_` | 스캔마다 누적. 루프를 받아들이면 모든 키프레임으로 다시 그림 | 스캔 매칭, 루프 재점수, `/slam/map/temp/raw` |
| 렌더 격자 `render_submap_server_` | 타이머 틱마다 모든 키프레임을 그래프 포즈로 처음부터 다시 그림 | 정제해서 `/slam/map/temp` · `/slam/map/temp/refined` |

작업 격자는 프런트엔드의 기준이고, 렌더 격자는 포즈 그래프가 받친 표시용이다. 0.2.3 에서 이렇게 나눴다. 그래프가 비어 있으면 작업 격자를 정제해서 낸다.

두 격자 모두 `OccupancyGrid` 한 장, 정제본 한 장, `int16_t` 점수 배열 하나를 갖는다. 셀은 400 × 400 = 160,000 개다. 원점이 (−10, −10) 이라 시작 지점 둘레 x, y ∈ [−10, 10) m 를 덮는다.

| 파라미터 | 기본값 |
| --- | --- |
| `mapping.resolution` | 0.05 m |
| `mapping.width` · `height` | 400 · 400 |
| `mapping.origin.x` · `y` · `yaw` | −10.0 · −10.0 · 0.0 |

### 누적

```
로봇 셀이 격자 밖이면 스캔 전체를 건너뜀
모든 빔에 대해 (솎지 않음):
    유한하지 않거나 max(0.05, range_min) 보다 짧으면 건너뜀
    r_clip  = min(r, min(8.0, range_max)),   has_hit = r ≤ min(8.0, range_max)
    끝점 셀이 격자 밖이면 건너뜀
    로봇 셀 → 끝점 셀 Bresenham 직선 (끝점 제외): 셀마다 score −= 3
    has_hit 이면 끝점 셀 score += 20
    score 는 [−20, 100] 으로 자름
```

| 점수 | 셀 값 |
| --- | --- |
| ≥ 20 | 100 (점유) |
| ≤ −5 | 0 (빈칸) |
| 그 사이 | −1 (미지) |

| 파라미터 (`occupancy.*`) | 기본값 |
| --- | --- |
| `hit_score` · `free_score` | 20 · 3 |
| `occupied_score_threshold` · `free_score_threshold` | 20 · −5 |
| `score_min` · `score_max` | −20 · 100 |

숫자를 따라가면 이렇다. 한 번 맞으면(0 → 20) 바로 점유다. 그 뒤 한 번 빈칸으로 지나가면(20 → 17) 미지로 돌아간다. 맞은 적 없는 셀은 두 번 지나가면(0 → −3 → −6) 빈칸이 된다. 최대 거리를 넘은 빔도 8 m 까지는 빈칸을 판다.

### 정제

```
값 ≥ 50 인 셀마다:
    occ  = 8-이웃 중 값이 [50, 100] 인 셀 수,   free = 8-이웃 중 값이 [0, 49] 인 셀 수
    occ < 2 이고 free ≥ 4 이면 → −1            (홀로 떨어진 점 지우기)
bridge_one_cell_gaps 이면, 가장자리를 뺀 값 < 50 인 셀마다 (복사본 기준):
    좌우 · 상하 · 두 대각선 중 한 쌍이 모두 점유면 → 100   (한 칸 틈 메우기)
```

| 파라미터 (`refinement.*`) | 기본값 |
| --- | --- |
| `min_occupied_neighbor_count` | 2 |
| `min_free_neighbor_count` | 4 |
| `bridge_one_cell_gaps` | true (0.3.1 에서 추가) |

## 포즈 그래프 — 백엔드

### 키프레임

```
첫 스캔은 키프레임
d    = 마지막 키프레임까지 거리,   dyaw = |norm(요 차이)|
제자리 회전 = d < 0.10 m 이고 dyaw ≥ 0.30 rad 이고 |odom 각속도| ≥ 0.20 rad/s
추가 여부   = 제자리 회전이면 dyaw ≥ 0.70 rad,  아니면 d ≥ 0.30 m 또는 dyaw ≥ 0.30 rad
```

제자리에서 돌 때는 기준을 0.70 rad 로 올려 키프레임을 덜 만든다. 키프레임에는 보정한 지도 포즈, 오도메트리 포즈, 스캔 전체 사본, 디스크립터를 담는다. 직전 키프레임과는 오도메트리 엣지로 잇는다. 엣지의 상대 포즈는 두 오도메트리 포즈의 `relative` 이고 가중치는 1.25 다.

### 그래프 구조

```mermaid
erDiagram
    GraphNode ||--o{ GraphEdge : "from"
    GraphNode ||--o{ GraphEdge : "to"
    Submap ||--|{ GraphNode : "submap_id, 키프레임 10개씩"

    GraphNode {
        int id PK "1 부터"
        Pose2D map_pose "최적화 대상"
        Pose2D raw_odom_pose
        LaserScan scan "스캔 전체 사본"
        float_array descriptor "32칸"
        int submap_id FK
    }
    GraphEdge {
        int from FK "벡터 인덱스"
        int to FK "벡터 인덱스"
        Pose2D relative_pose
        double weight "오도메트리 1.25, 루프 2.0"
        bool loop_closure
    }
    Submap {
        int id PK
        int start_node_index
        int end_node_index
        Pose2D anchor_pose "마지막 노드 포즈"
        int keyframe_count
    }
```

- 엣지의 `from` · `to` 는 노드 id 가 아니라 노드 벡터의 인덱스다.
- 서브맵은 키프레임 10개를 묶은 기록이다. 시작 · 끝 인덱스와 앵커 포즈를 갖는다. 지도 격자는 하나이고, 서브맵마다 격자를 따로 두는 구조는 로드맵 0.7.x 에 있다.
- 그래프는 메모리에만 있다. configure 와 cleanup 때 비운다.

그래프 전체는 `/slam/mapper/graph_debug` 로 나간다. 숫자는 소수점 6자리로 고정한다.

```
{ "frame_id", "node_count", "edge_count", "loop_count",
  "nodes":   [ { "id", "x", "y", "yaw", "submap_id" } ],
  "edges":   [ { "from", "to", "from_x", "from_y", "to_x", "to_y", "weight", "loop_closure" } ],
  "submaps": [ { "id", "start_node_index", "end_node_index", "keyframe_count",
                 "anchor_x", "anchor_y", "anchor_yaw" } ] }
```

### 최적화기

최소제곱 솔버가 아니라 반복 이완(relaxation)이다. 엣지마다 가중치 하나뿐이고 정보 행렬이나 공분산은 없다. 노드 0 이 고정 닻이다.

```
prior = 최적화 전 모든 노드의 map_pose
20번 반복:
    엣지마다 (넣은 순서대로):
        pred = from.map_pose ⊕ e.relative_pose
        err  = (pred.x − to.x, pred.y − to.y, norm(pred.yaw − to.yaw))     월드 좌표계 오차
        g    = 0.35 · e.weight                                            오도메트리 0.4375, 루프 0.70
        to 가 노드 0 이 아니면                     to   += g · err
        루프 엣지이고 from 이 노드 0 이 아니면     from −= 0.5 · g · err
    노드 1 부터 끝까지:
        xy  += 0.18 · (prior.xy − xy)
        yaw += 0.08 · norm(prior.yaw − yaw)
```

한 바퀴마다 엣지 오차를 따라 노드를 옮기고, 그다음 최적화 전 포즈 쪽으로 조금 되돌린다. 루프 엣지는 양 끝을 모두 움직이고, 오도메트리 엣지는 뒤쪽 노드만 움직인다. 최적화는 루프를 받아들였을 때만 돈다.

| 파라미터 (`pose_graph.*`) | 기본값 |
| --- | --- |
| `keyframe_distance_threshold` · `keyframe_yaw_threshold` | 0.30 m · 0.30 rad |
| `rotation_only_distance_threshold` · `rotation_only_yaw_threshold` | 0.10 m · 0.70 rad |
| `rotation_only_angular_velocity_threshold` | 0.20 rad/s |
| `submap_nodes_per_submap` | 10 |
| `odom_edge_weight` · `loop_edge_weight` | 1.25 · 2.0 (하한 0.1) |
| `graph_optimization_iterations` · `graph_optimization_step_size` | 20 · 0.35 |
| `graph_pose_prior_translation_weight` · `graph_pose_prior_yaw_weight` | 0.18 · 0.08 |

## 루프 클로저 정책

README 와 `TODO.md` 는 재현율보다 거짓 루프를 막는 쪽이 먼저라고 여러 번 적는다. 아래 게이트는 그 방침을 따른다.

### 디스크립터

```
B = 32,   r_max = min(8.0, range_max)
k 번째 표본 = ranges[⌊k · N / B⌋],   유한하지 않으면 r_max
desc[k]     = clamp(r, max(0.05, range_min), r_max) / r_max          ∈ (0, 1]
거리(a, b)  = (1 / B) · Σ |a_k − b_k|                                평균 L1
```

표본 위치는 빔 인덱스로 고정한다. 디스크립터는 키프레임을 만들 때 한 번 계산해 노드에 담아 둔다.

### 게이트

| 단계 | 조건 | 파라미터 · 기본값 |
| --- | --- | --- |
| 그래프 크기 | 노드가 15개보다 많을 때만 찾는다 | `loop_closure_min_node_separation` 15 |
| 후보 노드 | 새 노드보다 인덱스가 15 이상 앞선 노드만 | 같은 값 |
| 디스크립터 | 평균 L1 거리 ≤ 0.12 | `loop_closure_descriptor_threshold` 0.12 |
| 재점수 | 옛 노드 포즈 둘레 ±0.25 m (0.05 m) · ±18° (3°) 를 정규화 없이 다 본다. 노드 하나에 1,574번 (11 × 11 × 13 + 1) | `loop_closure_search_*` |
| 고르기 | 통과한 노드 가운데 점수가 가장 높은 하나 | – |
| 받아들이기 | 점수 ≥ 20.0 | `loop_closure_acceptance_score` 20.0 |

재점수는 프런트엔드와 같은 점수 함수(`score_scan_candidate`)로 작업 격자 위에서 한다. 받아들이면 루프 엣지를 넣는다. `from` 은 옛 노드, `to` 는 새 노드, 상대 포즈는 `relative(옛 노드 포즈, 맞춘 포즈)`, 가중치는 2.0 이다.

```mermaid
flowchart TB
    NEW["새 키프레임 추가"]
    G0{"노드가 15개보다 많은가"}
    NEXT["다음 옛 노드 i<br/>i + 15 가 노드 수보다 작은 것만"]
    G1{"디스크립터 거리 0.12 이하인가"}
    RS["옛 노드 포즈 둘레 재점수<br/>±0.25 m · ±18°, 1,574번"]
    BEST["점수가 가장 높은 후보 하나"]
    G2{"후보가 있고 점수가 20.0 이상인가"}
    EDGE["루프 엣지 추가, 가중치 2.0"]
    OPT["optimize_pose_graph<br/>→ 작업 격자 재구성"]
    NONE["루프 없음"]
    NEW --> G0
    G0 -->|"아니오"| NONE
    G0 -->|"예"| NEXT
    NEXT --> G1
    G1 -->|"아니오"| NEXT
    G1 -->|"예"| RS
    RS -->|"후보로 기억"| NEXT
    NEXT -->|"모두 봄"| BEST
    BEST --> G2
    G2 -->|"아니오"| NONE
    G2 -->|"예"| EDGE
    EDGE --> OPT
```

## 상태 기계

### lifecycle

`slam_scan_matcher`, `slam_submap_server`, `slam_pgraph_server` 는 lifecycle 노드다. lifecycle 매니저 노드는 없다. launch 파일이 직접 전이를 건다. 노드를 띄우자마자 CONFIGURE 이벤트를 보내고, `OnStateTransition` 핸들러가 inactive 도달을 보면 ACTIVATE 이벤트를 보낸다. `slam_laser_filter` 는 일반 노드라 뜨자마자 돈다.

```mermaid
stateDiagram-v2
    state "unconfigured" as Unconfigured
    state "configuring" as Configuring
    state "inactive" as Inactive
    state "activating" as Activating
    state "active" as Active
    [*] --> Unconfigured: LifecycleNode 생성
    Unconfigured --> Configuring: launch 가 CONFIGURE 를 보냄
    Configuring --> Inactive: on_configure, 파라미터 · 퍼블리셔 · 구독 · 타이머 생성
    Inactive --> Activating: OnStateTransition 이 ACTIVATE 를 보냄
    Activating --> Active: on_activate, 퍼블리셔 활성화
    Active --> Inactive: on_deactivate
    Inactive --> Unconfigured: on_cleanup, 그래프와 두 격자 초기화
    Active --> [*]: on_shutdown 이 on_cleanup 을 부름
```

`slam_pgraph_server` 는 구독과 타이머를 configure 에서 만든다. 출력은 lifecycle 퍼블리셔라 active 일 때만 나간다.

### 스캔 한 장

`handle_scan` 한 번이 거치는 상태다. 콜백은 단일 스레드 실행기에서 차례로 돈다.

```mermaid
stateDiagram-v2
    state "오도메트리 대기" as NoOdom
    state "예측" as Predict
    state "스캔 매칭" as Match
    state "작업 격자에 누적" as Integrate
    state "키프레임 판정" as KeyframeCheck
    state "키프레임 추가" as KeyframeAdded
    state "루프 후보 탐색" as LoopSearch
    state "그래프 최적화" as Optimize
    state "작업 격자 재구성" as Rebuild
    [*] --> NoOdom: 첫 /odom 전
    NoOdom --> [*]: 스캔 버림, 5초마다 로그
    [*] --> Predict: /odom 있음
    Predict --> Match: map_to_odom ⊕ raw
    Match --> Integrate: 보정 또는 예측 포즈로 map → odom 갱신
    Integrate --> KeyframeCheck
    KeyframeCheck --> [*]: 기준 미달
    KeyframeCheck --> KeyframeAdded: 거리 또는 회전 기준 넘음
    KeyframeAdded --> LoopSearch: 오도메트리 엣지 · 디스크립터
    LoopSearch --> [*]: 후보 없음 또는 점수 20 미만
    LoopSearch --> Optimize: 루프 엣지 추가
    Optimize --> Rebuild: 20번 이완
    Rebuild --> [*]: map → odom 다시 계산
```

## 시나리오

### 1. 매핑 시작

```mermaid
sequenceDiagram
    autonumber
    actor OP as 사용자
    participant L as launch
    participant LF as slam_laser_filter
    participant U as 유틸리티 노드 2개
    participant PG as slam_pgraph_server

    OP->>L: ros2 launch slam_bringup slam.launch.py
    L->>L: slam.yaml 경로를 모든 노드에 넘김
    L->>LF: Node 시작, 바로 /scan 구독
    L->>U: LifecycleNode 시작, CONFIGURE
    U->>U: 파라미터 읽고 로그
    L->>PG: LifecycleNode 시작, CONFIGURE
    PG->>PG: 그래프 · 격자 두 장 초기화, 퍼블리셔 6 · 구독 3 · TF 브로드캐스터 · 250 ms 타이머
    Note over L,PG: inactive 에 닿으면 OnStateTransition 핸들러가 ACTIVATE 를 보낸다
    L->>U: ACTIVATE
    L->>PG: ACTIVATE
    PG->>PG: 퍼블리셔 활성화, publish_outputs 한 번
    opt 첫 /odom 전
        PG->>PG: 들어온 스캔은 버림
    end
    opt 작업 격자의 점유 셀이 50개 미만
        PG->>PG: insufficient_map, 예측 포즈로 그대로 쌓아 지도를 시작
    end
```

### 2. 스캔 한 장과 루프 클로저

```mermaid
sequenceDiagram
    autonumber
    participant LF as slam_laser_filter
    participant PG as SlamPGraphServer
    participant SM as ScanMatcher
    participant WG as SubmapServer 작업 격자
    participant GS as PoseGraphServer

    LF->>PG: /slam/mapper/scan/filtered
    PG->>SM: build_raw_odom_pose (최신 /odom, IMU 상태)
    SM-->>PG: raw
    PG->>PG: predicted = map_to_odom ⊕ raw
    PG->>WG: raw_map 복사
    PG->>SM: refine_pose_with_scan_matching_detailed
    SM->>SM: 거친 27 → 세밀 80 → 게이트
    SM-->>PG: corrected, ScanMatchDebugInfo
    PG->>PG: map_to_odom = corrected ⊕ inverse(raw)
    PG->>WG: integrate_scan (corrected)
    PG->>GS: process_scan (스캔, corrected, raw, 각속도, 작업 격자)
    alt 키프레임 기준 미달
        GS-->>PG: node_added false
    else 키프레임
        GS->>GS: GraphNode · 오도메트리 엣지 · 디스크립터
        GS->>SM: 디스크립터를 통과한 옛 노드마다 score_scan_candidate 1,574번
        alt 후보 없음 또는 점수 20 미만
            GS-->>PG: node_added
        else 점수 20 이상
            GS->>GS: 루프 엣지 추가, optimize_pose_graph
            GS-->>PG: loop_accepted, graph_rebuild_needed, latest_pose
            PG->>WG: rebuild_map_from_pose_graph (모든 키프레임)
            PG->>PG: map_to_odom 다시 계산
        end
    end
```

### 3. 지도 내보내기

이 저장소는 파일을 쓰지 않는다. 지도 저장, 직렬화, 이어서 매핑하기는 로드맵 0.8.x 에 있다. 지도는 토픽으로만 나간다. 지도 토픽은 transient_local 이라 늦게 붙은 구독자도 마지막 지도를 받는다.

```mermaid
sequenceDiagram
    autonumber
    participant T as 250 ms 타이머
    participant PG as SlamPGraphServer
    participant GS as PoseGraphServer
    participant RG as SubmapServer 렌더 격자
    participant WG as SubmapServer 작업 격자
    participant OUT as 구독자
    participant TFB as TransformBroadcaster

    T->>PG: publish_outputs
    alt 그래프에 노드가 있음
        PG->>GS: graph_nodes
        PG->>RG: rebuild_map_from_pose_graph (모든 키프레임을 다시 레이트레이스)
        PG->>RG: refresh_refined_map (점 지우기 · 한 칸 메우기)
    else 그래프가 비어 있음
        PG->>WG: refresh_refined_map
    end
    PG->>OUT: /slam/map/temp/raw (작업 격자)
    PG->>OUT: /slam/map/temp · /slam/map/temp/refined
    PG->>OUT: /slam/mapper/odometry · /slam/mapper/pose
    PG->>OUT: /slam/mapper/graph_debug (JSON)
    PG->>TFB: map → odom
```

## DFD

외부 엔티티 다섯, 프로세스 아홉, 저장소 다섯이다. 저장소는 모두 `slam_pgraph_server` 프로세스 메모리에 있다.

```mermaid
flowchart LR
    LIDAR["LiDAR 드라이버"]
    WHEEL["휠 오도메트리"]
    IMUS["IMU"]
    CONS["RViz · 지도 구독자"]
    TFT["TF 트리"]

    P1(["P1 레이저 필터"])
    P2(["P2 모션 프라이어 · 예측"])
    P3(["P3 거친-세밀 스캔 매칭"])
    P4(["P4 작업 격자 누적"])
    P5(["P5 키프레임 · 디스크립터"])
    P6(["P6 루프 탐색 · 최적화"])
    P7(["P7 작업 격자 재구성"])
    P8(["P8 그래프 기반 렌더 · 정제"])
    P9(["P9 발행 · TF 타이머"])

    D1[("D1 최신 odom · IMU")]
    D2[("D2 map_to_odom")]
    D3[("D3 작업 격자 · 점수")]
    D4[("D4 노드 · 엣지 · 서브맵")]
    D5[("D5 렌더 격자")]

    LIDAR -->|"/scan"| P1
    P1 -->|"필터한 스캔"| P3
    WHEEL -->|"/odom"| D1
    IMUS -->|"/imu 요"| D1
    D1 --> P2
    D2 --> P2
    P2 -->|"예측 포즈"| P3
    D3 -->|"작업 격자"| P3
    P3 -->|"보정 포즈"| D2
    P3 -->|"보정 포즈 · 스캔"| P4
    P4 --> D3
    P3 -->|"보정 포즈 · 스캔"| P5
    D1 -->|"각속도"| P5
    P5 --> D4
    D4 --> P6
    D3 -->|"루프 재점수"| P6
    P6 -->|"최적화한 포즈"| D4
    D4 --> P7
    P7 --> D3
    P7 -->|"마지막 노드 포즈"| D2
    D4 --> P8
    P8 --> D5
    D5 --> P9
    D3 --> P9
    D2 --> P9
    P9 -->|"지도 · 포즈 · 그래프 JSON"| CONS
    P9 -->|"map → odom"| TFT
```

## 클래스

네임스페이스는 `slam::<분류>::<역할>` 이다: `slam::laser::filter`, `slam::scan::matcher`, `slam::submap::server`, `slam::graph::server`. 그림의 `Node` 는 `rclcpp::Node`, `LifecycleNode` 는 `rclcpp_lifecycle::LifecycleNode` 다.

```mermaid
classDiagram
    class Node
    class LifecycleNode
    class SlamLaserFilter {
        -handle_scan(scan)
    }
    class SlamScanMatcher
    class SlamSubmapServer
    class SlamPGraphServer {
        -Pose2D map_to_odom_
        -handle_scan(scan)
        -publish_outputs()
    }
    class ScanMatcher {
        +build_raw_odom_pose() Pose2D
        +refine_pose_with_scan_matching_detailed() ScanMatchResult
        +score_scan_candidate() double
        +compose_pose() Pose2D
    }
    class SubmapServer {
        -vector~int16_t~ occupancy_scores_
        +integrate_scan()
        +rebuild_map_from_pose_graph()
        +refresh_refined_map()
        +raw_map() OccupancyGrid
    }
    class PoseGraphServer {
        +process_scan() PoseGraphUpdate
        +build_graph_debug_json() string
        -search_loop_closure_candidate() LoopClosureCandidate
        -optimize_pose_graph()
    }
    class Pose2D {
        +double x
        +double y
        +double yaw
    }
    class ScanMatchResult
    class ScanMatchDebugInfo
    class GraphNode
    class GraphEdge
    class Submap
    class PoseGraphUpdate

    Node <|-- SlamLaserFilter
    LifecycleNode <|-- SlamScanMatcher
    LifecycleNode <|-- SlamSubmapServer
    LifecycleNode <|-- SlamPGraphServer
    SlamScanMatcher *-- ScanMatcher
    SlamSubmapServer *-- SubmapServer
    SlamPGraphServer *-- ScanMatcher
    SlamPGraphServer *-- PoseGraphServer
    SlamPGraphServer *-- "2" SubmapServer : 작업 · 렌더
    PoseGraphServer ..> ScanMatcher : const 참조로 점수 계산
    PoseGraphServer *-- GraphNode
    PoseGraphServer *-- GraphEdge
    PoseGraphServer *-- Submap
    PoseGraphServer ..> PoseGraphUpdate
    ScanMatcher ..> ScanMatchResult
    ScanMatchResult *-- ScanMatchDebugInfo
    SubmapServer ..> Pose2D
```

| 타입 | 맡는 일 |
| --- | --- |
| `Pose2D` | SE(2) 포즈 값. 격자와 그래프 패키지도 `slam_scan_matcher` 헤더에서 가져다 쓴다 |
| `MotionPriorState` | 시작 · 최신 IMU 요와 시작 odom 요, 각각의 유효 표시 |
| `ScanMatchRejectReason` | `none` · `insufficient_map` · `non_finite_score` · `insufficient_score_improvement` · `translation_limit` · `yaw_limit` |
| `ScanMatchResult` · `ScanMatchDebugInfo` | 보정 포즈와 판정 근거 |
| `SubmapNode` | 다시 그릴 때 넘기는 (지도 포즈, 스캔) 쌍 |
| `GraphNode` · `GraphEdge` · `Submap` | 포즈 그래프 |
| `LoopClosureCandidate` | 찾았는지, 노드 인덱스, 맞춘 포즈, 디스크립터 거리, 점수 |
| `PoseGraphUpdate` | `process_scan` 의 결과: 노드 추가, 루프 수용, 재구성 필요, 최신 포즈 |

## 알고리즘 이력

커밋은 30개이고 2026-04-02, 04-06, 04-09 사흘에 있다. 버전은 브랜치 이름(`humble/develop/X.Y.Z`)으로 나눴고 태그는 없다. 이력은 한 줄이다. 각 브랜치 끝이 다음 브랜치의 조상이다. 시간 순서로는 0.3.2 다음이 0.3.1 이다. `TODO.md` 는 단계마다 통과 · 실패 기준과 다시 돌릴 주행 패턴(직선 복도, 한 바퀴 돌아 재방문, 큰 회전 뒤 복귀 등)을 적어 두었다.

| 브랜치 | 마지막 커밋 | 누적 커밋 | 알고리즘에서 바뀐 것 |
| --- | --- | --- | --- |
| 0.1.0 | 04-06 | 6 | `amr_slam_mapper` 를 `slam_*` 패키지로 나누고 토픽을 `/amr/*` 에서 `/slam/*` 로 옮겼다. TF · 진단 로그를 더했다. 프런트엔드의 `map → odom` 갱신을 끄는 플래그(`mapping.update_map_to_odom_from_frontend`, 기본 false)를 넣었다가, AMR 0.14.4 기준선에 다시 맞추며 뺐다. 지금은 스캔마다 프런트엔드 결과로 갱신한다 |
| 0.2.0 | 04-06 | 10 | 거친-세밀 2단 탐색. 한 단계 440 후보가 27 + 80 후보가 됐다. 최근 키프레임 20개로 만든 국소 지도에 맞추는 방식은 넣고 11분 뒤 되돌렸다 |
| 0.2.1 | 04-06 | 12 | `ScanMatchDebugInfo` 와 거절 사유, 2초 간격 진단 로그. 이 브랜치의 자세 품질을 이후 기준선으로 삼았다 |
| 0.2.2 | 04-09 | 19 | 점수 모델 조정 두 번. 정확 적중 보상에 신뢰도 가중을 붙이고 근접 보상을 가까움(1 − d/R)의 제곱으로 바꿨다. 둘 다 되돌렸고, CHANGELOG 는 이 줄을 SLAM 품질 기준선에서 뺐다고 적는다 |
| 0.2.3 | 04-09 | 23 | 문서를 0.2.1 기준선으로 되돌렸다. 그래프 기반 렌더 경로를 떼어 두 번째 `SubmapServer`(`render_submap_server_`)를 만들었다 |
| 0.3.0 | 04-09 | 25 | `slam_laser_filter` 패키지와 `/slam/mapper/scan/filtered` 입력. 마스크 파라미터를 `[9999.0, 9999.0]` 표시와 범위 검사로 바꿨다 |
| 0.3.2 | 04-09 | 26 | 필터를 잡음 제거 전용으로 돌렸다. `reject_near_max_range` 기본값이 true 에서 false 가 됐다 |
| 0.3.1 | 04-09 | 30 | 벽 증거 보존(끝점 둘레 지지 점수 8, 끝점 앞 한 칸은 빈칸으로 파지 않기)을 넣고 12분 뒤 되돌렸다. 한 칸 틈 메우기를 더했다. 사용 거리를 8 m 에서 12 m 로 넓혔다가 8 m 로 되돌렸다 |

되돌린 커밋(`Revert`)은 4개다.

## 아직 없는 것

`TODO.md` 의 로드맵이 0.4.x 부터 0.8.x 까지 다음 일을 적어 두었다. 코드에는 아직 없다.

| 로드맵 | 할 일 | 문서에 적힌 지금의 문제 |
| --- | --- | --- |
| 0.4.x | 선을 지키는 렌더러 | 끝점만 찍어서 벽이 점선 · 띠처럼 보인다. 빈칸 레이트레이스가 얇은 구조를 찢는다. 정제가 점을 지울 뿐 선을 만들지 않는다. 다시 지나간 곳에 벽이 두 줄로 남는다 |
| 0.5.x | karto 계열 프런트엔드 강화 | 급회전 때의 안정성, 루프 전 넓은 범위 드리프트 |
| 0.6.x | 루프 수용 · 최적화기 강화 | 루프 직후 `map → odom` 이 끌려가지 않게, 닻 전략, 루프 뒤 지도 품질 |
| 0.7.x | 진짜 서브맵 구조 | 활성 국소 서브맵에 맞추기, 서브맵 단위 재구성 · 합성 |
| 0.8.x | 제품화 | 직렬화 · 이어서 매핑, localization 모드, 운영 도구 |

점수 모델 작업은 자세 기준선을 고정하고 지도 그리기 문제를 자세 문제와 떼어 볼 수 있을 때까지 막아 두었다고 문서에 적혀 있다. 지도 품질의 비교 대상은 `slam_toolbox` 다.

## 돌아보며

[//]: # "채울 것: 알고리즘 설계에서 다시 한다면 바꿀 것, 배운 것"

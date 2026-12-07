---
title: "ros-follow-navigation · 설계 · 알고리즘"
summary: "LaserScan 하나로 물체를 선택해 추종하는 ROS 2 스택의 내부 구조. 노드·인터페이스 구성, 클러스터링과 다중 물체 추적, 대상 잠금·재획득, 추종 제어와 안전 구역을 코드의 수식과 기본값 그대로 정리했다."
period: 2026-07
role: 단독 설계·구현 (노드 구성·인터페이스·추적·제어 알고리즘)
kind: personal
stack: [ROS 2 Humble, C++17, rclcpp, rclcpp_action, rosidl, ament_cmake, sensor_msgs, visualization_msgs, GoogleTest, Qt6 Widgets]
order: 401
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-follow-navigation
parent: ros-follow-navigation
tab: 설계 · 알고리즘
---

이 페이지는 `ros-follow-navigation`의 내부 구조를 다룬다. 노드와 인터페이스를 어떻게 분리했는지, `LaserScan`에서 물체와 ID를 어떻게 생성하는지, 선택한 물체를 어떻게 잠그고 추종하는지, 어떤 조건에서 로봇을 정지시키는지 정리했다.

기준은 `humble/develop/0.1.0` 브랜치의 코드다. 수식과 상수는 코드에서 그대로 옮겼고, 수치는 모두 코드 기본값이다. README에 따르면 이 구현에서는 빌드·테스트 명령을 아직 실행하지 않았다. 따라서 아래 동작은 코드를 분석해 정리한 내용이며, 실제 실행으로 검증한 것은 아니다.

## 한눈에

| 항목 | 값 |
| --- | --- |
| 패키지 | 6개. 런타임 노드 4, 인터페이스 1, 실행(launch·설정) 1 |
| 노드 | 4개. 실행 파일 하나에 노드 하나 |
| 노드와 분리한 로직 라이브러리 | 3개 (`*_core`). 단위 테스트는 이것만 링크한다 |
| 자체 인터페이스 | 메시지 4 + 액션 1. 정지 서비스는 `std_srvs/srv/Trigger`를 사용한다 |
| ROS 파라미터 | 63개 (24 + 13 + 20 + 6). 노드가 시작할 때 한 번 읽는다 |
| 주기 | 인식은 스캔 수신마다, 대상 관리와 제어는 각각 20Hz 타이머, GUI는 66ms마다 |
| 좌표계 | `LaserScan`의 단일 프레임. TF·오도메트리·지도를 사용하지 않는다 |

## 구조

### 패키지

여섯 패키지 모두 `ament_cmake` 기반 C++17이다.

| 패키지 | 역할 | 구성 요소 |
| --- | --- | --- |
| `follow_msgs` | 인터페이스 정의 | `DetectedObject`, `DetectedObjectArray`, `TargetCommand`, `TargetState`, `FollowObject` 액션 |
| `follow_object_server` | 스캔에서 물체와 지속 ID를 생성한다 | `follow_object_server_core` (`LaserScanProcessor`, `ObjectClusterer`, `ObjectTracker`) + 노드 |
| `follow_navigator` | 액션 서버. 대상 잠금·재획득, goal 수명 관리 | `follow_navigator_core` (`TargetTracker`) + 노드, 헤더 전용 `TerminalStateGuard` |
| `follow_controller_server` | 대상 명령을 `/cmd_vel`로 변환한다. 가속 제한, 안전 구역, 명령 타임아웃 정지 | `follow_controller_server_core` (`FollowControlLaw`, `VelocityLimiter`, `SafetyMonitor`, `TargetCommandWatchdog`) + 노드 |
| `follow_visualization` | 탑다운 LiDAR 화면, 물체 선택, 시작·정지 | Qt6 Widgets 앱 하나. core 라이브러리는 없다 |
| `follow_bringup` | 실행(bringup) | launch 파일 2개, 파라미터 YAML |

- **로직과 노드를 나눴다.** GUI를 제외한 세 런타임 패키지는 `*_core` 라이브러리와 얇은 `rclcpp::Node` 래퍼로 나뉜다. 알고리즘은 core의 C++ 클래스에 있고, 노드는 파라미터 로드, 토픽 연결, 시각 전달만 맡는다. GoogleTest 단위 테스트는 core만 링크한다.
- **설정은 생성자에서 검증한다.** 설정 구조체를 받는 생성자마다 값을 확인하고, 유효하지 않으면 `std::invalid_argument`를 던진다. 노드의 `main`이 이를 잡아 `FATAL` 로그를 남기고 종료한다. 잘못된 파라미터로 반쯤 동작하는 노드는 없다.
- **좌표계는 하나다.** object server는 스캔의 `header`를 출력에 그대로 복사하고, navigator는 수신한 물체의 `frame_id`를 출력에 복사한다. 모든 위치·거리·방위는 LiDAR 프레임 기준이다. x가 전방, y가 좌측이고 방위는 `atan2(y, x)`다.
- **스레드.** 세 노드는 단일 스레드 `rclcpp::spin`에서 실행된다. navigator와 controller는 상태를 `std::mutex` 하나로 보호한다. GUI는 ROS를 별도 스레드의 `MultiThreadedExecutor`로 실행하고, ROS 콜백은 스냅샷에 저장만 한다. 렌더링은 Qt GUI 스레드가 66ms마다 스냅샷을 복사해 수행한다.

### 노드 그래프

```mermaid
flowchart LR
    LIDAR["LiDAR 드라이버"]
    OS["follow_object_server"]
    NAV["follow_navigator"]
    CTL["follow_controller_server"]
    VIZ["follow_visualization<br/>Qt6 Widgets"]
    CLI["ros2 CLI"]
    BASE["로봇 베이스"]
    RVIZ["RViz"]

    LIDAR -->|"/scan<br/>LaserScan"| OS
    LIDAR -->|"/scan"| VIZ
    OS -->|"/follow/objects<br/>DetectedObjectArray"| NAV
    OS -->|"/follow/objects"| CTL
    OS -->|"/follow/objects"| VIZ
    OS -.->|"/follow/object_markers<br/>MarkerArray"| RVIZ
    NAV -->|"/follow/target_command<br/>TargetCommand"| CTL
    NAV -->|"/follow/target_state<br/>TargetState"| VIZ
    CTL -->|"/cmd_vel<br/>Twist"| BASE
    CTL -->|"/cmd_vel"| NAV
    CTL -->|"/cmd_vel"| VIZ
    VIZ <-->|"액션 /follow/follow_object"| NAV
    VIZ -->|"서비스 /follow/stop"| NAV
    CLI <-->|"액션·서비스"| NAV
```

`follow_navigation.launch.py`가 네 노드를 모두 실행한다. launch 인자는 `scan_topic`, `cmd_vel_topic`, `use_visualization`, `use_sim_time`, `params_file`이다. `/scan`과 `/cmd_vel`은 인자로 리매핑하고, GUI는 `use_visualization`이 참일 때만 실행된다. `follow_visualization.launch.py`는 GUI만 띄운다. README에는 개발 중 출력을 분리할 때 `cmd_vel_topic:=/follow/cmd_vel`을 사용하는 방법이 안내되어 있다.

### 토픽·액션·서비스

| 이름 | 종류·타입 | 보내는 쪽 → 받는 쪽 | QoS |
| --- | --- | --- | --- |
| `/scan` | 토픽 `sensor_msgs/msg/LaserScan` | LiDAR 드라이버 → object server, GUI | `SensorDataQoS` |
| `/follow/objects` | 토픽 `follow_msgs/msg/DetectedObjectArray` | object server → navigator, controller, GUI | `SensorDataQoS` |
| `/follow/object_markers` | 토픽 `visualization_msgs/msg/MarkerArray` | object server → RViz. `publish_markers`가 참일 때(기본 참) | depth 10 |
| `/follow/target_command` | 토픽 `follow_msgs/msg/TargetCommand` | navigator → controller | depth 10 |
| `/follow/target_state` | 토픽 `follow_msgs/msg/TargetState` | navigator → GUI | depth 10 |
| `/cmd_vel` | 토픽 `geometry_msgs/msg/Twist` | controller → 로봇 베이스, navigator, GUI | depth 10 |
| `/follow/follow_object` | 액션 `follow_msgs/action/FollowObject` | GUI·CLI → navigator | |
| `/follow/stop` | 서비스 `std_srvs/srv/Trigger` | GUI·CLI → navigator | |

- 이름은 모두 파라미터다 (`*_topic`, `follow_action_name`, `stop_service_name`).
- navigator는 `/cmd_vel`을 구독해 마지막 `linear.x`·`angular.z`를 액션 피드백에 싣는다. 다른 용도로는 쓰지 않는다.
- controller는 `/follow/objects`에서 `id`·`distance`·`bearing`만 꺼내 안전 구역 판단에 사용한다.

## 인터페이스 — `follow_msgs`

`rosidl_generate_interfaces`로 생성하며, 의존성은 `geometry_msgs`와 `std_msgs`뿐이다.

### `FollowObject` 액션

| 부분 | 필드 | 타입 | 뜻 |
| --- | --- | --- | --- |
| Goal | `target_id` | `uint32` | 추종할 물체. `/follow/objects`에 현재 보이는 ID여야 한다 |
| Goal | `desired_distance` | `float32` | 유지할 거리 (m) |
| Goal | `distance_tolerance` | `float32` | 거리 오차가 이 범위 안이면 선속도 0 |
| Goal | `max_linear_velocity` · `max_angular_velocity` | `float32` | 이 goal의 속도 상한. 서버 상한과 비교해 작은 쪽을 사용한다 |
| Goal | `allow_reverse` | `bool` | 후진 허용. 서버 파라미터도 허용해야 후진한다 |
| Result | `success` · `final_state` · `message` | `bool` · `uint8` · `string` | `final_state`는 `TargetState` 상수 |
| Feedback | `tracking_state` · `target_id` | `uint8` · `uint32` | 재획득하면 `target_id`가 바뀔 수 있다 |
| Feedback | `distance` · `bearing` · `confidence` | `float32` | 현재 대상의 관측값 |
| Feedback | `linear_velocity` · `angular_velocity` | `float32` | 마지막 `/cmd_vel` |

navigator의 `handleGoal`은 다음 중 하나라도 해당하면 goal을 거절한다. 나머지는 `ACCEPT_AND_EXECUTE`다.

1. 이미 진행 중인 goal이 있다. goal은 한 번에 하나만 허용한다.
2. 설정 값이 유한하지 않거나, `desired_distance ≤ 0`, `distance_tolerance < 0`, 속도 상한 ≤ 0이다.
3. 마지막 `/follow/objects`가 `object_data_timeout`(0.3s)보다 오래됐다.
4. `target_id`가 마지막 물체 목록에 없다.

README에 명시된 대로 일반 추종에는 자동 완료 조건이 없다. goal은 취소·정지 요청이나 대상 상실로만 종료된다. README에 제시된 CLI goal 전송 예시는 다음과 같다.

```bash
ros2 action send_goal /follow/follow_object follow_msgs/action/FollowObject \
  "{target_id: 1, desired_distance: 0.7, distance_tolerance: 0.05, max_linear_velocity: 0.15, max_angular_velocity: 0.8, allow_reverse: false}" \
  --feedback
```

### `TargetCommand` — navigator에서 controller로

| 필드 | 타입 | 뜻 |
| --- | --- | --- |
| `header` | `std_msgs/Header` | `stamp`는 발행 시각, `frame_id`는 물체 목록의 값 |
| `active` | `bool` | 거짓이면 controller는 즉시 0 속도를 발행한다 |
| `tracking_state` · `target_id` | `uint8` · `uint32` | 현재 상태와 대상 ID |
| `position` · `velocity` | `Point` · `Vector3` | 대상의 위치와 추정 속도 |
| `distance` · `bearing` · `confidence` | `float32` | 대상의 거리·방위·신뢰도 |
| `desired_distance` · `distance_tolerance` | `float32` | goal의 값 그대로 |
| `max_linear_velocity` · `max_angular_velocity` · `allow_reverse` | `float32` · `bool` | goal의 값 그대로 |

controller는 액션을 모른다. 대상의 관측값과 goal 설정이 명령 한 메시지에 함께 실려 온다. 따라서 controller가 유지하는 상태는 마지막 명령과 물체 목록, 각각의 수신 시각, 이전 출력 속도뿐이다.

### `TargetState` — navigator에서 GUI로

| 상수 | 값 | 뜻 |
| --- | --- | --- |
| `IDLE` | 0 | goal 없음 |
| `TRACKING` | 1 | 대상을 보고 있고 추종 중 |
| `TEMPORARILY_LOST` | 2 | 잠시 놓침. 정지해 대기한다 |
| `LOST` | 3 | `target_lost_timeout` 초과 |
| `CANCELED` | 4 | 취소 또는 정지 요청 |
| `SUCCEEDED` | 5 | 정의만 있다. 일반 추종에는 완료 조건이 없다 |
| `ABORTED` | 6 | 대상 상실 등으로 중단 |

필드는 `header`, `state`, `target_id`, `position`, `velocity`, `distance`, `bearing`, `confidence`, `lost_duration`이다. navigator 내부의 `enum class TrackingState : uint8_t`가 같은 값을 그대로 사용한다.

### `DetectedObject` · `DetectedObjectArray` — object server의 출력

| 필드 | 타입 | 뜻 |
| --- | --- | --- |
| `header` | `std_msgs/Header` | 스캔의 header 그대로 |
| `id` | `uint32` | 확정된 트랙의 공개 ID. 1부터 시작하며 0은 쓰지 않는다 |
| `centroid` | `geometry_msgs/Point` | 평활한 중심 |
| `velocity` | `geometry_msgs/Vector3` | 평활한 추정 속도 (m/s) |
| `distance` · `bearing` | `float32` | 중심까지 거리, `atan2(y, x)` |
| `width` | `float32` | 클러스터 첫 점과 끝 점 사이 거리 |
| `point_count` | `uint32` | 클러스터의 점 수 |
| `confidence` | `float32` | 추적 안정도. 사람일 확률이 아니다 (README 명시) |

`DetectedObjectArray`는 `header`와 `objects[]`로 구성된다. 목록은 ID 오름차순이다.

## 인식 — 스캔에서 물체까지

object server에는 타이머가 없다. 스캔이 도착할 때마다 `scanCallback`이 한 번 실행된다. 전처리, 클러스터링, 추적을 거쳐 `/follow/objects`를 발행하고, 마커가 활성화되어 있으면 `/follow/object_markers`도 함께 발행한다. 추적기의 기준 시각은 스캔 header의 `stamp`다. 처리 중 예외는 잡아 2초에 한 번만 로그로 남긴다.

```mermaid
flowchart TB
    IN["/scan<br/>sensor_msgs/LaserScan"]
    subgraph SP["LaserScanProcessor"]
        A1["거리 필터링<br/>0.15–3.0 m, 유한한 값만"]
        A2["극좌표 → 직교 좌표<br/>빔 인덱스 유지"]
    end
    subgraph CL["ObjectClusterer"]
        B1["이웃 빔 잇기<br/>인덱스 간격 ≤ 2, 거리 ≤ 0.10·√간격"]
        B2["360도 경계 병합"]
        B3["유효성<br/>점 3–30, 폭 0.03–0.45 m, 깊이 ≤ 0.25 m"]
        B4["중심·거리·방위·모양 점수"]
    end
    subgraph TR["ObjectTracker"]
        C1["예측<br/>등속, 최대 0.35 s"]
        C2["게이트·비용"]
        C3["비용순 탐욕 배정"]
        C4["EMA 갱신·확정·공개 ID"]
        C5["놓친 트랙·새 트랙·삭제"]
        C6["발행 대상·신뢰도"]
    end
    OUT["/follow/objects<br/>DetectedObjectArray"]
    MK["/follow/object_markers<br/>MarkerArray"]

    IN --> A1 --> A2 --> B1 --> B2 --> B3 --> B4 --> C1 --> C2 --> C3 --> C4 --> C5 --> C6
    C6 --> OUT
    C6 --> MK
```

마커는 매번 `DELETEALL` 하나로 비운 뒤, 물체마다 원기둥 하나와 `ID <id>` 텍스트 하나를 추가한다. 원기둥 색상은 신뢰도에 따라 빨강에서 초록으로 바뀌며, 수명은 0.25s다.

### 전처리

```text
lower = max(scan.range_min, min_detection_range)      기본 0.15 m
upper = min(scan.range_max, max_detection_range)      기본 3.0 m

빔 i 를 남기는 조건:  r_i 가 유한하고  lower ≤ r_i ≤ upper
θ_i = angle_min + i · angle_increment
x_i = r_i · cos θ_i
y_i = r_i · sin θ_i
```

점마다 원래 빔 인덱스 `scan_index`를 함께 유지한다. 다음 단계가 이 인덱스로 이웃 여부를 판단한다. 스캔 메타데이터가 유한하지 않거나 `lower > upper`이면 빈 목록을 반환한다.

### 클러스터링

점을 인덱스 순서대로 한 번 순회한다. 앞 점과 이어지면 같은 클러스터에 넣고, 아니면 새 클러스터를 시작한다.

```text
gap = 지금 점의 scan_index − 앞 점의 scan_index
이어짐  ⇔  gap ≤ max_cluster_index_gap  그리고  |p − p_prev| ≤ cluster_distance_threshold · √gap
```

- **허용 거리는 간격의 제곱근에 비례해 늘어난다.** 바로 옆 빔(간격 1)은 0.10m, 빔 하나를 건너뛴 경우(간격 2)는 약 0.14m까지 잇는다. 테스트 `BridgesOneMissingBeamWhenGeometryIsContinuous`가 이 동작을 고정한다.
- **360도 경계를 잇는다.** 한 물체가 인덱스 0에서 둘로 갈릴 수 있다(코드 주석). `wrap_gap = scan_size − 마지막 덩어리 끝 인덱스 + 첫 덩어리 첫 인덱스`가 0보다 크고 2 이하이며 두 끝 점이 이어지면, 마지막 클러스터를 첫 클러스터 앞에 병합한다.
- **유효 클러스터 조건.** 점 수가 `min_cluster_points`–`max_cluster_points`(3–30) 범위 안이어야 한다. 첫 점과 끝 점 사이 거리인 폭이 0.03–0.45m 범위이고, 클러스터 내 거리의 최댓값 − 최솟값인 깊이가 0.25m 이하여야 한다.

남은 클러스터마다 중심과 모양 점수를 계산한다.

```text
centroid       = 점들의 평균 (x, y)
distance       = hypot(x, y)
bearing        = atan2(y, x)

point_score    = min(1, n / 8)
width_mid      = (min_object_width + max_object_width) / 2          기본 0.24 m
half_span      = max(1e-6, (max_object_width − min_object_width) / 2)   기본 0.21 m
width_score    = clamp(1 − |width − width_mid| / half_span, 0, 1)
shape_score    = 0.55 · point_score + 0.45 · width_score
```

| 파라미터 | 기본값 | 뜻 |
| --- | --- | --- |
| `min_detection_range` | 0.15 m | 이보다 가까운 점은 버린다. 스캔의 `range_min`과 큰 쪽을 사용한다 |
| `max_detection_range` | 3.0 m | 이보다 먼 점은 버린다. 스캔의 `range_max`와 작은 쪽을 사용한다 |
| `cluster_distance_threshold` | 0.10 m | 이웃 빔을 잇는 기본 거리 |
| `max_cluster_index_gap` | 2 | 한 클러스터 안에서 허용하는 빔 인덱스 간격 |
| `min_cluster_points` · `max_cluster_points` | 3 · 30 | 점 수 범위 |
| `min_object_width` · `max_object_width` | 0.03 · 0.45 m | 폭 범위. 모양 점수의 기준도 된다 |
| `max_object_radial_depth` | 0.25 m | 깊이 상한 |

### 다중 물체 추적

`ObjectTracker::update`가 스캔 한 장의 검출 목록과 시각을 받아 트랙 표를 갱신한다. 순서는 다음과 같다.

```text
1. 예측 (트랙마다)
   dt     = stamp − last_seen
   dt_p   = (dt > 0 이고 유한) ? min(dt, maximum_prediction_time) : 0
   p̂      = p + v · dt_p

2. 게이트 (트랙 × 검출)
   gate   = association_max_distance + min(0.12, 0.03 · missed_frames)
   후보   ⇔  |z − p̂| ≤ gate  그리고  |w_z − w| ≤ association_max_width_difference

3. 비용
   cost   = |z − p̂| + width_cost_weight · |w_z − w| + (확정 트랙 ? 0 : 0.08)

4. 배정
   후보를 cost 오름차순으로 정렬하고, 트랙과 검출이 둘 다 아직 비어 있으면 짝짓는다.
```

배정은 비용순 탐욕 배정이다. 한 트랙이 두 검출을 갖거나 한 검출이 두 트랙에 붙지 않는다(테스트 `DoesNotDuplicateAssociation`). 미확정 트랙에는 0.08의 벌점이 붙어 비용이 비슷하면 확정 트랙이 먼저 짝을 얻는다. 게이트는 놓친 프레임마다 0.03m씩, 최대 0.12m까지 넓어진다. 기본값 기준 0.35m에서 0.47m까지다.

짝을 얻은 트랙은 다음과 같이 갱신한다.

```text
v_meas = (z − z_prev) / dt                       dt > 0 이고 유한할 때만
|v_meas| > maximum_relative_speed 이면 크기를 그 값으로 줄인다    기본 3.0 m/s
v      = α · v_meas + (1 − α) · v                α = velocity_smoothing_factor = 0.35
p      = β · z + (1 − β) · p                     β = position_smoothing_factor = 0.45
폭, 모양 점수도 β 로 같은 식을 쓴다. distance · bearing 은 평활한 p 로 다시 계산한다.
```

속도는 평활한 위치가 아니라 직전 원시 측정값 `z_prev`와의 차분으로 계산한다. 시각이 역행하거나 같으면 속도를 갱신하지 않고 예측도 하지 않는다(테스트 `GuardsNonPositiveTimestampDelta`).

### 트랙 ID와 수명

- 트랙에는 키가 둘 있다. 내부 키 `track_key`(`uint64`)는 트랙이 생성될 때 바로 받는다. 공개 ID `id`(`uint32`)는 연속 히트가 `min_confirmed_hits`(3)에 이르러 트랙이 확정될 때 받는다. 한두 번 스친 잡음은 공개 ID를 소모하지 않는다(테스트 `TentativeNoiseDoesNotConsumePublicObjectIds`).
- 공개 ID는 1부터 하나씩 증가하고, `uint32` 끝에 닿으면 0을 건너뛰고 1로 돌아간다. GUI와 navigator는 0을 "선택 없음·대상 없음"으로 사용한다.
- 짝이 없는 검출은 히트 1인 새 미확정 트랙이 된다. 미확정 트랙이 한 번이라도 놓치면 히트 수가 0으로 초기화된다. 확정은 "연속" 3번이어야 한다.
- 확정 트랙은 놓쳐도 `max_coast_frames`(2)프레임까지는 예측 위치(`p + v · min(경과, 0.35 s)`)로 계속 발행된다. 그동안 같은 ID를 유지한다(테스트 `KeepsConfirmedIdAcrossShortDetectionGap`).
- 그보다 오래 놓친 트랙은 발행하지 않고 표에만 보관한다. 다시 짝을 얻으면 같은 ID로 복귀한다. 마지막으로 관측한 지 `object_timeout`(1.5s)을 넘기면 삭제한다. 미확정 트랙은 `tentative_timeout`(0.5s)이다.

```mermaid
stateDiagram-v2
    state "Tentative (공개 ID 없음)" as Tentative
    state "Confirmed (공개 ID)" as Confirmed
    state "Coasting (예측 위치로 발행)" as Coasting
    state "Hidden (보관만, 발행 안 함)" as Hidden
    [*] --> Tentative: 짝이 없는 검출
    Tentative --> Tentative: 놓침, 히트 수 0으로
    Tentative --> Confirmed: 연속 히트 3, ID 발급
    Tentative --> [*]: 0.5 s 넘게 안 보임
    Confirmed --> Coasting: 놓침 1
    Coasting --> Confirmed: 다시 짝을 얻음
    Coasting --> Hidden: 놓침 3
    Hidden --> Confirmed: 다시 짝을 얻음
    Hidden --> [*]: 1.5 s 넘게 안 보임
```

### 신뢰도

`confidence`는 README에 명시된 대로 사람일 확률이 아니라 추적 안정도를 나타낸다. navigator는 이 값이 0.25 미만인 물체를 대상으로 인정하지 않는다.

```text
d                  = 이번 배정 거리. 놓친 프레임이면 association_max_distance
association_score  = clamp(1 − d / association_max_distance, 0, 1)
persistence_score  = min(1, consecutive_hits / 5)
missed_score       = (missed_frames == 0) ? 1.0 : 0.4

confidence = clamp(0.35 · shape_score + 0.30 · association_score
                   + 0.25 · persistence_score + 0.10 · missed_score, 0, 1)
             · 0.75 ^ missed_frames
```

놓친 프레임에서는 배정 점수가 0이 되며, 끝에 곱하는 감쇠로 한 번 놓치면 ×0.75, 두 번이면 ×0.5625가 된다.

| 파라미터 | 기본값 | 뜻 |
| --- | --- | --- |
| `association_max_distance` | 0.35 m | 배정 게이트 기본 반경 |
| `association_max_width_difference` | 0.20 m | 배정할 때 허용하는 폭 차이 |
| `width_cost_weight` | 0.25 | 비용의 폭 항 가중치 |
| `maximum_prediction_time` | 0.35 s | 예측에 쓰는 시간 상한 |
| `maximum_relative_speed` | 3.0 m/s | 측정 속도 상한 |
| `velocity_smoothing_factor` | 0.35 | 속도 EMA의 α |
| `position_smoothing_factor` | 0.45 | 위치·폭·모양 점수 EMA의 β |
| `min_confirmed_hits` | 3 | 공개 ID를 받기까지 연속 히트 수 |
| `max_coast_frames` | 2 | 놓친 채로 발행하는 프레임 수 |
| `tentative_timeout` | 0.5 s | 미확정 트랙을 지우는 시간 |
| `object_timeout` | 1.5 s | 확정 트랙을 지우는 시간 |
| `publish_markers` | true | RViz 마커 발행 |

## 대상 선택과 잠금 — `follow_navigator`

### 대상 선택

대상은 사람이 직접 고른다. 시스템이 스스로 대상을 정하지 않는다. GUI에서는 LiDAR 화면의 원(중심에서 22px 이내 중 가장 가까운 것)이나 오른쪽 목록의 행을 클릭한다. 선택한 물체를 다시 클릭하거나 빈 곳을 클릭하면 선택이 해제되며, 선택한 ID가 `/follow/objects`에서 사라져도 해제된다. CLI에서는 `/follow/objects`를 보고 `target_id`를 직접 지정한다. 어느 쪽이든 goal을 받는 순간 해당 ID가 보여야 하며, navigator는 `handleGoal`에서 한 번, `handleAccepted`에서 한 번 더 확인한다.

### 잠금과 재획득

`TargetTracker`는 대상 하나만 추적한다. 20Hz tick마다 최신 물체 목록과 현재 시각으로 `update`를 호출한다. 목록이 `object_data_timeout`(0.3s)보다 오래됐으면 빈 목록을 넘긴다. 데이터가 끊기면 대상도 보이지 않는 것으로 처리한다.

```text
findById:  id == target_id  그리고  confidence ≥ minimum_tracking_confidence (0.25)

lost = max(0, t − last_seen)
ID 로 못 찾았고 lost ≥ temporary_lost_timeout (0.5 s)   →  reacquire 로 다시 찾는다
찾았다                                                   →  TRACKING. target_id ← 찾은 물체의 ID, last_seen ← t
lost > target_lost_timeout (2.0 s)                       →  LOST
그 밖                                                     →  TEMPORARILY_LOST
```

재획득은 마지막으로 본 대상의 위치를 그 속도로 예측해 두고 그 근처에서 찾는다.

```text
elapsed  = min(temporary_lost_timeout, max(0, t − last_seen))
p̂        = p_last + v_last · elapsed

후보     ⇔  confidence ≥ 0.25
            그리고 |w − w_last| ≤ reacquisition_max_width_difference (0.15 m)
            그리고 |p − p̂| ≤ reacquisition_max_distance (0.45 m)
score    = |p − p̂| + 0.2 · |w − w_last| − 0.05 · confidence      가장 작은 것이 이긴다
```

놓친 대상을 두 계층에서 다룬다.

- **object server 계층.** 확정 트랙을 2프레임까지 예측 위치로 이어 발행한다. 스캔 한두 장이 빠져도 같은 ID가 계속 나갈 수 있다. 다만 그동안 신뢰도가 깎이므로 0.25 아래로 떨어지면 navigator는 찾지 못한 것으로 본다.
- **navigator 계층.** 처음 0.5s 동안은 같은 ID만 허용한다. 프레임 하나 빠졌다고 다른 물체로 갈아타지 않는다(테스트 `DoesNotSwitchIdOnSingleDroppedFrame`). 0.5s가 지나면 예측 위치 근처에서 폭이 비슷한 다른 ID도 허용한다(테스트 `ReacquiresUsingPredictionAndWidth`). 재획득하면 `target_id`가 새 ID로 바뀌고, 피드백과 `TargetState`에도 새 ID가 반영된다.

| 파라미터 | 기본값 | 뜻 |
| --- | --- | --- |
| `temporary_lost_timeout` | 0.5 s | 같은 ID만 기다리는 시간. 재획득 예측 시간의 상한 |
| `target_lost_timeout` | 2.0 s | 넘기면 goal을 중단한다. `temporary_lost_timeout`보다 커야 한다 |
| `reacquisition_max_distance` | 0.45 m | 재획득 반경 |
| `reacquisition_max_width_difference` | 0.15 m | 재획득할 때 허용하는 폭 차이 |
| `minimum_tracking_confidence` | 0.25 | 대상으로 인정하는 최소 신뢰도 (0–1) |
| `object_data_timeout` | 0.3 s | 이보다 오래된 물체 목록은 비어 있는 것으로 본다 |
| `lifecycle_frequency` | 20.0 Hz | tick 주기 |

### goal 상태 기계

```mermaid
stateDiagram-v2
    state "TEMPORARILY_LOST" as TEMP
    [*] --> IDLE: 노드 시작, inactive 명령 발행
    IDLE --> TRACKING: goal 수락, 대상이 보임
    IDLE --> ABORTED: 수락 직후 대상이 사라짐
    TRACKING --> TEMP: ID를 못 찾음
    TEMP --> TRACKING: 같은 ID 복귀, 또는 0.5s 뒤 재획득
    TEMP --> LOST: 2.0s 넘게 못 찾음
    LOST --> ABORTED: 같은 tick에 goal 종료
    TRACKING --> CANCELED: 액션 취소 또는 /follow/stop
    TEMP --> CANCELED: 액션 취소 또는 /follow/stop
    ABORTED --> [*]
    CANCELED --> [*]
```

| 상태 | `TargetCommand.active` | 로봇 | 액션 |
| --- | --- | --- | --- |
| `IDLE` | 거짓 | 정지 | goal 없음 |
| `TRACKING` | 참, 대상 관측값과 goal 설정을 실음 | 추종 | tick마다 피드백 |
| `TEMPORARILY_LOST` | 거짓 | 정지 후 대기 | tick마다 피드백, `lost_duration` 증가 |
| `LOST` → `ABORTED` | 거짓 | 정지 | `abort`, `success = false`, `final_state = 6`, "Target lost timeout exceeded" |
| `CANCELED` | 거짓 | 정지 | 액션 취소면 `canceled`, `final_state = 4` |

- 종료 결과는 goal 하나에 한 번만 확정한다. `TerminalStateGuard::tryComplete()`는 처음 한 번만 참을 반환한다(테스트 `CompletesOnlyOnce`). 결과를 낸 뒤 goal 핸들과 `TargetTracker`를 비우고 다음 goal을 기다린다.
- `SUCCEEDED`는 메시지에 정의만 있고 그림에는 넣지 않았다. 앞서 적은 대로 일반 추종에는 완료 조건이 없다.
- 노드가 생성될 때 inactive 명령과 `IDLE` 상태를 한 번 발행한다. 소멸자도 inactive 명령을 발행한다.

## 추종 제어 — `follow_controller_server`

### 한 tick의 흐름

controller는 20Hz 타이머 `controlTick` 하나로 동작한다. 이번 tick의 `dt`는 직전 tick과의 시간 차다.

```mermaid
flowchart TB
    CB["TargetCommand 수신"]
    TICK["controlTick, 20 Hz"]
    W{"명령이 active이고<br/>받은 지 0.25 s 이내"}
    Z["0 Twist 발행<br/>리미터 초기화"]
    LAW["FollowControlLaw<br/>P 제어·방위 감속·상한"]
    F{"물체 데이터<br/>0.4 s 이내"}
    S{"SafetyMonitor<br/>안전 구역에 다른 물체"}
    BL["linear = 0<br/>angular 유지"]
    SNAP["0이 된 축은<br/>리미터 기억도 0"]
    LIM["VelocityLimiter<br/>가속도 제한"]
    OUT["/cmd_vel Twist"]

    CB -->|"active = false"| Z
    TICK --> W
    W -->|"아니오"| Z
    W -->|"예"| LAW
    LAW --> F
    F -->|"아니오"| BL
    F -->|"예"| S
    S -->|"있음"| BL
    S -->|"없음"| SNAP
    BL --> SNAP
    SNAP --> LIM --> OUT
    Z --> OUT
```

- **watchdog.** `valid ⇔ active 이고 age 가 유한하고 0 ≤ age ≤ target_command_timeout (0.25 s)`. 경과 시간(age)은 명령을 받은 시각부터 잰다. 명령이 아직 없거나 inactive이거나 오래됐으면 0 속도를 발행하고 리미터를 초기화한다. active 명령이 끊겨 발생한 경우 "Target command timed out; publishing zero velocity" 경고를 1초에 한 번 남긴다.
- **inactive 명령은 tick을 기다리지 않는다.** `active = false`인 `TargetCommand`를 받는 콜백에서 즉시 0 속도를 발행한다. README가 말하는 inactive 명령의 즉시 정지가 이것이다.
- 출력 값이 유한하지 않으면 0 `Twist`를 발행한다.

### 제어 법칙

`FollowControlLaw::compute`는 거리와 방위에 각각 P 제어를 적용하고, 방위가 크면 선속도를 줄인 뒤 마지막에 상한으로 자른다.

```text
입력이 유한하지 않거나 distance < 0, desired_distance ≤ 0, tolerance < 0, 속도 상한 ≤ 0  →  (0, 0)

e        = distance − desired_distance
linear   = (|e| ≤ distance_tolerance) ? 0 : linear_kp · e                  linear_kp  = 0.7
angular  = (|bearing| ≤ angular_tolerance) ? 0 : angular_kp · bearing      angular_kp = 1.8, 허용 0.03 rad

reverse  = goal.allow_reverse 그리고 서버 allow_reverse
reverse 가 아니면                                linear = max(0, linear)

e > tol 이고 linear > 0                          →  linear = max(linear, minimum_linear_velocity)    0.04 m/s
reverse 이고 e < −tol 이고 linear < 0            →  linear = min(linear, −minimum_linear_velocity)

distance ≤ stop_distance (0.30 m)               →  linear = 0
|bearing| ≥ stop_rotation_angle (1.0 rad)       →  linear = 0             제자리에서 돈다
slowdown_angle (0.45 rad) < |bearing| < 1.0 rad →  linear ·= 1 − (|bearing| − 0.45) / (1.0 − 0.45)

linear_limit  = min(goal.max_linear_velocity,  max_linear_velocity)       서버 0.18 m/s
angular_limit = min(goal.max_angular_velocity, max_angular_velocity)      서버 0.9 rad/s
linear  ∈ [reverse ? −linear_limit : 0,  linear_limit]
angular ∈ [−angular_limit, angular_limit]
```

- **방위가 클수록 덜 나아간다.** 각도로 보면 1.72° 이내는 회전하지 않고, 25.8°부터 선속도를 줄이기 시작해 57.3°에서 선속도 0으로 제자리 회전만 한다. 감속은 그 사이에서 1에서 0으로 선형 감소한다(테스트 `SlowsAndStopsForLargeBearing`).
- **상한에 닿는 지점.** 서버 기본 상한 기준으로 전진은 목표 거리보다 약 0.26m 이상 멀면 0.18 m/s에 도달한다. 회전은 방위 0.5rad에서 0.9 rad/s에 도달한다.
- **최소 속도.** 허용 오차 밖인데 P 출력이 0.04 m/s보다 작으면 0.04 m/s로 끌어올린다(테스트 `MaintainsMinimumApproachVelocityOutsideTolerance`).
- **상한은 goal과 서버 중 작은 쪽이다.** goal이 서버 상한을 넘을 수 없다(테스트 `UsesGoalVelocityBelowServerLimit`). GUI 입력 칸의 상한은 0.22 m/s이지만 서버가 0.18 m/s로 제한한다.
- **후진은 두 곳이 모두 허용해야 한다.** goal의 `allow_reverse`와 서버 파라미터 `allow_reverse`가 둘 다 참이어야 한다. 서버 기본값은 거짓이다(테스트 `ReverseRequiresGoalAndServerPermission`).

### 가속 제한

```text
Δmax_lin = max_linear_acceleration  · dt          0.35 m/s²
Δmax_ang = max_angular_acceleration · dt          1.5 rad/s²
prev    ← prev + clamp(requested − prev, −Δmax, +Δmax)      축마다
dt ≤ 0 이거나 값이 유한하지 않으면 (0, 0)
```

요청이 0인 축은 `limit`을 호출하기 전에 `stopLinear()`·`stopAngular()`로 기억해 둔 이전 값을 0으로 초기화한다. 그래서 **정지는 즉시, 가속만 제한**된다(테스트 `StopsAngularVelocityImmediately`). 20Hz에서 tick 하나에 오를 수 있는 양은 0.0175 m/s, 0.075 rad/s다. 0에서 0.18 m/s까지 약 0.514s, 0에서 0.9 rad/s까지 0.6s가 걸린다.

### 안전 구역과 정지 조건

`SafetyMonitor::shouldStop`은 대상이 아닌 물체가 로봇 앞 부채꼴 구역 안에 있는지 검사한다.

```text
멈춤  ⇔  어떤 물체가  id ≠ target_id
          그리고 distance < safety_stop_distance (0.22 m)
          그리고 |bearing| ≤ safety_front_angle (0.70 rad, ±40.1°)
```

참이면 선속도만 0으로 하고 회전은 유지한다. "Safety zone occupied; stopping translation" 경고를 1초에 한 번 남긴다. 대상 자신은 이 판단에서 제외한다. 대상과의 거리는 제어 법칙의 `stop_distance`(0.30m)가 별도로 지킨다.

속도를 0으로 만드는 조건을 한데 모으면 다음과 같다.

| 조건 | 결과 | 판단하는 곳 |
| --- | --- | --- |
| 명령 없음·inactive·0.25s 초과 | 두 축 모두 0, 리미터 초기화 | `TargetCommandWatchdog` |
| inactive 명령 수신 | 즉시 0 | 명령 콜백 |
| 대상이 0.30m 이내 | 선속도 0 | `FollowControlLaw` |
| 방위 ≥ 1.0 rad | 선속도 0, 회전만 | `FollowControlLaw` |
| 물체 데이터가 0.4s 초과 | 선속도 0 ("Object safety data is stale") | 노드 |
| 안전 구역에 대상이 아닌 물체 | 선속도 0 | `SafetyMonitor` |
| 출력이 유한하지 않음 | 0 `Twist` | `publishCommand` |

[//]: # "그림: 로봇을 가운데 둔 위에서 본 기하 — 안전 부채꼴(반경 0.22 m, ±0.70 rad), stop_distance 0.30 m 원, 목표 거리 0.7 m ± 0.05 m 띠, 감속 시작 0.45 rad · 제자리 회전 1.0 rad 선, 각도 데드밴드 ±0.03 rad"

### 파라미터

| 파라미터 | 기본값 | 뜻 |
| --- | --- | --- |
| `linear_kp` · `angular_kp` | 0.7 · 1.8 | 거리·방위 P 이득 |
| `max_linear_velocity` · `max_angular_velocity` | 0.18 m/s · 0.9 rad/s | 서버 절대 상한 |
| `stop_distance` | 0.30 m | 대상이 이보다 가까우면 선속도 0 |
| `slowdown_angle` | 0.45 rad (25.8°) | 선속도 감속을 시작하는 방위 |
| `stop_rotation_angle` | 1.0 rad (57.3°) | 선속도 0, 회전만 하는 방위. `slowdown_angle`보다 커야 한다 |
| `angular_tolerance` | 0.03 rad (1.72°) | 회전 데드밴드 |
| `minimum_linear_velocity` | 0.04 m/s | 허용 오차 밖 최소 접근 속도 |
| `allow_reverse` | false | 서버 쪽 후진 허용 |
| `max_linear_acceleration` · `max_angular_acceleration` | 0.35 m/s² · 1.5 rad/s² | 가속 제한 |
| `safety_stop_distance` · `safety_front_angle` | 0.22 m · 0.70 rad (±40.1°) | 안전 구역 반경·반각 |
| `target_command_timeout` | 0.25 s | watchdog |
| `object_data_timeout` | 0.4 s | 안전 판단에 쓸 물체 데이터의 유효 시간 |
| `control_frequency` | 20.0 Hz | tick 주기 |

토픽 이름 파라미터 3개(`target_command_topic`, `objects_topic`, `cmd_vel_topic`)를 더해 총 20개다. 파라미터는 노드마다 한 섹션씩 `follow_navigation.yaml` 한 파일로 launch가 넘긴다. YAML의 값은 코드 기본값과 같다.

## 시나리오

### 1. 추종 시작

```mermaid
sequenceDiagram
    autonumber
    actor OP as 운영자
    participant GUI as follow_visualization
    participant NAV as follow_navigator
    participant TT as TargetTracker
    participant CTL as follow_controller_server
    participant BASE as 로봇 베이스

    OP->>GUI: 물체 원 또는 목록 행 선택
    OP->>GUI: 거리·허용 오차·속도 상한 입력, Start Follow
    alt 액션 서버가 없음
        GUI-->>OP: Action server unavailable
    else 준비됨
        GUI->>NAV: FollowObject goal (target_id, desired_distance …)
        NAV->>NAV: handleGoal 검사 (진행 중 goal, 설정 값, 데이터 0.3s, ID 보임)
        alt 하나라도 걸림
            NAV-->>GUI: REJECT
        else 통과
            NAV-->>GUI: ACCEPT_AND_EXECUTE
            NAV->>TT: start(target, now)
            NAV->>CTL: TargetCommand active, TRACKING
            NAV->>GUI: TargetState TRACKING
        end
    end
    loop navigator tick 20 Hz
        NAV->>TT: update(objects, now)
        TT-->>NAV: TRACKING, 대상 관측값
        NAV->>CTL: TargetCommand (거리·방위·goal 설정)
        NAV-->>GUI: 피드백 (상태, ID, 거리, 마지막 cmd_vel)
    end
    loop controller tick 20 Hz
        CTL->>BASE: /cmd_vel Twist
    end
```

### 2. 대상을 놓쳤을 때

```mermaid
sequenceDiagram
    autonumber
    participant OS as follow_object_server
    participant NAV as follow_navigator
    participant TT as TargetTracker
    participant CTL as follow_controller_server
    participant GUI as follow_visualization

    Note over OS: 확정 트랙은 놓쳐도 2프레임까지 예측 위치로 같은 ID를 발행
    OS->>NAV: /follow/objects (대상 ID 없음)
    NAV->>TT: update(objects, now)
    TT-->>NAV: TEMPORARILY_LOST
    NAV->>CTL: TargetCommand active = false
    CTL->>CTL: 즉시 0 Twist
    alt 0.5s 안에 같은 ID가 돌아옴
        TT-->>NAV: TRACKING (같은 ID)
        NAV->>CTL: TargetCommand active 재개
    else 0.5s 뒤, 예측 위치 0.45m 안에 폭이 비슷한 물체
        TT->>TT: reacquire, 점수가 가장 낮은 물체
        TT-->>NAV: TRACKING (새 ID)
        NAV->>CTL: TargetCommand active 재개, target_id 갱신
    else 2.0s 넘게 못 찾음
        TT-->>NAV: LOST
        NAV->>CTL: TargetCommand inactive (LOST, 이어서 ABORTED)
        NAV-->>GUI: 결과 success false, final_state 6, Target lost timeout exceeded
        NAV->>TT: reset
    end
```

### 3. 안전 정지와 명령 끊김

```mermaid
sequenceDiagram
    autonumber
    participant OS as follow_object_server
    participant NAV as follow_navigator
    participant CTL as follow_controller_server
    participant SM as SafetyMonitor
    participant LIM as VelocityLimiter
    participant BASE as 로봇 베이스

    OS->>CTL: /follow/objects (id, distance, bearing만 보관)
    NAV->>CTL: TargetCommand active
    loop controlTick 20 Hz
        CTL->>CTL: watchdog 통과, FollowControlLaw 계산
        alt 물체 데이터가 0.4s 초과
            CTL->>CTL: linear = 0 (Object safety data is stale)
        else 데이터가 유효함
            CTL->>SM: shouldStop(objects, target_id)
            SM-->>CTL: 대상 아닌 물체가 0.22 m, ±0.70 rad 안이면 true
            opt true
                CTL->>CTL: linear = 0, angular 유지 (Safety zone occupied)
            end
        end
        CTL->>LIM: 0인 축은 즉시 정지, limit(requested, dt)
        LIM-->>CTL: 가속 제한된 명령
        CTL->>BASE: /cmd_vel
    end
    Note over NAV,CTL: navigator가 멈춰 명령이 더 오지 않으면
    CTL->>CTL: 0.25s 뒤 watchdog 실패
    CTL->>BASE: 0 Twist, 경고는 1초에 한 번
```

### 4. 취소와 정지

GUI의 Stop Follow는 goal이 있으면 액션 취소를, 서비스가 준비돼 있으면 `/follow/stop`을 함께 보낸다. 그림은 취소 요청이 먼저 처리된 경우다.

```mermaid
sequenceDiagram
    autonumber
    actor OP as 운영자
    participant GUI as follow_visualization
    participant NAV as follow_navigator
    participant CTL as follow_controller_server

    OP->>GUI: Stop Follow
    GUI->>NAV: 액션 cancel
    GUI->>NAV: /follow/stop Trigger
    NAV->>NAV: handleCancel, cancel_requested = true
    NAV->>CTL: TargetCommand inactive, CANCELED
    CTL->>CTL: 즉시 0 Twist
    NAV-->>GUI: cancel ACCEPT, TargetState CANCELED
    NAV->>CTL: stop 서비스도 inactive 명령 발행
    NAV-->>GUI: Trigger 응답 Action cancellation is pending
    NAV->>NAV: 다음 tick, finishGoal(CANCELED)
    NAV-->>GUI: canceled, final_state 4, Follow goal canceled
    Note over NAV: TerminalStateGuard로 종료 결과는 goal 하나에 한 번
```

- `/follow/stop`은 가장 먼저 inactive 명령을 발행한다. 그래서 어느 쪽이 먼저 닿든 controller는 바로 0 속도를 낸다.
- `/follow/stop`만 따로 호출하면(예: CLI) 걸린 취소가 없으므로 즉시 goal을 종료한다. 결과는 `abort`로 나가고 `final_state`는 `CANCELED`(4), 메시지는 "Stopped by /follow/stop"이다.
- goal이 없을 때 `/follow/stop`은 inactive 명령과 `TargetState` `IDLE`을 발행하고 "Inactive target command published; no active goal"로 응답한다.

## DFD

파일을 읽는 것은 launch가 넘기는 파라미터 YAML뿐이며, 쓰는 파일은 없다. 저장소는 모두 프로세스 메모리 안에 있다.

```mermaid
flowchart LR
    LIDAR["LiDAR 드라이버"]
    OP["운영자"]
    BASE["로봇 베이스"]
    RVIZ["RViz"]
    P1(["P1 인식·추적<br/>follow_object_server"])
    P2(["P2 대상 잠금·goal 관리<br/>follow_navigator"])
    P3(["P3 제어·안전<br/>follow_controller_server"])
    P4(["P4 표시·명령<br/>follow_visualization"])
    D1[("D1 트랙 표<br/>track_key → Track, ID 카운터")]
    D2[("D2 navigator 캐시<br/>최근 물체·goal 설정·마지막 대상")]
    D3[("D3 controller 캐시<br/>최근 명령·물체·이전 속도")]
    D4[("D4 GUI 스냅샷")]

    LIDAR -->|"/scan"| P1
    LIDAR -->|"/scan"| P4
    P1 <--> D1
    P1 -->|"/follow/objects"| P2
    P1 -->|"/follow/objects"| P3
    P1 -->|"/follow/objects"| P4
    P1 -.->|"/follow/object_markers"| RVIZ
    OP -->|"선택·goal 설정·Start·Stop"| P4
    OP -->|"CLI goal·stop"| P2
    P4 -->|"goal·cancel·/follow/stop"| P2
    P2 -->|"피드백·결과"| P4
    P2 <--> D2
    P2 -->|"/follow/target_command"| P3
    P2 -->|"/follow/target_state"| P4
    P3 <--> D3
    P3 -->|"/cmd_vel"| BASE
    P3 -->|"/cmd_vel"| P2
    P3 -->|"/cmd_vel"| P4
    P4 <--> D4
    P4 -->|"LiDAR 화면·상태·지표"| OP
```

시간은 두 가지를 쓴다. 추적기는 스캔 header의 `stamp`로 속도와 예측을 계산한다. navigator와 controller는 메시지를 받은 시각(노드 시계 `now()`)으로 데이터가 오래됐는지 판단한다. `use_sim_time`은 launch 인자로 네 노드에 함께 넘긴다.

## 클래스

### 인식과 대상 관리

```mermaid
classDiagram
    class FollowObjectServerNode {
        <<Node>>
        -bool publish_markers_
        -scanCallback(scan)
        -publishMarkers(header, objects)
    }
    class LaserScanProcessor {
        +process(scan) vector~ScanPoint~
        +polarToCartesian(range, angle, index) ScanPoint
    }
    class ObjectClusterer {
        +makeClusters(points, scan_size)
        +extract(points, scan_size) vector~ObjectDetection~
        -connected(lhs, rhs, index_gap) bool
        -validCluster(cluster) bool
        -describe(cluster) ObjectDetection
    }
    class ObjectTracker {
        -unordered_map tracks_
        -uint32 next_id_
        -uint64 next_track_key_
        +update(detections, stamp) vector~TrackedObject~
        +trackCount() size_t
        -calculateConfidence(track, distance) double
        -allocateId() uint32
        -allocateTrackKey() uint64
    }
    class Track {
        uint32 id
        ObjectDetection detection
        double velocity_x
        double velocity_y
        size_t consecutive_hits
        size_t missed_frames
        bool confirmed
    }
    class FollowNavigatorNode {
        <<Node>>
        -GoalSettings active_settings_
        -bool cancel_requested_
        -handleGoal(uuid, goal) GoalResponse
        -handleCancel(goal_handle) CancelResponse
        -handleAccepted(goal_handle)
        -lifecycleTick()
        -stopCallback(request, response)
        -finishGoal(final_state, message)
    }
    class TargetTracker {
        -uint32 target_id_
        -optional~ObjectObservation~ last_target_
        -double last_seen_time_
        +start(target, t)
        +update(objects, t) TargetUpdate
        +reset()
        +targetId() uint32
        -findById(objects)
        -reacquire(objects, t)
    }
    class TerminalStateGuard {
        +tryComplete() bool
        +completed() bool
        +reset()
    }
    FollowObjectServerNode *-- LaserScanProcessor
    FollowObjectServerNode *-- ObjectClusterer
    FollowObjectServerNode *-- ObjectTracker
    ObjectTracker *-- Track
    FollowNavigatorNode *-- TargetTracker
    FollowNavigatorNode *-- TerminalStateGuard
```

값 타입은 따로 둔다. object server는 `ScanPoint` → `ObjectDetection` → `TrackedObject` 순서로 값을 넘긴다. navigator의 `ObjectObservation`은 위치·속도·폭·신뢰도까지 담는다. controller에는 이름은 같지만 `id`·`distance`·`bearing`만 담는 더 작은 `ObjectObservation`이 있다. 각 노드가 메시지에서 필요한 항목만 꺼내 쓴다.

### 제어와 GUI

```mermaid
classDiagram
    class FollowControllerServerNode {
        <<Node>>
        -TargetCommand latest_target_
        -vector~ObjectObservation~ latest_objects_
        -bool have_target_command_
        -targetCommandCallback(message)
        -objectsCallback(message)
        -controlTick()
        -publishCommand(command)
        -publishZero()
    }
    class FollowControlLaw {
        +compute(input) ControlCommand
    }
    class VelocityLimiter {
        -ControlCommand previous_
        +limit(requested, dt) ControlCommand
        +stopLinear()
        +stopAngular()
        +reset()
    }
    class SafetyMonitor {
        +shouldStop(objects, target_id) bool
    }
    class TargetCommandWatchdog {
        +valid(active, age_seconds) bool
    }
    class FollowVisualizationNode {
        <<Node>>
        +snapshot() VisualizationSnapshot
        +startFollow(settings)
        +stopFollow()
    }
    class MainWindow {
        <<QMainWindow>>
        -refresh()
        -selectObject(id)
        -startFollow()
        -stopFollow()
    }
    class LidarViewWidget {
        <<QWidget>>
        +setSnapshot(snapshot)
        +setSelectedObject(id)
        +setMaximumRange(range)
        +objectSelected(id)
    }
    FollowControllerServerNode *-- FollowControlLaw
    FollowControllerServerNode *-- VelocityLimiter
    FollowControllerServerNode *-- SafetyMonitor
    FollowControllerServerNode *-- TargetCommandWatchdog
    MainWindow --> FollowVisualizationNode : shared_ptr
    MainWindow *-- LidarViewWidget
```

`LidarViewWidget::objectSelected`는 Qt 시그널이다. `MainWindow`는 노드에 `shared_ptr`로 접근하고, 66ms마다 `snapshot()`으로 복사본을 가져온다. 노드에서 GUI로 밀어 넣는 호출은 없다.

## 아직 없는 것

README의 "현재 제한사항"과 다음 개선 후보에 적힌 항목들이다.

- **의미 분류.** 클러스터를 기하로만 판단하므로 사람, 의자, 벽 조각을 구분하지 못한다. 다리 쌍·사람 분류기가 다음 후보다.
- **최적 배정.** 비용순 탐욕 배정이라 물체가 엇갈리거나 몰리면 ID가 바뀔 수 있다. Hungarian 배정이 다음 후보다.
- **필터.** 중심 차분·EMA와 등속 예측뿐이고 Kalman 필터는 없다.
- **원시 스캔 안전 감시.** 안전 구역은 검출된 클러스터만 본다. 인증된 안전 기능이 아니다. 원시 스캔 기반 충돌 감시가 다음 후보다.
- **전역 정보.** 오도메트리·TF·지도를 쓰지 않는 완전한 지역 반응형 제어기다.
- **경계 병합 조건.** 원형 스캔의 경계 클러스터는 인덱스 0과 마지막 유효 인덱스가 실제 스캔 양 끝에 있을 때만 병합한다.
- **동적 파라미터.** 파라미터는 시작할 때 한 번 읽는다. 동적 파라미터 콜백이 다음 후보다.
- **통합 테스트.** 단위 테스트는 core 라이브러리만 다룬다. rosbag 기반 통합 테스트가 다음 후보다.

## 돌아보며

[//]: # "채울 것: 노드를 셋으로 나눈 이유(인식 · 대상 관리 · 제어), 상수(가중치 0.55/0.45, 0.35/0.30/0.25/0.10 등)를 어떻게 정했는지, 다시 한다면 바꿀 것"

---
title: "ros-amr-navigation · 시스템 설계"
summary: "Nav2 없이 직접 만든 ROS 2 내비게이션 스택의 구조를 정리한 페이지. 패키지 17개, 노드 그래프와 토픽 · 서비스 · 액션 계약, 런치와 라이프사이클 기동, TF 소유, 커스텀 인터페이스, DFD, 시나리오, 상태, 파라미터와 안전 한계를 다룬다."
period: 2026-03 ~ 2026-07
role: 혼자 설계 · 구현 (ROS 2 노드 · 인터페이스 · 런치)
kind: personal
stack: [ROS 2 Humble, C++17, rclcpp_lifecycle, rclcpp_action, BehaviorTree.CPP v3, tf2, ament_cmake, launch_ros, slam_toolbox, GoogleTest]
order: 301
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-amr-navigation
parent: ros-amr-navigation
tab: 시스템 설계
---

## 한눈에

기준은 브랜치 `humble/develop/0.19.5` 의 마지막 커밋(2026-07-15)이다.

| 항목 | 값 |
| --- | --- |
| 패키지 | 17개, 모두 `ament_cmake` · C++17 |
| 실행 파일 | 13개 |
| 노드 | `navigation.launch.py` 기본값으로 11개, 별도 런치까지 15개 |
| 커스텀 인터페이스 | `amr_msgs` 16개 — 액션 3 · 메시지 7 · 서비스 6 |
| 런치 파일 | 8개 (진입점은 `navigation.launch.py` 하나) |
| 파라미터 | `declare_parameter` 507곳, 코어 값은 `amr.yaml`(557줄) 한 파일 |
| TF | 발행 0, 조회만 한다 |
| 영속 저장소 | 없다. 상태는 노드 메모리에 있다 |

이 스택은 Nav2 패키지에 의존하지 않는다. 코스트맵, 전역 계획, 지역 계획, 행동 트리 지휘, 복구, 모션 제어를 직접 만들었다. 액션 이름과 모양만 Nav2 에 맞췄다(`/navigate_to_pose`, `/navigate_to_poses`).

경계는 셋으로 갈랐다. 센서와 베이스는 로봇 bringup 이 맡는다. SLAM 과 위치 추정은 외부 `slam_toolbox` 가 맡는다. 이 스택은 `/map`, `/scan`, TF 를 받아 `/cmd_vel` 을 낸다.

알고리즘 내부(A*, 경로 다듬기, 추종, 복구 순서, 미지 목표 후보 고르기)는 알고리즘 탭에, Qt 운영 화면 · MQTT 브리지 · AI 명령 서버는 각자의 탭에 정리했다. 여기서는 그것들이 어디에 붙는지만 다룬다.

## 패키지

| 패키지 | 층 | 하는 일 |
| --- | --- | --- |
| `amr_msgs` | 공용 | 스택 전체가 쓰는 액션 · 메시지 · 서비스 정의 |
| `amr_geometry` | 공용 | 헤더만 있는 footprint 다각형 · 격자 충돌 함수 |
| `amr_costmap_server` | 코어 | `/map` · `/scan` · TF 로 전역 · 지역 코스트맵을 만들고 `/clear_costmap` 을 받는다 |
| `amr_global_planner` | 코어 | 전역 코스트맵 위 격자 A*. `/plan_segment` · `/plan_route` 서비스 |
| `amr_controller_server` | 코어 | 한 프로세스에 `local_planner` 와 `motion_controller` 두 라이프사이클 노드 |
| `amr_bt_navigator` | 코어 | `/navigate_to_pose` · `/navigate_to_poses` 액션 서버. 행동 트리로 계획 · 명령 · 복구를 지휘 |
| `amr_recovery_server` | 코어 | `/plan_recovery` 요청에 wait · backup · spin 명령을 만들어 돌려준다 |
| `amr_lifecycle_manager` | 코어 | 라이프사이클 노드 목록을 차례로 configure · activate |
| `amr_runtime_observation` | 관측 | 명령 · 상태 · 액션 토픽을 모아 JSON 요약과 이벤트를 낸다 |
| `amr_frontier_navigator` | 선택 (기본 켜짐) | 지도에 아직 없는 목표를 아는 중간 목표로 바꿔 `/navigate_to_pose` 에 맡긴다 |
| `amr_spatial_segmenter` | 선택 (기본 켜짐) | `/map` 을 복도 · 영역 · 문 후보로 나눠 오버레이로 낸다 |
| `amr_bringup` | 기동 | 런치 파일, `amr.yaml`, `slam_toolbox.yaml`, RViz 설정 |
| `amr_navigation` | 메타 | 실행 의존성 목록만 가진 메타패키지 |
| `amr_mqtt_server` | 연동 (기본 꺼짐) | MQTT 와 ROS 사이의 브리지 |
| `amr_mcp_server` | 연동 (기본 꺼짐) | 자연어 명령을 ROS 동작으로 바꾸는 AI 명령 서버 |
| `amr_rviz` | 운영 | RViz 의 목표를 액션으로 바꾸는 `rviz_bridge` 와 RViz 설정 |
| `amr_visualization` | 운영 | Qt6 데스크톱 운영 화면 |

런타임 패키지끼리는 C++ 로 링크하지 않는다. 서로 ROS 인터페이스로만 이야기한다. 코드로 공유하는 것은 `amr_msgs` 와 `amr_geometry` 둘뿐이다. `amr_global_planner` 와 `amr_controller_server` 가 `amr_geometry` 를 쓴다.

## 노드와 프로세스

| 실행 파일 | 노드 | 종류 | 실행기 | 주기 |
| --- | --- | --- | --- | --- |
| `amr_costmap_server` | `/costmap_server` | 라이프사이클 | 단일 스레드 | 이벤트 구동. 지역 코스트맵은 100 ms 이상 간격으로 발행 |
| `amr_global_planner` | `/global_planner` | 라이프사이클 | 단일 스레드 | 서비스 요청 때 |
| `amr_controller_server` | `/local_planner`, `/motion_controller` | 라이프사이클 2개 | 두 노드를 한 단일 스레드 실행기로 | 100 ms · 10 Hz |
| `amr_recovery_server` | `/recovery_server` | 라이프사이클 | 단일 스레드 | 서비스 요청 때 |
| `amr_bt_navigator` | `/bt_navigator` | 라이프사이클 | 단일 스레드 + 목표마다 스레드 하나 | 감시 100 ms |
| `ft_navigator` | `/ft_navigator` | 라이프사이클 | 멀티 스레드 + 실행 스레드 하나 | 중첩 목표 확인 100 ms |
| `amr_spatial_segmenter` | `/spatial_segmenter` | 라이프사이클 | 단일 스레드 | 5.0 s |
| `amr_runtime_observation` | `/runtime_observation` | 일반 노드 | 단일 스레드 | 200 ms |
| `amr_lifecycle_manager` | `/navigation_manager`, `/spatial_segmenter_manager` | 일반 노드 | spin + 기동 스레드 | 상태 확인 200 ms |
| `amr_mqtt_server` | `/mqtt_server` | 일반 노드 | spin | 선택 |
| `amr_mcp_server` | `/amr_mcp_server` | 일반 노드 | 멀티 스레드 | 선택 |
| `amr_rviz_bridge` | `/rviz_bridge` | 일반 노드 | spin | 운영자가 띄움 |
| `amr_visualization` | `/amr_visualization` | Qt 앱 안의 노드 | 별도 스레드의 멀티 스레드 실행기 | 운영자가 띄움 |

- 코어 노드는 모두 루트 네임스페이스에 있다. 토픽 주소는 `/map`, `/global_costmap`, `/motion_command`, `/cmd_vel` 처럼 표준 이름 그대로다.
- `bt_navigator` 는 받아들인 목표마다 스레드를 하나 띄워 트리를 돌린다. 트리가 실행기 밖에서 돌아서, 실행기는 그동안에도 상태 토픽과 서비스 응답을 받는다.
- 코어에서는 `ft_navigator` 만 멀티 스레드 실행기를 쓴다. 코드 주석에 이유가 있다. 라이프사이클 콜백이 실행 스레드를 join 하는 동안에도 액션 취소 · 결과 응답은 실행기가 돌아야 처리된다.

## 노드 그래프

노드 수를 줄이려고 토픽은 화살표 이름으로 그렸다. 데이터 흐름(토픽)과 호출(서비스 · 액션)을 두 그림으로 나눴다.

### 토픽

```mermaid
flowchart LR
    SLAM["slam_toolbox<br/>외부"]
    ROBOT["로봇 bringup<br/>센서 · 베이스, 외부"]
    subgraph NAV["navigation.launch.py"]
        COST["/costmap_server"]
        GP["/global_planner"]
        subgraph CTL["amr_controller_server 프로세스"]
            LP["/local_planner"]
            MC["/motion_controller"]
        end
        BT["/bt_navigator"]
        FT["/ft_navigator"]
        SEG["/spatial_segmenter"]
        OBS["/runtime_observation"]
    end

    SLAM -->|"/map"| COST
    SLAM -->|"/map"| FT
    SLAM -->|"/map"| SEG
    ROBOT -->|"/scan"| COST
    ROBOT -->|"/scan"| MC
    COST -->|"/global_costmap"| GP
    COST -->|"/local_costmap"| LP
    GP -->|"/global_plan"| LP
    BT -->|"/motion_command"| LP
    BT -->|"/motion_command"| MC
    LP -->|"/local_plan"| MC
    LP -->|"/local_plan"| FT
    LP -->|"/local_plan_status"| BT
    MC -->|"/motion_status"| BT
    MC -->|"/cmd_vel"| ROBOT
    BT -.->|"/motion_command · 액션 상태"| OBS
    LP -.->|"/local_plan_status"| OBS
    MC -.->|"/motion_status"| OBS
```

명령은 한 방향으로 내려가고 상태는 한 방향으로 올라온다. `bt_navigator` 가 `/motion_command` 를 내면, `local_planner` 와 `motion_controller` 가 같은 명령을 받는다. 둘의 판단은 `/local_plan_status` 와 `/motion_status` 로 `bt_navigator` 에 돌아온다. `runtime_observation` 은 이 흐름을 옆에서 듣기만 한다.

### 서비스와 액션

```mermaid
flowchart LR
    CLI["운영 클라이언트<br/>GUI · RViz 브리지 · MQTT · AI 명령 서버"]
    subgraph NAV["navigation.launch.py"]
        FT["/ft_navigator"]
        BT["/bt_navigator"]
        GP["/global_planner"]
        LP["/local_planner"]
        REC["/recovery_server"]
        COST["/costmap_server"]
    end

    CLI ==>|"액션 /navigate_to_pose · /navigate_to_poses"| BT
    CLI ==>|"액션 /navigate_to_unknown_pose"| FT
    CLI -->|"/plan_segment · /plan_route"| GP
    FT ==>|"액션 /navigate_to_pose"| BT
    FT -->|"/plan_segment"| GP
    BT -->|"/plan_segment"| GP
    BT -->|"/plan_local_escape"| LP
    BT -->|"/plan_recovery"| REC
    BT -->|"/clear_costmap"| COST
```

굵은 화살표가 액션, 가는 화살표가 서비스다. 로봇을 움직이는 진입점은 `bt_navigator` 하나다. `ft_navigator` 도 직접 명령을 내지 않고 `/navigate_to_pose` 의 클라이언트가 된다.

## 인터페이스 계약

코어 노드는 QoS 를 세 가지만 쓴다.

| 표기 | 설정 | 쓰는 곳 |
| --- | --- | --- |
| latched | `KeepLast(1)` · `transient_local` · `reliable` | 맵, 코스트맵, 미지 목표 표시, 공간 분할 결과 |
| sensor | `SensorDataQoS` | `/scan` |
| 기본 | `SystemDefaultsQoS` | 명령 · 상태 · 경로 |

### 토픽

| 토픽 | 타입 | 발행 | 구독 (코어) | QoS |
| --- | --- | --- | --- | --- |
| `/map` | `nav_msgs/OccupancyGrid` | `slam_toolbox` (외부) | `costmap_server`, `ft_navigator`, `spatial_segmenter` | latched |
| `/scan` | `sensor_msgs/LaserScan` | 로봇 bringup (외부) | `costmap_server`, `motion_controller` | sensor |
| `/global_costmap` | `nav_msgs/OccupancyGrid` | `costmap_server` | `global_planner` | latched |
| `/local_costmap` | `nav_msgs/OccupancyGrid` | `costmap_server` | `local_planner` | latched |
| `/global_plan` | `nav_msgs/Path` | `global_planner` | `local_planner` | 기본 |
| `/motion_command` | `amr_msgs/MotionCommand` | `bt_navigator` | `local_planner`, `motion_controller`, `runtime_observation` | 기본 |
| `/local_plan` | `nav_msgs/Path` | `local_planner` | `motion_controller`, `ft_navigator` | 기본 |
| `/local_plan_status` | `amr_msgs/LocalPlanStatus` | `local_planner` | `bt_navigator`, `runtime_observation` | 기본 |
| `/motion_status` | `amr_msgs/MotionStatus` | `motion_controller` | `bt_navigator`, `runtime_observation` | 기본 |
| `/cmd_vel` | `geometry_msgs/Twist` | `motion_controller` | 로봇 베이스 | 기본 |
| `/observation/runtime/summary`, `/observation/runtime/events` | `std_msgs/String` (JSON) | `runtime_observation` | 운영 화면 · MQTT · AI 명령 서버 | 기본 |
| `/frontier/unknown_goal`, `/frontier/known_goal` | `geometry_msgs/PoseStamped` | `ft_navigator` | 운영 화면 | latched |
| `/frontier/global_plan`, `/frontier/local_plan` | `nav_msgs/Path` | `ft_navigator` | 운영 화면 | 기본 |
| `/frontier/status` | `amr_msgs/FrontierNavigationStatus` | `ft_navigator` | 운영 화면 | latched |
| `/spatial_segments` | `amr_msgs/SpatialSegmentArray` | `spatial_segmenter` | – | latched |
| `/spatial_segment_map` | `nav_msgs/OccupancyGrid` | `spatial_segmenter` | – | latched |
| `/spatial_segment_markers` 외 7개 | `visualization_msgs/MarkerArray` | `spatial_segmenter` | 운영 화면 | latched |

- `/cmd_vel` 은 `motion_controller` 말고도 운영 화면의 조이스틱, MQTT 브리지, AI 명령 서버(기본 꺼짐)가 낼 수 있다.
- 맵 · 코스트맵 · 경로 · 상태 토픽은 운영 화면과 MQTT 브리지도 표시용으로 구독한다.
- 토픽 · 서비스 · 액션 이름은 모두 파라미터(`topics.*`, `services.*`, `actions.*`)다. 기본값이 위 표다.

### 서비스

| 서비스 | 타입 | 서버 | 클라이언트 |
| --- | --- | --- | --- |
| `/plan_segment` | `amr_msgs/srv/PlanSegment` | `global_planner` | `bt_navigator`, `ft_navigator`, MQTT 브리지 |
| `/plan_route` | `amr_msgs/srv/PlanRoute` | `global_planner` | MQTT 브리지 |
| `/plan_local_escape` | `amr_msgs/srv/PlanLocalEscape` | `local_planner` | `bt_navigator` |
| `/plan_recovery` | `amr_msgs/srv/PlanRecovery` | `recovery_server` | `bt_navigator` |
| `/clear_costmap` | `amr_msgs/srv/ClearCostmap` | `costmap_server` | `bt_navigator` |
| `/mcp/chat` | `amr_msgs/srv/AiChat` | AI 명령 서버 | 운영 화면 |
| `<node>/get_state` · `<node>/change_state` | `lifecycle_msgs/srv/GetState` · `ChangeState` | 라이프사이클 노드마다 | `navigation_manager`, `spatial_segmenter_manager` |

### 액션

| 액션 | 타입 | 서버 | 클라이언트 |
| --- | --- | --- | --- |
| `/navigate_to_pose` | `amr_msgs/action/NavigateToPose` | `bt_navigator` | `ft_navigator`, `rviz_bridge`, 운영 화면, AI 명령 서버 |
| `/navigate_to_poses` | `amr_msgs/action/NavigateToPoses` | `bt_navigator` | `rviz_bridge`, 운영 화면, MQTT 브리지, AI 명령 서버 |
| `/navigate_to_unknown_pose` | `amr_msgs/action/NavigateToUnknownPose` | `ft_navigator` | 운영 화면 |

운영 화면은 목표가 하나면 `/navigate_to_unknown_pose` 서버가 떠 있을 때 그쪽으로, 아니면 `/navigate_to_pose` 로 보낸다. 경유점이 둘 이상이면 `/navigate_to_poses` 다. `rviz_bridge` 는 RViz 의 `/rviz/goal`(PoseStamped)을 `NavigateToPose` 로, `/rviz/goals`(PoseArray)를 `NavigateToPoses` 로 바꾼다.

## 런치 구성

진입점은 `amr_bringup/launch/navigation.launch.py` 하나다. `localization.launch.py` 는 안내 로그만 남기는 껍데기로 남겨 뒀다.

```mermaid
flowchart TB
    L["navigation.launch.py<br/>params_file 기본 amr.yaml"]
    subgraph ALWAYS["항상"]
        N1["LifecycleNode<br/>costmap_server"]
        N2["LifecycleNode<br/>global_planner"]
        I1["include<br/>controller.launch.py"]
        N3["Node amr_controller_server<br/>local_planner + motion_controller"]
        N4["LifecycleNode<br/>recovery_server"]
        N5["LifecycleNode<br/>bt_navigator"]
        N6["Node<br/>runtime_observation"]
    end
    subgraph FRONT["use_frontier_navigation = true, 기본"]
        F1["LifecycleNode<br/>ft_navigator"]
        M2["Node navigation_manager<br/>관리 대상 7개"]
    end
    M1["Node navigation_manager<br/>관리 대상 6개"]
    subgraph SEGM["use_spatial_segmenter = true, 기본"]
        S1["LifecycleNode spatial_segmenter<br/>amr.yaml + spatial_segmenter.yaml"]
        S2["Node<br/>spatial_segmenter_manager"]
    end
    subgraph OPTN["선택, 기본 false"]
        Q1["include amr_mqtt_server.launch.py<br/>mqtt = true"]
        Q2["include amr_mcp_server.launch.py<br/>mcp = true"]
    end

    L --> ALWAYS
    L --> FRONT
    L -->|"use_frontier_navigation = false"| M1
    L --> SEGM
    L --> OPTN
    I1 --> N3
    S2 -.->|"configure · activate"| S1
```

| 인자 | 기본값 | 효과 |
| --- | --- | --- |
| `params_file` | `amr_bringup/params/amr.yaml` | 모든 코어 노드가 같은 파일을 읽는다 |
| `use_frontier_navigation` | `true` | `ft_navigator` 를 띄우고, 관리자 목록 끝에 `/ft_navigator` 를 붙인다 |
| `use_spatial_segmenter` | `true` | `spatial_segmenter` 와 그 전용 관리자를 띄운다 |
| `mqtt` | `false` | MQTT 브리지 런치를 포함한다 |
| `mcp` | `false` | AI 명령 서버 런치를 포함한다 |

- `navigation_manager` 는 Node 액션이 두 개다. 하나는 `UnlessCondition`, 하나는 `IfCondition` 으로 묶어 늘 하나만 뜬다. 관리 목록에 `/ft_navigator` 가 있느냐만 다르다.
- 공간 분할은 전용 관리자 `spatial_segmenter_manager` 를 따로 둔다. 선택 노드의 기동이 코어 기동 순서에 끼지 않는다.
- 운영자 쪽 런치는 따로다. `rviz.launch.py`(`rviz_bridge` + RViz2), `amr_visualization.launch.py`(Qt 화면, `with_mcp_server` 로 AI 명령 서버를 같이 띄울 수 있다), 그리고 공간 분할만 따로 띄우는 `spatial_segmenter.launch.py` 가 있다.
- 권장 기동 순서는 README 에 있다. 터미널 1 에 로봇 bringup, 터미널 2 에 `slam_toolbox` 의 `online_async_launch.py`(패키지에 든 `slam_toolbox.yaml` 사용), 터미널 3 에 `navigation.launch.py`.

### 라이프사이클 기동

```mermaid
sequenceDiagram
    autonumber
    participant RB as 로봇 bringup
    participant ST as slam_toolbox
    participant L as navigation.launch.py
    participant MGR as navigation_manager
    participant N as 관리 대상 노드
    participant OBS as runtime_observation

    RB->>RB: /scan, odom → base_footprint TF, /tf_static 발행
    ST->>ST: /map (transient local), map → odom TF 발행
    L->>N: 라이프사이클 노드 시작, unconfigured
    L->>OBS: 일반 노드라 바로 동작
    L->>MGR: 시작, autostart true 면 기동 스레드
    loop costmap_server, global_planner, local_planner, motion_controller, recovery_server, bt_navigator, ft_navigator 순서
        MGR->>N: get_state · change_state 서비스 대기 (최대 5000 ms)
        MGR->>N: change_state CONFIGURE
        loop 200 ms 마다
            MGR->>N: get_state
        end
        N-->>MGR: inactive
        MGR->>N: change_state ACTIVATE
        loop 200 ms 마다
            MGR->>N: get_state
        end
        N-->>MGR: active, 타이머 · 퍼블리셔 시작
    end
    Note over MGR,N: 한 단계라도 실패하면 기동을 거기서 멈춘다. 남은 노드는 unconfigured 로 남는다.
```

`spatial_segmenter_manager` 는 따로 `/spatial_segmenter` 하나를 같은 방식으로 올린다.

**왜 이렇게 했나**

- **목표를 받는 노드가 마지막이다.** 코스트맵 → 전역 플래너 → 지역 플래너 → 모션 제어 → 복구 → 내비게이터 → 미지 목표 순이다. 목표를 받는 `bt_navigator` 와 `ft_navigator` 가 가장 늦게 ACTIVE 가 된다. `bt_navigator` 는 ACTIVE 가 아니면 목표를 거절한다.
- **맵과 TF 가 늦게 와도 된다.** online SLAM 에서는 내비게이션 노드가 먼저 ACTIVE 가 되고 맵이 나중에 올 수 있다. README 는 이것을 의도한 동작으로 적었다. `/map` 이 없으면 코스트맵 발행이 기다린다. 맵의 크기 · 원점 · 해상도가 바뀌면 최신 메시지로 다시 만든다. TF 조회가 잠깐 실패하면 노드는 기다리거나 그 요청만 실패시키고 죽지 않는다. 코스트맵 전에 온 계획 요청에는 실패로 답하고 노드는 살아 있다.
- **비활성화하면 멈춘다.** `motion_controller` 는 deactivate 때 0 속도를 한 번 낸 뒤 퍼블리셔를 내린다.

## TF

이 스택은 TF 를 하나도 발행하지 않는다. `map → odom` 은 `slam_toolbox` 것이고, `odom → base_footprint` 와 그 아래는 로봇 bringup 것이다.

```mermaid
flowchart TB
    MAP["map"]
    ODOM["odom"]
    BF["base_footprint"]
    BL["base_link"]
    WL["wheel_left_link"]
    WR["wheel_right_link"]
    CB["caster_back_link"]
    IMU["imu_link"]
    SC["base_scan"]
    NAVS["AMR 내비게이션 스택<br/>조회만, 발행 없음"]

    MAP -->|"slam_toolbox"| ODOM
    ODOM -->|"로봇 bringup"| BF
    BF -->|"로봇 bringup URDF"| BL
    BL --> WL
    BL --> WR
    BL --> CB
    BL --> IMU
    BL --> SC
    MAP -.->|"lookupTransform map → base_footprint"| NAVS
    BF -.-> NAVS
```

트리 모양은 TurtleBot3 에서 `view_frames` 로 기록한 것이다. `base_link` 아래 프레임은 로봇 쪽 URDF 가 낸다.

| 조회하는 노드 | 프레임 | 시간 제한 |
| --- | --- | --- |
| `costmap_server` | `map` ← `base_footprint` | 0.05 s |
| `local_planner`, `motion_controller` | `map` ← `base_footprint` | 0.05 s |
| `bt_navigator` | `map` ← `base_footprint` | 0.05 s |
| `ft_navigator` | `map` ← `base_footprint`, 없으면 `base_link` | 0.05 s |

- **`map → odom` 을 내지 않는다.** README 의 규칙이다. 예전 위치 추정 노드를 같이 띄우면 `slam_toolbox` 가 가진 변환을 두 번 내게 된다. 그래서 0.19.0 에서 저장소 안의 맵 서버와 위치 추정 패키지를 내비게이션 경로에서 걷어냈다.
- **포즈는 토픽이 아니라 TF 다.** 코어 노드는 현재 포즈를 모두 TF 조회로 얻는다.
- **기본 프레임은 `base_footprint` 다.** `base_link` 만 내는 로봇이면 `amr.yaml` 에서 코스트맵 · 지역 플래너 · 모션 제어 · 내비게이터의 `frames.base` 를 바꾼다.

## 커스텀 인터페이스 (`amr_msgs`)

### 메시지

| 메시지 | 주요 필드 | 쓰는 곳 |
| --- | --- | --- |
| `MotionCommand` | `command_id`, `mode`(NAVIGATE 0 · BACKUP 1 · SPIN 2 · WAIT 3), `route_id`, `node_id`, `plan`, `goal_pose`, `align_heading_at_goal`, `recovery_distance` · `recovery_speed` · `recovery_angle` · `recovery_duration` | 내비게이터 → 지역 플래너 · 모션 제어 |
| `MotionStatus` | `command_id`, `mode`, `active`, `command_completed`, `goal_reached`, `obstacle_detected`, `blocked`, `stalled`, `local_plan_valid`, `costmap_blocked`, `safety_gate_blocked`, `current_pose`, `blocked_pose`, `remaining_distance`, `heading_error` | 모션 제어 → 내비게이터 · 관측 |
| `LocalPlanStatus` | `command_id`, `active`, `local_plan_valid`, `recovery_required`, `decision`(OK 0 · GOAL_PROXIMITY_BLOCKED 1 · GLOBAL_REPLAN_REQUIRED 2 · HARD_BLOCKED 3), `blocked_pose`, `blocked_distance` | 지역 플래너 → 내비게이터 · 관측 |
| `FrontierNavigationStatus` | `phase`, `original_goal`, `active_known_goal`, `iteration`, `active`, `original_goal_known`, `distance_to_original_goal`, `message` | 미지 목표 → 운영 화면 |
| `SpatialSegment` · `SpatialSegmentArray` | 종류(UNKNOWN · OPEN_AREA · CORRIDOR · JUNCTION · DOOR_CANDIDATE · NARROW_PASSAGE), `confidence`, `centroid`, `polygon`, `centerline`, 경계 상자, 넓이 · 길이 · 폭 | 공간 분할 결과 |
| `ObstacleReport` | 심각도(NONE–CRITICAL), `is_dynamic`, `blocks_path`, 거리 · 방위 | 지금은 쓰는 노드가 없다. 0.11.0 에서 장애물 감지 패키지를 걷어낼 때 정의만 남았다 |

`MotionCommand` 에 정지 모드는 따로 없다. 정지는 `MODE_WAIT` 에 `recovery_duration = 0` 이다.

### 서비스

| 서비스 | 요청 | 응답 |
| --- | --- | --- |
| `PlanSegment` | `start`, `goal` | `success`, `plan`, `message` |
| `PlanRoute` | `start`, `waypoints[]` | `success`, `plans[]`, `message` |
| `PlanLocalEscape` | `current_pose`, `source_plan` | `success`, `plan`, `message` |
| `PlanRecovery` | `behavior`(wait · backup · spin), `current_pose`, `goal_pose` | `success`, `message`, `command`(`MotionCommand`) |
| `ClearCostmap` | `local_only` | `success`, `message` |
| `AiChat` | `provider`, `robot_id`, `default_frame`, `message` | `accepted`, `command_executed`, `command_type`, `response`, `request_id`, `error_message` |

`PlanRecovery` 는 응답에 `MotionCommand` 를 통째로 싣는다. 복구 서버는 명령을 만들기만 하고 발행하지 않는다.

### 액션

| 액션 | 목표 | 결과 | 피드백 |
| --- | --- | --- | --- |
| `NavigateToPose` | `goal_pose` | `error_code`(NONE 0 · UNKNOWN 9000 · FAILED_TO_LOAD_BEHAVIOR_TREE 9001 · TF_ERROR 9002 · TIMEOUT 9003), `error_msg` | `current_pose`, `navigation_time`, `estimated_time_remaining`, `number_of_recoveries`, `distance_remaining` |
| `NavigateToPoses` | `goal_poses[]` | 위와 같은 코드 + `completed_goals` | 위 + `current_goal_index`, `goal_count` |
| `NavigateToUnknownPose` | `unknown_goal`, `allow_final_unknown_retry`(예약), `max_iterations`, `goal_known_wait_timeout_sec`, `max_staging_search_radius_m`, `min_staging_progress_m` (0 이면 노드 기본값) | NONE · UNKNOWN · TF_ERROR · TIMEOUT + MAP_NOT_READY 9100 · NO_REACHABLE_STAGING_GOAL 9101 · STAGING_NAVIGATION_FAILED 9102 · FINAL_NAVIGATION_FAILED 9103 · CANCELED 9104 · OCCUPIED_GOAL 9105, `original_goal`, `last_known_goal`, `iterations`, `original_goal_became_known`, `final_goal_reached` | `current_pose`, `original_goal`, `active_known_goal`, `iteration`, `phase`, `distance_to_original_goal`, `original_goal_known` |

`NavigateToPose` · `NavigateToPoses` 의 필드는 2026-04-13 에 Nav2 의 같은 이름 액션과 맞췄다. 타입은 `amr_msgs` 것이다.

### `command_id` 로 명령과 상태를 맞춘다

명령은 토픽 하나로 나가고 상태는 다른 토픽 둘로 돌아온다. 셋을 묶는 것이 `command_id` 다. 메시지 정의의 주석도 "상태 피드백을 맞추는 단조 증가 식별자"라고 적었다.

| 단계 | 누가 | 무엇을 |
| --- | --- | --- |
| 번호 매기기 | `bt_navigator` | 카운터 하나로 1 부터 매긴다. 주행 명령, 정지 명령, 복구 명령이 모두 같은 카운터를 쓴다. `recovery_server` 가 돌려준 명령도 발행 전에 번호를 새로 붙인다 |
| 새 명령 받기 | `local_planner` | 번호가 바뀌면 진행 위치와 막힘 상태를 초기화하고 바로 지역 경로를 낸다 |
| 상태에 싣기 | `local_planner`, `motion_controller` | 지금 따르는 명령의 번호를 `LocalPlanStatus` · `MotionStatus` 에 그대로 싣는다 |
| 도착 확정 | `bt_navigator` | 번호가 지금 명령과 같을 때만 `goal_reached` · `command_completed` 를 래치한다 |
| 복구 뒤 재획득 | `bt_navigator` | 새 번호의 `MotionStatus` 와 `LocalPlanStatus` 가 둘 다 정상이어야 재획득으로 본다 |
| 관측 | `runtime_observation` | `MotionCommand` 와 `MotionStatus` 의 번호가 같을 때만 최종 방향 정렬 단계로 본다 |

번호를 맞추지 않으면 직전 명령의 도착 보고를 새 명령의 것으로 읽을 수 있다. 0.18.0 에서 복구 뒤 재획득의 성공 조건에 두 상태의 일치를 넣은 것도 같은 맥락이다.

## 클래스

코어 노드의 클래스다. 네임스페이스는 `amr::<분류>::<행위자>` 규칙을 따른다(예: `amr::bt::navigator::Btnavigator`, `amr::planner::local::LocalPlanner`). 그림에서는 네임스페이스를 뺐다.

```mermaid
classDiagram
    direction LR
    class LifecycleNode {
        <<rclcpp_lifecycle>>
        on_configure()
        on_activate()
        on_deactivate()
        on_cleanup()
        on_shutdown()
    }
    class RclcppNode {
        <<rclcpp>>
    }
    class CostmapServer {
        handle_map()
        handle_scan()
        handle_clear_costmap()
        rebuild_global_costmap()
        rebuild_local_costmap()
    }
    class PlannerServer {
        handle_plan_segment()
        handle_plan_route()
        compute_plan_between_poses()
    }
    class AStarPlanner {
        <<final>>
        set_collision_model()
        plan()
    }
    class ControllerServer {
        spin()
    }
    class LocalPlanner {
        handle_motion_command()
        handle_plan_local_escape()
        build_local_plan()
        publish_local_plan()
    }
    class MotionController {
        handle_motion_command()
        handle_local_plan()
        handle_scan()
        publish_control()
        check_goal()
        is_safety_gate_triggered()
    }
    class Btnavigator {
        handle_goal()
        handle_goals()
        handle_cancel()
        execute_goal_pose()
        select_recovery_behavior()
        publish_motion_command()
    }
    class RecoveryServer {
        handle_plan_recovery()
        build_wait_command()
        build_backup_command()
        build_spin_command()
    }
    class FrontierNavigator {
        handle_goal()
        resolve_staging_goal()
        navigate_to_pose()
        cancel_nested_goal()
    }
    class RuntimeObservation {
        resolve_runtime_state()
        publish_observation()
    }
    class LifecycleManager {
        run_bringup()
        request_transition()
        wait_for_state()
    }
    class ManagedNode {
        name
        get_state_client
        change_state_client
    }
    class Footprint {
        <<amr_geometry>>
        footprint_pose_collides()
        polygon_collides_with_grid()
    }

    LifecycleNode <|-- CostmapServer
    LifecycleNode <|-- PlannerServer
    LifecycleNode <|-- LocalPlanner
    LifecycleNode <|-- MotionController
    LifecycleNode <|-- Btnavigator
    LifecycleNode <|-- RecoveryServer
    LifecycleNode <|-- FrontierNavigator
    RclcppNode <|-- RuntimeObservation
    RclcppNode <|-- LifecycleManager
    ControllerServer *-- LocalPlanner
    ControllerServer *-- MotionController
    PlannerServer *-- AStarPlanner
    LifecycleManager *-- ManagedNode
    PlannerServer ..> Footprint
    LocalPlanner ..> Footprint
    Btnavigator ..> PlannerServer : PlanSegment
    Btnavigator ..> LocalPlanner : PlanLocalEscape
    Btnavigator ..> RecoveryServer : PlanRecovery
    Btnavigator ..> CostmapServer : ClearCostmap
    FrontierNavigator ..> Btnavigator : NavigateToPose
```

- 점선 관계는 C++ 호출이 아니라 ROS 서비스 · 액션이다. 클래스끼리 서로의 헤더를 모른다.
- `ControllerServer` 는 노드가 아니다. `LocalPlanner` 와 `MotionController` 를 가지고 한 실행기로 같이 돌리는 소유자다. 0.15.5 에서 Nav2 의 controller server 와 같은 경계로 묶었다. 이때 모션 제어 동작은 바꾸지 않았다.
- `Btnavigator` 는 뮤텍스 셋으로 상태를 나눈다. 포즈 · 상태 캐시(`navigator_mutex_`), 활성 목표 하나 보장(`active_goal_mutex_`), 결과 확정 중복 막기(`result_mutex_`).
- 행동 트리는 `navigate_to_pose.xml` 에 두 개가 있다. `PlanAndDispatch` 는 준비 확인 → 현재 포즈 → 플래너 대기 → 전역 경로 요청 → 명령 발행의 Sequence 다. `MonitorExecution` 은 취소 → 도착 → 복구 → 대기의 Fallback 이다. 노드 13종은 블랙보드 위의 람다로 등록한다. 트리 안쪽은 알고리즘 탭에서 다룬다.

## DFD

영속 저장소가 없어서 ERD 는 없다. 파일로 남는 것은 MQTT 맵 저장 요청 때의 PGM + YAML, 스크립트가 남기는 로그와 rosbag 뿐이다.

### 레벨 0

시스템 하나(이 저장소 전체)와 바깥의 것들이다.

```mermaid
flowchart LR
    OP["운영자"]
    REM["원격 클라이언트<br/>MQTT 브로커 경유"]
    ROBOT["로봇 베이스 · 센서"]
    SLAM["slam_toolbox"]
    LLM["LLM 서버 (Ollama)"]
    SYS(["0 · ros-amr-navigation"])
    D1[("D1 · 맵 파일 PGM + YAML")]

    ROBOT -->|"/scan · odom → base_footprint TF"| SYS
    SLAM -->|"/map · map → odom TF"| SYS
    SYS -->|"/cmd_vel"| ROBOT
    OP -->|"목표 · 경유점 · 취소 · 조이스틱 · 채팅"| SYS
    SYS -->|"맵 · 코스트맵 · 경로 · 상태 · 이벤트"| OP
    REM -->|"경로 명령 · 맵 저장 요청"| SYS
    SYS -->|"텔레메트리 · 결과"| REM
    SYS -->|"채팅 질의"| LLM
    LLM -->|"답변"| SYS
    SYS -->|"맵 저장"| D1
```

### 레벨 1

내비게이션 코어를 프로세스 아홉 개로 풀었다. 운영 화면 · RViz 브리지 · MQTT · AI 명령 서버는 다른 탭의 주제라 P10 하나로 접었다. 표시용 구독(맵 · 코스트맵 · 경로)과 TF 조회는 선이 너무 많아져 뺐다.

```mermaid
flowchart LR
    SLAM["slam_toolbox"]
    ROBOT["로봇 베이스 · 센서"]
    IO(["P10 운영 · 원격 · AI 입출력"])

    P1(["P1 코스트맵"])
    P2(["P2 전역 계획"])
    P3(["P3 주행 지휘"])
    P4(["P4 지역 계획"])
    P5(["P5 모션 제어"])
    P6(["P6 복구 계획"])
    P7(["P7 미지 목표 지휘"])
    P8(["P8 공간 분할"])
    P9(["P9 런타임 관측"])

    SLAM -->|"/map"| P1
    SLAM -->|"/map"| P7
    SLAM -->|"/map"| P8
    ROBOT -->|"/scan"| P1
    ROBOT -->|"/scan"| P5
    P1 -->|"전역 코스트맵"| P2
    P1 -->|"지역 코스트맵"| P4
    IO -->|"목표 · 경유점 · 취소"| P3
    IO -->|"미지 목표"| P7
    P7 -->|"중간 목표 · 원래 목표"| P3
    P7 <-->|"도달 가능성 검증"| P2
    P3 <-->|"구간 계획"| P2
    P2 -->|"/global_plan"| P4
    P3 -->|"MotionCommand"| P4
    P3 -->|"MotionCommand"| P5
    P4 -->|"/local_plan"| P5
    P4 -->|"LocalPlanStatus"| P3
    P5 -->|"MotionStatus"| P3
    P5 -->|"/cmd_vel"| ROBOT
    P3 <-->|"복구 명령"| P6
    P3 -->|"지역 코스트맵 비우기"| P1
    P3 <-->|"지역 탈출 경로"| P4
    P3 -.->|"명령 · 액션 피드백"| P9
    P4 -.->|"계획 상태"| P9
    P5 -.->|"모션 상태"| P9
    P9 -->|"요약 · 이벤트 JSON"| IO
    P3 -->|"피드백 · 결과"| IO
    P7 -->|"미지 목표 표시 · 상태"| IO
    P8 -->|"구역 · 마커"| IO
```

| 프로세스 | 노드 |
| --- | --- |
| P1 코스트맵 | `costmap_server` |
| P2 전역 계획 | `global_planner` |
| P3 주행 지휘 | `bt_navigator` |
| P4 지역 계획 | `local_planner` |
| P5 모션 제어 | `motion_controller` |
| P6 복구 계획 | `recovery_server` |
| P7 미지 목표 지휘 | `ft_navigator` |
| P8 공간 분할 | `spatial_segmenter` |
| P9 런타임 관측 | `runtime_observation` |
| P10 입출력 | `amr_visualization`, `rviz_bridge`, `mqtt_server`, `amr_mcp_server` |

## 시나리오

시스템 경계에서 본 흐름이다. 각 노드 안의 계산은 알고리즘 탭에 있다.

### 1. 목표 하나 — `NavigateToPose`

```mermaid
sequenceDiagram
    autonumber
    participant C as 클라이언트
    participant BT as bt_navigator
    participant GP as global_planner
    participant LP as local_planner
    participant MC as motion_controller
    participant RB as 로봇 베이스

    C->>BT: goal /navigate_to_pose (goal_pose, frame map)
    BT->>BT: handle_goal 검사, 활성 목표 없음 · ACTIVE · frame_id 있음
    BT-->>C: ACCEPT
    Note over BT: 목표 스레드에서 PlanAndDispatch 트리
    BT->>BT: TF 로 현재 포즈 조회
    BT->>GP: PlanSegment (start 현재 포즈, goal), 최대 2000 ms
    GP-->>BT: success, plan
    GP->>LP: /global_plan
    BT->>LP: /motion_command (command_id n, MODE_NAVIGATE, plan, goal_pose)
    BT->>MC: 같은 /motion_command
    loop 100 ms 마다
        LP->>MC: /local_plan
        LP->>BT: /local_plan_status (command_id n)
    end
    loop 10 Hz
        MC->>RB: /cmd_vel
        MC->>BT: /motion_status (command_id n, remaining_distance)
    end
    loop 100 ms 마다, MonitorExecution 트리
        BT-->>C: feedback (distance_remaining, ETA, number_of_recoveries)
    end
    MC->>BT: /motion_status (command_id n, goal_reached, command_completed)
    BT->>MC: /motion_command (command_id n+1, MODE_WAIT 0 s, 정지)
    BT-->>C: succeeded, error_code NONE
```

**왜 이렇게 했나**

- **목표는 한 번에 하나다.** `/navigate_to_pose` 와 `/navigate_to_poses` 를 합쳐 활성 목표가 하나라도 있으면 새 목표를 거절한다. 0.12.1 의 기록은 이유를 "지난 복구 상태가 새 요청으로 새지 않게"라고 적었다.
- **ACTIVE 가 아니면 거절한다.** `frame_id` 가 빈 포즈도 받기 전에 거절한다.
- **시작과 끝에 정지 명령을 낸다.** 도착 · 취소 · 복구 시작 모두 `MODE_WAIT` 0 s 명령으로 이전 명령을 끊는다. 번호가 하나 오르므로 이전 명령의 상태는 더 이상 맞지 않는다.
- **피드백의 ETA 는 단순하다.** 남은 거리를 `nominal_linear_speed`(0.075 m/s)로 나눈다.
- **목표 스레드는 예외를 삼킨다.** 트리 실행과 서비스 대기를 형별 catch 로 감싸, 예외가 나면 노드가 죽지 않고 그 목표만 9000 으로 abort 한다.

### 2. 경유점 경로 — `NavigateToPoses`

```mermaid
sequenceDiagram
    autonumber
    participant C as 클라이언트
    participant BT as bt_navigator
    participant GP as global_planner
    participant CTL as local_planner · motion_controller

    C->>BT: goal /navigate_to_poses (goal_poses k개)
    BT->>BT: 비었거나 frame_id 가 빈 포즈가 있으면 거절
    BT-->>C: ACCEPT
    loop i = 0 부터 k-1 까지
        BT->>BT: 마지막이 아니면 목표 yaw 를 다음 경유점 방향으로
        BT->>GP: PlanSegment (현재 포즈, 경유점 i)
        GP-->>BT: plan
        BT->>CTL: /motion_command (새 command_id, route_id navigate_to_poses)
        CTL-->>BT: /motion_status · /local_plan_status
        BT-->>C: feedback (current_goal_index i, goal_count k, distance_remaining)
        alt 경유점 실패
            BT-->>C: aborted, Waypoint i+1 failed, completed_goals
        else 취소
            BT-->>C: canceled, completed_goals
        else 도착
            BT->>BT: completed_goals 1 증가
        end
    end
    BT-->>C: succeeded, completed_goals k
```

- 경유점마다 시나리오 1 의 실행 함수를 그대로 다시 쓴다. 경로 액션은 그 위에 반복과 피드백만 얹었다.
- 방향 정렬(`align_heading_at_goal`)은 마지막 경유점에서만 한다. 중간 경유점의 목표 방향은 다음 경유점을 향하게 바꾼다. 중간 경유점에서는 제자리 정렬을 하지 않는다.
- 플래너에는 경로 전체를 한 번에 계획하는 `/plan_route` 도 있다. 내비게이터는 쓰지 않고 구간마다 그때의 현재 포즈에서 `/plan_segment` 를 부른다. `/plan_route` 는 MQTT 브리지 같은 바깥 클라이언트가 부른다.
- 취소와 실패의 결과에는 `completed_goals` 가 실린다. 클라이언트는 어디까지 갔는지 안다.

### 3. 복구 넘겨주기

막힘의 판단은 지역 플래너나 모션 제어가 하고, 무엇을 할지는 내비게이터가 정하고, 복구 명령의 모양은 복구 서버가 만든다. 어느 동작을 몇 번째에 고르는지는 알고리즘 탭에 있다.

```mermaid
sequenceDiagram
    autonumber
    participant BT as bt_navigator
    participant LP as local_planner
    participant MC as motion_controller
    participant COST as costmap_server
    participant REC as recovery_server
    participant GP as global_planner

    alt 컨트롤러 쪽에서 막힘
        MC->>BT: /motion_status (blocked 또는 stalled)
    else 플래너 쪽에서 막힘
        LP->>BT: /local_plan_status (recovery_required, decision)
    end
    BT->>BT: CheckRecoveryNeeded 확정, HandleRecoveryCycle 시작
    BT->>MC: /motion_command (MODE_WAIT 0 s, 정지)
    BT->>COST: ClearCostmap (local_only true)
    alt decision HARD_BLOCKED, 지역 탈출 가능
        BT->>LP: PlanLocalEscape (current_pose, source_plan)
        LP-->>BT: 탈출 경로
        BT->>MC: /motion_command (MODE_NAVIGATE, 탈출 경로)
    else decision GLOBAL_REPLAN_REQUIRED
        BT->>GP: PlanSegment (현재 포즈, 목표)
        GP-->>BT: 새 경로
        BT->>MC: /motion_command (MODE_NAVIGATE, 새 경로)
    else 그 밖
        BT->>REC: PlanRecovery (behavior wait · backup · spin)
        REC-->>BT: MotionCommand (MODE_WAIT · MODE_BACKUP · MODE_SPIN)
        BT->>BT: 새 command_id 를 붙임
        BT->>MC: /motion_command (복구 명령)
        MC-->>BT: /motion_status (command_completed)
        BT->>GP: PlanSegment 재계획, 목표 근처 wait 뒤에는 기존 경로 재발행
        GP-->>BT: 새 경로
        BT->>MC: /motion_command (MODE_NAVIGATE, 새 경로)
    end
    BT->>BT: 재획득 창 900 ms, 새 command_id 의 두 상태가 정상이면 추적 재개
    Note over BT,GP: 시도 수가 recovery.max_retries 4 에 닿으면 정지 명령을 내고 목표를 abort 한다
```

- **복구의 근거는 지역 플래너가 낸다.** 0.12.3 의 기록은 복구 분기를 행동 트리의 휴리스틱에서 지역 플래너의 판단(`LocalPlanStatus.decision`)으로 옮기는 것을 목표로 적었다. 플래너가 "왜 막혔는지"를 말하고 내비게이터는 그 말을 따른다.
- **복구 서버는 상태가 없다.** 요청 하나에 `MotionCommand` 하나를 돌려줄 뿐이다. 발행과 번호 매기기, 완료 기다리기는 모두 내비게이터가 한다. 명령을 내는 곳이 하나로 남는다.
- **막힘은 한 번 보고 믿지 않는다.** 명령을 낸 직후 500 ms 는 무시하고, 조건이 300 ms 이어져야 복구에 들어간다. 복구 뒤에는 900 ms 동안 재획득을 기다린다.
- **복구는 유한하다.** `recovery.max_retries`(4)에 닿으면 정지하고 abort 한다. 결과 문구는 "Recovery retries exceeded"다.

### 4. 미지 목표 — `NavigateToUnknownPose`

online SLAM 에서는 가고 싶은 곳이 아직 지도에 없을 수 있다. `ft_navigator` 는 그런 목표를 받아, 지도에서 아는 빈 칸인 중간 목표로 바꿔 `bt_navigator` 에 맡긴다.

```mermaid
sequenceDiagram
    autonumber
    participant GUI as 운영 화면
    participant FT as ft_navigator
    participant ST as slam_toolbox
    participant GP as global_planner
    participant BT as bt_navigator

    GUI->>FT: goal /navigate_to_unknown_pose (unknown_goal)
    FT->>FT: map 프레임으로 변환, /frontier/unknown_goal 발행
    ST->>FT: /map, 최대 5 s 기다림
    alt 목표 칸이 점유됨
        FT-->>GUI: aborted OCCUPIED_GOAL 9105, 위임하지 않음
    else 목표 칸이 이미 아는 빈 칸
        FT->>BT: goal /navigate_to_pose (원래 목표)
        BT-->>FT: result
        FT-->>GUI: result
    else 미지 칸이거나 지도 밖
        loop 최대 8 번
            FT->>GP: PlanSegment (후보마다, 도달 가능성 검증)
            GP-->>FT: success, plan
            FT->>FT: /frontier/known_goal, /frontier/global_plan, /frontier/status 발행
            FT->>BT: goal /navigate_to_pose (중간 목표)
            ST->>FT: 주행하는 동안 /map 이 넓어짐
            alt 원래 목표가 아는 빈 칸이 됨
                FT->>BT: 중간 목표 취소, 종료까지 최대 2000 ms 기다림
                FT->>BT: goal /navigate_to_pose (원래 목표, 원래 yaw)
                BT-->>FT: succeeded
                FT-->>GUI: succeeded
            else 중간 목표에 먼저 도착
                FT->>FT: 지도 확장을 최대 2 s 기다린 뒤 다음 반복
            end
        end
    end
    Note over FT,BT: 반복을 다 써도 원래 목표에 닿지 못하면 TIMEOUT 으로 끝난다
```

- **미지 목표를 그대로 넘기지 않는다.** README 의 규칙이다. 전역 플래너는 미지 칸을 지나지 않는다(`allow_unknown: false`). 그래서 넘기기 전에 `/plan_segment` 로 도달할 수 있는지 먼저 확인한다.
- **로봇은 직접 몰지 않는다.** 0.19.4 의 기록대로 `ft_navigator` 는 `/motion_command` 를 내지 않는다. 모든 움직임은 기존 `/navigate_to_pose` 를 거친다. 그래서 복구, 안전 게이트, 도착 판정은 `bt_navigator` 아래 한 곳에만 있다.
- **원래 방향을 지킨다.** 원래 목표로 갈아탈 때 사용자가 준 yaw 를 그대로 쓴다.
- **중간 목표는 한 번에 하나다.** 갈아타기 전에 앞 목표의 취소가 끝나기를 기다린다. 통합 테스트(`WaitsForStagingCancelBeforeOriginalGoal`)가 동시에 위임된 목표가 하나를 넘지 않는지 본다.
- **표시용 토픽을 따로 낸다.** 운영 화면은 평소의 `/global_plan` · `/local_plan` 과 별개로 원래 목표, 중간 목표, 미지 목표용 경로를 따로 그린다.

## 런타임 상태

### 목표 하나의 상태 (`bt_navigator`)

```mermaid
stateDiagram-v2
    state "PlanAndDispatch" as Planning
    state "MonitorExecution, 100 ms 마다" as Running
    state "복구 사이클" as Recovering

    [*] --> Rejected: 활성 목표 있음, 비활성, frame_id 없음
    [*] --> Planning: ACCEPT, 목표 스레드 시작
    Planning --> Running: 전역 경로를 받고 NAVIGATE 명령 발행
    Planning --> Aborted: 준비 · 포즈 · 플래너 · 경로 가운데 하나 실패
    Planning --> Canceled: 취소 요청
    Running --> Succeeded: 같은 command_id 의 도착 보고
    Running --> Canceled: 취소 요청
    Running --> Recovering: CheckRecoveryNeeded 성공
    Recovering --> Running: 새 명령 발행, 재획득 창
    Recovering --> Canceled: 취소 요청
    Recovering --> Aborted: 시도 수가 max_retries 에 닿음
    Rejected --> [*]
    Succeeded --> [*]
    Canceled --> [*]
    Aborted --> [*]
```

감시 트리의 우선순위는 취소 → 도착 → 복구 → 대기다. 같은 틱에 취소와 도착이 함께 보이면 취소가 이긴다. Succeeded 와 Canceled 로 가기 전에 정지 명령을 낸다. Aborted 의 결과 코드는 9000(UNKNOWN)이고, 이유는 `error_msg` 에 문장으로 싣는다.

### 운영자에게 보이는 상태 (`runtime_observation`)

`runtime_observation` 은 상태를 저장하지 않는다. 200 ms 마다 최신 명령 · 상태 · 액션 토픽을 보고 위에서부터 처음 맞는 줄을 라벨로 고른다. 라벨이 바뀌면 이벤트를 낸다.

| 순서 | 라벨 | 조건 |
| --- | --- | --- |
| 1 | `route_succeeded` | `/navigate_to_poses` 액션 상태가 SUCCEEDED |
| 2 | `route_aborted` | 액션 상태가 ABORTED |
| 3 | `route_canceled` | 액션 상태가 CANCELED |
| 4 | `goal_reached` · `idle` | 경로가 활성이 아님. `MotionStatus.goal_reached` 면 앞쪽 |
| 5 | `final_heading_align` | 목표 접근 중, 남은 거리 0.08 m 이하, 같은 번호의 명령이 방향 정렬을 요구 |
| 6 | `goal_approach` | NAVIGATE 중, 막히지 않음, 남은 거리 0.14 m 이하 |
| 7 | `goal_reached` | `MotionStatus.goal_reached` |
| 8 | `recovery_required` | 같은 번호의 `LocalPlanStatus.recovery_required` |
| 9 | `motion_blocked` | `MotionStatus.blocked` 또는 `stalled` |
| 10 | `progress_stalled` | 3.0 s 넘게 목표 쪽 진척이 없음 |
| 11 | `tracking` | 모션 제어가 추적 단계 |
| 12 | `navigating` | 그 밖 |

라벨이나 문맥이 바뀔 때 이벤트를 낸다: `runtime_state_changed`, `route_started`, `goal_advanced`, `planner_decision_changed`, `motion_blocked_changed`, `recovery_count_changed`, `recovery_phase_changed` 등. 0.15.3 에서 이 노드를 넣을 때 코어 플래너 · 컨트롤러의 계약은 바꾸지 않았다. 관측은 듣기만 한다.

## 파라미터와 안전 한계

값은 모두 `amr_bringup/params/amr.yaml` 기준이다.

### 파라미터 파일

| 노드 | `amr.yaml` 줄 | 선언한 파라미터 |
| --- | --- | --- |
| `/costmap_server` | 1–44 | 24 |
| `/navigation_manager` | 46–54 | 15 |
| `/global_planner` | 56–95 | 27 |
| `/local_planner` | 97–172 | 58 |
| `/motion_controller` | 174–284 | 96 |
| `/bt_navigator` | 286–321 | 25 |
| `/ft_navigator` | 323–365 | 32 |
| `/spatial_segmenter` | 367–520 | 138 |
| `/recovery_server` | 522–534 | 7 |
| `/runtime_observation` | 536–557 | 16 |

- 블록 키는 노드의 FQN(`/costmap_server:`)이다. 런치가 모든 노드에 같은 파일을 넘겨도 각자 제 블록만 읽는다.
- 나머지 69개는 운영 화면 36, AI 명령 서버 27, RViz 브리지 5, MQTT 브리지 1 이다. MQTT 브리지는 설정 파일의 키를 자동으로 선언한다.
- 다른 설정 파일: `spatial_segmenter.yaml`(공간 분할, `amr.yaml` 과 함께 넘긴다), `slam_toolbox.yaml`(외부 `slam_toolbox` 용, `mode: mapping`, `transform_timeout` 1.0 등), `navigate_to_pose.xml`(행동 트리), MQTT · AI 명령 서버 설정.

### 주기와 대기 시간

| 항목 | 값 | 파라미터 |
| --- | --- | --- |
| 지역 경로 발행 | 100 ms | `planner.publish_period_ms` |
| 제어 루프 | 10 Hz | `control.frequency` |
| 감시 트리 · 액션 피드백 | 100 ms | `execution.feedback_period_ms` |
| 런타임 관측 | 200 ms | `observation.publish_period_ms` |
| 공간 분할 | 5.0 s, 맵 처리 최소 간격 3.0 s | `update.period_sec`, `update.min_map_update_interval_sec` |
| 지역 코스트맵 발행 간격 | 100 ms 이상 | `publish.local_min_period_ms` |
| TF 조회 | 0.05 s | `tf.lookup_timeout_sec` |
| 플래너 서비스 대기 | 2000 ms | `execution.planner_wait_timeout_ms` |
| 라이프사이클 서비스 대기 · 상태 확인 | 5000 ms · 200 ms | `service_timeout_ms`, `state_poll_interval_ms` |
| 복구 재시도 간격 · 재획득 창 | 1000 ms · 900 ms | `recovery.retry_delay_ms`, `recovery.reacquire_settle_ms` |
| 미지 목표: 맵 대기 · 원래 목표 확인 대기 · 중첩 목표 취소 | 5.0 s · 2.0 s · 2000 ms | `resolver.map_wait_timeout_sec`, `resolver.goal_known_wait_timeout_sec`, `execution.nested_cancel_timeout_ms` |

### 안전 한계

모션 제어, 코스트맵, 내비게이터, AI 명령 서버가 나눠 맡는 안전 장치들이다.

| 장치 | 값 | 동작 |
| --- | --- | --- |
| 속도 상한 | 선속도 0.10 m/s (최소 0.06), 각속도 0.65 rad/s, 최종 정렬 0.35 rad/s | 추종 중 명령을 이 안에 묶는다 |
| 가속 한계 | 0.10 m/s², 0.8 rad/s² | PID 속도 제어기 뒤에서 적용 |
| 안전 게이트 | 전방 20°(±10°) 안, 0.22 m 이내 스캔 점 3개 이상 | 3 주기 이어지면 막힘, 3 주기 깨끗하면 해제. 막히면 직진 0, 제자리 회전은 허용 |
| 장애물 감속 | 0.45 m 부터, 최저 0.05 m/s | 안전 게이트 거리에 가까워질수록 줄인다 |
| 충돌 투영 | 0.8 s 앞, 0.05 m 간격 | 현재 속도로 갈 자리를 미리 검사한다 |
| 진행 확인 | 4.0 s 동안 0.03 m | 못 움직이면 `stalled` |
| 명령 안정 시간 | 0.7 s | 새 명령 직후에는 막힘 판정을 미룬다 |
| 도착 판정 | xy 0.10 m (히스테리시스 0.04 m) | 이후 방향 정렬 |
| 복구 | 최대 4 번, wait 1.2 s · backup 0.18 m(0.05 m/s) · spin 70° | 넘으면 abort |
| footprint | 0.20 × 0.18 m 사각형 + 여유 0.02 m | 계획과 충돌 검사에 다각형 그대로 쓴다 |
| 팽창 | 장애물 기준 50, 전역 0.20 m · 비용 80, 지역 0.18 m · 비용 90 | 코스트맵 |
| 동적 장애물 | 1.8 m 안, 전방 100°(±50°), 정적 장애물 4 칸 안의 점은 제외 | 지역 코스트맵에만 넣는다 |
| 비활성화 | 0 속도 한 번 | deactivate · cleanup · shutdown 때 |
| 목표 동시성 | 활성 목표 하나 | 두 액션 서버를 합쳐서 |
| AI 명령 서버 | 직접 `/cmd_vel` 기본 꺼짐, 켜도 0.12 m/s · 0.8 rad/s | 자연어로 바로 몰지 못하게 |

## 아직 없는 것

저장소의 `TODO.md` 와 검증 문서에 적힌 것만 옮겼다.

- 로봇 bringup → `slam_toolbox` → 내비게이션 순서의 현장 기동 시험.
- `base_footprint` 와 `base_link` 두 로봇 구성에서의 TF 조회 검증.
- online 매핑으로 `/map` 이 바뀌는 동안의 지역 코스트맵 조정.
- `/global_costmap` 이 준비되기 전 전역 계획 실패 응답의 시험.
- 새 토픽 계약에 맞춘 RViz · MQTT 브리지 기본값 확인.
- 표시만 하는 소비자를 위한 가벼운 `/pose` 발행 노드(검토 중).
- 런치 구성을 확인하는 launch 테스트나 정적 검사, 문서의 토픽 이름과 `amr.yaml` 을 맞추는 정적 검사.
- 단일 로봇 계약이 안정된 뒤의 멀티 로봇 네임스페이스.
- 미지 목표 내비게이션의 실제 로봇 검증. 검증 문서의 상태는 "NOT RUN — hardware unavailable"이다. 자동 시험은 가짜 맵 · 플래너 · 액션 서버를 쓴 통합 테스트 5개다.

## 돌아보며

[//]: # "채울 것: 시스템 설계에서 잘한 것 / 다시 한다면 바꿀 것 / 배운 것"

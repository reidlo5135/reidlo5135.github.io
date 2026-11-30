---
title: ros-amr-navigation
summary: ROS 2 Humble 용 AMR 내비게이션 스택. Nav2 를 설정해 쓰는 대신 코스트맵, 전역 · 지역 경로 계획, 행동 트리 내비게이터, 복구, 모션 제어를 C++17 로 직접 짰고, SLAM 과 위치 추정은 외부 slam_toolbox 에 맡긴다.
period: 2026-03 ~ 2026-07
role: 혼자 설계 · 구현
kind: personal
stack: [ROS 2 Humble, C++17, rclcpp_lifecycle, BehaviorTree.CPP v3, slam_toolbox, tf2, Qt 6, Eclipse Paho MQTT C, Ollama, GoogleTest]
order: 3
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-amr-navigation
tab: 개요
---

TurtleBot3 Burger 급 로봇을 위한 ROS 2 Humble 내비게이션 스택이다. Nav2 를 설정해 쓰지 않고, 코스트맵에서 `/cmd_vel` 까지 가는 길을 직접 짰다. 지도와 위치는 외부 `slam_toolbox` 가 만든다. 이 저장소는 그 지도와 TF 를 받아 경로를 계획하고 로봇을 몬다. 2026-03-16 에 시작해 2026-07-15 의 0.19.5 까지 버전마다 브랜치를 하나씩 땄다.

<figure>
<video src="/projects/amr/drive.webm" poster="/projects/amr/drive.webp" width="1600" height="1000" controls muted loop playsinline autoplay preload="metadata"></video>
<figcaption>RViz2 로 본 주행(8배속). 이 스택을 ROS 2 Jazzy 에서 코드 수정 없이 빌드해 시뮬레이션 TurtleBot3 에 올리고, 사무실 SLAM 지도의 벽을 세운 Gazebo 월드에서 출발점에서 0.5 m 앞으로 민 뒤 경유점 일곱 개로 복도 한 바퀴를 돌렸다. 화면의 지도는 <code>slam_toolbox</code> 가 주행 중에 새로 그린 것이고, 분홍 띠는 전역 · 지역 코스트맵, 초록 화살표는 지나온 오도메트리다.</figcaption>
</figure>

[//]: # "그림: Qt 6 운영 앱 amr_visualization 에서 경유지 경로를 주행하는 장면. 지도, 전역 · 지역 코스트맵, 경로, 오른쪽 상태 패널"

## 무엇을 위한 스택인가

로봇 bringup 은 센서와 구동부를 띄운다. `slam_toolbox` 는 지도(`/map`)와 `map → odom` 변환을 낸다. 그 사이에서 목표를 받아 로봇을 움직이는 부분이 이 저장소다. README 는 이 저장소를 내비게이션만 맡는 스택이라고 소개한다.

정적 지도를 미리 만들어 둘 필요가 없다. `slam_toolbox` 가 지도를 넓혀 가는 동안 최신 `/map` 으로 주행한다. 그래서 기동 순서에 너그럽게 짰다. 지도가 아직 없으면 코스트맵은 기다린다. 지도의 크기 · 원점 · 해상도가 바뀌면 최신 메시지로 코스트맵을 다시 만든다. TF 조회가 잠깐 실패하면 그 요청만 실패하고 노드는 살아 있다.

로봇을 쓰는 사람은 Qt 6 데스크톱 앱이나 RViz2 로 목표를 준다. 원격 앱은 MQTT 로 붙는다. 대상은 로봇 한 대다. 노드는 모두 루트 네임스페이스에서 돈다.

### 코드가 실제로 하는 일

- Nav2 패키지에 의존하지 않는다. `package.xml` 과 `CMakeLists.txt` 에 nav2 가 없고, nav2 헤더를 include 하는 곳도 없다.
- 액션 · 서비스 · 메시지 16개를 자체 패키지 `amr_msgs` 에 정의했다. 액션 이름(`/navigate_to_pose`, `/navigate_to_poses`)과 결과 · 피드백 필드는 Nav2 에 맞췄다.
- TF 를 하나도 내지 않는다. `map → base_footprint` 를 조회만 한다.
- 코어 노드는 대부분 lifecycle 노드이고, 자체 lifecycle 매니저가 순서대로 띄운다.

[//]: # "채울 것: Nav2 를 설정해 쓰지 않고 직접 짠 이유"

## 주요 기능

### 코스트맵

`amr_costmap_server` 가 전역 · 지역 코스트맵 두 장을 혼자 만든다. 타이머 없이 메시지로 돈다. `/map` 이 오면 전역을, `/scan` 이 오면 지역을 다시 만든다. 장애물 둘레는 로봇 풋프린트(0.20 m × 0.18 m 직사각형, 여유 0.02 m)를 기준으로 부풀린다. 스캔에 잡힌 동적 장애물은 로봇 둘레 2.5 m 창의 지역 코스트맵에만 얹는다. 지도에 이미 있는 벽은 다시 찍지 않는다. 플러그인 구조가 아니라 층 세 개를 코드에 고정했다.

### 전역 경로 계획

`amr_global_planner` 는 전역 코스트맵 위에서 8방향 격자 A* 를 돈다. 방향을 틀 때마다 벌점을 준다. 대각선으로 모서리를 깎지 못하게 한다. 확장하는 칸마다 풋프린트 다각형 전체로 충돌을 검사한다. 출발과 목표가 거의 같은 행이나 열에 있고 시야가 트여 있으면 A* 대신 직선 경로를 낸다. 구간 하나는 `/plan_segment`, 경유지 여러 개는 `/plan_route` 서비스로 받는다.

### 지역 계획과 모션 제어

`amr_controller_server` 한 프로세스에 lifecycle 노드 두 개를 올렸다. 둘 다 100 ms 주기로 돈다.

- **`local_planner`** — 전역 경로에서 로봇 앞 구간을 잘라 다듬는다. 중복을 지우고, 보간하고, 시야가 트인 점은 건너뛰고, 모서리를 둥글린다. 다듬은 경로가 충돌하면 다듬기 전 경로로 돌아간다. 판정은 결정 코드 네 개(정상, 목표 근처 막힘, 전역 재계획 필요, 완전히 막힘)로 올린다.
- **`motion_controller`** — 전방 목표점을 골라 그쪽으로 방향을 맞추는 Pure Pursuit 식 추종이다. 곡률 · 목표 접근 · 장애물 거리에 따른 RPP 식 감속을 얹는다. 속도는 PID 와 가감속 제한을 거쳐 `/cmd_vel` 로 나간다. 정면 20° 부채꼴 안 0.22 m 에 스캔 점이 3개 이상 들어오면 멈춘다. 4초 동안 3 cm 를 못 가면 정체로 본다.

Nav2 의 `controller_server` 나 RPP 플러그인은 불러오지 않는다.

### 행동 트리 내비게이터와 복구

`amr_bt_navigator` 가 `/navigate_to_pose`(목표 하나)와 `/navigate_to_poses`(경유지 여러 개) 액션을 연다. 목표는 한 번에 하나만 받는다. BehaviorTree.CPP v3 트리 두 개로 돈다. `PlanAndDispatch` 는 전역 경로를 받아 `/motion_command` 를 낸다. `MonitorExecution` 은 100 ms 마다 취소 · 도착 · 막힘을 살핀다.

막히면 누가 알렸는지에 따라 복구를 고른다. 지역 계획이 완전히 막혔다고 판정하면 탈출 경로를 한 번 받아 본다. 모션 제어가 막힘이나 정체를 알리면 대기 → 후진 → 제자리 회전 순으로 올린다. 복구 동작 뒤에는 지금 위치에서 전역 경로를 다시 받는다. 시도가 4번에 닿으면 목표를 중단한다. 대기 · 후진 · 회전 명령은 `amr_recovery_server` 가 만들어 돌려준다.

### 미지 목표 주행

`amr_frontier_navigator` 는 아직 지도에 없는 곳을 목표로 받는다(`/navigate_to_unknown_pose`). 자율 탐사가 아니라 사용자가 준 목표를 다룬다. 목표가 이미 알려진 빈칸이면 그대로 `/navigate_to_pose` 에 넘긴다. 미지 영역이면 그 근처 3.0 m 안에서 장애물과 0.20 m 떨어진 빈칸을 경유 목표로 고른다. 근처에 갈 만한 칸이 없으면 지도 전체에서 미지 영역에 맞닿은 빈칸으로 넓힌다. 후보는 `/plan_segment` 로 갈 수 있는지 확인한다. 가는 동안 지도가 넓어져 원래 목표가 알려지면 경유 목표를 취소하고 원래 목표로 바꾼다. 이때 사용자가 준 방향을 지킨다. 반복은 8번까지다. 이 노드는 `/motion_command` 를 직접 내지 않는다. 기본으로 켜져 있다.

### 공간 분할 오버레이

`amr_spatial_segmenter` 는 `/map` 을 5초마다 읽는다. 복도 · 열린 공간 · 문 후보를 규칙 기반으로 나눠 마커와 `SpatialSegmentArray` 로 낸다. 화면에 겹쳐 보는 용도다. 경로 계획은 이 결과를 읽지 않는다. 기본으로 켜져 있다.

### 런타임 관측과 로그

`amr_runtime_observation` 은 명령 · 상태 · 액션 토픽을 200 ms 마다 묶는다. 지금 상태를 `tracking`, `goal_approach`, `recovery_required`, `motion_blocked` 같은 이름으로 판정한다. 결과는 JSON 요약과 바뀐 것만 담은 이벤트로 낸다. 코어 노드는 모두 `AMR_LOG schema=v1` 한 줄 형식으로 로그를 남긴다. 이 로그를 거르고 뽑는 스크립트와 rosbag 녹화 프로필 세 가지(토픽 6개 · 14개 · 전체)가 있다.

### 운영 도구와 연동

| 패키지 | 하는 일 | 켜는 법 |
| --- | --- | --- |
| `amr_visualization` | Qt 6 데스크톱 운영 앱. 지도 · 코스트맵 · 경로 · 스캔 · TF 를 그린다. 지도를 끌어 경유지를 만들어 보내고, 화면 조이스틱으로 `/cmd_vel` 을 낸다. AI 모드에서는 채팅 패널로 `amr_mcp_server` 에 요청한다. | 따로 실행 |
| `amr_rviz` | RViz2 설정, RViz 목표 도구의 입력을 내비게이션 액션으로 바꾸는 `rviz_bridge` | 따로 실행 |
| `amr_mqtt_server` | ROS 토픽 21개를 MQTT JSON 으로 내보낸다. MQTT 명령 9종을 ROS 발행 · 서비스 호출 · `NavigateToPoses` 액션으로 바꾼다. 토픽은 `<root>/<robot_id>/...` 아래에 둔다. | `mqtt:=true` |
| `amr_mcp_server` | AI 명령 처리기. 자연어를 먼저 규칙으로 해석해 정해 둔 ROS 동작으로 옮긴다. 맞는 규칙이 없을 때만 로컬 Ollama 에 묻는다. LLM 의 답은 보여 주기만 하고 실행하지 않는다. `/cmd_vel` 직접 발행은 기본으로 꺼져 있다. | `mcp:=true` |

이름의 MCP 는 Mission/Command Processor 의 줄임이다. Model Context Protocol 과는 관계가 없다.

## 한눈에 보는 구조

```mermaid
flowchart LR
    operator["운영자"]
    remote["원격 운영 앱<br/>예: ros-rcs"]
    broker["MQTT 브로커"]
    llm["Ollama<br/>로컬 LLM"]
    subgraph extBox["저장소 밖"]
        bringup["로봇 bringup<br/>TurtleBot3 급"]
        slam["slam_toolbox<br/>online async"]
    end
    subgraph navBox["ros-amr-navigation · 내비게이션 코어"]
        costmap["costmap_server"]
        planner["global_planner<br/>A*"]
        bt["bt_navigator<br/>BT · 복구 지휘"]
        recovery["recovery_server"]
        ctrl["controller_server<br/>local_planner · motion_controller"]
        ft["ft_navigator<br/>미지 목표"]
        seg["spatial_segmenter"]
        obs["runtime_observation"]
    end
    subgraph opsBox["운영 · 연동 (선택)"]
        gui["amr_visualization<br/>Qt 6"]
        rviz["rviz_bridge · RViz2"]
        mqtt["mqtt_server"]
        mcp["amr_mcp_server"]
    end

    bringup -->|"/scan · /odom · TF"| slam
    slam -->|"/map · map → odom"| costmap
    bringup -->|"/scan"| costmap
    slam -->|"/map"| ft
    slam -->|"/map"| seg
    costmap -->|"/global_costmap"| planner
    costmap -->|"/local_costmap"| ctrl
    bt -->|"/plan_segment"| planner
    planner -->|"/global_plan"| ctrl
    bt -->|"/motion_command"| ctrl
    ctrl -->|"/motion_status · /local_plan_status"| bt
    bt -->|"/plan_recovery"| recovery
    ctrl -->|"/cmd_vel"| bringup
    ft -->|"/navigate_to_pose"| bt
    ctrl -.->|"상태 토픽"| obs
    operator --> gui
    operator --> rviz
    gui -->|"/navigate_to_poses"| bt
    gui -->|"/navigate_to_unknown_pose"| ft
    gui -->|"/mcp/chat"| mcp
    rviz -->|"/navigate_to_pose"| bt
    mcp -->|"내비게이션 액션"| bt
    mcp -->|"HTTP"| llm
    remote <-->|"MQTT"| broker
    broker <-->|"MQTT"| mqtt
    mqtt -->|"/navigate_to_poses"| bt
```

- **SLAM 과 위치는 밖에서 온다.** `slam_toolbox` 가 `/map` 과 `map → odom` 을, 로봇 bringup 이 `odom → base_footprint` 를 낸다. 스택은 TF 를 내지 않는다. 코드 다섯 곳에서 `map → base_footprint` 를 0.05 s 제한으로 조회만 한다.
- **명령은 한 방향으로 내려가고 상태는 거꾸로 올라온다.** 목표를 받은 `bt_navigator` 가 `/plan_segment` 로 전역 경로를 받아 `/motion_command` 로 내린다. `local_planner` 가 앞 구간을 잘라 `/local_plan` 을 내고, `motion_controller` 가 `/cmd_vel` 을 낸다. 상태는 `/motion_status` 와 `/local_plan_status` 로 올라온다. 명령과 상태는 같은 `command_id` 로 짝을 맞춘다.
- **복구도 같은 길로 간다.** `recovery_server` 는 대기 · 후진 · 회전을 `MotionCommand` 로 만들어 돌려줄 뿐이다. 그 명령을 내보내는 것은 `bt_navigator` 다. 미지 목표 주행도 `/navigate_to_pose` 에 맡긴다.
- **패키지끼리는 ROS 인터페이스로만 이야기한다.** 런타임 패키지 사이에 C++ 링크가 없다. 함께 쓰는 코드는 헤더만 있는 `amr_geometry`(풋프린트 충돌 계산) 하나다. 전역 계획과 컨트롤러가 이것을 쓴다.
- **기동은 lifecycle 매니저가 차례로 한다.** `costmap_server` → `global_planner` → `local_planner` → `motion_controller` → `recovery_server` → `bt_navigator` → `ft_navigator` 순서다. 노드마다 configure 와 activate 를 보내고 200 ms 마다 상태를 확인한다. `spatial_segmenter` 는 매니저를 따로 둔다. `runtime_observation` 은 lifecycle 노드가 아니어서 바로 돈다.
- **운영 도구는 붙였다 뗐다 한다.** Qt 앱과 RViz 브리지는 운영자가 따로 띄운다. MQTT 서버와 AI 명령 처리기는 launch 인자로 켠다. 운영 화면을 맡는 별도 데스크톱 앱 [ros-rcs](/projects/ros-rcs/) 와는 이 MQTT 계약으로 이어진다.

## 실행 환경

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Humble. 브랜치 이름이 `humble/develop/<버전>` 이고, rosdep 설치 스크립트도 `humble` 을 쓴다. |
| 언어 · 빌드 | C++17, `ament_cmake` 패키지 17개, 경고 `-Wall -Wextra -Wpedantic`. launch 파일은 Python. |
| 로봇 | TurtleBot3 Burger 급. 풋프린트는 0.20 m × 0.18 m 직사각형이다. 로봇 bringup 은 이 저장소 밖에 있다. `/scan`, `/odom` 또는 `odom → base_*` TF, `/tf_static` 을 내고 `/cmd_vel` 을 받으면 된다. |
| SLAM | 외부 `slam_toolbox` 의 `online_async_launch.py`, mapping 모드. 설정 파일 `amr_bringup/params/slam_toolbox.yaml` 을 함께 둔다. |
| 라이브러리 | BehaviorTree.CPP v3, Qt 6 (Core · Gui · Widgets), Eclipse Paho MQTT C, libcurl |
| 선택 | MQTT 브로커, Ollama 서버 |
| 시뮬레이터 | 저장소에 시뮬레이터 launch 는 없다. `use_sim_time` 기본값은 `false` 다. 녹화한 rosbag 을 시뮬레이션 시계로 다시 트는 스크립트가 있다. |

터미널 세 개로 띄운다.

```bash
# 1. 로봇 bringup (저장소 밖)
ros2 launch <robot_bringup_package> bringup.launch.py
# 2. SLAM
ros2 launch slam_toolbox online_async_launch.py \
  slam_params_file:=$(ros2 pkg prefix amr_bringup)/share/amr_bringup/params/slam_toolbox.yaml
# 3. 내비게이션
ros2 launch amr_bringup navigation.launch.py
```

`navigation.launch.py` 에서 선택 노드를 켜고 끄는 인자는 네 개다. `use_frontier_navigation` 과 `use_spatial_segmenter` 는 기본으로 켜져 있고, `mqtt` 와 `mcp` 는 꺼져 있다. 파라미터는 `amr_bringup/params/amr.yaml` 한 파일에 노드별로 모았다.

## 타임라인

버전마다 `humble/develop/<x.y.z>` 브랜치를 하나씩 땄다. 버전 브랜치는 55개이고 태그는 없다. 크게 세 시기로 나뉜다.

```mermaid
flowchart LR
    e1["0.1 ~ 0.14<br/>2026-03-16 ~ 04-02<br/>지도 서버 · AMCL-lite 위치 추정<br/>SLAM 매퍼 · 웹 운영 앱을<br/>모두 저장소 안에"]
    e2["0.15 ~ 0.18<br/>04-02 ~ 06-10<br/>SLAM 은 ros-slam-mapper 로<br/>웹 운영 앱은 ros-rcs 로<br/>지도 서버 · 위치 추정은 아직 안에<br/>Qt 6 운영 앱 추가"]
    e3["0.19.x<br/>06-30 ~ 07-15<br/>SLAM · 위치 추정은 slam_toolbox<br/>저장소는 내비게이션만"]
    e1 -->|"0.15.0 · 0.15.2"| e2
    e2 -->|"0.19.0"| e3
```

| 날짜 | 버전 | 내용 |
| --- | --- | --- |
| 2026-03-16 | 0.1.0 | 첫 커밋. A* 전역 계획과 최소 내비게이션 골격 |
| 03-17 ~ 18 | 0.2.0 · 0.2.1 | `NavigateToPose` 오케스트레이션, AMCL-lite 파티클 위치 추정, PID 제어, 라이다 정지, 코스트맵 기반 재계획, RViz 목표 브리지 |
| 03-18 ~ 19 | 0.3.0 · 0.3.1 | lifecycle 매니저, 지도 서버 안의 SLAM-lite 매핑 모드, `amr_costmap_server` |
| 03-19 ~ 23 | 0.4.0 ~ 0.7.2 | 웹 운영 앱 `amr_viz`(React · Three.js), MQTT 원격 운용 브리지 |
| 03-24 ~ 25 | 0.8.0 ~ 0.12.4 | 풋프린트 기준 inflation, 동적 장애물을 지역 코스트맵으로, `amr_recovery_server` 로 복구 분리, `amr_geometry` 로 정확한 풋프린트 충돌 검사, 겹치는 목표 막기 |
| 03-26 ~ 27 | 0.13.0 · 0.13.2 | 전역 · 능동 재위치 추정 실험. 이어 가지 않았다 |
| 03-30 ~ 04-02 | 0.14.0 ~ 0.14.4 | 0.12.4 에서 다시 출발. 포즈 그래프 SLAM `amr_slam_mapper`, raw · refined 임시 지도. release 브랜치와 PR 두 개 |
| 04-02 | 0.15.0 | 저장소 안 SLAM 매퍼를 떼어 내고 외부 [ros-slam-mapper](/projects/ros-slam-mapper/) 의 토픽을 받기 시작 |
| 04-10 ~ 14 | 0.15.1 ~ 0.15.4 | 웹 운영 앱을 지우고 운영 화면은 [ros-rcs](/projects/ros-rcs/) 로. 경유지 액션 `NavigateToPoses`, Nav2 에 맞춘 액션 필드, `amr_runtime_observation`, `amr_mqtt_server` |
| 04-20 ~ 05-07 | 0.15.5 ~ 0.15.12 | `amr_controller_server` 로 지역 계획과 모션 제어를 한 프로세스에. goal checker, 경로 다듬기, 모서리 다듬기, 복구 원인 관측, `amr_rviz`. 0.15.10 에서 0.15.x 를 동결 |
| 05-07 ~ 11 | 0.16.0 ~ 0.16.3 | Qt 6 운영 앱 `amr_visualization`, 지역 탈출을 먼저 시도하는 복구, 복도 · 문 앞 판정 다듬기 |
| 05-11 ~ 06-10 | 0.17.0 ~ 0.18.1 | `DIAGRAMS.md`, TurtleBot3 하드웨어 bringup 을 들여왔다가 다시 밖으로(0.17.2), `AMR_LOG` 구조화 로그와 로그 · rosbag 스크립트(0.17.5), 추종 안정화와 같은 행 직선 계획(0.18.x) |
| 06-30 | 0.19.0 | 외부 `slam_toolbox` 계약으로 전환. `amr_map_server` 와 `amr_localization` 을 지우고 포즈는 TF 로만 |
| 07-01 ~ 03 | 0.19.1 ~ 0.19.3 | 축 정렬 직선 계획, RPP 식 속도 조절, 전 패키지 Doxygen 주석, `amr_mcp_server` 와 AI 패널 |
| 07-07 | 0.19.4 | 미지 목표 내비게이터 `amr_frontier_navigator` |
| 07-09 ~ 15 | 0.19.5 | 공간 분할 오버레이, 미지 목표 주행 안정화. 마지막 커밋 |

0.13.x, 0.15.8, 0.17.3 은 곁가지로 남아 지금 HEAD 의 조상이 아니다.

## 규모

0.19.5 (2026-07-15) 기준으로 센 값이다.

- **커밋** 301개(모든 브랜치), 그중 HEAD 에서 닿는 것 252개. 커밋한 날 39일 (3월 152 · 4월 33 · 5월 57 · 6월 48 · 7월 11).
- **브랜치** 버전 브랜치 55개, release 브랜치 1개. 태그 0개.
- **패키지** 17개. 지나간 것까지 세면 32개. 실행 파일 13개, 선택 노드까지 모두 띄우면 노드 15개.
- **C++** 테스트를 뺀 32,639줄 (`.cpp` 40개 27,667줄, `.hpp` 30개 4,972줄). 큰 패키지는 `amr_controller_server` 6,635줄, `amr_visualization` 6,254줄, `amr_spatial_segmenter` 5,397줄, `amr_bt_navigator` 3,061줄.
- **인터페이스** `amr_msgs` 16개 — 액션 3 · 메시지 7 · 서비스 6.
- **파라미터** `declare_parameter` 507곳. `amr.yaml` 557줄, 노드 10개 블록.
- **launch · 스크립트** launch 파일 8개 482줄, 셸 스크립트 15개 953줄.
- **테스트** GoogleTest 28개 (미지 목표 주행 9 · 공간 분할 19), 테스트 파일 3개 1,151줄.
- **문서** Markdown 22개 1,356줄, `CHANGELOG.rst` 457줄.

## 아직 없는 것

`TODO.md` 와 검증 문서에 스스로 적어 둔 것들이다.

- 로봇 bringup → `slam_toolbox` → 내비게이션 순서로 띄우는 현장 시험.
- `base_footprint` 와 `base_link` 두 로봇 구성에서의 TF 조회 검증.
- 온라인 매핑으로 `/map` 이 바뀌는 동안의 지역 코스트맵 튜닝.
- `/global_costmap` 이 준비되기 전 전역 계획 실패 응답 시험.
- RViz 와 MQTT 기본값을 새 토픽 계약에 맞춰 확인하는 일.
- 시각화용 `/pose` 토픽 퍼블리셔. 지금은 포즈를 TF 로만 얻는다.
- launch 구성 테스트, 문서의 토픽 이름과 `amr.yaml` 을 맞춰 보는 정적 검사.
- 다중 로봇 네임스페이스. 로봇 한 대 계약이 안정된 뒤로 미뤘다.
- 미지 목표 주행의 실제 로봇 검증. 검증 문서에 시나리오 체크리스트는 있지만 상태는 NOT RUN 이다.

## 내 역할

혼자 한 프로젝트다. 커밋 301개가 모두 내 GitHub 계정에서 나왔다. 그중 2개는 release 브랜치로 보낸 PR 을 GitHub 웹에서 병합한 커밋이다. README 를 고친 커밋 하나에는 다른 사람 한 명이 공동 작성자로 올라 있다. 설계, 구현, 버전 브랜치 운영, `CHANGELOG.rst` · README · `DIAGRAMS.md` 정리를 혼자 했다. 커밋 3개(2026-04-13, 액션 인터페이스를 Nav2 에 맞춘 작업과 MQTT 쪽 작업)에 Claude 공동 작성 표시가 있다.

[//]: # "채울 것: 내가 직접 한 일과 AI 도구에 맡긴 일의 경계, 가장 중요했던 설계 판단 한두 개"

## 돌아보며

[//]: # "채울 것: 배운 것, 다시 한다면 다르게 할 것"

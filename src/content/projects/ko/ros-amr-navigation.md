---
title: ros-amr-navigation
summary: ROS 2 Humble용 AMR 내비게이션 스택. navigation2를 설정해 쓰는 대신 코스트맵, 전역·지역 경로 계획, 행동 트리(BT) 내비게이터, 복구, 모션 제어를 C++17로 직접 구현했고, SLAM과 위치 추정은 외부 slam_toolbox에 위임한다.
period: 2026-03 ~ 2026-07
role: 단독 설계·구현
kind: personal
stack: [ROS 2 Humble, C++17, rclcpp_lifecycle, BehaviorTree.CPP v3, slam_toolbox, tf2, Qt 6, Eclipse Paho MQTT C, Ollama, GoogleTest]
order: 3
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-amr-navigation
tab: 개요
tagline: navigation2 없이 C++17로 직접 구현한 ROS 2 Humble용 AMR 내비게이션 스택
contribution: 단독 프로젝트
kpis:
  - value: "301"
    label: 커밋
    note: 전체 브랜치 기준 · 커밋일 39일 · 2026-03 ~ 07
  - value: "32,639줄"
    label: C++ 코드
    note: 테스트 제외 · .cpp 40개 · .hpp 30개
  - value: "17개"
    label: 패키지
    note: 누적 32개 · 전체 기동 시 노드 15개
  - value: "55개"
    label: 버전 브랜치
    note: 0.1.0 ~ 0.19.5, 버전마다 분기
hero:
  kind: video
  src: /projects/amr/drive.webm
  poster: /projects/amr/drive.webp
  alt: RViz2에서 확인한 시뮬레이션 TurtleBot3의 복도 순환 주행
  caption: "RViz2에서 확인한 주행(8배속). 이 스택을 ROS 2 Jazzy 환경에서 코드 수정 없이 빌드해 시뮬레이션 TurtleBot3에 올리고, 사무실 SLAM 지도의 벽면을 세운 Gazebo 월드에서 출발점 기준 0.5m 전진한 뒤 7개 경유점으로 복도 한 바퀴를 순환시켰다. 화면의 지도는 slam_toolbox가 주행 중 실시간으로 매핑한 것이고, 분홍색 띠는 전역·지역 코스트맵, 초록색 화살표는 이동한 오도메트리 궤적이다."
repo:
  href: https://github.com/reidlo5135/ros-amr-navigation
  label: GitHub
---

TurtleBot3 Burger급 로봇을 위한 ROS 2 Humble 내비게이션 스택이다. navigation2를 설정해 쓰지 않고 코스트맵 생성부터 `/cmd_vel` 출력까지 전 과정을 직접 구현했다. 지도와 위치 추정은 외부 `slam_toolbox`가 담당하며, 이 저장소는 그 지도와 TF를 입력받아 경로를 계획하고 로봇을 주행·제어한다. 2026-03-16에 시작해 2026-07-15의 0.19.5까지 버전마다 별도 브랜치를 분기하며 개발했다.

[//]: # "그림: Qt 6 운영 앱 amr_visualization 에서 경유지 경로를 주행하는 장면. 지도, 전역 · 지역 코스트맵, 경로, 오른쪽 상태 패널"

## 01 기획 의도

- **문제** 로봇 bringup과 `slam_toolbox` 사이에서 주행 목표를 받아 로봇을 움직이는 계층이 필요하다. 정적 지도 없이, 지도가 넓어지는 중에도 주행해야 한다.
- **목표** 코스트맵 생성부터 `/cmd_vel` 출력까지를 navigation2 설정 없이 직접 구현한다. 지도가 바뀌면 코스트맵을 재구성하고 TF 조회가 실패해도 노드는 유지되게 한다.
- **제약** 대상은 루트 네임스페이스의 단일 로봇이다. 순차 기동 현장 시험과 미지 목표 주행의 실물 검증은 아직 하지 않았다.

### 무엇을 위한 스택인가

로봇 bringup은 센서와 구동부를 구동하고, `slam_toolbox`는 지도(`/map`)와 `map → odom` 변환을 발행한다. 이 저장소는 그 사이에서 주행 목표를 받아 로봇을 움직이는 내비게이션 계층을 전담한다.

정적 지도를 사전에 만들어둘 필요가 없다. `slam_toolbox`가 지도를 확장해 나가는 동안에도 최신 `/map`을 기준으로 주행할 수 있도록 기동 순서에 유연하게 대응하게 설계했다. 지도가 아직 수신되지 않으면 코스트맵 노드가 대기하고, 지도의 크기·원점·해상도가 변경되면 최신 메시지로 코스트맵을 재구성한다. TF 조회가 일시적으로 실패하더라도 해당 요청만 실패 처리하고 노드는 계속 유지된다.

운영자는 Qt 6 데스크톱 앱이나 RViz2로 주행 목표를 지시하며, 원격 앱은 MQTT를 통해 연동된다. 대상은 단일 로봇이며 모든 노드는 루트 네임스페이스에서 실행된다.

[//]: # "채울 것: navigation2 를 설정해 쓰지 않고 직접 짠 이유"

### 범위와 제약 — 아직 구현·검증되지 않은 항목

`TODO.md`와 검증 문서에 기록해 둔 후속 과제들이다.

- 로봇 bringup → `slam_toolbox` → 내비게이션 순차 기동 현장 시험.
- `base_footprint`와 `base_link` 두 로봇 구성에서의 TF 조회 검증.
- 온라인 매핑으로 `/map`이 동적 갱신되는 동안의 지역 코스트맵 튜닝.
- `/global_costmap` 준비 완료 전 전역 경로 계획 실패 응답 시험.
- RViz와 MQTT 기본 설정의 신규 토픽 계약 호환 확인.
- 시각화용 `/pose` 토픽 퍼블리셔 추가 (현재는 TF로만 포즈 조회).
- launch 구성 테스트 및 문서 토픽명과 `amr.yaml` 간 정적 일치 검사.
- 멀티 로봇 네임스페이스 지원 (단일 로봇 계약 안정화 이후로 연기).
- 미지 목표 주행의 실물 로봇 검증 (검증 문서에 시나리오 체크리스트는 작성했으나 상태는 `NOT RUN`).

## 02 설계 의도

```mermaid
flowchart LR
    operator["운영자"]
    remote["원격 운영 앱<br/>예: ros-rcs"]
    broker["MQTT 브로커"]
    llm["Ollama<br/>로컬 LLM"]
    subgraph extBox["저장소 외부"]
        bringup["로봇 bringup<br/>TurtleBot3급"]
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

- **SLAM과 위치 추정은 외부에서 공급받는다.** `slam_toolbox`가 `/map`과 `map → odom`을, 로봇 bringup이 `odom → base_footprint`를 발행한다. 스택 자체는 TF를 발행하지 않으며 코드 5곳에서 `map → base_footprint`를 0.05초 타임아웃으로 조회만 한다.
- **명령은 하향식으로 전달되고 상태는 상향식으로 회신된다.** 목표를 받은 `bt_navigator`가 `/plan_segment`로 전역 경로를 요청해 `/motion_command`로 내려보내면 `local_planner`가 전방 구간을 다듬어 `/local_plan`을 발행하고 `motion_controller`가 `/cmd_vel`을 출력한다. 상태는 `/motion_status`와 `/local_plan_status`로 올라오며 명령과 상태는 동일한 `command_id`로 매칭한다.
- **복구 동작도 동일한 파이프라인을 따른다.** `recovery_server`는 대기·후진·회전을 `MotionCommand`로 생성해 반환할 뿐이며, 실제 발행은 `bt_navigator`가 수행한다. 미지 목표 주행 역시 `/navigate_to_pose`에 위임한다.
- **패키지 간 통신은 ROS 인터페이스로만 이루어진다.** 런타임 패키지 사이에 직접적인 C++ 링크 의존성이 없다. 공용 코드는 헤더 전용 패키지 `amr_geometry`(풋프린트 충돌 계산) 하나뿐이며 전역 계획기와 컨트롤러가 공유한다.
- **기동은 Lifecycle 매니저가 순차 제어한다.** `costmap_server` → `global_planner` → `local_planner` → `motion_controller` → `recovery_server` → `bt_navigator` → `ft_navigator` 순으로 configure와 activate를 호출하고 200ms마다 상태를 확인한다. `spatial_segmenter`는 별도 매니저를 두며, `runtime_observation`은 일반 노드여서 즉시 실행된다.
- **운영 도구는 모듈형으로 탈부착할 수 있다.** Qt 앱과 RViz 브리지는 운영자가 별도로 실행하며, MQTT 서버와 AI 명령 처리기는 launch 인자로 활성화한다. 별도 운영 콘솔 [ros-rcs](/projects/ros-rcs/)와는 이 MQTT 계약으로 연동된다.

### 핵심 구현 원칙

- navigation2 패키지에 일절 의존하지 않는다. `package.xml`과 `CMakeLists.txt`에 `nav2` 의존성이 없고 navigation2 헤더를 include하는 곳도 없다.
- 액션·서비스·메시지 16종을 자체 패키지 `amr_msgs`에 정의했다. 단, 액션 이름(`/navigate_to_pose`, `/navigate_to_poses`)과 결과·피드백 필드는 navigation2 규격에 호환되도록 맞췄다.
- 스택 내부에서는 TF를 직접 발행하지 않으며 `map → base_footprint` 변환만 조회한다.
- 코어 노드는 대부분 Lifecycle 노드로 구현했고, 자체 Lifecycle 매니저가 정해진 순서대로 기동한다.

패키지·노드·인터페이스 계약·TF·런치 구성은 [시스템 설계](/projects/ros-amr-navigation-design/) 탭, 코스트맵·경로 계획·모션 제어·복구 정책은 [주행 알고리즘](/projects/ros-amr-navigation-algorithms/) 탭, 화면 정의·RViz 연결·MQTT 로봇 API·AI 명령 처리기는 [화면 · 연동](/projects/ros-amr-navigation-client/) 탭에 정리했다.

### 결정 기록

#### SLAM과 위치 추정의 외부 위임
- **결정 질문** 지도 작성과 위치 추정을 저장소 안에 둘 것인가, 외부 `slam_toolbox`에 맡길 것인가?
- **검토 대안** 0.18까지 저장소 안의 지도 서버 `amr_map_server`와 AMCL-lite 위치 추정 `amr_localization`을 썼고, 0.14의 포즈 그래프 SLAM `amr_slam_mapper`와 0.15의 외부 `ros-slam-mapper`를 거쳤다.
- **선택 근거** 예전 위치 추정 노드를 함께 돌리면 `slam_toolbox`가 발행하는 `map → odom`이 중복되므로, 0.19.0에서 둘을 제거하고 저장소를 내비게이션에 집중시켰다.
- **감수한 트레이드오프** 포즈를 TF로만 조회해 시각화용 `/pose` 퍼블리셔가 후속 과제로 남았고, bringup → `slam_toolbox` → 내비게이션 순차 기동은 현장 시험 전이다.

#### 코스트맵의 단일 소유와 고정 레이어
- **결정 질문** 장애물 정보를 누가 해석하고, 코스트맵 레이어를 어떤 구조로 둘 것인가?
- **검토 대안** 0.3.1 이전에는 전역 계획기가 원지도를 직접 인플레이션하고 지역 계획기가 원 스캔을 직접 해석했다. 범용 플러그인 구조도 대안이었으나 쓰지 않았다.
- **선택 근거** 0.3.1 책임 분리에서 원지도·원 스캔 해석을 `amr_costmap_server` 한 곳에 모으고 계획기들은 결과 코스트맵만 쓰게 했다. 레이어도 셋으로 고정해 동작을 단순하고 예측 가능하게 했다.

#### AI 명령 처리기의 실행 범위
- **결정 질문** 운영자의 자연어 문장 가운데 무엇을 실제 로봇 동작으로 실행할 것인가?
- **검토 대안** 자연어로 `/cmd_vel` 직접 속도 명령을 내는 경로. `enable_direct_cmd_vel`로 남겼지만 기본으로 끄고 내비게이션 액션을 우선한다.
- **선택 근거** 규칙 기반 해석에 일치하는 문장만 정의된 ROS 동작으로 매핑하고, 모르거나 모호한 요청은 로봇 명령으로 실행하지 않기 위해서다.
- **감수한 트레이드오프** 규칙에 맞지 않는 문장은 실행되지 않고 로컬 Ollama의 텍스트 안내만 받는다.

## 03 구현 과정

### 코스트맵

`amr_costmap_server`가 전역·지역 코스트맵 두 장을 모두 생성한다. 타이머 폴링 없이 메시지 이벤트 기반으로 동작하며, `/map` 수신 시 전역 코스트맵을, `/scan` 수신 시 지역 코스트맵을 갱신한다. 장애물 주변은 로봇 풋프린트(0.20m × 0.18m 직사각형, 여유 0.02m)를 기준으로 인플레이션(안전 반경 확장) 처리한다. 스캔에 감지된 동적 장애물은 로봇 주변 2.5m 창의 지역 코스트맵에만 반영하고, 지도에 이미 존재하는 벽은 중복 마킹하지 않는다. 범용 플러그인 구조 대신 3개 레이어를 코드에 고정해 단순성과 예측 가능성을 높였다.

### 전역 경로 계획

`amr_global_planner`는 전역 코스트맵 위에서 8방향 격자 A* 탐색을 수행한다. 방향 전환 시 페널티를 부여하고 대각선 이동으로 모서리를 침범하지 못하도록 제한했다. 탐색 노드를 확장할 때마다 풋프린트 다각형 전체로 충돌 검사를 수행한다. 출발지와 목표지가 거의 같은 행이나 열에 있고 직선 시야가 확보된 경우에는 A* 대신 직선 경로를 생성한다. 단일 구간 계획은 `/plan_segment`, 다중 경유지 경로는 `/plan_route` 서비스로 제공한다.

### 지역 계획과 모션 제어

`amr_controller_server` 단일 프로세스 안에 두 개의 Lifecycle 노드를 배치했으며, 둘 다 100ms 주기로 동작한다.

- **`local_planner`** — 전역 경로에서 로봇 전방 구간을 잘라 다듬는다. 중복 점을 제거하고 보간하며, 시야가 트인 지점은 건너뛰고 모서리를 완만하게 라운딩한다. 다듬은 경로에서 충돌이 감지되면 보정 전 경로로 폴백한다. 상태 판정은 4가지 결정 코드(정상, 목표 근처 막힘, 전역 재계획 필요, 완전히 막힘)로 반환한다.
- **`motion_controller`** — 전방 목표점을 선택해 추종하는 Pure Pursuit 방식을 기반으로 곡률·목표 접근·장애물 거리에 따른 RPP(Regulated Pure Pursuit) 감속을 적용한다. 최종 속도는 PID 제어와 가감속 제한을 거쳐 `/cmd_vel`로 발행한다. 정면 20° 부채꼴 반경 0.22m 이내에 스캔 점이 3개 이상 감지되면 즉시 정지하며, 4초 동안 이동 거리가 3cm 미만이면 정체(Stuck) 상태로 판단한다.

navigation2의 `controller_server`나 RPP 플러그인은 사용하지 않는다.

### 행동 트리 내비게이터와 복구

`amr_bt_navigator`가 `/navigate_to_pose`(단일 목표)와 `/navigate_to_poses`(다중 경유지) 액션을 제공한다. 한 번에 하나의 목표만 수락하며 BehaviorTree.CPP v3 기반 트리 두 개로 동작한다. `PlanAndDispatch`는 전역 경로를 생성해 `/motion_command`를 전달하고, `MonitorExecution`은 100ms마다 취소·도착·차단 상태를 감시한다.

주행이 막히면 보고 주체에 따라 복구 전략을 선택한다. 지역 계획기가 완전 차단을 보고하면 탈출 경로를 1회 요청하고, 모션 제어기가 차단이나 정체를 보고하면 대기 → 후진 → 제자리 회전 순으로 복구 단계를 높인다. 복구 완료 후에는 현재 위치에서 전역 경로를 다시 계획하며, 복구 시도가 4회에 도달하면 목표를 중단한다. 대기·후진·회전 명령 생성은 `amr_recovery_server`가 담당한다.

### 미지 목표 주행

`amr_frontier_navigator`는 아직 지도에 매핑되지 않은 미지 영역의 좌표를 목표로 수신한다(`/navigate_to_unknown_pose`). 자율 탐사가 아니라 사용자가 지정한 미지 목표 도달을 목표로 한다. 목표 지점이 이미 알려진 빈 공간이면 그대로 `/navigate_to_pose`로 넘기고, 미지 영역이면 목표 반경 3.0m 내에서 장애물과 0.20m 이상 떨어진 빈칸을 경유 목표로 선정한다. 근처에 적합한 후보가 없으면 지도 전체에서 미지 영역과 맞닿은 프런티어 빈칸으로 탐색 범위를 넓히며, 각 후보는 `/plan_segment`로 도달 가능 여부를 검증한다. 이동 중 지도가 확장되어 원래 목표가 알려진 영역이 되면 경유 목표를 취소하고 사용자가 지정한 방향을 유지한 채 원래 목표로 전환한다. 최대 8회까지 반복하며 `/motion_command`를 직접 발행하지 않는다. 기본 활성화 상태다.

### 공간 분할 오버레이

`amr_spatial_segmenter`는 `/map`을 5초 주기로 읽어 복도·열린 공간·문 후보를 규칙 기반으로 분류해 마커와 `SpatialSegmentArray`로 발행한다. 시각화 오버레이 용도이며 경로 계획에는 참조하지 않는다. 기본 활성화 상태다.

### 런타임 관측과 로그

`amr_runtime_observation`은 명령·상태·액션 토픽을 200ms마다 취합해 현재 상태를 `tracking`, `goal_approach`, `recovery_required`, `motion_blocked` 등으로 판정하고 JSON 요약 및 상태 변화 이벤트를 발행한다. 모든 코어 노드는 `AMR_LOG schema=v1` 단일 행 포맷으로 구조화 로그를 남기며, 로그 필터링 스크립트와 3가지 rosbag 녹화 프로필(토픽 6개·14개·전체)을 제공한다.

### 운영 도구와 연동

| 패키지 | 하는 일 | 실행 방법 |
| --- | --- | --- |
| `amr_visualization` | Qt 6 데스크톱 운영 앱. 지도·코스트맵·경로·스캔·TF를 시각화하고, 지도 드래그로 경유지 주행을 지시하며 화면 조이스틱으로 `/cmd_vel`을 발행한다. AI 모드에서는 채팅 패널로 `amr_mcp_server`에 요청한다. | 별도 실행 |
| `amr_rviz` | RViz2 설정 및 RViz 목표 도구 입력을 내비게이션 액션으로 변환하는 `rviz_bridge` | 별도 실행 |
| `amr_mqtt_server` | ROS 토픽 21개를 MQTT JSON으로 발행하고, MQTT 명령 9종을 ROS 발행·서비스 호출·`NavigateToPoses` 액션으로 변환한다. 토픽은 `<root>/<robot_id>/...` 하위에 배치한다. | `mqtt:=true` |
| `amr_mcp_server` | AI 명령 처리기. 자연어를 규칙 기반으로 먼저 해석해 정의된 ROS 동작으로 매핑하고, 일치하는 규칙이 없을 때만 로컬 Ollama에 질의한다. LLM 응답은 안내 표시만 하며 직접 실행하지 않는다. `/cmd_vel` 직접 발행은 기본 비활성화되어 있다. | `mcp:=true` |

패키지명의 MCP는 Mission/Command Processor의 약자이며 Model Context Protocol과는 무관하다.

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Humble. 브랜치명이 `humble/develop/<버전>`이며 rosdep 설치 스크립트도 `humble` 기준이다. |
| 언어·빌드 | C++17, `ament_cmake` 패키지 17개, 컴파일 경고 `-Wall -Wextra -Wpedantic`. launch 파일은 Python. |
| 로봇 | TurtleBot3 Burger급. 풋프린트는 0.20m × 0.18m 직사각형이며 로봇 bringup은 저장소 외부에 있다. `/scan`, `/odom` 또는 `odom → base_*` TF, `/tf_static`을 발행하고 `/cmd_vel`을 수신하면 동작한다. |
| SLAM | 외부 `slam_toolbox`의 `online_async_launch.py`(mapping 모드). 설정 파일 `amr_bringup/params/slam_toolbox.yaml`을 함께 제공한다. |
| 라이브러리 | BehaviorTree.CPP v3, Qt 6 (Core·Gui·Widgets), Eclipse Paho MQTT C, libcurl |
| 선택 연동 | MQTT 브로커, Ollama 서버 |
| 시뮬레이터 | 저장소 내 시뮬레이터 launch는 없으며 `use_sim_time` 기본값은 `false`다. 녹화된 rosbag을 시뮬레이션 시계로 재생하는 스크립트를 제공한다. |

터미널 3개에서 순차 기동한다.

```bash
# 1. 로봇 bringup (저장소 외부)
ros2 launch <robot_bringup_package> bringup.launch.py
# 2. SLAM
ros2 launch slam_toolbox online_async_launch.py \
  slam_params_file:=$(ros2 pkg prefix amr_bringup)/share/amr_bringup/params/slam_toolbox.yaml
# 3. 내비게이션
ros2 launch amr_bringup navigation.launch.py
```

`navigation.launch.py`에서 선택 노드를 제어하는 인자는 4개다. `use_frontier_navigation`과 `use_spatial_segmenter`는 기본 활성화되어 있고, `mqtt`와 `mcp`는 비활성화 상태다. 파라미터는 `amr_bringup/params/amr.yaml` 단일 파일에 노드별로 모아 관리한다.

### 마일스톤

버전마다 `humble/develop/<x.y.z>` 브랜치를 분기해 총 55개 버전 브랜치를 운용했다(Git 태그 없음). 개발 흐름은 크게 세 시기로 나뉜다.

```mermaid
flowchart LR
    e1["0.1 ~ 0.14<br/>2026-03-16 ~ 04-02<br/>지도 서버 · AMCL-lite 위치 추정<br/>SLAM 매퍼 · 웹 운영 앱을<br/>모두 단일 저장소에 통합"]
    e2["0.15 ~ 0.18<br/>04-02 ~ 06-10<br/>SLAM은 ros-slam-mapper로<br/>웹 운영 앱은 ros-rcs로 분리<br/>지도 서버 · 위치 추정은 내부 유지<br/>Qt 6 운영 앱 추가"]
    e3["0.19.x<br/>06-30 ~ 07-15<br/>SLAM · 위치 추정은 slam_toolbox로 위임<br/>저장소는 내비게이션에 집중"]
    e1 -->|"0.15.0 · 0.15.2"| e2
    e2 -->|"0.19.0"| e3
```

- **2026-03-16 · 0.1.0** — 첫 커밋. A* 전역 계획기와 최소 내비게이션 골격
- **04-02 · 0.15.0** — 내부 SLAM 매퍼를 분리하고 외부 [ros-slam-mapper](/projects/ros-slam-mapper/) 토픽 구독으로 전환
- **04-10 ~ 14 · 0.15.1 ~ 0.15.4** — 웹 운영 앱을 제거하고 운영 화면을 [ros-rcs](/projects/ros-rcs/)로 분리
- **06-30 · 0.19.0** — 외부 `slam_toolbox` 계약으로 전환. `amr_map_server`와 `amr_localization`을 제거하고 포즈는 TF로만 조회
- **07-09 ~ 15 · 0.19.5** — 공간 분할 오버레이, 미지 목표 주행 안정화 (마지막 커밋)

<details>
<summary>전체 타임라인 (16개 항목)</summary>

| 날짜 | 버전 | 내용 |
| --- | --- | --- |
| 2026-03-16 | 0.1.0 | 첫 커밋. A* 전역 계획기와 최소 내비게이션 골격 |
| 03-17 ~ 18 | 0.2.0 · 0.2.1 | `NavigateToPose` 오케스트레이션, AMCL-lite 파티클 위치 추정, PID 제어, 라이다 정지, 코스트맵 기반 재계획, RViz 목표 브리지 |
| 03-18 ~ 19 | 0.3.0 · 0.3.1 | Lifecycle 매니저, 지도 서버 내 SLAM-lite 매핑 모드, `amr_costmap_server` |
| 03-19 ~ 23 | 0.4.0 ~ 0.7.2 | 웹 운영 앱 `amr_viz`(React·Three.js), MQTT 원격 운용 브리지 |
| 03-24 ~ 25 | 0.8.0 ~ 0.12.4 | 풋프린트 기준 인플레이션, 동적 장애물 지역 코스트맵 분리, `amr_recovery_server` 분리, `amr_geometry` 정밀 풋프린트 충돌 검사, 중복 목표 차단 |
| 03-26 ~ 27 | 0.13.0 · 0.13.2 | 전역·능동 재위치 추정 실험 (이후 본선에 미반영) |
| 03-30 ~ 04-02 | 0.14.0 ~ 0.14.4 | 0.12.4 기준으로 재분기. 포즈 그래프 SLAM `amr_slam_mapper`, raw·refined 임시 지도. release 브랜치 및 PR 2건 |
| 04-02 | 0.15.0 | 내부 SLAM 매퍼를 분리하고 외부 [ros-slam-mapper](/projects/ros-slam-mapper/) 토픽 구독으로 전환 |
| 04-10 ~ 14 | 0.15.1 ~ 0.15.4 | 웹 운영 앱을 제거하고 운영 화면을 [ros-rcs](/projects/ros-rcs/)로 분리. 경유지 액션 `NavigateToPoses`, navigation2 호환 액션 필드, `amr_runtime_observation`, `amr_mqtt_server` |
| 04-20 ~ 05-07 | 0.15.5 ~ 0.15.12 | `amr_controller_server`로 지역 계획과 모션 제어를 단일 프로세스 통합. goal checker, 경로·모서리 보정, 복구 원인 관측, `amr_rviz`. 0.15.10에서 0.15.x 동결 |
| 05-07 ~ 11 | 0.16.0 ~ 0.16.3 | Qt 6 운영 앱 `amr_visualization`, 지역 탈출 우선 복구 전략, 복도·문 앞 판정 고도화 |
| 05-11 ~ 06-10 | 0.17.0 ~ 0.18.1 | `DIAGRAMS.md`, TurtleBot3 하드웨어 bringup 편입 후 재분리(0.17.2), `AMR_LOG` 구조화 로그 및 로그·rosbag 스크립트(0.17.5), 추종 안정화 및 동일 행 직선 계획(0.18.x) |
| 06-30 | 0.19.0 | 외부 `slam_toolbox` 계약으로 전환. `amr_map_server`와 `amr_localization`을 제거하고 포즈는 TF로만 조회 |
| 07-01 ~ 03 | 0.19.1 ~ 0.19.3 | 축 정렬 직선 계획, RPP 방식 속도 제어, 전 패키지 Doxygen 주석 정비, `amr_mcp_server` 및 AI 패널 |
| 07-07 | 0.19.4 | 미지 목표 내비게이터 `amr_frontier_navigator` |
| 07-09 ~ 15 | 0.19.5 | 공간 분할 오버레이, 미지 목표 주행 안정화 (마지막 커밋) |

0.13.x, 0.15.8, 0.17.3은 분기 브랜치로만 남아 현재 HEAD의 조상 커밋에는 포함되지 않는다.

</details>

### 규모

0.19.5(2026-07-15) 기준으로 집계한 수치다.

- **커밋** 301개(전체 브랜치 기준), 그중 HEAD에서 도달 가능한 커밋 252개. 커밋일 39일 (3월 152·4월 33·5월 57·6월 48·7월 11).
- **브랜치** 버전 브랜치 55개, release 브랜치 1개, 태그 0개.
- **패키지** 현재 17개(누적 32개). 실행 파일 13개, 선택 노드 포함 전체 기동 시 노드 15개.
- **C++** 테스트 제외 32,639줄 (`.cpp` 40개 27,667줄, `.hpp` 30개 4,972줄). 주요 패키지: `amr_controller_server` 6,635줄, `amr_visualization` 6,254줄, `amr_spatial_segmenter` 5,397줄, `amr_bt_navigator` 3,061줄.
- **인터페이스** `amr_msgs` 16종 — 액션 3·메시지 7·서비스 6.
- **파라미터** `declare_parameter` 507곳. `amr.yaml` 557줄, 노드 10개 블록.
- **launch·스크립트** launch 파일 8개 482줄, 셸 스크립트 15개 953줄.
- **테스트** GoogleTest 28개(미지 목표 주행 9·공간 분할 19), 테스트 파일 3개 1,151줄.
- **문서** Markdown 22개 1,356줄, `CHANGELOG.rst` 457줄.

## 내 역할

단독으로 진행한 프로젝트이며 301개 커밋 모두 본인 GitHub 계정으로 작성했다. 그중 2건은 release 브랜치 PR을 GitHub 웹에서 병합한 커밋이며, README 수정 커밋 1건에 공동 작성자 1명이 포함되어 있다. 설계·구현·버전 브랜치 운영·`CHANGELOG.rst`·README·`DIAGRAMS.md` 정리를 모두 단독 수행했으며, 커밋 3건(2026-04-13, 액션 인터페이스 navigation2 호환화 및 MQTT 작업)에 Claude 공동 작성 표시가 있다.

[//]: # "채울 것: 내가 직접 한 일과 AI 도구에 맡긴 일의 경계, 가장 중요했던 설계 판단 한두 개"

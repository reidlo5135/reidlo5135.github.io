---
title: ros-follow-navigation
summary: LiDAR의 LaserScan 하나만으로 주변 물체를 찾고, 고른 물체를 정한 거리만큼 떨어져 따라가는 ROS 2 Humble 패키지 묶음. navigation2·SLAM·지도 없이 스캔마다 반응하는 국소 추종 주행이다.
period: 2026-07
role: 혼자 설계·구현
kind: personal
stack: [ROS 2 Humble, C++17, rclcpp, rclcpp_action, Qt 6 Widgets, ament_cmake, colcon, GoogleTest, Python launch, TurtleBot3 Burger]
order: 4
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-follow-navigation
tab: 개요
tagline: LaserScan 하나로 물체를 찾아 정한 거리만큼 떨어져 따라가는 ROS 2 Humble 패키지 묶음
contribution: 단독 프로젝트
kpis:
  - value: "3,251줄"
    label: C++
    note: 소스 2,814줄 · 테스트 437줄
  - value: "6개"
    label: 패키지
    note: 노드 4개 · _core 라이브러리 3개 · 메시지 4개 · 액션 1개
  - value: "63개"
    label: ROS 파라미터
    note: 검출 24 · 대상 고정 13 · 제어 20 · 조작 화면 6
hero:
  kind: diagram
repo:
  href: https://github.com/reidlo5135/ros-follow-navigation
  label: GitHub
---

TurtleBot3 Burger의 LDS-03 LiDAR가 내는 `sensor_msgs/msg/LaserScan` 하나만으로 주변 물체를 찾고, 운영자가 고른 물체를 정한 거리만큼 떨어져 따라가게 하는 ROS 2 Humble 패키지 묶음이다. navigation2, SLAM, 지도, 전역 경로 계획, PCL에 기대지 않는다. 패키지 여섯 개와 노드 네 개로 이루어진다.

README에는 이 구현 작업에서 빌드·컴파일·테스트 명령을 실행하지 않았다고 적혀 있다. 테스트 34개도 작성만 되어 있고 통과 여부는 모른다. 이 페이지의 동작 설명은 모두 코드를 읽고 정리한 것이다. 로봇이나 시뮬레이터에서 돌려 확인한 결과가 아니다.

## 01 기획 의도

- **문제** 로봇이 앞에 있는 물체 하나를 일정한 거리를 두고 따라가야 한다. 위치 추정·지도 없이 LiDAR `LaserScan` 하나만 쓴다.
- **목표** 스캔이 들어올 때마다 물체를 다시 찾고 바로 속도를 정해, 운영자가 고른 물체를 취소하거나 대상을 잃어 중단될 때까지 따라간다.
- **제약** 기하학적 클러스터만 따라가고 사람을 분류하지 않는다. 안전 인증된 충돌 방지 기능이 아니며, 빌드·테스트는 실행하지 않았다.

### 무엇을 위한 패키지인가

로봇이 앞에 있는 물체 하나를 일정한 거리를 두고 따라가게 하는 것이 목표다. 위치 추정도 지도도 쓰지 않는다. 스캔 한 장이 들어올 때마다 물체를 다시 찾고, 그 결과로 바로 속도를 정한다. README는 이것을 독립적인 reactive local navigation이라고 부른다.

쓰는 사람은 운영자다. 조작 화면에서 물체를 눌러 고르고 추종을 시작하고 멈춘다. 화면 없이 `ros2 action send_goal`로 goal을 보내도 된다.

코드가 따라가는 것은 기하학적 클러스터다. 사람을 분류하지 않는다. README는 안전 인증된 충돌 방지 기능이 아니라고 먼저 밝힌다. 기본 출력이 `/cmd_vel`이므로 처음에는 바퀴를 띄우거나 비상 정지가 되는 곳에서 검증하라고 적었다.

추종에는 자동 완료 조건이 없다. 취소하거나 대상을 잃어 중단될 때까지 계속 따라간다.

### 범위와 제약 — 아직 없는 것

README의 제한사항과 다음 개선 후보에 적힌 것들이다.

- **빌드·테스트 실행.** README는 빌드·컴파일·테스트 명령을 실행하지 않았다고 적었다.
- **의미 분류.** 클러스터가 사람인지 의자인지 벽 조각인지 구분하지 못한다. 다리 쌍·사람 분류기가 다음 후보다.
- **최적 할당.** 탐욕적 최근접 연결이라 물체가 엇갈리거나 몰리면 ID가 바뀔 수 있다. Hungarian 할당이 다음 후보다.
- **칼만 필터.** 지금은 중심점 차분, EMA, 등속 예측뿐이다.
- **인증된 안전 기능.** 안전 감시는 검출된 클러스터만 본다. 원시 스캔 기반 충돌 감시가 다음 후보다.
- **오도메트리·TF·지도.** 완전히 국소적인 반응형 제어기다.
- **원형 스캔 경계 병합의 일반화.** 인덱스 0과 마지막 유효 인덱스가 실제 스캔 양 끝에 있을 때만 합친다.
- **파라미터 동적 변경.** 동적 파라미터 콜백이 다음 후보다.
- **통합 테스트.** rosbag 기반 통합 테스트가 다음 후보다. GUI 렌더링은 단위 테스트 대상이 아니다.

## 02 설계 의도

### 한눈에 보는 구조

```mermaid
flowchart LR
    lidar["LDS-03 LiDAR 드라이버"]
    user["운영자"]
    cli["ros2 CLI"]
    subgraph stackBox["follow_bringup이 띄우는 노드 4개"]
        objsrv["follow_object_server<br/>검출·ID 추적"]
        nav["follow_navigator<br/>대상 고정·재획득"]
        ctrl["follow_controller_server<br/>P 제어·안전 장치"]
        viz["follow_visualization<br/>Qt6 조작 화면"]
    end
    robotBase["TurtleBot3 Burger 구동부"]
    rviz["RViz · 선택"]

    lidar -->|"/scan"| objsrv
    lidar -->|"/scan"| viz
    objsrv -->|"/follow/objects"| nav
    objsrv -->|"/follow/objects"| ctrl
    objsrv -->|"/follow/objects"| viz
    objsrv -.->|"/follow/object_markers"| rviz
    user --> viz
    viz -->|"FollowObject 액션·/follow/stop"| nav
    cli -.->|"FollowObject 액션·/follow/stop"| nav
    nav -->|"/follow/target_command"| ctrl
    nav -->|"/follow/target_state"| viz
    ctrl -->|"/cmd_vel"| robotBase
```

| 패키지 | 하는 일 |
| --- | --- |
| `follow_msgs` | 메시지 4개(`DetectedObject`, `DetectedObjectArray`, `TargetCommand`, `TargetState`)와 액션 1개(`FollowObject`) |
| `follow_object_server` | 스캔 전처리, 클러스터링, 물체 ID 추적 |
| `follow_navigator` | `FollowObject` 액션 서버, 대상 고정·재획득, goal 수명 관리 |
| `follow_controller_server` | P 제어, 가속 제한, 안전 영역, 명령 감시 |
| `follow_visualization` | Qt6 조작 화면. 액션·정지 클라이언트 |
| `follow_bringup` | 런치 파일 2개와 기본 파라미터 YAML |

- **노드마다 한 단계를 맡는다.** 스캔 → 물체 → 대상 명령 → 속도 순으로 흐른다. `/cmd_vel`을 내는 노드는 `follow_controller_server` 하나다. navigator는 속도를 직접 내지 않고, 제어 서버에는 `TargetCommand`만 보낸다.
- **좌표계는 LaserScan 하나다.** TF, 오도메트리, 지도를 쓰지 않는다. 물체·대상 메시지는 스캔의 프레임을 그대로 쓴다.
- **로직과 노드를 나눴다.** 검출·추적·대상 고정·제어 로직은 세 패키지가 각자 `_core` 라이브러리의 일반 C++ 클래스로 두고, 노드는 그것을 감싸기만 한다. 단위 테스트는 `_core`만 링크한다.
- **설정은 파일 하나에 모았다.** 노드 네 개의 파라미터 63개가 `follow_navigation.yaml`에 노드별 섹션으로 들어 있다. 잘못된 값은 노드가 시작할 때 걸러져 그 노드가 종료된다.
- **`/cmd_vel`은 다시 읽힌다.** navigator는 그것을 액션 피드백에, 조작 화면은 현재 명령 표시에 쓴다.

인터페이스·인식·대상 선택과 잠금·추종 제어·시나리오는 [설계 · 알고리즘](/projects/ros-follow-navigation-design/) 탭, 조작 화면의 영역·패널·화면 상태는 [화면 정의](/projects/ros-follow-navigation-client/) 탭에 정리했다.

### 결정 기록

#### 스캔마다 반응하는 국소 추종
- **결정 질문** 물체 추종을 지도·위치 추정 위에서 할 것인가, 스캔 한 장마다 반응하는 국소 제어로 할 것인가?
- **검토 대안** navigation2, SLAM, 지도, 전역 경로 계획이나 기존 AMR 패키지에 기대는 구성. README가 이것들에 의존하지 않는다고 밝힌다.
- **선택 근거** 스캔마다 물체를 다시 찾고 그 결과로 바로 속도를 정하면 `/scan` 입력 하나로 독립적으로 돈다.
- **감수한 트레이드오프** 오도메트리·TF·지도를 쓰지 않는 완전한 국소 반응형 제어기라, 모든 위치·거리·방위가 LiDAR 프레임 기준 하나뿐이다.

#### 비용순 탐욕 배정으로 ID 잇기
- **결정 질문** 스캔마다 새로 나오는 클러스터에 이전 물체의 ID를 어떻게 이어 붙일 것인가?
- **검토 대안** Hungarian 할당과 칼만 필터. 둘 다 다음 개선 후보로 남겼다.
- **선택 근거** 등속 예측 위치와 폭 차이로 후보를 거른 뒤 비용이 낮은 짝부터 이어, 한 트랙이나 한 검출이 두 번 쓰이지 않게 하고 잘못된 ID 연결을 줄인다. 세 번 연속 잡힌 물체만 공개 ID를 받는다.
- **감수한 트레이드오프** 물체가 엇갈리거나 몰리면 ID가 바뀔 수 있다.

#### 로직을 `_core` 라이브러리로 분리
- **결정 질문** 검출·추적·대상 고정·제어 로직을 ROS 노드와 어떻게 묶을 것인가?
- **선택 근거** 로직을 ROS 노드 없는 일반 C++ 클래스로 떼어 두면 노드를 띄우지 않고 GoogleTest로 로직만 시험할 수 있다. 노드는 얇은 래퍼로 남는다.
- **감수한 트레이드오프** 노드 사이 흐름과 GUI 렌더링은 단위 테스트 밖에 있다. rosbag 기반 통합 테스트는 다음 후보다.

## 03 구현 과정

### 물체 검출과 ID 추적

`follow_object_server`가 스캔마다 한 번 돈다. 0.15–3.0m 안의 점만 남기고, 빔 인덱스가 두 칸 안이고 서로 가까운 점끼리 이어 클러스터를 만든다. 점 수(3–30개), 양 끝 폭(0.03–0.45m), 방사 방향 깊이(0.25m 이하)로 벽 조각 같은 것을 거른다. 360° 스캔의 처음과 끝에서 이어지는 두 클러스터는 하나로 합친다.

추적기는 등속 모델로 다음 위치를 예측하고, 비용이 낮은 짝부터 차례로 잇는다. 세 번 연속 잡혀야 공개 ID를 받는다. 잠깐 놓친 물체는 두 프레임까지 예측 위치로 계속 내보낸다. 결과는 `/follow/objects`로 나가고, RViz용 `/follow/object_markers`도 함께 발행한다.

`DetectedObject.confidence`는 사람일 확률이 아니다. 점 수, 폭, 연결 거리, 연속 검출 횟수, 놓침 여부를 섞은 추적 안정도다.

### 대상 고정과 재획득

`follow_navigator`가 `FollowObject` 액션과 `/follow/stop` 서비스를 제공한다. goal을 받는 순간 그 ID가 보이지 않으면 거절한다. 수락한 뒤에는 그 ID 하나를 고정하고 20Hz로 `TargetCommand`를 발행한다.

대상을 놓치면 단계를 나눠 기다린다.

| 놓친 시간 | 동작 |
| --- | --- |
| 0.5초 미만 | 같은 ID가 돌아오기만 기다린다 |
| 0.5초 이상 | 같은 ID가 없으면 예측 위치에서 0.45m 안, 폭 차이 0.15m 안의 물체를 새 대상으로 잡는다 |
| 2.0초 초과 | goal을 중단(abort)한다 |

놓친 동안에는 비활성 `TargetCommand`를 보낸다. `active=false`를 받은 제어 서버는 바로 멈춘다.

### 추종 제어와 안전 장치

`follow_controller_server`가 20Hz로 `/cmd_vel`을 계산한다. 거리 오차와 방위각에 각각 P 이득을 곱한다. 방위각이 0.45rad를 넘으면 직진 속도를 줄이고, 1.0rad 이상이면 제자리에서 돈다.

| 장치 | 동작 |
| --- | --- |
| 속도 상한 | goal의 상한과 서버의 절대 상한(0.18m/s, 0.9rad/s) 가운데 작은 값을 쓴다 |
| 후진 | goal과 서버 파라미터가 둘 다 허락해야 한다. 기본은 금지 |
| 가속 제한 | 0.35m/s², 1.5rad/s². 멈출 때는 제한 없이 바로 0이 된다 |
| 명령 감시 | `TargetCommand`가 0.25초 넘게 끊기면 0 속도를 낸다 |
| 정지 거리 | 대상이 0.30m 안에 있으면 직진하지 않는다 |
| 안전 영역 | 대상이 아닌 물체가 앞쪽 0.22m, ±0.70rad 안에 있으면 직진을 멈춘다 |

### 조작 화면

`follow_visualization`은 Qt6 Widgets로 만든 단독 앱이다. 왼쪽은 로봇을 가운데 둔 LiDAR 탑뷰, 오른쪽은 검출 목록과 goal 설정이다. 물체 원이나 목록 줄을 눌러 고르고, 목표 거리·허용 오차·최대 속도·후진 허용을 정한 뒤 `Start Follow`를 누른다. `Stop Follow`는 액션 취소와 `/follow/stop` 요청을 함께 보낸다.

ROS executor는 별도 스레드에서 돌고, 콜백은 받은 데이터를 스냅샷에 저장하기만 한다. 그리기는 Qt 스레드가 66ms마다 스냅샷을 복사해서 한다.

[//]: # "그림: follow_visualization 창 — 왼쪽 LiDAR 탑뷰(선택한 물체 노랑, 추종 중인 대상 빨강), 오른쪽 Detected Objects 목록 · Follow Goal 폼 · Start/Stop 버튼"

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| OS·ROS | Ubuntu 22.04, ROS 2 Humble |
| 대상 하드웨어 | TurtleBot3 Burger, LDS-03 LiDAR |
| 입력 | `/scan` (`sensor_msgs/msg/LaserScan`) 하나 |
| 출력 | `/cmd_vel` (`geometry_msgs/msg/Twist`). 런치 인자 `cmd_vel_topic`으로 바꾼다 |
| 시뮬레이터 | 저장소에 시뮬레이션 월드나 런치는 없다. 런치 인자 `use_sim_time`(기본 `false`)만 있다 |
| 언어·빌드 | C++17, `ament_cmake` 패키지 6개, `colcon build`. 런치 파일은 Python |
| GUI | Qt6 Widgets (`qt6-base-dev`) |
| 테스트 | GoogleTest (`ament_cmake_gtest`), `colcon test` |
| 쓰지 않는 것 | navigation2, SLAM, tf2, PCL, 전역 경로 계획 |

`ros2 launch follow_bringup follow_navigation.launch.py`가 노드 네 개를 띄운다. `use_visualization:=false`를 주면 조작 화면 없이 뜨고, `follow_visualization.launch.py`는 조작 화면만 띄운다. 개발 중에 출력을 다른 토픽으로 떼어 두려면 `cmd_vel_topic:=/follow/cmd_vel`처럼 런치 인자를 준다. README는 하드웨어 워치독을 따로 켜라고 권한다.

이 절차는 README에 적힌 것이다. 같은 README가 빌드·컴파일·테스트 명령을 실행하지 않았다고 밝힌다.

### 마일스톤

| 날짜 | 내용 |
| --- | --- |
| 2026-07-15 | 첫 커밋. 여섯 패키지, 테스트, README가 한 커밋에 들어갔다 (파일 68개, 4,107줄 추가) |
| 2026-07-20 | `.gitignore`에 `.vscode/` 추가. 마지막 커밋 |

브랜치는 `humble/develop/0.1.0` 하나이고, 태그와 CHANGELOG는 없다. `package.xml` 버전은 네 패키지가 0.1.0, `follow_navigator`와 `follow_controller_server`가 0.2.0이다.

### 규모

마지막 커밋(2026-07-20) 기준으로 집계한 수치다.

- **커밋** 2개, 작성자 1명, 브랜치 1개.
- **구성** — 패키지 6개, 노드(실행 파일) 4개, `_core` 라이브러리 3개, 메시지 4개·액션 1개.
- **파일** 68개, 4,108줄.
- **C++** 3,251줄 — 소스 2,814줄, 테스트 437줄. `.cpp` 23개, `.hpp` 19개.
- **그 밖의 파일** — Python 런치 2개 103줄, YAML 5개 145줄, `CMakeLists.txt` 6개 212줄, 인터페이스 정의 5개 76줄, README 211줄.
- **테스트** — 파일 5개, `TEST` 34개, 단언 82개.
- **ROS 파라미터** 63개 — 검출 24, 대상 고정 13, 제어 20, 조작 화면 6.

| 패키지 | 파일 | 줄 | 그 가운데 테스트가 아닌 C++ |
| --- | --- | --- | --- |
| `follow_msgs` | 7 | 114 | — |
| `follow_object_server` | 14 | 1,117 | 827 |
| `follow_navigator` | 10 | 804 | 672 |
| `follow_controller_server` | 16 | 800 | 589 |
| `follow_visualization` | 10 | 781 | 726 |
| `follow_bringup` | 9 | 275 | — |

## 내 역할

혼자 한 프로젝트다. 커밋 작성자는 나 하나다. 첫 커밋 하나에 여섯 패키지, 테스트, README가 함께 들어갔고, 두 번째 커밋은 `.gitignore` 정리다. 그래서 커밋 이력으로는 작업 순서나 중간 과정을 볼 수 없다.

[//]: # "채울 것: 이 프로젝트를 시작한 계기, 구현에 AI 도움을 받았는지와 그 범위, 내가 직접 정한 설계 판단 한두 개"

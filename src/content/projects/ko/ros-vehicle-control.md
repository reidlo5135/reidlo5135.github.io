---
title: ros-vehicle-control
summary: CAN으로 가속·조향·제동 명령을 받는 차량을 ROS 2에서 주행·제어하기 위한 Humble 워크스페이스. cmd_vel을 PID 속도 명령과 Ackermann 조향각으로 바꿔 CAN 프레임으로 보내고, 차량이 보낸 프레임을 상태 토픽 하나로 모은다.
period: 2025-01 ~ 2025-04
role: 회사 업무 · 팀 개발 — can_manager 작성, can_utils·motion_controller 리팩터링
kind: work
stack: [ROS 2 Humble, C++17, rclcpp, Linux SocketCAN, epoll, Eigen3, ament_cmake, CMake, colcon, Doxygen]
order: 7
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-vehicle-control
tab: 개요
tagline: CAN으로 가속·조향·제동 명령을 받는 차량을 ROS 2에서 주행·제어하기 위한 Humble 워크스페이스
kpis:
  - value: "4개"
    label: 패키지
    note: 노드 3개 · 공유 라이브러리 1개
  - value: "5,171줄"
    label: C++
    note: 42개 파일 · Linux can-utils에서 들여온 922줄 제외
  - value: "1,707줄"
    label: can_manager C++
    note: 10개 파일
  - value: "125개"
    label: 파라미터 선언
    note: can_manager 76 · motion_controller 43 · motion_validation 6
hero:
  kind: video
  src: /projects/wavem/mgc.webm
  poster: /projects/wavem/mgc.webp
  alt: 자율·추종 주행 골프 카트 — 골프장 필드 실차 주행 시험(영상)
  caption: "자율·추종 주행 골프 카트 필드 실차 주행 시험."
repo:
  href: https://github.com/reidlo5135/ros-vehicle-control
  label: GitHub
---

CAN 버스로 가속·조향·제동 명령을 받는 차량을 ROS 2로 제어하기 위한 워크스페이스다. 상위 모듈은 일반 로봇처럼 `/cmd_vel`만 발행하면 된다. 이 워크스페이스가 속도 명령을 차량이 해석할 수 있는 CAN 프레임으로 변환하고, 차량이 보내는 상태 프레임을 다시 ROS 토픽으로 발행한다. ROS 2 Humble 기반 C++17 패키지 4개(노드 3개, 공용 라이브러리 1개)로 구성되어 있다. 회사 업무로 팀에서 개발한 코드이며, 2026-02에 개인 GitHub로 옮겼다.

## 01 기획 의도

- **문제** 경로 계획·원격 조종 노드는 속도를 `geometry_msgs/Twist`(m/s, rad/s)로 내지만, 차량은 신호마다 raw 값과 factor·offset이 정해진 8바이트 CAN 프레임만 해석한다. 상태도 여러 프레임에 나뉘어 들어온다.
- **목표** 상위 모듈은 `/cmd_vel`만 발행하고, 이 워크스페이스가 그것을 차량용 CAN 명령 프레임으로 바꾸며 차량의 상태 프레임을 ROS 토픽으로 되돌린다.
- **제약** 차량 CAN 정의(DBC)는 공개할 수 없어 `can_msgs`·`can_dbc`를 저장소에서 뺐고, 그래서 이 저장소만으로는 빌드되지 않는다.

### 풀려는 문제

ROS 2의 경로 계획·원격 조종 노드는 속도를 `geometry_msgs/Twist`로 발행한다. 선속도는 m/s, 각속도는 rad/s 단위다. 반면 차량은 8바이트 CAN 프레임만 해석한다. 속도는 km/h와 기어로, 조향은 바퀴 각도(도)로, 제동은 압력으로 보내야 하며 신호마다 정수 raw 값과 factor·offset이 따로 정해져 있다. 상태 역시 같은 방식으로 모터 rpm, 배터리, 기어, 주행거리계가 여러 프레임에 나뉘어 수신된다.

### 목표

이 워크스페이스가 그 사이를 맡는다. 코드가 실제로 하는 일은 패키지별로 이렇다.

| 패키지 | 하는 일 |
| --- | --- |
| `motion_controller` | `/cmd_vel`의 선속도를 PID로 걸러 속도 명령(km/h, 전진·후진 기어)으로, 각속도를 Ackermann 조향각(도)으로 바꿔 발행한다. 비상정지 토픽을 받으면 제동 명령을 내리고, 지오펜스에 다가가면 스스로 감속하고 제동을 유지한다. |
| `can_manager` | 가속·조향·제동 명령 토픽을 받아 CAN 프레임으로 인코딩해 SocketCAN 소켓에 쓴다(R2C). 차량이 보낸 프레임을 받아 디코딩하고, rpm·속도·기어·배터리·주행거리계를 `VehicleStatus` 메시지 하나로 모아 `/can/status/vehicle`로 발행한다(C2R). |
| `motion_validation` | 주행할 때마다 GPS로 잰 거리, CAN 주행거리계의 거리, 바퀴 rpm을 적분한 거리를 비교하고 칼만 필터로 합친다. 결과는 로그에 보고서로 출력하며, 별도 발행 토픽은 없다. |
| `can_utils` | 세 노드 패키지가 함께 쓰는 C++ 공유 라이브러리. SocketCAN 송신, 커널 CAN 필터를 건 수신, CAN id별 콜백 분배, factor·offset 계산, 로그 매크로를 제공한다. |

쓰는 쪽은 같은 차량 위의 다른 ROS 2 모듈이다. 경로 계획·원격 조종은 `/cmd_vel`을, 지도 모듈은 현재 구역과 지오펜스까지의 거리를, 미션 관리는 미션 종류를 보낸다. 운영자는 지오펜스 감속을 켜고 끄고, 그 진행 상태를 받는다.

### 범위와 제약 — 아직 없는 것

차량의 CAN 정의(DBC)는 공개할 수 없는 자료다. 그래서 DBC로 만든 메시지 패키지 `can_msgs`와 C 구조체 패키지 `can_dbc`는 `.gitignore`로 저장소에서 뺐다. `can_manager`는 프레임마다 CAN id, factor, offset을 YAML 파라미터(`can.send.<frame>.id` 같은 키)로 받는다. 이 페이지도 차량과 CAN 신호는 일반적인 용어로만 적는다.

- **이 저장소만으로 하는 빌드.** `can_msgs`와 `can_dbc`가 `.gitignore`로 빠져 있다. 루트 README는 `can_dbc`를 구성 패키지로 적고 있다.
- **라이선스와 패키지 설명.** `package.xml`에 `TODO: License declaration`과 `TODO: Package description`이 남아 있고, LICENSE 파일이 없다.
- **CAN 소켓 상태 감시와 주기 전송.** `Adaptor`에 함수는 있지만 주석에 지금은 쓰지 않는다(currently not used)고 적혀 있다.

## 02 설계 의도

```mermaid
flowchart LR
    planner["경로 계획·원격 조종"]
    safety["비상정지 소스"]
    mapmod["지도 모듈"]
    mission["미션 관리"]
    operator["운영자"]
    gps["GPS 수신기"]
    subgraph ws["ros-vehicle-control"]
        mc["motion_controller<br/>PID·Ackermann·지오펜스 감속"]
        cm["can_manager<br/>R2C·C2R"]
        mv["motion_validation<br/>거리 검증·칼만 필터"]
        cu["can_utils<br/>SocketCAN 송수신"]
    end
    bus["차량 CAN 버스<br/>기본 채널 vcan0"]

    planner -->|"/cmd_vel"| mc
    safety -->|"/can/control/emergency"| mc
    mapmod -->|"/map/position"| mc
    mission -->|"/devices/mission/type"| mc
    operator -->|"/motion/deceleration/activate"| mc
    mc -->|"/motion/deceleration/status"| operator
    mc -->|"/can/control/accelerate·steering·brake"| cm
    cm -->|"/can/status/vehicle"| mc
    cm -->|"/can/status/vehicle"| mv
    gps -->|"/gps/fix"| mv
    cm --- cu
    cu <-->|"CAN 프레임"| bus
```

- **노드 셋은 토픽으로만 이어진다.** 퍼블리셔 5개, 구독 12개다. 서비스, 액션, TF는 없다.
- **CAN 소켓을 여는 것은 `can_manager` 하나다.** `motion_controller`는 명령을 토픽으로 발행할 뿐 CAN을 직접 만지지 않는다. 차량 쪽 출입구가 한 곳이다.
- **명령과 상태는 둘 다 캐시를 거친다.** 명령은 R2C가 저장하고 50ms 루프가 보낸다. 상태는 수신 스레드가 `VehicleStatus`에 쓰고 50ms 타이머가 발행한다.
- **실행기.** `can_manager`는 ROS 콜백을 단일 스레드로 돌리고, CAN 채널 열기와 수신은 따로 띄운 스레드가 맡는다. 채널이 열릴 때까지 2초마다 다시 시도한다. `motion_controller`와 `motion_validation`은 `MultiThreadedExecutor`에 퍼블리셔·구독마다 콜백 그룹을 따로 둔다.
- **폴더 규칙.** 세 노드 패키지는 같은 세 층으로 나뉜다. `presentation/`은 `rclcpp::Node`, `application/`은 로직, `domain/`은 파라미터와 엔티티다. 파라미터는 표 하나를 돌며 한꺼번에 선언한다.
- **실행 단위.** 패키지마다 launch 파일 하나가 노드 하나를 띄우고 YAML 하나를 읽는다. 셋을 묶어 띄우는 launch는 이 저장소에 없다.

노드 그래프·토픽·ROS ↔ CAN 브리지·DFD·시나리오·클래스 구조·안전 장치는 [시스템 설계](/projects/ros-vehicle-control-design/) 탭, PID 속도 제어·애커만 조향각 변환·지오펜스 자동 감속·주행 거리 검증의 계산 로직은 [제어 알고리즘](/projects/ros-vehicle-control-algorithms/) 탭에 정리했다.

### 결정 기록

#### 명령 프레임의 송신 시점
- **결정 질문** 차량으로 나가는 명령 프레임을 메시지가 올 때마다 보낼 것인가, 정해진 주기로 보낼 것인가?
- **검토 대안** 구독 콜백이 받은 즉시 프레임을 보내는 방식. `vehicle.control.loop.trigger`를 끄면 지금도 이 모드로 돈다.
- **선택 근거** 송신을 메시지 도착에 맡기면 메시지가 끊길 때 프레임도 끊기고 이를 알아챌 곳이 없다. 그래서 50ms 루프가 마지막 명령을 다시 보내고, 1.0s 넘게 새 명령이 없으면 송신을 멈춘다.

#### 지오펜스 감속 명령의 경로
- **결정 질문** 지오펜스 감속 명령을 `Motion`이 따로 발행할 것인가, `/cmd_vel` 명령과 같은 길로 보낼 것인가?
- **검토 대안** `Motion`이 명령 토픽을 직접 발행하는 방식. 이를 쓰지 않고 `Control`의 공개 함수 세 개를 호출한다.
- **선택 근거** 감속 명령도 `/cmd_vel`에서 온 명령과 같은 토픽, 같은 50ms 루프를 거쳐 차량에 간다. 비상정지도 같은 제동 함수를 쓴다.
- **감수한 트레이드오프** 감속 중의 속도 명령도 PID를 거친다. 0을 바로 쓰지 않고 목표 0으로 갱신한 값이 나간다.

#### 비공개 CAN 정의의 처리
- **결정 질문** 공개할 수 없는 차량 CAN 정의(DBC)와 거기서 만든 패키지를 저장소에 어떻게 둘 것인가?
- **선택 근거** DBC는 공개할 수 없는 자료라 DBC로 만든 `can_msgs`·`can_dbc`는 `.gitignore`로 빼고, `can_manager`는 CAN id·factor·offset을 코드가 아닌 YAML 파라미터로 받게 했다.
- **감수한 트레이드오프** 이 저장소만 받아서는 빌드할 수 없고, 루트 README는 빠진 `can_dbc`를 여전히 구성 패키지로 적고 있다.

## 03 구현 과정

### `/cmd_vel`을 차량 명령으로

선속도는 1.2m/s에서 자르고 km/h 목표로 바꾼다. PID(Kp 0.5, Ki 0.1, Kd 0.01, dt 0.1)의 출력을 누적해 속도 명령을 만들고, ±6km/h로 자른다. 0.5km/h 이하는 0으로 본다. 명령의 부호로 전진·후진 기어를 고른다. 각속도는 Ackermann 식으로 앞바퀴 조향각(도)으로 바꾼다. `/cmd_vel` 한 번에 속도 명령 하나와 조향 명령 하나가 나간다.

### ROS와 CAN 사이의 다리

R2C는 명령 토픽을 받으면 바로 보내지 않고 저장한다. 50ms 루프가 마지막 명령을 프레임으로 만들어 보낸다. 물리값은 `(값 − offset) / factor`로 raw 정수가 되고, 조향각은 ±30°로 자른다. 1.0s 동안 새 명령이 없으면 보내기를 멈춘다. 첫 명령이 오기 전에는 아무 프레임도 보내지 않는다. 루프 모드(`vehicle.control.loop.trigger`)를 끄면 콜백에서 바로 보낸다.

C2R는 커널 CAN 필터에 등록한 id만 받는다. 수신은 epoll로 기다리는 별도 스레드가 맡는다. 16비트 필드는 바이트 순서를 바꾼 뒤 factor·offset으로 물리값을 만든다. 속도(km/h)는 모터 rpm과 바퀴 크기로 계산한다. 모은 상태는 50ms마다 `/can/status/vehicle`로 발행한다.

### 비상정지

`/can/control/emergency`의 `stop`이 true면 제동 명령을, false면 제동 해제 명령을 발행한다. 제동 명령이 살아 있는 동안 R2C는 50ms마다 속도 0 프레임과 제동 프레임을 보낸다.

### 지오펜스 자동 감속

사람이 운전하던 차량이 지오펜스에 다가가면 스스로 개입한다. `/map/position`에서 현재 구역의 종류와 지오펜스까지의 거리를 받는다. 개입은 네 단계다.

| 단계 | 하는 일 | 상태 코드 |
| --- | --- | --- |
| 제어권 가져오기 | 유효 플래그를 내린 속도 0 명령을 최대 10번 보낸다 | — |
| 감속 | D 기어에서 속도 0 명령과 제동을 보내고, rpm이 기준 아래로 떨어지면 끝낸다 | 1 → 2 |
| 유지 | 지오펜스 안에서 D 기어로 바퀴가 돌면 다시 제동한다 | −1 |
| 해제 | 감속이 필요 없어지면 상태를 처음으로 돌린다 | 3 |

상태 코드는 `/motion/deceleration/status`(`std_msgs/Int8`)로 나간다. 기능 전체는 `/motion/deceleration/activate`로 켜고 끈다. 미션이 도는 중이거나, 도로 구역이거나, 지오펜스 밖에서 후진 중이면 개입하지 않는다.

### 주행 거리 검증

차량이 움직이기 시작하면(속도 0.1km/h 초과) 기록을 시작하고, 멈추면(0.1km/h 이하) 보고서를 출력한다. 거리는 세 가지로 잰다.

| 출처 | 재는 방법 |
| --- | --- |
| GPS | `/gps/fix` 사이 거리를 하버사인 공식(지구 반지름 6,371,000m)으로 구해 더한다 |
| CAN 주행거리계 | 출발과 정지 때 주행거리계 값의 차이 |
| 바퀴 rpm | 상태 메시지마다 rpm을 시간으로 적분한다 |

위치·속도 2상태 칼만 필터(Q = 0.1·I, R = 5)를 함께 돌린다. 출발할 때 rpm 거리와 속도로 시작하고, 상태 메시지마다 예측하고, GPS 누적 거리로 갱신한다. 보고서에는 세 거리와 칼만 필터 거리, 그 차이가 들어간다.

### CAN 공용 라이브러리

`can_utils`는 SocketCAN raw 소켓을 감싼다. 수신부는 Linux can-utils의 candump를 바탕으로 만들었고, 채널 두 개까지 epoll 하나로 기다린다. 장치 오류가 나면 소켓을 닫고 2초 뒤 다시 연다. `Adaptor`는 CAN id별 콜백을 들고 있다가, 받은 8바이트를 DBC 구조체로 옮겨 넘긴다. 프레임 출력 함수는 can-utils의 `lib.c`를 들여와 쓴다. CMake 패키지로 내보내 다른 패키지가 `find_package(can_utils)`로 가져다 쓴다.

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Humble |
| OS | Ubuntu 22.04 |
| 언어 | C++17 (`-Wall -Wextra -Wpedantic`). launch 파일은 Python |
| 빌드 | colcon, ament_cmake. `colcon build --symlink-install` |
| 주요 의존성 | rclcpp, std_msgs, geometry_msgs, sensor_msgs, Eigen3(`motion_validation`) |
| CAN | Linux SocketCAN raw 소켓. 기본 YAML의 송수신 채널은 가상 CAN `vcan0` |
| 저장소 밖 | `can_msgs`(차량 CAN 메시지), `can_dbc`(DBC에서 만든 C 구조체), 지도 위치 메시지 패키지 |
| 실행 | 노드마다 `ros2 launch <패키지> <패키지>.launch.py` |

README는 대상 하드웨어나 시뮬레이션에서 SocketCAN을 쓸 수 있는 환경을 요구한다. `can_msgs`와 `can_dbc`가 없으면 빌드되지 않는다.

### 마일스톤

git 이력은 회사 저장소의 소스를 옮긴 커밋 하나뿐이다. 그 전 날짜는 코드 주석의 작성자·날짜 태그에서 읽었다.

| 날짜 | 내용 |
| --- | --- |
| 2023-02 | 팀원이 CAN 콜백·수신 코드를 처음 작성 (`can_utils`의 `CanCallback`·`Dump`) |
| 2023-04 | 팀원이 `motion_controller`를 처음 작성 |
| 2025-01-13 ~ 15 | `can_utils`를 `Adaptor`·`Send`·`Dump`로 재작성 |
| 2025-01-19 | `motion_controller` 리팩터링, Ackermann 변환 클래스 추가 |
| 2025-04-23 | `can_manager` 작성 — `C2R`·`R2C`·도메인 클래스·노드 |
| 날짜 없음 | `motion_validation`. CMake 버전 2.1.0으로 패키지 가운데 가장 높고, 브랜치 이름과 같다 |
| 2026-02-27 | 개인 GitHub로 옮김. 커밋 하나, 브랜치 `humble/release/2.1.0` |

### 규모

2026-02-27 커밋 기준으로 집계한 수치다.

- **커밋** 1개(파일 64개, 6,937줄 추가). 브랜치 1개, 태그 없음.
- **패키지** 4개 — 노드 3개, 공유 라이브러리 1개. CMake 버전은 `can_manager` 2.0.0, `can_utils` 2.0.0, `motion_controller` 2.0.2, `motion_validation` 2.1.0.
- **C++** 44개 파일 6,093줄(`.cpp` 21개 3,884줄, `.hpp` 23개 2,209줄). Linux can-utils에서 들여온 2개 파일 922줄을 빼면 42개 파일 5,171줄이다.
- **패키지별 C++** — `can_manager` 10개 파일 1,707줄, `can_utils` 12개 2,614줄(들여온 922줄 포함), `motion_controller` 12개 1,244줄, `motion_validation` 10개 528줄.
- **ROS 인터페이스** — 퍼블리셔 5, 구독 12, 타이머 4, 서비스 0, 액션 0, 콜백 그룹 21.
- **파라미터** 125개 선언(`can_manager` 76, `motion_controller` 43, `motion_validation` 6).
- **설정·실행** — YAML 3개 184줄, launch 파일 3개 70줄, CMakeLists 4개 310줄.
- **테스트** 0개. `package.xml`에 `ament_lint` 테스트 의존성만 있다.
- **문서** — README 3개 166줄, `can_manager`의 Doxygen 설정.

## 내 역할

회사 업무로 팀에서 만든 코드다. 커밋은 하나뿐이라 누가 무엇을 했는지는 코드 주석의 작성자 태그로 본다.

| 패키지 | 주석이 보여주는 것 |
| --- | --- |
| `can_manager` | 2025-04에 내가 썼다. `C2R`·`R2C`·도메인 클래스는 나만 작성자로 적혀 있다. 노드 클래스 `CanManager`와 패키지 README에는 팀원 한 명이 함께 적혀 있다. |
| `can_utils` | 팀원이 2023-02에 만든 CAN 콜백·수신 코드를 2025-01에 내가 `Adaptor`·`Send`·`Dump`로 다시 짰다. `Adaptor`와 `Send`는 나만 적혀 있다. |
| `motion_controller` | 팀원이 2023-04에 처음 만들었고 2025-01에 내가 리팩터링했다. Ackermann 변환 클래스(`converter.hpp`)는 나만 적혀 있다. |
| `motion_validation` | 작성자 주석이 없다. `package.xml`의 관리자는 나로 되어 있다. |

저장소를 개인 GitHub로 옮긴 것도 나다. AI 도구를 쓴 흔적(공동 작성 표시, 작업 파일)은 저장소에 없다.

[//]: # "채울 것: 팀 구성과 내 담당 범위, motion_validation 을 누가 만들었는지, 실제 차량에서 시험했는지"

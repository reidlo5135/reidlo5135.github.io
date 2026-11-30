---
title: Integrated Engineering Application
summary: 로봇 한 대를 현장에 올리기까지의 엔지니어링을 모델링 · 파라미터 · 맵과 월드 · 작업 · 시뮬레이션 · 하드웨어 단계로 나누고, 단계마다 버전을 확정해 릴리스로 묶는 ROS 2 · Nav2 로봇 엔지니어링 도구.
period: 2026 ~
role: 기획 · 설계 · 구현
kind: work
stack: [React 19, TypeScript, Three.js, React Router, Radix UI, NestJS, TypeORM, PostgreSQL, OpenAPI, ROS 2 Jazzy, Nav2, C++17, Node-API, Gazebo, URDF · Xacro, WebSocket, Vite, Vitest, Docker, GitLab CI]
order: 2
draft: true # IEA is in development; IEA_VISIBLE in profile.ts hides the rest (jmkang 11-30)
links: []
---

[//]: # "채울 것: 시작한 달과 끝난 달 (지금은 '2026 ~' 로만 적었다)"

<figure>
<video src="/projects/iea/tour.webm" poster="/home/iea-board.webp" width="1440" height="900" controls muted loop playsinline autoplay preload="metadata"></video>
<figcaption>단계를 차례로 — 프로젝트 보드 → 파라미터 → 맵 · 월드 → 작업 → 시뮬레이션 로봇 띄우기. 예시 데이터로 찍었다.</figcaption>
</figure>

<figure>
<img src="/home/iea-board.webp" alt="프로젝트 보드" width="2160" height="1350" loading="lazy">
<figcaption>프로젝트 보드 — 단계마다 아티팩트 하나씩. 대상 로봇은 tug-amr-14, 최신 릴리스는 v2. 하드웨어 단계는 잠겨 있다.</figcaption>
</figure>

IEA(Integrated Engineering Application)는 지금 다니는 (주)엠엑스온 에서 하는 일이다. 로봇 한 대를 움직이게 하기까지 필요한 것들, 곧 로봇 모델 · ROS 2 파라미터 · 지도와 3D 월드 · 경로와 작업을 한 프로젝트 안에서 단계별로 만들고, 버전을 확정하고, 시뮬레이션으로 확인한 뒤 하드웨어로 넘기는 도구다.

따로 적어 둔 설명은 없다. 이 페이지는 화면 캡처 다섯 장에 보이는 것만 정리했다. 캡처의 프로젝트 이름은 `demo-depal` 이다.

## 무엇을 위한 도구인가

로봇 하나를 현장에 올리려면 여러 갈래의 결과물이 필요하다. 로봇의 생김새와 구동 방식, 노드마다의 파라미터, 지도와 그 위의 월드, 경로와 경로 위에서 할 작업이다. IEA 는 이것들을 한 프로젝트의 **아티팩트** 로 다룬다.

- 아티팩트마다 **작업본** 이 하나 있고, 확정하면 **버전**(v1, v2 …)이 쌓인다.
- **릴리스** 는 아티팩트마다 확정된 버전 하나씩을 골라 대상 로봇과 함께 묶은 것이다.
- **하드웨어** 단계는 시뮬레이션을 통과해야 열린다. 보드에는 "시뮬레이션 통과 뒤" 라고 적혀 있다.

## 구성

### 단계

```mermaid
flowchart LR
    model["모델링"] --> param["파라미터"] --> mapw["맵 · 월드"] --> task["작업"] --> sim["시뮬레이션"]
    sim -->|"통과 뒤"| hw["하드웨어"]
    hw --> rel["릴리스"]
    model -.->|"확정 버전"| rel
    param -.-> rel
    mapw -.-> rel
    task -.-> rel
```

| 단계 | 아티팩트 | 캡처에서 보이는 것 |
| --- | --- | --- |
| 모델링 | 로봇 모델 | 차동 구동, 바퀴 반지름 · 간격, 외곽 크기, front_lidar · imu 위치 |
| 파라미터 | 로봇 구성 | ROS 2 노드의 파라미터를 계층으로 나눠 편집 |
| 맵 · 월드 | 맵, 월드, 경로 | 지도(PGM · YAML), 벽 · 물체로 이루어진 3D 월드, 노드와 간선으로 된 경로 |
| 작업 | 작업 묶음 | 작업 정의와, 경로 노드마다 붙인 작업 |
| 시뮬레이션 | — | 현재 버전으로 시뮬레이션을 돌리고 텔레메트리를 본다 |
| 하드웨어 | — | 잠김. 시뮬레이션 통과 뒤 열린다 |

왼쪽 트리는 **단계별** 과 **릴리스별** 두 가지로 볼 수 있다. 오른쪽에는 최신 릴리스에 담긴 버전 목록과 **릴리스 만들기** · **시뮬레이션 열기** 버튼이 있다. 맨 위에는 명령 검색 칸이 있다.

### 파라미터 — 계층 구성

<figure>
<img src="/home/iea-parameters.webp" alt="파라미터 계층 구성" width="2160" height="1350" loading="lazy">
<figcaption>파라미터 — 노드를 다섯 계층에 놓고 토픽 흐름을 다이어그램으로 그린다. 위쪽에서 릴리스 v3 와 비교 중이다.</figcaption>
</figure>

ROS 2 파라미터를 노드 단위로, 노드를 다섯 계층으로 나눈다.

| 계층 | 노드 |
| --- | --- |
| L1 구동 · 기동 | 하드웨어 인터페이스(시뮬에서는 `gz_ros2_control`), `controller_manager`, `mobile_base_controller`, `joint_state_broadcaster` |
| L2 센서 | `front_lidar_filter`, `imu_filter_madgwick` |
| L3 위치 추정 · 지도 | `ekf_filter_node`, `slam_toolbox` |
| L4 내비게이션(Nav2) | `controller_server`, `planner_server`, `behavior_server`, `bt_navigator`, `velocity_smoother`, `local_costmap`, `global_costmap` |
| L5 팔 | 캡처의 로봇에는 비어 있다 |

다이어그램은 계층 사이의 토픽 흐름을 그린다.

```mermaid
flowchart LR
    subgraph L1["L1 구동 · 기동"]
        hwif["하드웨어 인터페이스"]
        drive["구동 컨트롤러"]
    end
    subgraph L2["L2 센서"]
        imu["imu"]
        lidar["front_lidar"]
    end
    subgraph L3["L3 위치 추정 · 지도"]
        ekf["EKF"]
        slam["SLAM"]
    end
    subgraph L4["L4 Nav2"]
        nav2["Nav2 노드 7개"]
    end

    hwif --> drive
    drive -->|"/mobile_base_controller/odom"| ekf
    imu -->|"/imu/data"| ekf
    lidar -->|"/scan"| slam
    lidar --> nav2
    ekf -->|"/odometry/filtered"| nav2
    slam -->|"/map"| nav2
```

- **릴리스와 비교한다.** 고른 릴리스와 달라진 노드에 "바뀜" 표시와 개수가 붙는다.
- **경고를 띄운다.** 계층 · 노드 · 연결선에 경고 표시가 붙고, 아래쪽에 경고 수와 "검사 불가" 수가 모인다.
- **보는 방식은 네 가지다.** 다이어그램, 양식, 표, YAML.
- **모델 값은 여기서 고치지 않는다.** 아래 줄에 로봇 모델의 구동 방식과 치수가 잠긴 채 보이고, "모델링에서 고치기" 로 넘어간다.

### 맵 · 월드

<figure>
<img src="/home/iea-world.webp" alt="맵 · 월드 편집" width="2160" height="1350" loading="lazy">
<figcaption>맵 · 월드 — 왼쪽은 2D 지도 편집, 오른쪽은 같은 장소의 3D 월드. 속성 창에서 기본 맵을 내 SLAM 맵으로 바꿀 수 있다.</figcaption>
</figure>

지도는 `map.pgm` 과 `map.yaml` 두 파일이고, 버전이 붙는다. 월드는 벽 · 물체 · 가상 요소로 나뉘고 요소마다 높이 범위가 있다. 2D 화면에는 그리기 · 지우기 · 사각형 · 채우기 · 선택 같은 도구가 있고, 오른쪽에 3D 미리보기가 함께 뜬다. 같은 화면에서 맵 · 월드 · 경로 탭을 오간다.

속성 창은 해상도 · 크기 · 출처 · 원점을 보여 준다. 캡처의 출처는 "기본 월드" 이고, **내 SLAM 맵으로 바꾸기** 와 **원본으로 되돌리기** 가 있다.

### 작업

<figure>
<img src="/home/iea-tasks.webp" alt="경로 노드와 작업" width="2160" height="1350" loading="lazy">
<figcaption>작업 — 경로 loop-a 의 노드 n04 에 작업 두 개를 붙였다. 리프트 올리기는 멈춰서 30초, 경광등 켜기는 지나며 한다.</figcaption>
</figure>

작업 묶음은 **작업 정의** 와 **배치** 로 나뉜다. 작업 정의는 경광등 켜기, 리프트 올리기 · 내리기, 문 열기, 충전 대기 같은 것이다. 배치는 2D 지도 위 경로의 노드를 골라 작업을 붙이는 일이다.

노드를 누르면 그 노드의 자세(x, y, 방향)와 앞뒤 간선, 붙은 작업 목록이 뜬다. 작업은 순서를 바꿀 수 있고, 멈춰서 할지 지나며 할지가 함께 적힌다. 경로에도 버전이 있다. 캡처의 경로 loop-a v3 에는 잠금 표시가 붙어 있다.

### 시뮬레이션

<figure>
<img src="/home/iea-simulation.webp" alt="시뮬레이션" width="2160" height="1350" loading="lazy">
<figcaption>시뮬레이션 — 2D 지도와 3D 월드를 나란히 놓고, 아래에 텔레메트리 차트 6개.</figcaption>
</figure>

왼쪽에 지금 쓰는 버전(모델 · 파라미터 · 맵 · 월드)과 시험 횟수가 있다. 가운데는 2D 지도와 경로, 오른쪽은 3D 월드다. 2D, 2D · 3D, 3D 로 화면을 나눌 수 있다. 3D 월드의 범례는 벽 · 선반 · 상자 · 가상 · 바닥 패치 · 출발이다.

아래 차트 여섯 개는 최근 60초를 보여 준다.

| 차트 | 단위 | 선 |
| --- | --- | --- |
| 선속도 | m/s | 추정, 참값 |
| 각속도 | rad/s | 추정, 참값 |
| 경로 이탈 | m | — |
| 위치 추정 오차 | m · ° | 거리, 방향 |
| 실시간 배율 | × | — |
| 남은 거리 | m | — |

속도 차트는 추정값과 참값을 함께 그린다. 시뮬레이터가 아는 참값과 로봇이 추정한 값을 나란히 보는 구조다.

## 맡은 일

[//]: # "채울 것: 이 프로젝트에서 맡은 범위(기획 · 설계 · 구현 가운데 어디까지인지, 팀인지 혼자인지), 실제로 쓴 기술 스택. 지금 frontmatter 의 role 과 stack(ROS 2, Nav2)은 임시 값이다"

## 결과

[//]: # "채울 것: 지금 어디까지 만들어졌는지, 실제 로봇이나 현장에 쓰였는지"

## 기술

캡처에 보이는 것만 적었다.

| 항목 | 내용 |
| --- | --- |
| 로봇 쪽 | ROS 2, Nav2 |
| 구동 | ros2_control (`controller_manager`, `mobile_base_controller`, `joint_state_broadcaster`), 시뮬에서는 `gz_ros2_control` |
| 센서 처리 | `front_lidar_filter`, `imu_filter_madgwick` |
| 위치 추정 · 지도 | `ekf_filter_node`, `slam_toolbox` |
| 지도 형식 | PGM + YAML |
| 화면 | 2D 지도 편집, 3D 월드 미리보기, 텔레메트리 차트 |

[//]: # "채울 것: GUI · 서버 · 시뮬레이터 쪽 기술"

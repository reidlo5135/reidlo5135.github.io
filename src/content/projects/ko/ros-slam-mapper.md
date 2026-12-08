---
title: ros-slam-mapper
summary: ROS 2 Humble에서 2D LiDAR와 휠 오도메트리로 점유 격자 지도를 그리는 SLAM 매퍼. 스캔 매칭 프론트엔드와 포즈 그래프 백엔드를 외부 SLAM 라이브러리 없이 C++17로 짰고, AMR 내비게이션 스택에서 떼어 내 따로 다듬었다.
period: 2026-04
role: 혼자 설계·구현
kind: personal
stack: [ROS 2 Humble, C++17, rclcpp, rclcpp_lifecycle, tf2_ros, nav_msgs, sensor_msgs, ament_cmake, colcon, launch_ros]
order: 5
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-slam-mapper
tab: 개요
tagline: 2D LiDAR와 휠 오도메트리로 점유 격자 지도를 그리는 ROS 2 Humble SLAM 매퍼
contribution: 단독 프로젝트
kpis:
  - value: "30"
    label: 커밋
    note: 커밋한 날 3일 (04-02 · 04-06 · 04-09)
  - value: "2,705줄"
    label: C++ 구현 (.cpp 11개)
    note: .hpp 7개 683줄 별도
  - value: "6개"
    label: ROS 패키지
    note: 실행 파일 4개 · SLAM을 하는 실행 파일은 1개
  - value: "94개"
    label: 파라미터 (declare_parameter)
    note: 그중 76개가 slam_pgraph_server에 걸린다
hero:
  kind: diagram
repo:
  href: https://github.com/reidlo5135/ros-slam-mapper
  label: GitHub
---

ROS 2 Humble 위에서 도는 2D LiDAR SLAM 매퍼다. 레이저 스캔과 휠 오도메트리로 로봇 위치를 바로잡으면서 점유 격자 지도를 그린다. 스캔 매칭 프론트엔드와 포즈 그래프 백엔드를 서드파티 SLAM 라이브러리 없이 C++17로 짰다. 내 AMR 내비게이션 스택([ros-amr-navigation](/projects/ros-amr-navigation/)) 안에 있던 `amr_slam_mapper`를 떼어 내 만든 저장소다.

[//]: # "그림: RViz 에서 본 /slam/map/temp 지도와 키프레임 궤적, 루프 클로저 전과 후"

## 01 기획 의도

- **문제** AMR 스택의 SLAM은 `/amr/*` 토픽을 쓰는 1,621줄짜리 `SlamMapper` 클래스 하나여서, 품질을 손볼 때마다 AMR 측 인터페이스 계약까지 함께 건드려야 했다.
- **목표** `amr_slam_mapper`의 품질을 이어받아 프론트엔드와 백엔드를 따로 다듬는 SLAM 전용 작업 공간을 만든다. 품질 기준은 `slam_toolbox` 수준의 벽 연속성·선의 정확도·매핑 거리다.
- **제약** AMR 토픽 호환, MQTT·시각화·플리트 계약, 내비게이션 통합, `slam_toolbox`를 억지로 대체하는 일은 범위 밖이다. 0.14.4 기준선을 고정해 계획하지 않은 알고리즘 변경을 막는다.

### 무엇을 위한 패키지인가

AMR 스택 안에서 SLAM은 `amr_slam_mapper` 패키지 하나였다. 클래스도 `SlamMapper` 하나였고, 1,621줄이었다. 토픽은 `/amr/*` 이름을 썼다.

SLAM 품질을 고치려면 AMR 측 인터페이스 계약까지 함께 다뤄야 했다. 이 저장소는 둘을 떼어 놓으려고 만들었다. README에 적은 첫 목표는 완성된 내비게이션 제품이 아니다. `amr_slam_mapper`의 품질을 그대로 이어받고, 그 위에서 프론트엔드와 백엔드를 따로 다듬을 수 있는 SLAM 전용 작업 공간이다. 그래서 AMR 토픽 호환, MQTT·시각화·플리트 쪽 계약, 내비게이션 통합은 처음부터 범위 밖에 두었다.

출력을 받는 쪽은 AMR 스택이었다. 품질의 기준은 `slam_toolbox`다. TODO에 적은 목표는 0.2.1 수준의 포즈 품질과 `slam_toolbox` 같은 벽 연속성·선의 정확도·매핑 거리다. 다만 `slam_toolbox`를 억지로 대체하는 일은 범위 밖이라고 README에 적었다.

### ros-amr-navigation에서 갈라져 나오기까지

```mermaid
flowchart LR
    a1["2026-03-18<br/>ros-amr-navigation<br/>SLAM-lite 지도 작성"]
    a2["2026-03-30<br/>amr_slam_mapper 패키지<br/>클래스 하나 · SlamMapper"]
    r1["2026-04-02<br/>ros-slam-mapper 0.1.0<br/>slam_ 패키지 여섯으로 분리"]
    a3["2026-04-02<br/>AMR 0.15.0<br/>amr_slam_mapper 삭제<br/>/slam/* 토픽을 받음"]
    r2["2026-04-09<br/>ros-slam-mapper 0.3.1<br/>마지막 커밋"]
    a4["2026-06-30<br/>AMR 스택<br/>외부 slam_toolbox로 전환"]

    a1 --> a2
    a2 -->|"AMR 0.14.4를 기준선으로"| r1
    r1 --> r2
    r1 -->|"같은 날"| a3
    a3 --> a4
```

2026-04-02에 AMR 0.14.4의 `amr_slam_mapper`를 옮겨 와 `slam_*` 패키지로 나눴다. 같은 날 AMR 쪽은 0.15.0에서 자기 복사본을 지웠다(2,430줄 삭제). AMR 쪽에서 SLAM 출력을 받던 곳들도 이 저장소의 `/slam/*` 토픽을 받도록 바꿨다.

TODO의 첫 항목은 이 0.14.4 기준선을 고정하는 일이다. 패키지 나누기, `/amr/*`에서 `/slam/*`로 토픽 옮기기, bringup·파라미터 정리만 허용한다. 계획하지 않은 알고리즘 변경은 막는다. 분리한 날 더한 `map → odom` 갱신 정책도 04-06에 걷어 내고 0.14.4 동작으로 되돌렸다.

이 저장소의 마지막 커밋은 2026-04-09다. 2026-06-30에 AMR 스택은 자체 지도 서버와 위치 추정을 걷어 내고 외부 `slam_toolbox`를 쓰도록 바뀌었다. 그때부터 `map → odom`은 `slam_toolbox`가 발행한다.

### 범위와 제약 — 아직 없는 것

README·TODO·package.xml에 저장소가 직접 적어 둔 것만 옮겼다.

- **로드맵 0.4.x ~ 0.8.x.** TODO의 로드맵은 0.8.x까지 있고 코드는 0.3.x에서 멈췄다. 선을 살리는 렌더러(0.4.x), 프론트엔드 강화(0.5.x), 루프 수락·최적화기 다지기(0.6.x), 진짜 서브맵 구조(0.7.x), 지도 저장·이어 그리기·위치 추정 모드(0.8.x)가 남았다.
- **지도 그리는 품질.** TODO는 지도 렌더링이 아직 `slam_toolbox`에 크게 못 미친다고 적었다. 끝점만 찍어서 벽이 점선이나 띠로 보이고, 빈 공간을 긋는 빔이 얇은 구조를 지우고, 다시 지나간 곳에 벽이 두 겹 생긴다.
- **루프 뒤 지도.** 그리는 품질이 포즈 품질을 못 따라가서 루프 뒤 지도가 루프 전보다 나빠 보일 수 있다고 적었다.
- **급회전과 넓은 주행.** 급하게 돌 때 빔이 빠져 `map → odom`이 잠깐 흔들릴 수 있다. 넓게 돌 때 루프 전에 쌓이는 드리프트도 다음 과제로 남겼다.
- **창문·유리와 매핑 거리.** 필터를 세게 걸면 새는 빔은 줄지만 매핑 거리가 짧아진다. 로봇·현장별로 가릴 각도 구간은 아직 정리하지 않았다.
- **점수 모델 개선.** 포즈 기준선을 고정하고 지도 품질 문제를 떼어 낼 때까지 막아 두었다.
- **서브맵.** 지금은 고정 크기 격자 하나에 모두 그린다. 그래프의 서브맵은 키프레임 10개씩 묶는 기록이다.
- **라이선스.** 모든 package.xml의 라이선스 칸이 `TODO`로 남아 있고, LICENSE 파일은 없다.

## 02 설계 의도

### 한눈에 보는 구조

```mermaid
flowchart LR
    lidar["LiDAR 드라이버"]
    wheel["휠 오도메트리"]
    imu["IMU"]
    subgraph NS["slam 네임스페이스 · slam_bringup으로 실행"]
        filter["slam_laser_filter<br/>rclcpp Node"]
        pgs["slam_pgraph_server<br/>lifecycle 노드 · SLAM 본체"]
        util["slam_scan_matcher<br/>slam_submap_server<br/>파라미터만 읽는 lifecycle 노드"]
    end
    subgraph LIBS["pgraph_server에 링크된 라이브러리"]
        sm["ScanMatcher<br/>예측·스캔 매칭"]
        smap["SubmapServer 두 벌<br/>작업 지도·표시 지도"]
        pg["PoseGraphServer<br/>키프레임·루프·최적화"]
    end
    maps["/slam/map/temp<br/>/slam/map/temp/raw<br/>/slam/map/temp/refined"]
    poses["/slam/mapper/odometry<br/>/slam/mapper/pose"]
    gdebug["/slam/mapper/graph_debug<br/>JSON"]
    tfout["TF map → odom"]
    users["RViz·AMR 스택"]

    lidar -->|"/scan"| filter
    filter -->|"/slam/mapper/scan/filtered"| pgs
    wheel -->|"/odom"| pgs
    imu -->|"/imu"| pgs
    pgs --- sm
    pgs --- smap
    pgs --- pg
    pgs --> maps
    pgs --> poses
    pgs --> gdebug
    pgs --> tfout
    maps --> users
    poses --> users
    gdebug --> users
    tfout --> users
```

| 패키지 | 하는 일 |
| --- | --- |
| `slam_mapper` | 메타패키지. 나머지 다섯을 묶는다 |
| `slam_bringup` | `slam.launch.py`와 파라미터 파일 `slam.yaml` |
| `slam_laser_filter` | 스캔 전처리 노드 |
| `slam_scan_matcher` | `ScanMatcher` 라이브러리와 파라미터 노드 |
| `slam_submap_server` | `SubmapServer` 라이브러리와 파라미터 노드 |
| `slam_pgraph_server` | `PoseGraphServer` 라이브러리와 SLAM 본체 노드 |

- **노드는 넷, SLAM은 하나에서 돈다.** 매칭·지도·그래프는 라이브러리 클래스로 나누고, `slam_pgraph_server`가 이 셋을 가지고 스캔 한 장의 흐름을 이끈다. 한 클래스였던 `SlamMapper`의 함수들이 이름 그대로 이 클래스들로 옮겨 갔다.
- **라이프사이클은 launch가 관리한다.** 라이프사이클 노드 셋에 launch가 바로 configure를 보내고, inactive에 이르면 activate를 보낸다. 따로 lifecycle manager 노드는 없다.
- **스레드는 하나다.** 라이프사이클 노드 셋은 `SingleThreadedExecutor`로 돈다. 스캔·오도메트리·IMU 콜백과 출력 타이머가 차례로 실행된다.
- **표준 메시지만 쓴다.** 사용자 정의 msg·srv·action은 없다. 그래프 디버그는 `std_msgs/String`에 JSON을 담아 발행한다.
- **설정은 파일 하나다.** 파라미터는 모두 `slam_bringup/params/slam.yaml`에 있다. 저장소는 이 파일만 읽고 아무것도 쓰지 않는다.

### 코드가 실제로 하는 일

1. `slam_laser_filter`가 `/scan`을 받아 정해 둔 각도 구간과 최대 거리 근처 값을 비우고 `/slam/mapper/scan/filtered`로 다시 낸다.
2. `slam_pgraph_server`가 스캔마다 한 바퀴를 돈다. 오도메트리로 포즈를 예측하고, 지금 지도에 스캔을 맞춰 보정하고, `map → odom`을 고치고, 스캔을 점유 격자에 그린다.
3. 일정 거리나 각도를 움직이면 키프레임을 남긴다. 키프레임마다 루프 후보를 찾는다. 루프를 받아들이면 포즈 그래프를 최적화하고, 모든 키프레임 스캔으로 지도를 다시 그린다.
4. 250ms 타이머가 키프레임 스캔으로 표시용 지도를 새로 그리고, 지도 셋·보정된 포즈·그래프 디버그 JSON·`map → odom` TF를 발행한다.

SLAM 일을 하는 노드는 `slam_pgraph_server` 하나다. `slam_scan_matcher`와 `slam_submap_server`는 라이브러리로 `slam_pgraph_server`에 링크된다. 같은 이름의 노드는 파라미터를 읽어 로그로 남기기만 한다.

노드와 토픽, 스캔 매처·점유 격자·포즈 그래프·루프 클로저 정책, 상태 기계·시나리오·DFD·클래스는 [설계 · 알고리즘](/projects/ros-slam-mapper-design/) 탭에 정리했다.

### 결정 기록

#### AMR 0.14.4 기준선 고정
- **결정 질문** 떼어 낸 저장소에서 알고리즘을 바로 고칠 것인가, `amr_slam_mapper` 0.14.4 동작을 먼저 그대로 옮길 것인가?
- **검토 대안** 분리한 날 `map → odom` 갱신을 백엔드 우선 정책으로 바꿨으나, 04-06에 걷어 내고 0.14.4 동작으로 되돌렸다.
- **선택 근거** 루프 직후 지도가 기우는 원인을 찾으려면 0.14.4와의 동작 차이부터 밝혀야 했다. 그래서 패키지 나누기·토픽 옮기기·bringup 정리만 허용했다.
- **감수한 트레이드오프** 기준선과의 차이를 해소할 때까지 새 프론트엔드·백엔드 아이디어는 넣지 않았다.

#### 다음 개선 대상을 포즈에서 지도 그리기로
- **결정 질문** 0.2.1 다음 개선을 스캔 매처 점수 모델에 둘 것인가, 지도 그리기에 둘 것인가?
- **검토 대안** 0.2.2에서 점수 모델 조정을 두 번 시도했으나 모두 되돌렸고, 0.2.2를 품질 비교 기준에서 뺐다.
- **선택 근거** 0.2.1의 포즈 추정은 좋아 보였지만 지도 그리는 품질은 `slam_toolbox`에 크게 못 미쳤다. 0.2.1을 포즈 기준선으로 고정하고 작업 지도와 표시 지도를 나눴다.
- **감수한 트레이드오프** 점수 모델 실험은 포즈 기준선이 굳고, 바꾼 효과를 렌더링 퇴행과 섞지 않고 잴 수 있을 때까지 다시 열지 않기로 했다.

#### 스캔 필터는 잡음 정리만
- **결정 질문** 필터링된 스캔에서 최대 거리 근처 값을 기본으로 버릴 것인가?
- **검토 대안** 0.3.0의 `slam_laser_filter`는 최대 거리 근처 거부를 켠 채로 들어왔고, 0.3.2에서 기본값을 껐다.
- **선택 근거** 매핑 거리를 지키는 쪽을 택했다. 창문·유리로 새는 빔은 고정 각도 마스크로 막고, 최대 거리 근처 거부는 먼 거리 잡음이 그 때문에 잃는 벽 정보보다 해로울 때만 켠다.
- **감수한 트레이드오프** 먼 거리에서 새는 빔은 각도 마스크로만 막게 되었고, 기본 마스크는 비어 있다. 로봇·현장별 마스크 구간 정리는 TODO로 남았다.

## 03 구현 과정

### 스캔 전처리

`slam_laser_filter`는 스캔을 고치지 않고 걸러서 다시 낸다. 각도 구간 마스크는 창문·유리로 새는 빔을 막는 용도다. 최대 거리 근처 값 거부는 기본으로 꺼 두었다. README의 방침은 잡음만 정리하고 매핑 거리는 지키는 것이다.

### 스캔 매칭으로 위치 바로잡기

오도메트리로 예측한 포즈 둘레에서 스캔을 지도에 맞춘다. ±0.15m·±12°를 거친 간격으로 탐색하고, 가장 좋은 자리 둘레를 고운 간격으로 다시 탐색한다. 예측에서 멀어질수록 점수를 깎는다.

보정은 조심스럽게 받는다. 점수가 2.0 이상 오르지 않거나, 보정이 0.08m나 6°를 넘으면 버리고 예측 포즈를 쓴다. 지도에 점유 칸이 50개가 안 되면 맞추지 않는다. 버린 이유는 다섯 가지로 나눠 남긴다. IMU 방향을 섞는 기능도 있지만 기본은 꺼져 있다.

### 점유 격자 지도

칸마다 정수 점수를 둔다. 빔 끝점은 +20, 빔이 지나간 칸은 −3이다. 20 이상이면 점유, −5 이하면 빈 칸, 그 사이는 모름이다. 기본 격자는 0.05m 칸 400 × 400개로, 20m × 20m다.

지도는 두 벌이다. 작업 지도는 스캔이 올 때마다 바로 그리고, 프론트엔드가 여기에 맞춘다. 표시 지도는 포즈 그래프의 키프레임 스캔으로 매번 새로 그린다. 표시 지도에서는 홀로 떨어진 점을 지우고 한 칸짜리 틈을 메운다.

### 키프레임과 루프 클로저

0.30m나 0.30rad를 움직이면 키프레임을 남긴다. 제자리에서 돌고 있으면 0.70rad까지 기다린다. 키프레임은 스캔 전체를 함께 저장한다.

새 키프레임마다 루프 후보를 찾는다. 15개 이상 앞선 키프레임 가운데 빔 32개로 만든 거리 서술자가 비슷한 것만 고른다. 고른 자리 둘레 ±0.25m·±18°에서 다시 점수를 매기고, 가장 높은 점수가 20 이상이어야 받아들인다. README와 TODO는 거짓 루프를 막는 일을 재현율보다 앞에 둔다.

### 포즈 그래프 최적화와 다시 그리기

루프를 받아들이면 그래프를 최적화한다. 외부 그래프 라이브러리 없이, 간선을 따라 오차를 조금씩 나눠 주는 반복 완화를 20번 돈다. 0번 노드는 고정한다. 루프 간선(2.0)에 오도메트리 간선(1.25)보다 큰 가중치를 준다. 최적화가 끝나면 모든 키프레임 스캔으로 작업 지도를 다시 그리고 `map → odom`을 다시 계산한다.

### 출력과 진단

모든 출력은 250ms(4Hz) 타이머로 발행한다.

| 출력 | 타입 | 내용 |
| --- | --- | --- |
| `/slam/map/temp` | `nav_msgs/OccupancyGrid` | 표시용 정제 지도 |
| `/slam/map/temp/refined` | `nav_msgs/OccupancyGrid` | `/slam/map/temp`와 같은 정제 지도 |
| `/slam/map/temp/raw` | `nav_msgs/OccupancyGrid` | 프론트엔드가 맞추는 작업 지도 |
| `/slam/mapper/odometry` | `nav_msgs/Odometry` | `map` 기준 보정된 포즈 |
| `/slam/mapper/pose` | `geometry_msgs/PoseStamped` | 같은 포즈 |
| `/slam/mapper/graph_debug` | `std_msgs/String` | 노드·간선·서브맵을 담은 JSON |
| TF | — | `map → odom` |

매처는 스캔마다 예측·거친·고운·최종 점수, 보정 크기, 거절 이유를 `ScanMatchDebugInfo`에 담는다. 이 진단은 2초에 한 번 로그로 남긴다.

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Humble. 브랜치 이름 `humble/develop/X.Y.Z`의 앞머리가 배포판이다 |
| 언어 | C++17 (`-Wall -Wextra -Wpedantic`). 런치 파일만 Python |
| 빌드 | `ament_cmake` 패키지 6개, `colcon build` |
| 의존성 | `rclcpp`, `rclcpp_lifecycle`, `sensor_msgs`, `nav_msgs`, `geometry_msgs`, `std_msgs`, `tf2_ros`. Eigen·Ceres·g2o 같은 수학·SLAM 라이브러리는 쓰지 않는다 |
| 입력 | `/scan` (`sensor_msgs/LaserScan`), `/odom` (`nav_msgs/Odometry`), `/imu` (`sensor_msgs/Imu`) |
| 로봇 | TurtleBot3. 0.2.2에서 TurtleBot3 bringup을 함께 띄우는 선택 인자를 넣었다가 0.2.3에서 뺐다 |
| 실행 | `ros2 launch slam_bringup slam.launch.py` |

### 마일스톤

버전은 브랜치 이름으로 매겼다. 태그는 없다. 날짜는 커밋 기준이다.

- **04-02 · 0.1.0** — 이 저장소 시작. `amr_slam_mapper`를 `slam_*` 패키지로 나누고 토픽을 `/slam/*`로. 같은 날 AMR 0.15.0이 자기 복사본을 지움
- **04-06 · 0.2.0** — 거친 단계·고운 단계로 나눈 스캔 매칭. 최근 키프레임만으로 맞추는 방법은 시도 후 되돌림
- **04-06 · 0.2.1** — 매처 진단과 거절 이유. 이후 포즈 품질의 기준선
- **04-09 · 0.3.0** — `slam_laser_filter` 패키지. 입력을 `/slam/mapper/scan/filtered`로
- **04-09 · 0.3.1** — 벽 증거 보존은 시도 후 되돌림. 한 칸 틈 메우기. 사용 거리 8 → 12 → 8m. 마지막 커밋

<details>
<summary>전체 타임라인 (12개 항목)</summary>

| 날짜 | 버전 | 내용 |
| --- | --- | --- |
| 2026-03-18 | AMR | ros-amr-navigation의 `amr_map_server`에 스캔 매칭·자동 저장을 갖춘 SLAM-lite 지도 작성 |
| 03-30 | AMR | `amr_slam_mapper` 패키지 첫 커밋 |
| 04-02 | 0.1.0 | 이 저장소 시작. `amr_slam_mapper`를 `slam_*` 패키지로 나누고 토픽을 `/slam/*`로. 같은 날 AMR 0.15.0이 자기 복사본을 지움 |
| 04-06 | 0.1.0 | AMR 0.14.4 동작으로 다시 맞춤 |
| 04-06 | 0.2.0 | 거친 단계·고운 단계로 나눈 스캔 매칭. 최근 키프레임만으로 맞추는 방법은 시도 후 되돌림 |
| 04-06 | 0.2.1 | 매처 진단과 거절 이유. 이후 포즈 품질의 기준선 |
| 04-09 | 0.2.2 | TurtleBot3 bringup 선택 인자. 점수 모델 조정 두 번을 모두 되돌림. 품질 비교 기준에서 뺌 |
| 04-09 | 0.2.3 | 계획을 0.2.1 기준선으로 다시 세움. 표시 지도를 포즈 그래프에서 따로 그리는 경로 |
| 04-09 | 0.3.0 | `slam_laser_filter` 패키지. 입력을 `/slam/mapper/scan/filtered`로 |
| 04-09 | 0.3.2 | 필터를 잡음 정리만 하도록. 최대 거리 근처 거부는 기본 꺼짐 |
| 04-09 | 0.3.1 | 벽 증거 보존은 시도 후 되돌림. 한 칸 틈 메우기. 사용 거리 8 → 12 → 8m. 마지막 커밋 |
| 06-30 | AMR | AMR 스택이 외부 `slam_toolbox`로 옮겨 감 |

</details>

0.3.1 브랜치는 0.3.2 브랜치 위에서 이어졌다. 이력은 한 줄이고, 각 브랜치 끝은 다음 브랜치의 조상이다.

### 규모

마지막 커밋(2026-04-09) 기준으로 집계한 수치다.

- **커밋** 30개, 커밋한 날 3일 (04-02 4, 04-06 9, 04-09 17). 종류별로 feat 9, fix 7, docs 6, chore 3, refactor 1, 되돌림 4.
- **브랜치** 버전 브랜치 8개, 태그 0개. 줄 변화 +5,490 / −492.
- **패키지** ROS 패키지 6개, 실행 파일 4개. SLAM을 하는 실행 파일은 1개다.
- **C++** `.cpp` 11개 2,705줄, `.hpp` 7개 683줄. 패키지별로 `slam_laser_filter` 217, `slam_scan_matcher` 1,000, `slam_submap_server` 772, `slam_pgraph_server` 1,399줄.
- **그 밖의 파일** 런치 Python 1개 93줄, 파라미터 YAML 1개 164줄.
- **파라미터** `declare_parameter` 94개. 그중 76개가 `slam_pgraph_server`에 걸린다.
- **인터페이스** 사용자 정의 msg·srv·action 0개.
- **테스트** 테스트 케이스 0개. `ament_lint_auto`만 연결되어 있다. 대신 TODO에 같은 주행 패턴(직선 복도, 한 바퀴 돌아오기, 왼쪽으로 넓게 돌기 등)으로 비교하는 규칙을 적어 두었다.
- **문서** README 109줄, TODO 481줄, CHANGELOG 48줄.

## 내 역할

혼자 한 프로젝트다. 커밋 30개의 작성자는 모두 나다. 커밋 기록에서 보이는 일은 이렇다.

- 한 클래스였던 매퍼를 매칭·지도·그래프 라이브러리와 노드로 나누고, 토픽을 `/slam/*`로 옮겼다.
- 저장소 규칙을 README에 적었다. 의미 있는 변경마다 README·TODO·CHANGELOG를 함께 고친다. 그래서 브랜치마다 CHANGELOG 항목과 TODO의 하루 계획이 남아 있다.
- 실험은 한 번에 한 축씩 바꾸고 같은 주행 패턴으로 비교한다는 규칙을 TODO에 두었다. 나아지지 않은 시도는 되돌렸다. 되돌림 커밋이 4개이고, 0.2.2는 통째로 비교 기준에서 뺐다.
- 커밋에는 AI 공동 작성 표시가 없다. 저장소에는 AMR 쪽 SLAM 작업을 넘겨받을 때 쓴 AI 인계 프롬프트 파일이 함께 들어 있다.

[//]: # "채울 것: 직접 한 일과 AI 에게 맡긴 일의 경계, SLAM 을 직접 짜기로 한 이유, AMR 스택을 slam_toolbox 로 옮긴 판단과 이 저장소의 관계"

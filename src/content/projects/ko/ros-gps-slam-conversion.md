---
title: ros-gps-slam-conversion
summary: 실외 로봇의 SLAM 지도 좌표와 GPS 경위도를 서로 바꾸는 ROS 2 Foxy 패키지. 지도 파일 없이 기준점 두 개와 지도 아래 변의 방향만으로 현장마다 보정한다.
period: 2023-10 ~ 2024-05
role: 회사 업무 — 설계·구현 (C++ 첫 구현, Python 노드, 기준점 두 개 보정, 변환 서비스)
kind: work
stack: [ROS 2 Foxy, Python 3.8, rclpy, C++ (rclcpp), geometry_msgs, sensor_msgs, rosidl, colcon, Ubuntu 20.04]
order: 8
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/gps_slam_conversion
tab: 개요
tagline: 실외 로봇의 SLAM 지도 좌표와 GPS 경위도를 서로 바꾸는 ROS 2 Foxy 패키지
contribution: 회사 업무 — 커밋 46개 가운데 41개 기여(직접 쓴 33개 · PR 병합 8개), 다른 팀원 한 명이 커밋 5개를 더함
kpis:
  - value: "46"
    label: 커밋
    note: 기여 커밋 41개 · 병합한 PR 8개
  - value: "910줄"
    label: Python 코드
    note: launch·setup.py 포함 · C++ 시절 최대 1,499줄
  - value: "16개"
    label: 파라미터
    note: 현장 지도마다 YAML 하나
  - value: "3개"
    label: ROS 패키지
    note: 메타패키지 · 인터페이스 · 노드
hero:
  kind: diagram
repo:
  href: https://github.com/reidlo5135/gps_slam_conversion
  label: GitHub
---

실외 로봇이 SLAM 지도 위에서 아는 자기 위치를 GPS 경위도로, GNSS 수신기가 주는 경위도를 SLAM 지도 좌표로 바꾸는 ROS 2 패키지다. 회사 업무로 만들었다. 처음에는 C++로 짰고(2023-10 ~ 11), 2023-12에 Python 노드로 다시 썼다. GitHub 저장소 이름은 `gps_slam_conversion`이다.

## 01 기획 의도

- **문제** 로봇의 SLAM 위치는 지도 좌표계의 미터 값이고 GNSS 수신기는 같은 위치를 경위도로 낸다. 둘을 오가려면 SLAM 지도의 지구 위 위치, 기울기, 축척이 필요하다.
- **목표** 지도 파일을 읽지 않고 현장에서 잰 기준점 두 개와 지도 아래 변의 경위도만으로 위치·기울기·축척을 구한다. 현장마다 다른 값은 지도별 YAML의 파라미터 16개로 받는다.
- **제약** 위치 추정 스택, GNSS 수신기 드라이버, 결과를 쓰는 쪽은 저장소 밖에 있다. 노드 패키지의 설명과 라이선스는 아직 `TODO`다.

### 풀려는 문제

실외 현장의 로봇은 SLAM 지도 위에서 자기 위치를 잡는다. 이 위치는 지도 좌표계의 미터 값이다. GNSS 수신기는 같은 위치를 경도·위도로 낸다. 두 값을 오가려면 SLAM 지도가 지구 위 어디에, 얼마나 기울어, 어떤 축척으로 놓였는지 알아야 한다.

### 목표

이 패키지는 그 셋을 현장에서 잰 몇 개의 점으로 구한다. 지도 파일은 읽지 않는다. 현장 지도마다 YAML 하나에 파라미터 16개를 적는다.

| 묶음 | 파라미터 | 뜻 |
| --- | --- | --- |
| 지도 크기 | `slam_map_width`, `slam_map_height`, `slam_map_shift` | SLAM 지도 이미지의 가로·세로 픽셀, x 방향 픽셀 보정값 |
| 해상도 | `slam_map_resolution` | 픽셀당 미터. 미터와 픽셀 사이를 바꾸는 데 쓴다 |
| 기준점 두 개 | `std_point_slam_x1`·`y1`·`x2`·`y2`, `std_point_lon1`·`lat1`·`lon2`·`lat2` | SLAM 픽셀과 경위도를 둘 다 아는 점 |
| 지도 아래 변 | `start_point_lon`·`lat`, `end_point_lon`·`lat` | SLAM 지도 아래 변의 시작점과 끝점 경위도 |

아래 변의 방위에서 지도의 회전각을 얻는다. 두 기준점 사이의 실제 거리를 SLAM 지도의 x·y축 성분으로 나누고, 두 점의 픽셀 차이로 나눠 축마다 픽셀당 미터를 구한다. 이것으로 기운 SLAM 지도의 귀퉁이를 경위도로 옮기고, 지도를 감싸는 동서남북 정렬 사각형을 만든다. 변환은 이 사각형을 거친다.

```mermaid
flowchart LR
    M["SLAM 좌표<br/>미터"] -->|"× 1/해상도"| P["SLAM 지도<br/>픽셀"]
    P -->|"θ 회전 + 오프셋"| B["동서남북 정렬 사각형<br/>픽셀"]
    B -->|"LB ~ RT 선형 보간"| G["경도·위도"]
    G -.->|"역보간"| B
    B -.->|"오프셋 빼고 −θ 회전"| P
```

θ는 아래 변이 동쪽에서 돌아간 각이다. LB와 RT는 정렬 사각형의 왼쪽 아래와 오른쪽 위 귀퉁이 경위도다. 사각형 안에서는 경도와 위도를 각각 선형으로 보간한다.

[//]: # "그림: 가상의 좌표로 그린 보정 도식 — θ 만큼 기운 SLAM 지도, 그것을 감싸는 동서남북 정렬 사각형과 LB · RT, 기준점 두 개, 아래 변의 시작점 · 끝점"

이 저장소에는 변환 노드와 서비스 정의만 있다. 위치를 내는 위치 추정 스택, GNSS 수신기 드라이버, 변환 결과를 쓰는 쪽은 저장소 밖에 있다. 현장에서 지도를 새로 따면 YAML과 launch 파일 한 쌍을 더하고 노드를 다시 띄운다.

### 범위와 제약 — 아직 없는 것

저장소에 `TODO`로 남아 있는 것만 적는다.

- 노드 패키지 `gps_slam_converter`의 설명. `package.xml`에 `TODO: Package description`으로 남아 있다.
- 노드 패키지의 라이선스. `package.xml`과 `setup.py`에 `TODO: License declaration`으로 남아 있다. 메타패키지와 인터페이스 패키지는 Apache 2.0이다.

## 02 설계 의도

```mermaid
flowchart LR
    LOC["위치 추정 스택"]
    GNSS["GNSS 수신기 드라이버"]
    CLI["서비스 클라이언트"]
    YML["현장 YAML<br/>파라미터 16개"]
    GPSOUT["경위도를 쓰는 쪽"]
    SLAMOUT["SLAM 좌표를 쓰는 쪽"]
    subgraph REPO["저장소 gps_slam_conversion"]
        META["gps_slam_conversion<br/>메타패키지"]
        MSGS["gps_slam_conversion_msgs<br/>Conversion.srv"]
        subgraph CONV["gps_slam_converter · 노드 하나"]
            CN["ConverterNode<br/>ROS 입출력·단위·메시지"]
            PC["PositionConverter<br/>보정·회전·보간"]
        end
    end
    LOC -->|"/robot_pose<br/>geometry_msgs/Pose"| CN
    GNSS -->|"/ublox/fix<br/>sensor_msgs/NavSatFix"| CN
    CN -->|"/slam_to_gps<br/>sensor_msgs/NavSatFix"| GPSOUT
    CN -->|"/gps_to_slam<br/>geometry_msgs/Pose"| SLAMOUT
    CLI <-->|"/gps_slam_converter/conversion"| CN
    YML -->|"시작할 때 한 번"| CN
    CN -->|"좌표 변환"| PC
    MSGS -.->|"서비스 타입"| CN
    META -.->|"exec_depend"| MSGS
    META -.->|"exec_depend"| CONV
```

- **패키지는 세 개다.** 메타패키지 `gps_slam_conversion`은 나머지 둘에 실행 의존만 건다. `gps_slam_conversion_msgs`는 서비스 `Conversion.srv` 하나를 정의한다. `gps_slam_converter`가 노드다.
- **노드는 하나다.** `main`이 `ConverterNode`를 만들어 `MultiThreadedExecutor`로 돌린다. 구독 두 개, 발행 두 개, 서비스 하나가 저마다 콜백 그룹을 가진다.
- **ROS와 기하를 나눴다.** `ConverterNode`는 파라미터, 토픽·서비스, 미터와 픽셀 사이의 단위 변환, 메시지 조립을 맡는다. 회전각, 거리, 귀퉁이 계산, 보간은 모두 `PositionConverter`에 있다. `domain.py`에는 `PositionPoint`·`Map` 데이터 클래스와 방향을 고르는 `WorkType` 열거형이 있다.
- **토픽 네 개는 `qos_profile_sensor_data`를 쓴다.** TF는 쓰지도 발행하지도 않는다.
- **읽는 파일은 YAML 하나다.** 지도 이미지도, DB도, 쓰는 파일도 없다. 보정 결과는 메모리에만 있다.

패키지와 설치 구조, 파라미터, 노드와 실행 모델, 클래스 구조, 시나리오, DFD, C++에서 Python으로 이어진 이력은 [설계](/projects/ros-gps-slam-conversion-design/) 탭, 좌표계, 보정 순서, 양방향 변환 수식과 계산 예는 [좌표 변환 알고리즘](/projects/ros-gps-slam-conversion-algorithms/) 탭에 정리했다.

### 결정 기록

#### 지도 범위와 축척을 구하는 보정 방식
- **결정 질문** 기운 SLAM 지도를 감싸는 정렬 사각형의 귀퉁이 경위도(LB·RT)와 축척을 무엇으로 구할 것인가?
- **검토 대안** 첫 C++ 버전은 LB·RT 경위도를 밖에서 받았고, 2023-11-08 `a468298`부터는 기준점 하나와 정해 둔 픽셀당 거리로 계산했다.
- **선택 근거** 2023-12-05 `29389d8`부터 두 기준점의 측량 거리를 지도 x·y축 성분으로 나눠 축마다 픽셀당 미터를 따로 구한다. 축척을 정해 둔 값이 아니라 현장 측량값에서 얻는다.
- **감수한 트레이드오프** 픽셀 차이는 절댓값, 경위도 성분은 부호를 유지해 쓰므로, 지도 이미지에서 두 번째 기준점이 첫째의 오른쪽 위에 있어야 맞는다. 두 점의 x 픽셀이 같으면 0으로 나누게 된다.

#### 현장 값을 코드 밖 YAML로
- **결정 질문** 현장 지도마다 다른 보정 값과 지도 해상도를 어디에 둘 것인가?
- **검토 대안** C++ 버전은 미터 ↔ 픽셀 배율을 코드에 고정했고, 파라미터는 YAML로 시작해 launch 안 딕셔너리로 옮겼다. Python 초기도 launch 안 딕셔너리를 썼다.
- **선택 근거** 2023-12-07 `c38bc56`에서 해상도를 `slam_map_resolution` 파라미터로 뺐고, 2023-12-22 `58d5aa9`에서 16개를 `config/`의 YAML로 옮겨 launch와 한 쌍으로 묶었다. 지도를 바꾸는 일은 launch 파일을 고르는 일이 된다.
- **감수한 트레이드오프** 값을 코드에서 빼면서 16개 모두 선언 기본값이 0이 됐다. 짝이 되는 YAML 없이 띄우면 생성자에서 `slam_map_resolution`으로 나누다 0으로 나누기 오류로 종료된다.

## 03 구현 과정

| 모듈 | 하는 일 |
| --- | --- |
| `gps_slam_conversion` | 메타패키지. 나머지 두 패키지에 실행 의존만 건다 |
| `gps_slam_conversion_msgs` | 서비스 `Conversion.srv` 하나를 정의한다 |
| `main.py` | `ConverterNode`를 만들어 `MultiThreadedExecutor`로 돌린다 |
| `ConverterNode` | 파라미터, 토픽·서비스, 미터 ↔ 픽셀 단위 변환, 메시지 조립 |
| `PositionConverter` | 회전각, 거리, 귀퉁이 계산, 보간 |
| `domain.py` | `PositionPoint`·`Map` 데이터 클래스와 방향을 고르는 `WorkType` 열거형 |
| `config/`·`launch/` | 현장 YAML과 launch 파일 한 쌍. launch가 노드 하나에 YAML 하나를 붙여 띄운다 |

### SLAM 위치를 경위도로

`/robot_pose`(`geometry_msgs/Pose`)를 받는다. 미터를 픽셀로 바꾼 뒤 경위도로 옮겨 `/slam_to_gps`(`sensor_msgs/NavSatFix`)로 발행한다. 타이머가 없다. 위치가 들어올 때마다 하나씩 발행한다.

### 경위도를 SLAM 좌표로

`/ublox/fix`(`sensor_msgs/NavSatFix`)를 받아 SLAM 좌표로 바꾸고 `/gps_to_slam`(`geometry_msgs/Pose`)으로 발행한다.

### 여러 점을 한 번에 — 변환 서비스

`/gps_slam_converter/conversion` 서비스(`gps_slam_conversion_msgs/srv/Conversion`)다. 요청의 `conversion_target`이 변환할 방향을 정한다.

| `conversion_target` | 요청 | 응답 |
| --- | --- | --- |
| `"SLAM"` | `gps_request_list` — 경위도 목록 | `slam_pose_response_list` — SLAM 포즈 목록 |
| `"GPS"` | `slam_pose_request_list` — SLAM 포즈 목록 | `gps_response_list` — 경위도 목록 |

서비스 정의는 첫 커밋 이후 바뀌지 않았다.

### 기준점 두 개로 하는 현장 보정

노드가 시작할 때 파라미터 16개를 읽어 한 번 보정한다. 회전각, 축마다의 픽셀당 미터, 정렬 사각형의 크기와 귀퉁이 경위도를 구해 메모리에 둔다. 실행 중에 파라미터를 바꾸는 콜백은 없다. 값을 바꾸면 노드를 다시 띄운다.

### 현장별 설정과 launch

`config/`의 YAML과 `launch/`의 launch 파일이 한 쌍이다. launch 파일은 노드 하나에 YAML 하나를 붙여 띄운다. 릴리스 브랜치에는 시험용 한 쌍과 실외 현장 지도 두 장의 설정이 있다.

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Foxy |
| OS | Ubuntu 20.04 |
| 언어 | Python 3.8.10 (README 기준). 인터페이스 패키지는 CMake와 `rosidl`로 생성한다 |
| 패키지 형식 | 노드는 `ament_python`, 메타패키지와 인터페이스는 `ament_cmake` |
| 쓰는 모듈 | `rclpy`, `numpy`, `geometry_msgs`, `sensor_msgs`, `std_msgs`, `builtin_interfaces` |
| 입력 | 위치 추정 스택의 `/robot_pose`, GNSS 수신기 드라이버의 `/ublox/fix`. 둘 다 이 저장소 밖에 있다 |
| 실행 | 실행 파일 `gps_slam_converter` 하나를 launch 파일로 띄운다 |

README의 순서대로 인터페이스 패키지를 먼저 빌드하고, 그다음 노드 패키지를 빌드한다.

```bash
source /opt/ros/foxy/setup.bash
colcon build --packages-select gps_slam_conversion_msgs
source install/setup.bash
colcon build --packages-select gps_slam_converter
source install/setup.bash
ros2 launch gps_slam_converter test.launch.py
```

### 마일스톤

- **2023-10-24 · C++** — 첫 커밋. `rclcpp` 노드, `PositionConverter`, `Conversion.srv` 골격
- **12-04 · Python** — C++ 소스를 지우고 `rclpy` 노드로 다시 씀
- **12-05 ~ 07 · Python** — 기준점 두 개로 축마다 축척을 구하는 보정, 첫 실외 현장 launch, `slam_map_resolution` 파라미터. PR #7
- **2024-03-29 ~ 05-26 · 리허설** — 변환 리허설 브랜치를 만들어 PR #8로 `main`에 병합
- **2025-06-22 · v1.0.0** — 다른 팀원이 릴리스 브랜치에 소스 동결 커밋을 남김 (`setup.py` 0.1.3, 인터페이스 1.0.0)

<details>
<summary>전체 타임라인 (12개 항목)</summary>

| 날짜 | 단계 | 내용 |
| --- | --- | --- |
| 2023-10-24 | C++ | 첫 커밋. `rclcpp` 노드, `PositionConverter`, `Conversion.srv` 골격 |
| 10-25 ~ 31 | C++ | 변환·서비스 로직. PR #1·#2 |
| 11-04 ~ 08 | C++ | YAML 파라미터와 launch 파일. 기준점 하나와 정해 둔 픽셀당 미터로 지도 영역을 구하는 첫 보정. PR #3 ~ #5 |
| 11-16 ~ 26 | C++ 0.1.2 | 파라미터 정리, 경로별 설정·launch, 변환 오류 처리. PR #6. C++의 마지막 모습은 6개 파일 1,499줄 |
| 12-04 | Python | C++ 소스를 지우고 `rclpy` 노드로 다시 씀 |
| 12-05 ~ 07 | Python | 기준점 두 개로 축마다 축척을 구하는 보정, 첫 실외 현장 launch, `slam_map_resolution` 파라미터. PR #7 |
| 12-10 | Python | 변환 조정. 다른 팀원도 현장 값 조정 커밋을 더함 |
| 12-22 ~ 26 | Humble 시도 | ROS 2 Humble로 옮기는 브랜치. 병합하지 않음 |
| 2024-03-29 ~ 05-26 | 리허설 | 변환 리허설 브랜치를 만들어 PR #8로 `main`에 병합 |
| 2024-05-27 | `setup.py` 0.2.1 | 다른 현장용 브랜치. 그 현장의 설정·launch, 코드 스타일 정리. 내 마지막 커밋 |
| 2024-11-10 | — | 다른 팀원이 두 번째 지도 설정을 더함 |
| 2025-06-22 | v1.0.0 | 다른 팀원이 릴리스 브랜치에 소스 동결 커밋을 남김 (`setup.py` 0.1.3, 인터페이스 1.0.0) |

</details>

### 규모

릴리스 브랜치의 v1.0.0 동결 커밋 기준으로 집계한 수치다.

- **ROS 패키지** 3개 — 메타패키지 `gps_slam_conversion` 0.1.0, 인터페이스 `gps_slam_conversion_msgs` 1.0.0, 노드 `gps_slam_converter` (`setup.py` 0.1.3).
- **ROS 인터페이스** — 노드 1개, 구독 2개, 발행 2개, 서비스 1개, 직접 정의한 서비스 타입 1개, 파라미터 16개.
- **코드** — Python 910줄(launch·`setup.py` 포함). `converter.py` 377줄, `converter_node.py` 376줄, `main.py` 25줄, `domain.py` 23줄, launch 파일 3개 72줄, `setup.py` 37줄. YAML 5개 92줄. 추적 파일 26개.
- **C++ 시절** — 2023-11 말 가장 컸을 때 6개 파일 1,499줄.
- **커밋** 46개(병합 9개), 병합한 PR 8개. 달별로는 2023년 10월 9, 11월 19, 12월 12, 2024년 3월 1, 4월 1, 5월 2, 11월 1, 2025년 6월 1개다.
- **브랜치** 원격 11개.

## 내 역할

회사 업무다. 저장소는 내 GitHub 계정에 두고, 개발 브랜치에서 PR로 `main`에 합쳤다.

- 커밋 46개 가운데 41개가 내 것이다. 33개는 직접 쓴 커밋이고, 8개는 GitHub에서 PR을 병합한 커밋이다.
- 첫 C++ 구현, Python으로 다시 쓰기, 기준점 두 개 보정, 서비스 정의, Humble 이전 시도를 내가 커밋했다. 내 마지막 커밋은 2024-05-27이다.
- 릴리스 브랜치에서 `converter.py`, `domain.py`, `main.py`, `Conversion.srv`는 모든 줄이 내가 작성한 커밋에서 나왔다(`git blame` 기준).
- 다른 팀원 한 명이 커밋 5개(병합 1개 포함)를 더했다. 현장 값 조정, 두 번째 지도 설정, 2025-06의 v1.0.0 소스 동결이다.
- AI 공동 작성 표시가 있는 커밋은 없다.

[//]: # "채울 것: 이 패키지가 현장 시스템에서 맡은 자리, 기준점 두 개 보정을 고른 이유, C++ 에서 Python 으로 옮긴 이유"

---
title: H사 무인 지상 차량 과제
summary: H사 무인 지상 차량(UGV)의 ROS 2 Foxy 쪽 관제 인터페이스와 자율주행 제어. 차량 데이터를 MQTT로 Android 태블릿 관제에 올리고, 관제의 명령을 MQTT로 받아 ROS 2 명령으로 바꿔 양방향 제어를 만들었다.
period: 2023-05 ~ 2024-12
role: 회사 업무 — (주)웨이브엠 개발팀 대리 · MQTT 관제 인터페이스, GPS → SLAM 좌표 변환·자율주행 제어 노드
kind: work
stack: [C++14, Python 3.10.12, ROS 2 Foxy, MQTT, Ubuntu 20.04, Git]
order: 33
links: []
tagline: H사 무인 지상 차량(UGV)의 ROS 2 Foxy 쪽 관제 인터페이스와 자율주행 제어
hero:
  kind: diagram
---

H사 무인 지상 차량(UGV) 과제에서 차량 ROS 2 쪽의 관제 인터페이스와 자율주행 제어를 맡았다. (주)웨이브엠 개발팀 대리로 일했다. 차량과 Android 태블릿 관제 시스템 사이를 MQTT로 잇고, GPS 좌표를 SLAM 좌표로 맞추며, 자율주행의 goal부터 결과 보고까지의 흐름을 만들었다.

## 01 기획 의도

- **문제** 차량은 ROS 2 Foxy에서, 관제는 외부 Android 태블릿에서 동작해 둘을 연동해야 한다. 차량은 SLAM 지도 좌표로 주행하는데 외부 위치는 GPS 경위도다.
- **목표** 차량 데이터와 관제 명령이 MQTT로 양방향으로 오가게 하고, GPS를 SLAM 좌표에 정합하며, goal부터 결과 보고까지의 흐름을 만든다.
- **제약** 맡은 범위는 차량 ROS 2 쪽이다.

### 무엇을 위한 시스템인가

차량은 ROS 2 Foxy 환경에서 동작하고, 관제는 외부 Android 태블릿에서 수행한다. 둘은 ROS 2로 직접 연결되지 않으며 사이에 MQTT를 둔다.

통신 흐름은 양방향이다.

| 방향 | 오가는 것 |
| --- | --- |
| 차량 → 관제 | 센서 데이터, 위치 데이터, 주행 상태, 완료·중단 결과 |
| 관제 → 차량 | 작업 명령, 수동 제어 입력 |

차량은 SLAM 지도 좌표계 기준으로 주행하는 반면, 외부에서 들어오는 위치는 GPS 경위도다. 이 두 좌표계를 정합하는 작업도 과제에 포함되었다.

## 02 설계 의도

### 구성

```mermaid
flowchart LR
    TAB["Android 태블릿<br/>관제 시스템"]
    subgraph UGV["차량 · ROS 2 Foxy"]
        SEN["센서·위치 데이터"]
        BR["ROS 2–MQTT<br/>브리징 노드"]
        NAV["자율주행<br/>제어 노드"]
        CONV["GPS → SLAM<br/>좌표 정합 노드"]
        DRV["차량 구동"]
    end
    GNSS["GNSS 수신기"]
    SEN -->|"ROS 2 토픽"| BR
    BR -->|"MQTT"| TAB
    TAB -->|"MQTT<br/>작업 명령·수동 제어"| BR
    BR -->|"goal"| NAV
    BR -->|"수동 제어 명령"| DRV
    NAV -->|"상태·완료·중단"| BR
    GNSS -->|"/ublox/fix"| CONV
    CONV -.->|"/gps_to_slam"| NAV
```

- **브리징 노드가 경계다.** 관제 측은 MQTT만 사용한다. ROS 2 메시지와 MQTT 메시지 사이의 변환은 모두 이 노드에서 처리한다.
- **좌표 정합 노드는 GPS를 SLAM 좌표로 바꾼다.** 자율주행이 쓰는 좌표계와 외부 위치가 같은 공간을 가리키도록 맞춘다.
- **자율주행 제어 노드는 goal 하나의 처음과 끝을 맡는다.** goal을 받고, 주행 상태를 피드백하며, 완료나 중단으로 종료를 알린다.

### 흐름

관제에서 작업 명령을 내려 차량이 주행을 마칠 때까지의 흐름이다.

```mermaid
sequenceDiagram
    participant T as 태블릿 관제
    participant B as 브리징 노드
    participant N as 자율주행 제어 노드
    T->>B: 작업 명령 (MQTT)
    B->>N: goal 설정 (ROS 2)
    loop 주행 중
        N-->>B: 주행 상태 피드백
        B-->>T: 상태 (MQTT)
    end
    alt 도착
        N-->>B: 완료
    else 중단·예외
        N-->>B: 중단 결과
    end
    B-->>T: 결과 보고 (MQTT)
```

결과는 정상 완료뿐 아니라 중단이나 예외로 종료된 경우에도 관제에 전달된다. 예외 처리와 상태 회신을 이 흐름에 맞춰 다듬었다.

### 결정 기록

#### 차량과 관제 사이의 MQTT 경계
- **결정 질문** ROS 2 Foxy 차량과 외부 Android 태블릿 관제를 어떤 방식으로 이을 것인가?
- **검토 대안** 차량과 관제를 ROS 2로 직접 연결하는 구성.
- **선택 근거** 관제 측은 MQTT만 쓰게 하고, ROS 2와 MQTT 사이의 변환을 브리징 노드 한 곳을 경계로 모았다.

## 03 구현 과정

| 모듈 | 하는 일 |
| --- | --- |
| ROS 2–MQTT 브리징 노드 | 센서·위치 데이터와 주행 상태를 MQTT로 관제에 올리고, 작업 명령·수동 제어를 ROS 2 명령으로 바꾼다 |
| GPS → SLAM 좌표 정합 노드 | `/ublox/fix`를 받아 `/gps_to_slam`을, `/robot_pose`를 받아 `/slam_to_gps`를 발행한다 |
| 자율주행 제어 노드 | goal을 받아 주행 상태를 피드백하고 완료·중단 결과를 보고한다 |
| Launch·파라미터 구성 | 개발·테스트·실차 운영 환경을 같은 방식으로 기동한다 |

### 맡은 일

#### MQTT 기반 ROS 2 관제 인터페이스

- ROS 2 기반 MQTT 브리징 노드를 설계하고 구현했다.
- 센서와 위치 데이터를 MQTT로 태블릿 관제에 중계했다.
- 작업 명령과 수동 제어처럼 외부에서 오는 명령을 MQTT로 받아 ROS 2 명령으로 바꾸는 역방향 흐름을 만들었다. 이로써 관제와 차량 사이의 제어가 양방향으로 이어졌다.

#### GPS → SLAM 좌표 정합

- GPS(Global) 좌표를 SLAM(Local) 좌표로 바꾸는 정합 노드를 개발했다.
- 기준점 설정, 상대 오차 보정, 시계열 동기화 처리를 넣어 위치 정밀도를 높였다.

이 차량에 쓴 변환기는 `gps_slam_conversion` 저장소의 `UGV/Foxy/Dev` 브랜치다. `/ublox/fix`를 받아 `/gps_to_slam`을, `/robot_pose`를 받아 `/slam_to_gps`를 발행하고, 여러 점을 한 번에 변환하는 `/gps_slam_converter/conversion` 서비스를 제공한다. 이 브랜치에는 차량 현장 설정 `ugv_seongnam_params.yaml`과 그 launch 파일 한 쌍이 있다. 2024-05-27에 커밋했고 `setup.py` 버전은 0.2.1이다. 변환 알고리즘과 보정 방법은 이 변환기를 처음 만든 다른 과제의 페이지 [ros-gps-slam-conversion](/projects/ros-gps-slam-conversion/)에 정리했다.

#### 자율주행 제어 노드

- goal 설정, 주행 상태 피드백, 완료·중단 결과 보고의 흐름을 한 노드에 구성했다.
- 예외 처리와 상태 회신을 안정화했다.

#### Launch와 파라미터 관리

- Launch 파일을 자동화하고 파라미터 구성을 관리하는 체계를 들였다.
- 개발·테스트·실차 운영 환경을 동일한 방식으로 기동할 수 있게 했다.

### 결과

- 관제 → 차량, 차량 → 관제의 양방향 제어가 MQTT로 이어졌다.
- 외부 GPS 위치와 자율주행의 SLAM 좌표가 같은 공간을 가리키게 되었다.
- 개발·테스트·실차 운영 환경 사이의 설정이 일관되어 배포와 유지보수가 수월해졌다.

### 기술

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Foxy |
| OS | Ubuntu 20.04 |
| 언어 | C++14, Python 3.10.12 |
| 통신 | MQTT (차량 ↔ Android 태블릿 관제) |
| 위치 입력 | GNSS `/ublox/fix`, SLAM `/robot_pose` |
| 형상 관리 | Git |

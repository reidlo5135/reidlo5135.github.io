---
title: H사 무인 지상 차량 과제
summary: H사 무인 지상 차량(UGV)의 ROS 2 Foxy 쪽 관제 인터페이스와 자율주행 제어. 차량 데이터를 MQTT 로 Android 태블릿 관제에 올리고, 관제의 명령을 MQTT 로 받아 ROS 2 명령으로 바꿔 양방향 제어를 만들었다.
period: 2023-05 ~ 2024-12
role: 회사 업무 — (주)웨이브엠 개발팀 대리 · MQTT 관제 인터페이스, GPS → SLAM 좌표 변환 · 자율주행 제어 노드
kind: work
stack: [C++14, Python 3.10.12, ROS 2 Foxy, MQTT, Ubuntu 20.04, Git]
order: 33
links: []
---

H사 무인 지상 차량(UGV) 과제에서 차량 ROS 2 쪽의 관제 인터페이스와 자율주행 제어를 맡았다. (주)웨이브엠 개발팀 대리로 일했다. 차량과 Android 태블릿 관제 시스템 사이를 MQTT 로 잇고, GPS 좌표를 SLAM 좌표로 맞추고, 자율주행의 goal 부터 결과 보고까지의 흐름을 만들었다.

[//]: # "채울 것: 차량 사진이나 관제 화면 캡처 (공개해도 되는 것만)"

## 무엇을 위한 시스템인가

차량은 ROS 2 Foxy 위에서 돈다. 관제는 차량 밖의 Android 태블릿이다. 둘은 ROS 2 로 직접 이어지지 않는다. 사이에 MQTT 를 둔다.

길은 두 방향이다.

| 방향 | 오가는 것 |
| --- | --- |
| 차량 → 관제 | 센서 데이터, 위치 데이터, 주행 상태, 완료 · 중단 결과 |
| 관제 → 차량 | 작업 명령, 수동 제어 입력 |

차량은 SLAM 지도 위의 좌표로 움직인다. 바깥에서 오는 위치는 GPS 경위도다. 두 좌표계를 맞추는 일도 이 과제에 들어 있다.

[//]: # "채울 것: 차량이 하는 작업과 운용 환경 (공개해도 되는 범위에서)"

## 구성

```mermaid
flowchart LR
    TAB["Android 태블릿<br/>관제 시스템"]
    subgraph UGV["차량 · ROS 2 Foxy"]
        SEN["센서 · 위치 데이터"]
        BR["ROS 2–MQTT<br/>브리징 노드"]
        NAV["자율주행<br/>제어 노드"]
        CONV["GPS → SLAM<br/>좌표 정합 노드"]
        DRV["차량 구동"]
    end
    GNSS["GNSS 수신기"]
    SEN -->|"ROS 2 토픽"| BR
    BR -->|"MQTT"| TAB
    TAB -->|"MQTT<br/>작업 명령 · 수동 제어"| BR
    BR -->|"goal"| NAV
    BR -->|"수동 제어 명령"| DRV
    NAV -->|"상태 · 완료 · 중단"| BR
    GNSS -->|"/ublox/fix"| CONV
    CONV -.->|"/gps_to_slam"| NAV
```

- **브리징 노드가 경계다.** 관제는 MQTT 만 안다. ROS 2 메시지와 MQTT 메시지 사이의 변환은 모두 이 노드에서 한다.
- **좌표 정합 노드는 GPS 를 SLAM 좌표로 바꾼다.** 자율주행이 쓰는 좌표계와 바깥의 위치가 같은 공간을 가리키게 한다.
- **자율주행 제어 노드는 goal 하나의 처음과 끝을 맡는다.** goal 을 받고, 주행 상태를 돌려주고, 완료나 중단으로 끝을 알린다.

[//]: # "채울 것: MQTT 토픽 이름과 메시지 형식, 브로커 위치"

## 흐름

관제에서 작업 명령을 보내 차량이 주행을 마치기까지의 길이다.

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
    else 중단 · 예외
        N-->>B: 중단 결과
    end
    B-->>T: 결과 보고 (MQTT)
```

결과는 성공일 때만 오지 않는다. 중단이나 예외로 끝나도 관제는 그 사실을 받는다. 예외 처리와 상태 회신을 이 흐름에 맞춰 다듬었다.

## 맡은 일

### MQTT 기반 ROS 2 관제 인터페이스

- ROS 2 기반 MQTT 브리징 노드를 설계하고 구현했다.
- 센서와 위치 데이터를 MQTT 로 태블릿 관제에 중계했다.
- 작업 명령과 수동 제어처럼 바깥에서 오는 명령을 MQTT 로 받아 ROS 2 명령으로 바꾸는 역방향 흐름을 만들었다. 이것으로 관제와 차량 사이의 제어가 양방향이 되었다.

### GPS → SLAM 좌표 정합

- GPS(Global) 좌표를 SLAM(Local) 좌표로 바꾸는 정합 노드를 개발했다.
- 기준점 설정, 상대 오차 보정, 시계열 동기화 처리를 넣어 위치 정밀도를 높였다.

이 차량에 쓴 변환기는 `gps_slam_conversion` 저장소의 `UGV/Foxy/Dev` 브랜치다. `/ublox/fix` 를 받아 `/gps_to_slam` 을, `/robot_pose` 를 받아 `/slam_to_gps` 를 내고, 여러 점을 한 번에 바꾸는 `/gps_slam_converter/conversion` 서비스를 연다. 이 브랜치에는 차량 현장 설정 `ugv_seongnam_params.yaml` 과 그 launch 파일 한 쌍이 있다. 2024-05-27 에 커밋했고 `setup.py` 버전은 0.2.1 이다. 변환 알고리즘과 보정 방법은 이 변환기를 처음 만든 다른 과제의 페이지 [ros-gps-slam-conversion](/projects/ros-gps-slam-conversion/) 에 정리했다.

### 자율주행 제어 노드

- goal 설정, 주행 상태 피드백, 완료 · 중단 결과 보고의 흐름을 한 노드에 구성했다.
- 예외 처리와 상태 회신을 안정화했다.

### Launch 와 파라미터 관리

- Launch 파일을 자동화하고 파라미터 구성을 관리하는 체계를 들였다.
- 개발, 테스트, 실차 운영 환경을 같은 방식으로 띄우게 했다.

## 결과

- 관제 → 차량, 차량 → 관제의 양방향 제어가 MQTT 로 이어졌다.
- 바깥의 GPS 위치와 자율주행의 SLAM 좌표가 같은 공간을 가리키게 되었다.
- 개발 · 테스트 · 실차 운영 환경 사이의 설정이 일관되어 배포와 유지보수가 수월해졌다.

[//]: # "채울 것: 공개할 수 있는 결과 (시험 · 시연 여부, 정밀도 개선 폭 등 숫자가 있다면)"

## 기술

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Foxy |
| OS | Ubuntu 20.04 |
| 언어 | C++14, Python 3.10.12 |
| 통신 | MQTT (차량 ↔ Android 태블릿 관제) |
| 위치 입력 | GNSS `/ublox/fix`, SLAM `/robot_pose` |
| 형상 관리 | Git |

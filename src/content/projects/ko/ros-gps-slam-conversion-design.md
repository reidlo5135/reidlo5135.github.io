---
title: "ros-gps-slam-conversion · 설계"
summary: "SLAM 지도 좌표와 GPS 경위도를 오가는 변환 노드의 설계. 패키지와 설치 구조, 실행 모델, 클래스, 변환 시나리오의 시퀀스, DFD, 그리고 C++ → Python, Foxy → Humble 브랜치로 이어진 이력을 정리한다."
period: 2023-10 ~ 2024-05
role: "회사 업무 — 설계 · 구현 (변환 노드, 서비스 인터페이스, 보정 계산)"
kind: work
stack: [ROS 2 Foxy, Python, rclpy, C++, rclcpp, rosidl, ament_python, ament_cmake, launch_ros, NumPy]
order: 801
links:
  - label: GitHub
    href: https://github.com/reidlo5135/gps_slam_conversion
parent: ros-gps-slam-conversion
tab: 설계
---

이 페이지는 `gps_slam_conversion` 의 안쪽을 정리한다. 패키지와 설치 구조, 노드의 실행 모델, 클래스, 변환 시나리오, 데이터 흐름, 그리고 C++ 에서 Python 으로, Foxy 에서 Humble 브랜치로 이어진 이력이다. 기준은 v1.0.0 릴리스 브랜치의 동결 커밋 `ae58983` 이다. 패키지가 무엇을 하는지와 변환 경로의 큰 그림은 [개요](/projects/ros-gps-slam-conversion/) 탭에 있다.

## 패키지와 설치 구조

### 패키지 세 개

| 패키지 | 빌드 | 버전 | 담는 것 |
| --- | --- | --- | --- |
| `gps_slam_conversion` | `ament_cmake` | 0.1.0 | 메타패키지. 나머지 둘을 `exec_depend` 로 건다 |
| `gps_slam_conversion_msgs` | `ament_cmake` + `rosidl` | 1.0.0 | `srv/Conversion.srv` 하나. `std_msgs` · `geometry_msgs` · `sensor_msgs` 타입으로 만든다 |
| `gps_slam_converter` | `ament_python` | 0.1.3 (`setup.py`) | 노드, launch 파일, 파라미터 YAML |

노드 패키지 안에서는 ROS 입출력과 기하 계산을 모듈로 나눴다.

| 모듈 | 맡은 일 |
| --- | --- |
| `main.py` | `rclpy.init`, `ConverterNode` 생성, `MultiThreadedExecutor` 에 올려 spin, 끝나면 노드 정리와 `rclpy.shutdown` |
| `node/converter_node.py` | `ConverterNode`. 파라미터 선언 · 읽기, 미터 ↔ 픽셀 환산, 구독 · 발행 · 서비스, `Header` · `NavSatFix` · `Pose` 조립 |
| `position/converter.py` | `PositionConverter`. 회전각, 거리, 보정, 좌표 변환. 표준 라이브러리 `math` 로만 계산하고 ROS 메시지 타입은 쓰지 않는다. 노드 참조는 로그를 남길 때만 쓴다 |
| `position/domain.py` | `PositionPoint` · `Map` 데이터 클래스와 `WorkType` 열거형 |

### 설치 위치

`setup.py` 와 `setup.cfg` 가 설치 위치를 정한다. 실행 파일은 콘솔 스크립트 하나(`gps_slam_converter = gps_slam_converter.main:main`)이고, launch 파일과 YAML 은 패키지 share 디렉터리에 들어간다.

```mermaid
flowchart LR
    subgraph SRC["소스 · gps_slam_converter 패키지"]
        PYMOD["gps_slam_converter 모듈<br/>main · node · position"]
        LDIR["launch/*.launch.py<br/>3개"]
        CDIR["config/*.yaml<br/>3개"]
    end
    subgraph INST["install"]
        LIB["lib/gps_slam_converter<br/>실행 파일 gps_slam_converter"]
        SHL["share/gps_slam_converter<br/>launch 파일"]
        SHC["share/gps_slam_converter/config<br/>파라미터 YAML"]
    end
    RUN(["실행 중인 노드<br/>gps_slam_converter"])

    PYMOD -->|"console_scripts"| LIB
    LDIR -->|"data_files"| SHL
    CDIR -->|"data_files"| SHC
    SHL -->|"ros2 launch"| RUN
    LIB -->|"executable"| RUN
    SHC -->|"parameters"| RUN
```

### launch 와 설정

- 릴리스의 launch 파일 세 개는 모양이 같다. `get_package_share_directory` 로 `config/` 의 YAML 하나를 찾아 `launch_ros.actions.Node` 하나에 `parameters` 로 넘긴다.
- 노드 이름과 실행 파일 이름은 둘 다 `gps_slam_converter` 다. 로그는 `screen` 으로 낸다.
- 네임스페이스와 리매핑은 없다. 그래서 토픽과 서비스는 코드에 적은 이름 그대로 뜬다.
- launch 와 YAML 은 한 쌍이다. 릴리스에는 시험용 `test.launch.py` · `test.yaml` 한 쌍과 현장 지도별 두 쌍이 있다. 지도를 바꾸는 일은 다른 launch 파일을 고르는 일이다.

YAML 은 노드 이름 아래 `ros__parameters` 한 블록이다. 값은 현장마다 다르므로 여기서는 모양만 보인다.

```yaml
/gps_slam_converter:
  ros__parameters:
    std_point_slam_x1: 0        # 기준점 1, 지도 픽셀 x
    std_point_slam_y1: 0        # 기준점 1, 지도 픽셀 y
    slam_map_width: 0           # 지도 이미지 너비, 픽셀
    slam_map_resolution: 0.0    # 픽셀당 미터
    std_point_lon1: 0.0         # 기준점 1, 경도
    start_point_lon: 0.0        # 지도 아래 변 시작점, 경도
    # ... 16개 가운데 일부만 적었다
```

## 파라미터

16개 모두 `__declare_parameters` 에서 한꺼번에 선언한다. `__initialize_mapping_map` 이 생성자 안에서 한 번 읽어 `PositionConverter.initialize` 에 넘긴다.

| 파라미터 | 타입 | 선언 기본값 | 쓰는 곳 |
| --- | --- | --- | --- |
| `slam_map_width` · `slam_map_height` | int | 0 | 보정. SLAM 지도 이미지의 너비 · 높이(픽셀) |
| `slam_map_shift` | int | 0 | 보정. `std_point_slam_x1` · `x2` 와 지도 너비에서 이 픽셀 수를 뺀다 |
| `slam_map_resolution` | double | 0.0 | 단위 환산. `1.0 / slam_map_resolution` 을 미터당 픽셀 비율로 쓴다 |
| `std_point_slam_x1` · `y1` · `x2` · `y2` | int | 0 | 보정. 기준점 두 개의 지도 픽셀 좌표 |
| `std_point_lon1` · `lat1` · `lon2` · `lat2` | double | 0.0 | 보정. 같은 두 점을 현장에서 잰 경위도 |
| `start_point_lon` · `start_point_lat` | double | 0.0 | 보정. SLAM 지도 아래 변이 시작하는 곳의 경위도 |
| `end_point_lon` · `end_point_lat` | double | 0.0 | 보정. 아래 변이 끝나는 곳의 경위도. 시작점과 함께 회전각 θ 를 정한다 |

- 선언 기본값은 자리만 채운다. 실제 값은 현장 YAML 이 준다.
- 파라미터 변경 콜백이 없다. 값을 바꾸면 노드를 다시 띄운다.
- 축척은 `slam_map_resolution` 이 아니라 두 기준점의 측량값에서 x · y 축마다 따로 구한다. 해상도 비율은 `/robot_pose` 와 서비스 포즈의 미터 ↔ 픽셀 환산에만 쓴다.

## 노드와 실행 모델

### 토픽과 서비스

| 종류 | 이름 | 타입 | QoS 프로파일 | 콜백 |
| --- | --- | --- | --- | --- |
| 구독 | `/robot_pose` | `geometry_msgs/msg/Pose` | `qos_profile_sensor_data` | `__robot_pose_subscription_cb` |
| 구독 | `/ublox/fix` | `sensor_msgs/msg/NavSatFix` | `qos_profile_sensor_data` | `__ublox_fix_subscription_cb` |
| 발행 | `/slam_to_gps` | `sensor_msgs/msg/NavSatFix` | `qos_profile_sensor_data` | — |
| 발행 | `/gps_to_slam` | `geometry_msgs/msg/Pose` | `qos_profile_sensor_data` | — |
| 서비스 | `/gps_slam_converter/conversion` | `gps_slam_conversion_msgs/srv/Conversion` | `qos_profile_services_default` | `__gps_slam_conversion_service_cb` |

- 토픽 이름은 `/` 로 시작하는 절대 이름이다. 서비스 이름은 `self.get_name() + "/conversion"` 으로 만든다.
- 노드가 만드는 `NavSatFix` 의 `header.frame_id` 는 `slam_to_gps` 다.
- 토픽 네 개와 서비스 이름은 C++ 첫 커밋(2023-10-24)에 정한 그대로다.

### 스레드와 콜백 그룹

```mermaid
flowchart TB
    MAIN["main"]
    EXEC["MultiThreadedExecutor<br/>기본 스레드 수"]
    subgraph NODEBOX["ConverterNode"]
        G1["콜백 그룹 1<br/>구독 /robot_pose"]
        G2["콜백 그룹 2<br/>구독 /ublox/fix"]
        G5["콜백 그룹 5<br/>서비스 conversion"]
        G3["콜백 그룹 3<br/>발행 /gps_to_slam"]
        G4["콜백 그룹 4<br/>발행 /slam_to_gps"]
        ST[("보정 결과 · 해상도 비율<br/>생성자에서 한 번 씀")]
    end

    MAIN -->|"add_node · spin"| EXEC
    EXEC -->|"콜백 실행"| G1
    EXEC -->|"콜백 실행"| G2
    EXEC -->|"콜백 실행"| G5
    G1 -.->|"읽기"| ST
    G2 -.->|"읽기"| ST
    G5 -.->|"읽기"| ST
    G1 -->|"publish"| G4
    G2 -->|"publish"| G3
```

- 구독 두 개, 발행 두 개, 서비스 하나가 저마다 `MutuallyExclusiveCallbackGroup` 을 하나씩 가진다. 같은 콜백끼리는 겹치지 않고, 서로 다른 콜백은 다른 스레드에서 동시에 돌 수 있다.
- 콜백이 함께 보는 상태는 보정 결과와 해상도 비율뿐이다. 둘 다 생성자에서 쓰고 그 뒤로는 읽기만 한다. 그래서 잠금을 두지 않았다.
- 타이머가 없다. 출력은 입력이 들어올 때만 나간다. 출력 주기는 입력 토픽의 주기와 같다.
- 실행기와 그룹 구성은 C++ 판에서 그대로 옮겨 왔다. C++ 판도 `rclcpp::executors::MultiThreadedExecutor` 와 엔터티마다의 콜백 그룹을 썼다.

## 클래스 구조

```mermaid
classDiagram
    class Node {
        <<rclpy>>
    }
    class MultiThreadedExecutor {
        <<rclpy>>
    }
    class Main {
        <<module>>
        +main(args)
    }
    class ConverterNode {
        -PositionConverter position_converter
        -declare_parameters()
        -initialize_mapping_map()
        -robot_pose_subscription_cb(Pose)
        -ublox_fix_subscription_cb(NavSatFix)
        -gps_slam_conversion_service_cb(Request, Response) Response
        -build_header(frame_id) Header
        -build_nav_sat_fix(PositionPoint) NavSatFix
        -build_pose(PositionPoint) Pose
    }
    class PositionConverter {
        +Map map
        +PositionPoint area_offset
        +PositionPoint lon_lat_LB
        +PositionPoint lon_lat_RT
        +initialize(...)
        +init_area(...)
        +convert_gps_to_slam(longitude, latitude) PositionPoint
        +convert_slam_to_gps(x, y) PositionPoint
        +convert_slam_to_virtual_map_area(...) list
        -convert_slam_pos(x, y, WorkType) PositionPoint
        -get_moving_lon_lat(lon, lat, distance, radian) PositionPoint
        -get_angle(lon1, lat1, lon2, lat2) float
        -get_distance_in_meter(lat1, lon1, lat2, lon2) float
        -distance_in_meter_by_haversine(lat1, lon1, lat2, lon2) float
    }
    class Map {
        <<dataclass>>
        +float mapping_map_width
        +float mapping_map_height
        +float slam_rotation_angle
    }
    class PositionPoint {
        <<dataclass>>
        +float x
        +float y
    }
    class WorkType {
        <<enumeration>>
        SLAM
        GPS
    }

    Node <|-- ConverterNode
    Main ..> ConverterNode : 생성
    Main ..> MultiThreadedExecutor : add_node, spin
    ConverterNode "1" *-- "1" PositionConverter
    PositionConverter "1" *-- "1" Map
    PositionConverter "1" *-- "3" PositionPoint : area_offset, LB, RT
    PositionConverter ..> WorkType : 방향 선택
    PositionConverter ..> Node : 로그
```

- 그림의 `-` 는 이름 앞에 `__` 를 붙인 Python private 멤버다. 그림에서는 밑줄을 뺐다.
- `ConverterNode` 는 ROS 쪽만 안다. 토픽 · 서비스에서 값을 꺼내 단위를 맞추고, `PositionConverter` 에 넘기고, 돌아온 `PositionPoint` 로 메시지를 조립한다.
- `PositionConverter` 는 기하만 안다. 공개 메서드는 보정(`initialize` → `convert_slam_to_virtual_map_area` → `init_area`)과 두 방향 변환이다.
- `WorkType` 은 `__convert_slam_pos` 하나가 두 방향을 맡게 하는 스위치다. `SLAM` 이면 SLAM 픽셀을 매핑 맵 픽셀로, `GPS` 면 매핑 맵 픽셀을 SLAM 픽셀로 바꾼다.
- `PositionPoint` 는 픽셀, 미터, 경위도를 모두 담는다. 경위도일 때는 x 가 경도, y 가 위도다.

### 보정 결과

노드가 뜰 때 한 번 계산해 메모리에 두는 값이다. 파일로 쓰지 않는다.

| 필드 | 뜻 | 정하는 곳 |
| --- | --- | --- |
| `map.slam_rotation_angle` | θ. SLAM 지도 x 축이 동쪽에서 반시계로 돈 각(라디안) | `init_area`, 시작점 → 끝점의 방위 |
| `map.mapping_map_width` · `mapping_map_height` | 돈 SLAM 지도를 감싸는 동서남북 정렬 사각형(매핑 맵)의 크기, 픽셀 | `init_area` |
| `area_offset` | 매핑 맵 안에서 SLAM 원점이 놓이는 픽셀 위치 | `init_area` |
| `lon_lat_LB` · `lon_lat_RT` | 매핑 맵 왼쪽 아래 · 오른쪽 위 귀퉁이의 경위도 | `convert_slam_to_virtual_map_area` 가 계산, `init_area` 가 저장 |
| 해상도 비율 | 미터당 픽셀 | `ConverterNode.__initialize_mapping_map` |

거리는 지구 반지름 6371 km 의 구면 코사인 법칙으로 잰다. 점을 거리와 방향만큼 옮길 때는 그 자리에서 경도 1도 · 위도 1도의 길이를 haversine 으로 재서 쓴다.

## 시나리오

### 1. 시작과 보정

노드는 생성자에서 보정을 끝낸 뒤에 구독 · 발행 · 서비스를 만든다. 그래서 첫 메시지가 들어올 때는 보정이 이미 끝나 있다.

```mermaid
sequenceDiagram
    autonumber
    actor OP as 운영자
    participant L as launch
    participant M as main
    participant N as ConverterNode
    participant P as PositionConverter
    participant E as MultiThreadedExecutor

    OP->>L: ros2 launch gps_slam_converter 현장 launch 파일
    L->>M: 실행 파일 gps_slam_converter 와 파라미터 YAML
    M->>M: rclpy.init
    M->>N: ConverterNode 생성
    N->>P: PositionConverter(node=self)
    N->>N: 파라미터 16개 선언, YAML 값 읽기
    N->>N: 해상도 비율 = 1.0 / slam_map_resolution
    N->>P: initialize(기준점 2개, 지도 크기, 시작점, 끝점)
    P->>P: 시작점에서 끝점으로 가는 방위로 회전각 θ
    P->>P: 기준점 1에서 2로 가는 거리 · 방위로 축마다 픽셀당 미터
    P->>P: 기준점에서 귀퉁이로 옮겨 LB · RT 경위도
    P->>P: init_area로 매핑 맵 크기와 원점 오프셋
    N->>N: 구독 2 · 발행 2 · 서비스 1 생성
    M->>E: add_node, spin
```

### 2. 지도 위 로봇 위치 → 경위도

`/robot_pose` 가 들어올 때마다 경위도 하나를 낸다.

```mermaid
sequenceDiagram
    autonumber
    participant LOC as 위치 추정 스택
    participant N as ConverterNode
    participant P as PositionConverter
    participant OUT as 경위도를 쓰는 쪽

    LOC->>N: /robot_pose, Pose 미터
    N->>N: x, y 에 해상도 비율을 곱하고 int 로 잘라 픽셀로
    N->>P: convert_slam_to_gps(x, y)
    P->>P: θ 만큼 돌리고 오프셋을 더해 매핑 맵 픽셀로
    P->>P: LB 와 RT 사이 선형 보간으로 경도 · 위도
    P-->>N: PositionPoint(경도, 위도)
    N->>N: NavSatFix 조립, frame_id slam_to_gps
    N->>OUT: /slam_to_gps 발행
```

### 3. 경위도 → 지도 좌표

GNSS 수신기의 fix 가 들어올 때마다 지도 좌표 하나를 낸다. 계산은 2번의 역순이다.

```mermaid
sequenceDiagram
    autonumber
    participant GNSS as GNSS 수신기 드라이버
    participant N as ConverterNode
    participant P as PositionConverter
    participant OUT as SLAM 좌표를 쓰는 쪽

    GNSS->>N: /ublox/fix, NavSatFix
    N->>P: convert_gps_to_slam(경도, 위도)
    P->>P: LB 와 RT 사이 비율로 매핑 맵 픽셀, int 로 자름
    P->>P: 오프셋을 빼고 θ 만큼 되돌려 SLAM 좌표
    alt 변환 결과가 있음
        P-->>N: PositionPoint(x, y)
        N->>N: 소수 둘째 자리로 반올림, Pose 조립
        N->>OUT: /gps_to_slam 발행
    else 결과가 없음
        P-->>N: None
        N->>N: 오류 로그, 발행하지 않음
    end
```

### 4. 일괄 변환 서비스

서비스 하나가 두 방향을 다 맡는다. 요청의 문자열 `conversion_target` 이 바꿀 대상 좌표계를 고르고, 요청 · 응답은 모두 목록이다. 인터페이스 정의는 아래가 전부이고, 첫 커밋 뒤로 바뀌지 않았다.

```
std_msgs/String conversion_target
sensor_msgs/NavSatFix[] gps_request_list
geometry_msgs/Pose[] slam_pose_request_list
---
std_msgs/String conversion_target
sensor_msgs/NavSatFix[] gps_response_list
geometry_msgs/Pose[] slam_pose_response_list
```

```mermaid
sequenceDiagram
    autonumber
    participant C as 서비스 클라이언트
    participant N as ConverterNode
    participant P as PositionConverter

    C->>N: Conversion 요청, conversion_target 과 목록 두 개
    N->>N: 요청 내용 로그
    alt 대상이 SLAM 이고 gps_request_list 가 채워짐
        opt slam_pose_request_list 도 채워짐
            N->>N: 오류 로그, 그 목록은 버림
        end
        loop NavSatFix 마다
            N->>P: convert_gps_to_slam(경도, 위도)
            P-->>N: PositionPoint
            N->>N: Pose 조립
        end
        N->>N: x, y 를 해상도 비율로 나눠 미터로
        N-->>C: slam_pose_response_list
    else 대상이 GPS 이고 slam_pose_request_list 가 채워짐
        opt gps_request_list 도 채워짐
            N->>N: 오류 로그, 그 목록은 버림
        end
        loop Pose 마다
            N->>N: x, y 에 해상도 비율을 곱해 픽셀로
            N->>P: convert_slam_to_gps(x, y)
            P-->>N: PositionPoint
            N->>N: NavSatFix 조립, 경위도 로그
        end
        N-->>C: gps_response_list
    else 대상이 비었거나, 바꿀 목록이 비었거나, 모르는 대상
        N->>N: 오류 로그, 처리 중단
    end
```

| 요청 | 처리 |
| --- | --- |
| `conversion_target` 이 빈 문자열 | 오류 로그, 처리 중단 |
| `SLAM` 인데 `gps_request_list` 가 빔 | 오류 로그, 처리 중단 |
| `SLAM` 인데 `slam_pose_request_list` 도 채워짐 | 오류 로그, 그 목록은 버리고 계속 |
| `GPS` 인데 `slam_pose_request_list` 가 빔 | 오류 로그, 처리 중단 |
| `GPS` 인데 `gps_request_list` 도 채워짐 | 오류 로그, 그 목록은 버리고 계속 |
| 그 밖의 값 | `unknown conversion target` 오류 로그, 처리 중단 |

## DFD

### 레벨 0

시스템은 노드 하나다. 바깥의 위치 추정 스택, GNSS 수신기 드라이버, 결과를 쓰는 쪽은 저장소 밖에 있다. 쓰는 파일과 DB 는 없다.

```mermaid
flowchart LR
    YML[("현장 YAML")]
    LOC["위치 추정 스택"]
    GNSS["GNSS 수신기 드라이버"]
    CLI["서비스 클라이언트"]
    GOUT["경위도를 쓰는 쪽"]
    SOUT["SLAM 좌표를 쓰는 쪽"]
    SYS(["0 · gps_slam_converter"])

    YML -->|"파라미터 16개 · 시작할 때 한 번"| SYS
    LOC -->|"로봇 위치 Pose"| SYS
    SYS -->|"경위도 NavSatFix"| GOUT
    GNSS -->|"경위도 NavSatFix"| SYS
    SYS -->|"SLAM 좌표 Pose"| SOUT
    CLI -->|"Conversion 요청 · 목록"| SYS
    SYS -->|"Conversion 응답 · 목록"| CLI
```

### 레벨 1

노드 안의 처리 다섯 개와 메모리 저장소 두 개다. 스트림과 서비스는 같은 처리를 지난다. 다른 것은 들어오고 나가는 길뿐이다.

```mermaid
flowchart TB
    YML[("현장 YAML")]
    LOC["위치 추정 스택"]
    GNSS["GNSS 수신기 드라이버"]
    CLI["서비스 클라이언트"]
    GOUT["경위도를 쓰는 쪽"]
    SOUT["SLAM 좌표를 쓰는 쪽"]
    D1[("D1 · 보정 결과<br/>θ · 매핑 맵 크기 · 오프셋 · LB · RT")]
    D2[("D2 · 해상도 비율")]

    P1(["P1 파라미터 읽기 · 보정"])
    P2(["P2 단위 환산<br/>미터 ↔ 픽셀"])
    P3(["P3 회전 · 이동<br/>SLAM 픽셀 ↔ 매핑 맵 픽셀"])
    P4(["P4 선형 보간<br/>매핑 맵 픽셀 ↔ 경위도"])
    P5(["P5 메시지 조립<br/>NavSatFix · Pose"])

    YML -->|"16개 값"| P1
    P1 -->|"생성자에서 한 번"| D1
    P1 -->|"1.0 / 해상도"| D2
    LOC -->|"/robot_pose · 미터"| P2
    CLI -->|"대상 GPS · Pose 목록"| P2
    D2 -.->|"비율"| P2
    P2 -->|"픽셀"| P3
    D1 -.->|"θ · 오프셋"| P3
    P3 -->|"매핑 맵 픽셀"| P4
    D1 -.->|"LB · RT · 크기"| P4
    GNSS -->|"/ublox/fix · 경위도"| P4
    CLI -->|"대상 SLAM · NavSatFix 목록"| P4
    P4 -->|"매핑 맵 픽셀"| P3
    P4 -->|"경위도"| P5
    P3 -->|"SLAM 좌표"| P5
    P5 -->|"/slam_to_gps"| GOUT
    P5 -->|"/gps_to_slam"| SOUT
    P5 -->|"응답 목록"| CLI
```

## 이력 — C++ 에서 Python 으로, Foxy 에서 Humble 브랜치로

### 브랜치 흐름

```mermaid
flowchart LR
    CPP["C++ 개발 브랜치들<br/>2023-10 ~ 11"]
    PY["Python 포팅 브랜치<br/>2023-12-04 ~ 07"]
    MAIN["main"]
    HUM["Humble 이전 브랜치<br/>2023-12-22 ~ 26"]
    REH["Foxy 리허설 브랜치<br/>2024-03 ~ 11"]
    SITE2["다른 현장 브랜치<br/>2024-05-27"]
    REL["v1.0.0 릴리스 브랜치<br/>2025-06-22"]

    CPP -->|"PR 1 ~ 6"| MAIN
    CPP -.->|"같은 줄기에서 이어 씀"| PY
    PY -->|"PR 7 · 2023-12-07"| MAIN
    MAIN -->|"PR 7 병합 직후에서 분기"| HUM
    HUM -->|"마지막 커밋에서 이어 시작"| REH
    REH -->|"PR 8 · 2024-05-26"| MAIN
    MAIN -->|"PR 8 병합 직후에서 분기"| SITE2
    REH -->|"다른 팀원이 이어 동결"| REL
```

### C++ 판과 Python 판

2023-12-04 의 `129c605` 에서 C++ 소스 · 헤더 · CMake 를 지우고 `ament_python` 패키지로 다시 썼다. 바깥에 보이는 인터페이스는 그대로 두고 안쪽을 바꿨다.

| 항목 | C++ 판 (2023-10 ~ 11) | Python 판 (2023-12 ~) |
| --- | --- | --- |
| 클라이언트 라이브러리 | `rclcpp` | `rclpy` |
| 빌드 산출물 | 실행 파일 `converter` 와 공유 라이브러리 `converter_core` | 콘솔 스크립트 `gps_slam_converter` 하나 |
| 토픽 · 서비스 · srv | 토픽 4개, `/gps_slam_converter/conversion`, `Conversion.srv` | 그대로 |
| launch 의 노드 | 마지막 모습은 네임스페이스 `gps_slam_conversion` 아래 노드 이름 `converter` | 네임스페이스 없이 노드 이름 `gps_slam_converter` |
| 클래스 | `GpsSLAMConverter` 노드, `PositionConverter`, `Point` | `ConverterNode`, `PositionConverter`, `PositionPoint` · `Map` · `WorkType` |
| 실행 모델 | `MultiThreadedExecutor`, 엔터티마다 콜백 그룹 | 그대로 |
| 변환 범위 LB · RT | 처음에는 경위도를 밖에서 받았다. 2023-11-08 `a468298` 부터 기준점 하나와 정해 둔 픽셀당 거리로 계산 | 2023-12-05 `29389d8` 부터 기준점 두 개로 축마다 픽셀당 미터를 구해 계산 |
| 미터 ↔ 픽셀 | 코드에 고정한 배율 | 2023-12-07 `c38bc56` 부터 `slam_map_resolution` 파라미터 |
| 파라미터 전달 | YAML 파일로 시작해 launch 안의 딕셔너리로 바꿨다 | launch 안의 딕셔너리. Humble 브랜치(2023-12-22)부터 `config/` 의 YAML |
| 크기 | 가장 컸을 때 6개 파일 1,499줄 | 릴리스 기준 Python 910줄 (launch · `setup.py` 포함) |

보정 메서드의 이름과 뼈대(`init_area`, `get_angle`, `convert_slam_to_virtual_map_area`)는 C++ 판에서 넘어왔다. 기준점에서 거리와 방향만큼 옮겨 지도 귀퉁이의 경위도를 구하는 방식도 C++ 의 "virtual map" 판에서 생겨 Python 판까지 이어졌다.

### Humble 이전 브랜치

| 날짜 | 커밋 | 바뀐 것 |
| --- | --- | --- |
| 2023-12-22 | `58d5aa9` "migrated to humble" | launch 안 딕셔너리에 적던 파라미터 16개를 `config/` 의 YAML 로 옮겼다. `setup.py` 가 `config/*.yaml` 을 share 로 설치하고, launch 는 그 경로를 찾아 넘긴다. 노드와 변환 코드도 정리했다. rclpy API 를 Humble 용으로 바꾼 곳은 없다 |
| 2023-12-26 | `685fa38` | 변환 코드의 로그 정리. 이 브랜치의 마지막 커밋 |
| 2024-03-29 | `487fd75` | 위 커밋을 부모로 Foxy 리허설 브랜치를 시작 |
| 2024-05-26 | `353d227` | 리허설 브랜치를 PR 8 로 `main` 에 병합 |

- Humble 브랜치 자체는 PR 로 병합하지 않았다. 그 마지막 커밋에서 시작한 리허설 브랜치가 `main` 에 들어가면서 두 커밋도 함께 들어갔다. 지금 `main` 과 v1.0.0 릴리스 브랜치 모두 `685fa38` 을 포함한다.
- README 와 `package.xml` 의 배포판 표기는 Foxy 그대로다. Humble 브랜치에서 만든 YAML 설정 구조가 Foxy 릴리스의 설정 구조가 됐다.
- 이후 `main` 에서 다른 현장 브랜치(2024-05-27)를 땄다. 그 현장의 설정 · launch 를 더하고 코드 표기를 정리했다. 이것이 내 마지막 커밋이다.
- 리허설 브랜치에서는 다른 팀원이 두 번째 지도 설정을 더했고(2024-11-10), 그 위에서 v1.0.0 으로 동결했다(2025-06-22).

[//]: # "채울 것: C++ 에서 Python 으로 옮기기로 한 이유, Humble 이전을 Foxy 릴리스로 마무리한 사정"

## 돌아보며

[//]: # "채울 것: 이 구조에서 잘한 것, 다시 한다면 바꿀 것"

---
title: "ros-vehicle-control · 시스템 설계"
summary: "차량 제어 워크스페이스의 시스템 설계 — 패키지와 노드 그래프, 토픽 · 파라미터, SocketCAN 위의 ROS ↔ CAN 브리지, DFD, 주요 시나리오, 클래스 구조, 안전 장치."
period: 2025-01 ~ 2025-04
role: "can_manager 작성, can_utils · motion_controller 리팩터링 (팀 코드베이스)"
kind: work
stack: [C++17, ROS 2 Humble, rclcpp, SocketCAN, epoll, DBC, Eigen3, ament_cmake, Linux can-utils]
order: 701
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-vehicle-control
parent: ros-vehicle-control
tab: 시스템 설계
---

이 페이지는 저장소의 패키지 네 개가 어떻게 맞물리는지 정리한다. `/cmd_vel` 이 차량 CAN 명령이 되기까지, 차량의 상태 프레임이 ROS 토픽이 되기까지의 길이 중심이다. 기준은 브랜치 `humble/release/2.1.0` 의 코드다. README 와 코드가 다른 곳은 코드를 따랐다.

차량 CAN 정의(DBC)에서 만든 헤더 패키지 `can_dbc` 와 메시지 패키지 `can_msgs` 는 비공개 DBC 때문에 저장소에서 뺐다. 그래서 이 페이지에는 CAN ID, 메시지 · 신호 이름, 계수 값이 없다. 프레임은 "가속 명령 프레임", "모터 상태 프레임" 같은 일반 이름으로 부른다.

## 한눈에

| 항목 | 값 |
| --- | --- |
| 패키지 | 4개 — 노드 3개(`can_manager`, `motion_controller`, `motion_validation`), 공유 라이브러리 1개(`can_utils`) |
| ROS 엔티티 | 퍼블리셔 5 · 서브스크립션 12 · 타이머 4 · 콜백 그룹 21 |
| 서비스 · 액션 · TF | 쓰지 않는다 |
| 선언한 파라미터 | 125개 (`can_manager` 76 · `motion_controller` 43 · `motion_validation` 6) |
| CAN | SocketCAN raw 소켓. 기본 인터페이스는 가상 CAN `vcan0`. 보내는 프레임 3종(가속 · 조향 · 제동), 받는 프레임 4종(모터 · 배터리 · 구동 상태, 오도미터) |
| 주기 | 제어 루프 50 ms · 상태 발행 50 ms(20 Hz) · 명령 끊김 판정 1.0 s |
| 빌드 | C++17, `ament_cmake`, ROS 2 Humble, Ubuntu 22.04 |

## 패키지

| 패키지 | 종류 | CMake 버전 | 맡는 일 | C++ 파일 · 줄 |
| --- | --- | --- | --- | --- |
| `can_manager` | 노드 | 2.0.0 | 명령 토픽 → CAN 프레임, CAN 상태 프레임 → `VehicleStatus` | 10 · 1,707 |
| `can_utils` | 공유 라이브러리 | 2.0.0 | SocketCAN 송수신, CAN ID 별 콜백 분배, factor/offset 환산, 로그 매크로 | 12 · 2,614 |
| `motion_controller` | 노드 | 2.0.2 | `/cmd_vel` → 속도 PID · 애커만 조향 명령, 지오펜스 자동 감속 | 12 · 1,244 |
| `motion_validation` | 노드 | 2.1.0 | GPS · CAN 오도미터 · 바퀴 rpm 으로 잰 주행 거리 비교 | 10 · 528 |

`can_utils` 의 2,614줄에는 Linux can-utils 의 `lib.c` · `lib.h` 를 옮겨 온 922줄이 들어 있다. 수신부 `Dump` 도 can-utils 의 `candump` 를 바탕으로 했다. 브랜치 이름의 2.1.0 은 가장 높은 패키지 버전(`motion_validation`)과 같다.

```mermaid
flowchart LR
    subgraph REPO["이 저장소"]
        CM["can_manager<br/>노드"]
        MC["motion_controller<br/>노드"]
        MV["motion_validation<br/>노드"]
        CU["can_utils<br/>공유 라이브러리"]
    end
    subgraph PRIV["비공개 · 저장소에서 제외"]
        MSGS["can_msgs<br/>메시지"]
        DBC["can_dbc<br/>DBC 생성 헤더"]
    end
    subgraph EXT["외부 의존"]
        MAP["map_handle_msgs"]
        EIG["Eigen3"]
        LNX["Linux SocketCAN<br/>linux/can.h · epoll"]
    end
    CM --> CU
    MC --> CU
    MV --> CU
    CU --> DBC
    CM --> MSGS
    MC --> MSGS
    MV --> MSGS
    MC --> MAP
    MV --> MAP
    MV --> EIG
    CU --> LNX
```

세 노드는 같은 폴더 규칙을 따른다. `presentation/` 에 `rclcpp::Node` 를 상속한 노드 클래스, `application/` 에 로직, `domain/` 에 파라미터와 상태 객체를 둔다. ROS 파라미터 API 는 presentation 층의 노드 클래스만 부른다.

| 층 | `can_manager` | `motion_controller` | `motion_validation` |
| --- | --- | --- | --- |
| presentation | `CanManager` | `MotionController` | `MotionValidation` |
| application | `R2C`, `C2R` | `Control`, `Motion`, `AckermannDriver` | `Vertification`, `KalmanFilter` |
| domain | `Parameter`, `Control` | `Parameter`, `Vehicle` | `Parameter` |

패키지마다 launch 파일 하나가 노드 하나를 띄우고 `config/<패키지>.yaml` 을 읽는다. YAML 의 최상위 키는 노드 이름과 같다. 셋을 한 번에 띄우는 launch 는 이 저장소에 없다.

## 노드 그래프

```mermaid
flowchart LR
    PLAN["주행 계획 · 원격 조종"]
    SAFE["비상 정지 신호원"]
    MAPM["지도 모듈"]
    MIS["미션 관리자"]
    OPR["운영자 · HMI"]
    BODY["본체 명령 발행자"]
    GPS["GPS 수신기"]
    MC(["motion_controller"])
    CM(["can_manager"])
    MV(["motion_validation"])
    BUS[["차량 CAN 버스<br/>SocketCAN · 기본 vcan0"]]

    PLAN -->|"/cmd_vel<br/>Twist"| MC
    SAFE -->|"/can/control/emergency"| MC
    MAPM -->|"/map/position"| MC
    MIS -->|"/devices/mission/type<br/>Int8"| MC
    OPR -->|"/motion/deceleration/activate<br/>Bool"| MC
    MC -->|"/motion/deceleration/status<br/>Int8"| OPR
    MC -->|"/can/control/accelerate<br/>/can/control/steering<br/>/can/control/brake"| CM
    BODY -.->|"/can/control/body"| CM
    CM <-->|"CAN 프레임"| BUS
    CM -->|"/can/status/vehicle<br/>VehicleStatus 20 Hz"| MC
    CM -->|"/can/status/vehicle"| MV
    GPS -->|"/gps/fix<br/>NavSatFix"| MV
```

- 차량 CAN 에 닿는 노드는 `can_manager` 하나다. 다른 두 노드는 `can_utils` 에서 단위 환산(`Math`)과 로그 매크로만 가져다 쓴다.
- 왼쪽의 신호원들과 `/can/control/body` 발행자는 이 저장소 밖에 있다.
- `motion_controller` 에는 타이머가 없다. `/cmd_vel` 하나가 오면 가속 명령 하나와 조향 명령 하나를 낸다. 차량으로 나가는 일정한 주기는 `can_manager` 의 50 ms 루프가 만든다.
- `motion_validation` 은 아무것도 발행하지 않는다. 결과는 로그로 낸다.
- 실행기: `can_manager` 는 `rclcpp::spin`(단일 스레드)에 별도 스레드를 더한다(아래 [스레드](#스레드)). `motion_controller` 와 `motion_validation` 은 `MultiThreadedExecutor` 를 쓰고, 퍼블리셔 · 서브스크립션 · 타이머마다 MutuallyExclusive 콜백 그룹을 하나씩 둔다. 콜백 그룹은 `can_manager` 8개, `motion_controller` 10개, `motion_validation` 3개다.

## 토픽 · 메시지 · 파라미터

### `can_manager` 토픽

| 방향 | 토픽 | 파라미터 키 | 타입 | QoS |
| --- | --- | --- | --- | --- |
| 구독 | `/can/control/accelerate` | `can.send.accelerate.topic` | 가속 명령 | SystemDefaults |
| 구독 | `/can/control/steering` | `can.send.steering.topic` | 조향 명령 | SystemDefaults |
| 구독 | `/can/control/brake` | `can.send.brake.topic` | 제동 명령 | SystemDefaults |
| 구독 | `/can/control/body` | `can.send.body.topic` | 본체(등화 · 경적) 명령 | KeepLast(1) |
| 발행 | `/can/status/vehicle` | `vehicle.status.topic` | `VehicleStatus` | SystemDefaults |

| 타이머 | 주기 | 하는 일 |
| --- | --- | --- |
| 제어 루프 | `vehicle.control.loop.rate` = 50 ms | 저장해 둔 최신 명령을 CAN 프레임으로 보낸다 |
| 명령 워치독 | 50 ms (코드에 고정) | 마지막 가속 · 제동 메시지가 1.0 s 보다 오래되면 그 명령의 활성 플래그를 내린다 |
| 상태 발행 | `vehicle.status.loop.rate` = 50 ms | 캐시한 `VehicleStatus` 를 발행한다 (20 Hz) |

### `motion_controller` 토픽

| 방향 | 토픽 | 파라미터 키 | 타입 | QoS |
| --- | --- | --- | --- | --- |
| 구독 | `/cmd_vel` | `vehicle.control.twist.topic` | `geometry_msgs/Twist` | SystemDefaults |
| 구독 | `/can/control/emergency` | `vehicle.control.emergency.topic` | `Emergency` | KeepLast(1) |
| 구독 | `/can/status/vehicle` | `vehicle.status.topic` | `VehicleStatus` | SystemDefaults |
| 구독 | `/map/position` | `map.topic` | `map_handle_msgs/Position` | SystemDefaults |
| 구독 | `/devices/mission/type` | 코드에 고정 | `std_msgs/Int8` | SystemDefaults |
| 구독 | `/motion/deceleration/activate` | `vehicle.control.deceleration.activate.topic` | `std_msgs/Bool` | SystemDefaults |
| 발행 | `/can/control/accelerate` | `vehicle.control.accelerate.topic` | 가속 명령 | SystemDefaults |
| 발행 | `/can/control/steering` | `vehicle.control.steering.topic` | 조향 명령 | SystemDefaults |
| 발행 | `/can/control/brake` | `vehicle.control.brake.topic` | 제동 명령 | SystemDefaults |
| 발행 | `/motion/deceleration/status` | `vehicle.control.deceleration.status.topic` | `std_msgs/Int8` | SystemDefaults |

### `motion_validation` 토픽

| 방향 | 토픽 | 파라미터 키 | 타입 | QoS |
| --- | --- | --- | --- | --- |
| 구독 | `/can/status/vehicle` | `vehicle.status.topic` | `VehicleStatus` | SystemDefaults |
| 구독 | `/gps/fix` | `position.gps.topic` | `sensor_msgs/NavSatFix` | SensorDataQoS (best effort) |

서비스, 서비스 클라이언트, 액션, TF 는 세 노드 모두 쓰지 않는다.

### 메시지

메시지 정의는 비공개 `can_msgs` 에 있어서 저장소에 `.msg` 파일이 없다. 아래 필드는 코드가 쓰는 모양이다.

| 메시지 | 필드 | 흐름 |
| --- | --- | --- |
| 가속 명령 | 유효 플래그, 기어, 작동 모드, 속도(km/h) | `motion_controller` → `can_manager` |
| 조향 명령 | 유효 플래그, 조향각(도) | `motion_controller` → `can_manager` |
| 제동 명령 | 유효 플래그, 제동 압력 | `motion_controller` → `can_manager` |
| 본체 명령 | 등화 · 경적 bool | 저장소 밖 → `can_manager` |
| `Emergency` | `stop` (bool) | 저장소 밖 → `motion_controller` |
| `VehicleStatus` | `rpm` (double), `speed` (double, km/h), `gear` (int), `battery` (double), `can_odometry` (오도미터 메시지) | `can_manager` → 두 노드 |
| 오도미터 메시지 | 누적 주행 거리, 구간 거리, 자율 주행 거리, 메시지 카운터 | `VehicleStatus` 안 |
| `map_handle_msgs/Position` | `type` (int8, 영역 종류), `distance_geofence` (double, −1 이면 값 없음) | 저장소 밖 → `motion_controller` |

### 파라미터

세 노드는 파라미터를 같은 방식으로 선언한다. (키, 기본값) 쌍의 표를 `std::variant<std::string, int, bool, double>` 로 들고, `std::visit` 로 돌며 `declare_parameter<T>` 를 부른다. 그다음 값을 평범한 `Parameter` 구조체로 옮겨 로직 객체에 공유 포인터로 넘긴다. 아래는 동작을 정하는 주요 키다. 차량에 묶인 값(CAN ID, 계수, 기어 · 모드 코드, 바퀴 치수)은 "비공개"로 적었다.

`can_manager` (76개)

| 키 | 값 | 쓰임 |
| --- | --- | --- |
| `can.send.channel` · `can.dump.channel` | `vcan0` · `vcan0` | 송신 · 수신 인터페이스 |
| `can.send.<frame>.topic` · `id` · `factor` · `offset` | 토픽만 공개 | 구독 토픽, CAN ID, 인코딩 계수. `<frame>` 은 `accelerate` · `steering` · `brake` · `body` |
| `can.send.activate_valid` | 비공개 | 프레임 유효 플래그에 넣는 값 |
| `can.send.steering.max_angle` · `min_angle` | ±30.0 | 조향 프레임 직전 클램프 (도) |
| `can.dump.<frame>.id` · `factor` · `offset` | 비공개 | 수신 프레임 ID, 디코딩 계수. `<frame>` 은 `rpm` · `bms` · `gear` · `odometry` |
| `can.dump.rpm.correction` · `vehicle.wheel.size` | 비공개 | rpm → 속도 환산 |
| `vehicle.control.loop.trigger` | `true` | true 면 루프로 모아 보내고, false 면 구독 콜백에서 바로 보낸다 |
| `vehicle.control.loop.rate` | 50 | 제어 루프 주기 (ms) |
| `vehicle.status.loop.rate` | 50 | 상태 발행 주기 (ms) |

프레임 하나에 `name` · `topic` · `id` · `field` · `factor` · `offset` 여섯 하위 키를 같은 모양으로 둔다. `field` 는 DBC 신호 이름이다.

`motion_controller` (43개)

| 키 | 값 | 쓰임 |
| --- | --- | --- |
| `vehicle.control.twist.limit.linear` | 1.2 | `linear.x` 상한 (m/s) |
| `vehicle.control.twist.correction.linear` · `angular` | 비공개 | 선속도 · 각속도 보정 계수 |
| `vehicle.control.accelerate.pid.kp` · `ki` · `kd` | 0.5 · 0.1 · 0.01 | 속도 PID 이득 |
| `vehicle.control.accelerate.pid.dt` | 0.1 | PID 시간 간격 (s) |
| `vehicle.control.accelerate.limit.max` | 6.0 | PID 출력 제한 ±6.0 km/h |
| `vehicle.control.accelerate.limit.min` | 0.5 | 데드밴드. 절댓값이 0.5 km/h 이하면 0 |
| `vehicle.control.steering.limit` | 30.0 | 조향 입력 클램프 ±30.0 |
| `vehicle.control.deceleration.trigger` | `false` | 지오펜스 감속의 시작값. `/motion/deceleration/activate` 가 바꾼다 |
| `vehicle.mcu.gear.position.*` | 비공개 | 가속 명령에 넣는 기어 코드 |
| `vehicle.mcu.heartbeat.activate` · `deactivate` | 비공개 | 명령의 유효 플래그 값 |
| `vehicle.mcu.heartbeat.retry` | 10 | 감속 · 해제 때 리셋 명령을 보내는 횟수 |
| `vehicle.wheel.base` | 비공개 | 애커만 변환의 휠베이스 |
| `map.area.geo_fence` · `map.area.road` | 영역 종류 코드 | 지오펜스 판정, 도로 영역 제외 |

`motion_validation` (6개)은 상태 토픽(`vehicle.status.topic`), GPS 토픽(`position.gps.topic` = `/gps/fix`), 바퀴 크기(`vehicle.wheel.size`, 비공개)를 주로 쓴다.

## ROS ↔ CAN 브리지

`can_manager` 는 두 방향 브리지다. R2C(ROS → CAN)와 C2R(CAN → ROS) 두 객체가 `can_utils` 의 `Adaptor` 하나를 함께 쓴다.

|  | R2C · ROS → CAN | C2R · CAN → ROS |
| --- | --- | --- |
| 입구 | 명령 토픽 4개 구독 | 등록한 ID 의 CAN 프레임 |
| 처리 | 최신 명령 저장 → 50 ms 루프에서 물리값을 raw 로 인코딩해 DBC 구조체를 채운다 | 바이트 순서 정리 → raw 를 물리값으로 디코딩 → `VehicleStatus` 캐시에 기록 |
| 출구 | 송신 인터페이스로 8바이트 클래식 CAN 프레임 | 50 ms 마다 `/can/status/vehicle` |
| 프레임 | 가속 · 조향 · 제동 | 모터 상태 · 배터리 상태 · 구동 상태 · 오도미터 |
| 스레드 | 실행기 스레드, 그리고 프레임마다 송신 스레드 | 수신 스레드가 캐시에 쓰고, 실행기 스레드의 타이머가 발행 |

### 채널

DBC 생성 헤더는 네임스페이스 두 개(`can1` · `can2`)로 나뉜다. 명령 프레임과 오도미터 프레임은 `can1` 쪽이고 송신 채널(`can.send.channel`)을 쓴다. 모터 · 배터리 · 구동 상태는 `can2` 쪽이고 수신 채널(`can.dump.channel`)에서 받는다. 두 키의 기본값은 모두 가상 CAN `vcan0` 이다. 수신부는 채널을 최대 2개까지 연다.

[//]: # "채울 것: 실차에 올려 돌렸는지, vcan0 에서만 확인했는지, 공개해도 되는 차종 분류"

### 인코딩과 디코딩

프레임 하나는 DBC 에서 만든 8바이트 packed 구조체 하나다. 보낼 때는 구조체 필드를 채운 뒤 8바이트를 그대로 복사한다. 받을 때는 8바이트를 구조체로 복사한 뒤 필드를 읽는다. 물리값과 raw 값 사이의 환산은 `can_utils` 의 `Math` 가 맡고, 계수는 프레임마다 YAML 에서 읽는다.

| 방향 | 환산 | 함수 |
| --- | --- | --- |
| 수신 raw → 물리값 | `phys = raw × factor + offset` | `apply_dump_factor_offset<T>` |
| 송신 물리값 → raw | `raw = (phys − offset) / factor`, 필드 폭의 정수로 변환 | `apply_send_factor_offset<T>` |
| 수신 16비트 필드 | 환산 전에 상위 · 하위 바이트를 바꾼다 | `to_big_endian` |
| 속도 단위 | `km/h = m/s × 3.6 × 보정`, 반대 방향은 나눗셈 | `convert_linear_to_kmh` · `convert_kmh_to_linear` |

차량 속도는 프레임에서 바로 읽지 않는다. 모터 rpm 을 디코딩한 뒤 바퀴 크기로 원주 속도를 구해 km/h 로 바꾸고, 보정 계수(`can.dump.rpm.correction`)로 나눈다. `battery` 는 배터리 상태 프레임의 충전 상태 필드, `gear` 는 구동 상태 프레임의 기어 필드다. 오도미터는 네 필드를 각각 디코딩한다.

### 송신 경로

송신에는 두 모드가 있다. `vehicle.control.loop.trigger` 가 false 면 구독 콜백이 받은 즉시 프레임을 보낸다. 기본 YAML 은 true 다. 이때 콜백은 최신 값을 도메인 객체 `Control` 에 저장만 하고, 50 ms 루프가 아래 순서로 보낸다.

```mermaid
flowchart TD
    T["50 ms 틱"] --> Q0{"loop.trigger 켜짐?"}
    Q0 -->|"아니오"| X0["아무것도 안 함<br/>콜백이 바로 보낸다"]
    Q0 -->|"예"| Q1{"아직 첫 명령 전?"}
    Q1 -->|"예"| X1["아무것도 안 함"]
    Q1 -->|"아니오"| Q2{"제동 메시지가<br/>1.0 s 안에 왔나?"}
    Q2 -->|"예"| B["속도 0 가속 프레임<br/>+ 제동 프레임"]
    Q2 -->|"아니오"| Q3{"가속 메시지가<br/>1.0 s 안에 왔나?"}
    B --> Q3
    Q3 -->|"아니오"| X2["이번 틱 끝"]
    Q3 -->|"예"| V["가속 프레임"]
    V --> Q4{"가속 유효 값이<br/>활성 값인가?"}
    Q4 -->|"예"| S["조향 프레임<br/>min_angle ~ max_angle 클램프"]
    Q4 -->|"아니오"| X3["이번 틱 끝"]
```

- 첫 명령 전에는 아무것도 보내지 않는다. `Control` 의 가속 유효 값은 초기 표시값으로 시작한다. 조향 · 제동 메시지가 오면 활성 값으로, 가속 메시지가 오면 그 메시지의 값으로 바뀐다.
- 제동이 살아 있으면 그 틱에서 먼저 속도 0 의 가속 프레임과 제동 프레임을 보낸다.
- 가속 · 제동 메시지를 받은 시각은 시스템 시계로 기록한다. 50 ms 워치독이 1.0 s 를 넘긴 쪽의 활성 플래그를 내리면, 루프는 그 명령을 더 보내지 않는다.

프레임을 채운 뒤의 길은 한 가지다. `Adaptor::post_can_message<T>` 가 구조체를 8바이트로 복사하고, `post_message_by_type` 이 송신 인터페이스가 살아 있는지(`if_nametoindex`, `SIOCGIFINDEX`, `SIOCGIFMTU`) 확인한다. 살아 있으면 분리된(detached) 스레드 하나를 띄워 `Send::send` 를 부른다. `Send` 는 인터페이스 이름 → 소켓 맵을 들고, `len = 8` 인 프레임을 `write(..., CAN_MTU)` 로 쓴다. 송신 소켓은 빈 `CAN_RAW_FILTER` 를 걸어 아무것도 받지 않는다.

### 수신 경로

1. **핸들러 등록.** C2R 가 `Adaptor::set_handler` 에 (객체, 멤버 함수, CAN ID, 채널)을 넘긴다. `Adaptor` 는 그것을 ID → `CanCallback` 맵(`funcs_map_`)에 넣는다. 콜백은 받은 8바이트를 해당 DBC 구조체로 복사해 타입별 멤버 함수를 부른다. `set_handler` 는 구조체 타입마다 오버로드가 있다(9개 가운데 C2R 가 4개를 쓴다).
2. **커널 필터.** 채널을 열 때 등록된 ID 로 `<채널>,<id>:<mask>,…` 형식의 candump 인자를 만든다. `Dump` 가 그것을 `CAN_RAW_FILTER` 로 커널에 건다. 표준 ID 는 11비트 마스크(`7FF`), 확장 ID 프레임은 29비트 마스크(`1FFFFFFF`)다. 등록하지 않은 ID 는 프로세스까지 오지 않는다.
3. **epoll 루프.** 채널마다 `socket(PF_CAN, SOCK_RAW, CAN_RAW)` 를 열어 epoll 에 올린다. `epoll_wait`(타임아웃 없음) → `recvmsg` → 길이 확인(`CAN_MTU` 또는 `CANFD_MTU`) → 확장 ID 마스킹 → `Adaptor::can_receive(data, id)` 순서다. 받은 프레임은 can-utils 형식으로 표준 출력에도 찍는다.
4. **두 단계 콜백.** C2R 의 1단계 핸들러는 DBC 구조체를 받아 16비트 필드의 바이트 순서를 바꾸고, 필드 값들을 `std::function` 슬롯(2단계)으로 넘긴다. 2단계는 `std::bind` 와 placeholder 로 C2R 멤버 함수에 묶여 있다. 여기서 factor/offset 으로 디코딩해 `VehicleStatus` 캐시에 쓴다. 구조체 모양을 다루는 곳과 값의 의미를 다루는 곳이 나뉜다.

### 스레드

```mermaid
flowchart TB
    subgraph MAIN["메인 스레드 · rclcpp::spin 단일 스레드 실행기"]
        SUBS["명령 구독 4개"]
        LOOP["제어 루프 타이머 50 ms"]
        WD["명령 워치독 타이머 50 ms"]
        PUBT["상태 발행 타이머 50 ms"]
    end
    subgraph RUN["can_run 스레드"]
        OPEN["Adaptor open<br/>성공할 때까지 2 s 마다"]
    end
    subgraph RX["수신 스레드 · detached"]
        EP["Dump epoll 루프"]
        DISP["Adaptor can_receive<br/>ID 로 콜백 찾기"]
    end
    subgraph TX["송신 스레드 · 프레임마다 하나 · detached"]
        WR["Send write"]
    end
    CTRL[("Control<br/>최신 명령")]
    FLAGS[("활성 플래그<br/>가속 · 제동")]
    VS[("VehicleStatus 캐시")]
    BUS[["CAN 인터페이스"]]

    SUBS -->|"저장"| CTRL
    SUBS -->|"켜기 · 시각 기록"| FLAGS
    WD -->|"1.0 s 넘으면 끄기"| FLAGS
    FLAGS --> LOOP
    CTRL --> LOOP
    LOOP -->|"post_can_message"| WR
    WR --> BUS
    OPEN -->|"송신 소켓 열기 · 수신 스레드 시작"| EP
    BUS --> EP
    EP --> DISP
    DISP -->|"디코딩 후 기록"| VS
    VS -->|"읽어 발행"| PUBT
```

- **메인.** `main` 이 노드를 만들고 1 s 뒤 `can_run` 스레드를 띄운 다음 `rclcpp::spin` 으로 타이머 3개와 구독 4개를 돌린다. 단일 스레드 실행기라 콜백 그룹 8개의 콜백은 서로 겹치지 않는다.
- **`can_run`.** C2R 의 2단계 콜백을 묶고, `Adaptor::open` 이 성공할 때까지 2 s 마다 다시 연다. `open` 은 송신 소켓을 열고 수신 스레드를 띄운다.
- **수신.** 분리된 스레드 하나가 epoll 루프를 돈다.
- **송신.** 프레임 하나마다 분리된 스레드 하나가 `write` 를 한다.

## DFD

영구 저장소는 없다. 노드는 YAML 세 개를 읽기만 하고 파일을 쓰지 않는다. 그래서 ERD 는 없고, 데이터 저장소는 YAML 과 메모리 캐시 둘뿐이다.

### 레벨 0

```mermaid
flowchart LR
    PLAN["주행 계획 · 원격 조종"]
    SAFE["비상 정지 신호원"]
    MAPM["지도 모듈"]
    MIS["미션 관리자"]
    OPR["운영자 · HMI"]
    GPS["GPS 수신기"]
    ECU["차량 ECU · CAN 버스"]
    LOG["콘솔 로그"]
    SYS(["0 · 차량 제어 워크스페이스"])

    PLAN -->|"속도 명령 Twist"| SYS
    SAFE -->|"비상 정지"| SYS
    MAPM -->|"영역 종류 · 지오펜스까지 거리"| SYS
    MIS -->|"미션 종류"| SYS
    OPR -->|"감속 기능 켜기 · 끄기"| SYS
    SYS -->|"감속 상태"| OPR
    GPS -->|"위도 · 경도"| SYS
    SYS -->|"가속 · 조향 · 제동 프레임"| ECU
    ECU -->|"모터 · 배터리 · 구동 상태, 오도미터 프레임"| SYS
    SYS -->|"검증 결과"| LOG
```

### 레벨 1

```mermaid
flowchart TB
    PLAN["주행 계획 · 원격 조종"]
    SAFE["비상 정지 신호원"]
    CTX["지도 모듈 · 미션 관리자 · 운영자"]
    GPS["GPS 수신기"]
    ECU["차량 CAN 버스"]
    LOG["콘솔 로그"]
    D1[("D1 · YAML 파라미터")]
    D2[("D2 · 최신 명령 Control")]
    D3[("D3 · VehicleStatus 캐시")]
    P1(["P1 속도 · 조향 제어<br/>motion_controller Control"])
    P2(["P2 지오펜스 감속<br/>motion_controller Motion"])
    P3(["P3 ROS → CAN 인코딩 · 송신 주기<br/>can_manager R2C"])
    P4(["P4 CAN 송수신<br/>can_utils"])
    P5(["P5 CAN → ROS 디코딩 · 집계<br/>can_manager C2R"])
    P6(["P6 주행 거리 검증<br/>motion_validation"])

    PLAN -->|"/cmd_vel"| P1
    SAFE -->|"비상 정지"| P1
    CTX -->|"영역 · 거리 · 미션 · 켜기"| P2
    P2 -->|"정지 · 제동 · 리셋 요청"| P1
    P2 -->|"감속 상태"| CTX
    P1 -->|"가속 · 조향 · 제동 명령 토픽"| P3
    P3 <-->|"저장 · 읽기"| D2
    P3 -->|"8바이트 페이로드 · ID"| P4
    P4 <-->|"CAN 프레임"| ECU
    P4 -->|"ID 별 페이로드"| P5
    P5 -->|"rpm · 속도 · 기어 · 배터리 · 오도미터"| D3
    D3 -->|"/can/status/vehicle 20 Hz"| P2
    D3 -->|"/can/status/vehicle"| P6
    GPS -->|"/gps/fix"| P6
    P6 -->|"검증 결과"| LOG
    D1 -.->|"토픽 · ID · 계수 · 한계"| P3
    D1 -.-> P5
    D1 -.-> P1
```

| 프로세스 | 코드 | 입력 | 출력 |
| --- | --- | --- | --- |
| P1 속도 · 조향 제어 | `motion_controller` `Control` | `/cmd_vel`, 비상 정지, P2 의 요청 | 가속 · 조향 · 제동 명령 토픽 |
| P2 지오펜스 감속 | `motion_controller` `Motion` | 지도 위치, 미션 종류, 켜기 신호, 차량 상태 | P1 호출, `/motion/deceleration/status` |
| P3 인코딩 · 송신 주기 | `can_manager` `R2C` | 명령 토픽 | 8바이트 페이로드와 CAN ID |
| P4 CAN 송수신 | `can_utils` `Adaptor` · `Send` · `Dump` | 페이로드, CAN 프레임 | CAN 프레임, ID 별 페이로드 |
| P5 디코딩 · 집계 | `can_manager` `C2R` | ID 별 페이로드 | `VehicleStatus` |
| P6 주행 거리 검증 | `motion_validation` | `VehicleStatus`, `/gps/fix` | 로그의 검증 결과 |

## 시나리오

### 1. `/cmd_vel` 에서 차량 명령까지

주행 계획이나 원격 조종이 낸 `/cmd_vel` 이 가속 · 조향 프레임이 되기까지다. 기본 YAML(루프 모드)을 따른다.

```mermaid
sequenceDiagram
    autonumber
    participant PL as 주행 계획 · 원격 조종
    participant MC as motion_controller Control
    participant R2C as can_manager R2C
    participant CTL as Control 최신 명령
    participant AD as can_utils Adaptor
    participant TX as 송신 스레드 Send
    participant BUS as CAN 인터페이스

    PL->>MC: /cmd_vel Twist
    MC->>MC: linear.x 상한, km/h 로 환산, PID 갱신, 데드밴드
    MC->>MC: PID 출력 부호로 기어 선택 (D 또는 R)
    MC->>MC: 보정 · 제한한 angular.z 로 애커만 조향각 (도)
    MC->>R2C: /can/control/accelerate (유효 · 기어 · 모드 · 속도)
    MC->>R2C: /can/control/steering (유효 · 각도)
    R2C->>CTL: 값 저장, 마지막 수신 시각 기록
    loop 50 ms 제어 루프
        R2C->>CTL: 최신 명령 읽기
        R2C->>R2C: 조향각 클램프, raw = (phys − offset) / factor
        R2C->>AD: post_can_message (DBC 구조체, ID, 채널)
        AD->>AD: 송신 인터페이스 확인
        AD->>TX: 분리된 스레드 하나 시작
        TX->>BUS: write 8바이트 클래식 CAN 프레임
    end
    Note over R2C,CTL: 가속 메시지가 1.0 s 넘게 없으면 워치독이 송신을 멈춘다
```

- 속도 제어는 `motion_controller` 가, 송신 주기와 끊김 판정은 `can_manager` 가 맡는다. `motion_controller` 는 메시지가 올 때 움직이고, 차량으로 나가는 주기는 50 ms 루프가 정한다.
- PID 는 km/h 단위로 돈다. 목표는 `linear.x` 를 1.2 m/s 로 자르고 km/h 로 바꾼 값이다. 출력은 누적해서 ±6.0 km/h 로 자르고, 0.5 km/h 이하는 0 으로 둔다. 출력 부호로 D · R 기어를 고른다.
- 조향각은 보정 · 제한한 `angular.z`, PID 출력 속도, 휠베이스로 구한다. 회전 반경 `R = v / ω` 에서 `δ = atan(L / R)` 이다.

### 2. 차량 상태에서 ROS 로

```mermaid
sequenceDiagram
    autonumber
    participant ECU as 차량 ECU
    participant K as 커널 CAN_RAW 필터
    participant DP as Dump 수신 스레드
    participant AD as Adaptor
    participant C1 as C2R 1단계 핸들러
    participant C2 as C2R 2단계 슬롯
    participant VS as VehicleStatus 캐시
    participant PUB as 상태 발행 타이머
    participant SUB as motion_controller · motion_validation

    ECU->>K: CAN 프레임
    K->>DP: 등록된 ID 만 통과
    DP->>DP: epoll_wait, recvmsg, 길이 확인
    DP->>AD: can_receive (data, id)
    AD->>AD: funcs_map_ 에서 ID 로 CanCallback 찾기
    AD->>C1: 8바이트를 DBC 구조체로 복사해 타입별 호출
    C1->>C1: 16비트 필드 바이트 순서 바꾸기
    C1->>C2: 함수 슬롯으로 필드 값 넘기기
    C2->>C2: phys = raw × factor + offset
    alt 모터 상태 프레임
        C2->>VS: rpm, rpm 과 바퀴 크기로 구한 speed
    else 배터리 상태 프레임
        C2->>VS: battery
    else 구동 상태 프레임
        C2->>VS: gear
    else 오도미터 프레임
        C2->>VS: can_odometry 네 필드
    end
    loop 50 ms
        PUB->>VS: 캐시 읽기
        PUB->>SUB: /can/status/vehicle
    end
```

프레임마다 `VehicleStatus` 의 해당 필드만 바뀐다. 발행은 프레임 도착과 상관없이 50 ms 마다 그때의 캐시 전체를 낸다. 받는 쪽은 `motion_controller` 의 `Motion`(기어 · 속도 · rpm)과 `motion_validation`(속도 · rpm · 오도미터)이다.

### 3. 지오펜스 감속과 제어권 인계

운전자가 수동으로 몰다가 지오펜스에 다가가면, `motion_controller` 가 CAN 제어권을 넘겨받아 차를 세우고, 다시 운전자에게 돌려주는 흐름이다. `/map/position` 메시지 하나가 올 때마다 한 번 판정한다. 코드 주석이 단계를 1–5 로 나눠 적어 두었고, 아래 표는 그 번호를 따른다.

먼저 아래 조건을 순서대로 본다.

| 순서 | 조건 | 결과 |
| --- | --- | --- |
| 1 | 감속 기능이 꺼져 있다 (`deceleration.trigger` false) | 아무것도 하지 않는다 |
| 2 | 영역 종류가 도로다 | 아무것도 하지 않는다 |
| 3 | 지오펜스까지 거리가 −1 (값 없음) | 오류 로그를 남기고 끝 |
| 4 | 영역 종류가 지오펜스다 | 감속 필요로 표시. 거리가 0 이면 "지오펜스 안에서 출발"로도 표시 |
| 5 | 지오펜스 밖이고 거리가 0 | 감속 필요 해제 |
| 6 | 지오펜스 밖, 거리가 0 보다 크고, R 기어 | 감속 필요 해제 후 끝 |
| 7 | 미션이 진행 중 (`/devices/mission/type` 이 0 이 아님) | 로그를 남기고 끝 |

그다음 단계를 고른다.

| 단계 (코드 주석) | 조건 | 동작 | `/motion/deceleration/status` |
| --- | --- | --- | --- |
| 1. 수동 주행에서 CAN 제어권 넘겨받기 | 밖 · 감속 필요 · 시작 전 · 속도가 0 이 아님 | 위치 메시지마다 유효 플래그를 끈 리셋 명령을 하나씩, retry 번(기본 10)까지 보낸다 | — |
| 2. 감속 (D 기어만) | 시작됨 · 끝나지 않음 · D 기어 · 속도가 0 이 아님 | 속도 0 명령과 제동 100. rpm 이 200 이하가 되면 감속 완료 | 1, 완료 때 2 |
| 3 · 4. 감속 완료, D 기어가 풀릴 때까지 제동 | 안 · 감속 필요 · (감속 완료 또는 안에서 출발) | D 기어로 아직 구르면 정지와 제동 100. 멈췄거나 D 가 아니면 제동 0 과 리셋 명령 | D 로 구르는 동안 −1 |
| 5. 지오펜스 해제 | 감속 필요가 아님 | 플래그와 재시도 횟수를 초기화 | 3 |

```mermaid
sequenceDiagram
    autonumber
    actor OP as 운영자
    participant MAP as 지도 모듈
    participant MO as Motion
    participant CT as Control
    participant CM as can_manager
    participant BUS as 차량 CAN

    OP->>MO: /motion/deceleration/activate true
    CM-->>MO: /can/status/vehicle 기어 · 속도 · rpm (계속)
    MAP->>MO: /map/position 영역 종류 지오펜스
    MO->>MO: 감속 필요로 표시
    loop 위치 메시지마다 한 번, retry 번까지 (기본 10)
        MAP->>MO: /map/position 지오펜스 밖, 거리 0 보다 큼, 속도 있음
        MO->>CT: control_vehicle_reset
        CT->>CM: 가속 명령 (유효 플래그 끔, 속도 0)
        CM->>BUS: 가속 프레임
    end
    Note over MO,CT: 1단계 · 수동 주행에서 CAN 제어권을 넘겨받는다
    loop 위치 메시지마다, D 기어이고 속도 있음
        MAP->>MO: /map/position 지오펜스 밖
        MO->>OP: 감속 상태 1 START
        alt rpm 200 초과
            MO->>CT: control_vehicle_drive(0, 0) + control_vehicle_brake(100)
            CT->>CM: 속도 0 · 제동 100
        else rpm 200 이하
            MO->>OP: 감속 상태 2 END
        end
    end
    MAP->>MO: /map/position 영역 종류 지오펜스
    alt D 기어로 아직 구름
        MO->>CT: 정지 + 제동 100
        MO->>OP: 감속 상태 -1 DRIVE_GEAR
    else 멈췄거나 D 기어가 아님
        MO->>CT: 제동 0 + 리셋 명령 (retry 횟수 안에서)
    end
    Note over MO,OP: 3 · 4단계 · 운전자가 D 를 풀 때까지 제동을 쥔다
    MAP->>MO: /map/position 지오펜스 밖, 거리 0
    MO->>MO: 감속 필요 해제
    MO->>OP: 감속 상태 3 RELEASE, 플래그 초기화
```

- 이 감속은 `motion_controller` 안에서 끝난다. `Motion` 은 직접 토픽을 내지 않고 `Control` 의 공개 함수 세 개(`control_vehicle_drive`, `control_vehicle_brake`, `control_vehicle_reset`)를 부른다. 그래서 감속 명령도 `/cmd_vel` 에서 온 명령과 같은 토픽, 같은 50 ms 루프를 지나 차량에 간다.
- 미션이 돌고 있으면(`/devices/mission/type` 이 0 이 아니면) 개입하지 않는다.

### 4. 주행 거리 검증

`motion_validation` 은 주행 한 번을 단위로 세 가지 거리를 잰다. 속도가 0.1 km/h 를 넘으면 주행 시작, 0.1 km/h 이하로 내려오면 주행 끝이다.

```mermaid
sequenceDiagram
    autonumber
    participant CM as can_manager
    participant GPS as GPS 수신기
    participant V as Vertification
    participant KF as KalmanFilter
    participant LOG as 콘솔 로그

    CM->>V: /can/status/vehicle 첫 메시지
    V->>V: 시각만 기록
    CM->>V: speed 0.1 km/h 초과
    V->>V: 시작 시각, CAN 오도미터, rpm 누적 거리 저장
    V->>KF: init (rpm 누적 거리, rpm 속도)
    loop 주행 중
        CM->>V: VehicleStatus
        V->>V: rpm, 바퀴 크기, 경과 시간으로 거리 증분 누적
        V->>KF: predict (경과 시간)
        GPS->>V: /gps/fix
        V->>V: 직전 fix 와의 haversine 거리 누적
        V->>KF: update (GPS 누적 거리)
    end
    CM->>V: speed 0.1 km/h 이하
    V->>V: CAN 오도미터 거리 · rpm 누적 거리 계산
    V->>LOG: Verification Result 블록
    V->>V: 상태 초기화, 다음 첫 메시지를 기다린다
```

| 출처 | 재는 법 |
| --- | --- |
| GPS | `/gps/fix` 의 연속한 두 점 사이 haversine 거리(지구 반지름 6,371,000 m)를 더한다 |
| CAN 오도미터 | 주행 시작 · 끝에서 읽은 자율 주행 거리 필드의 차이 |
| 바퀴 rpm | `VehicleStatus` 가 올 때마다 rpm, 바퀴 크기, 경과 시간으로 구한 거리 증분을 더한다 |
| 칼만 필터 | 상태 `[위치, 속도]`. 시작 때 rpm 누적 거리와 rpm 속도로 초기화하고, 상태 메시지마다 예측, GPS 누적 거리로 갱신한다 |

칼만 필터는 Eigen 으로 썼다. 상태 전이 `A = [[1, Δt], [0, 1]]`, 공정 잡음 `Q = 0.1·I`, 관측 `H = [1, 0]`, 관측 잡음 `R = 5`, 초기 공분산 `P = I` 다. 주행이 끝나면 "Verification Result" 블록 하나를 로그에 찍는다. 속도, 경과 시간, 예상 거리, GPS 거리와 오차율, CAN 오도미터 거리, rpm 거리, 둘의 차이, 칼만 필터 거리가 들어간다.

[//]: # "채울 것: 검증 노드로 실제로 잰 거리 비교 결과 가운데 공개할 수 있는 수치"

## 클래스 구조

### 브리지 — `can_manager` · `can_utils`

```mermaid
classDiagram
    direction LR
    class CanManager {
        +declare_parameters()
        +can_initialize() bool
        +can_run()
    }
    class Parameter {
        +string can_send_channel_
        +string can_dump_channel_
        +int vehicle_control_loop_rate_
    }
    class R2C {
        -bool is_vehicle_control_activated_
        -bool is_vehicle_brake_activated_
        -vehicle_control_loop_timer_cb()
        -vehicle_control_watchdog_timer_cb()
        +control_velocity(valid, gear, velocity)
        +control_steering(angle)
        +control_brake(brake)
    }
    class C2R {
        -VehicleStatus vehicle_status_
        -set_up_dump_handlers()
        +register_can_dump_callbacks()
        -vehicle_status_publish_timer_cb()
    }
    class Control {
        -accelerate_valid_
        -accelerate_speed_
        -steering_angle_
        -brake_pressure_
    }
    class Adaptor {
        -map funcs_map_
        +initialize(endian) int
        +open(device) int
        +is_connected(device) bool
        +set_handler(obj, fn, can_id, device)
        +post_can_message(data, msg_id, device)
        -can_receive(data, can_id)
    }
    class CanCallback {
        -int can_id_
        -string channel_
        +get_handler()
    }
    class Dump {
        -int fd_epoll_
        +socket_open(argc, argv, adaptor, fn) int
        +sock_close()
    }
    class Send {
        -map sock_map_
        +socket_open(device) int
        +send(body, msg_id, device) int
        +is_connected(device) bool
    }
    class Math {
        +to_big_endian(value) uint16_t
        +apply_dump_factor_offset(raw, factor, offset)
        +apply_send_factor_offset(phys, factor, offset)
    }
    CanManager *-- R2C
    CanManager *-- C2R
    CanManager *-- Adaptor
    CanManager *-- Parameter
    R2C *-- Control : 최신 명령
    R2C --> Adaptor : 송신
    C2R --> Adaptor : 핸들러 등록
    R2C --> Parameter
    C2R --> Parameter
    R2C ..> Math : 인코딩
    C2R ..> Math : 디코딩
    Adaptor *-- Dump
    Adaptor *-- Send
    Adaptor "1" o-- "*" CanCallback : ID 별
    Dump ..> Adaptor : can_receive 호출
```

- `CanManager` 가 `Adaptor`, `C2R`, `R2C` 를 만들고, `C2R` 와 `R2C` 에 같은 `Parameter` 와 `Adaptor` 를 넘긴다(`can_initialize`).
- `Adaptor` 는 `set_handler` 와 `post_can_message` 를 템플릿으로 두어, DBC 구조체 타입을 컴파일 때 고른다. 수신은 구조체 타입마다 `std::function` 핸들러 하나씩을 든다.
- 여기의 `Control` 은 `can_manager` 의 도메인 객체(버퍼된 최신 명령)다. 아래 `motion_controller` 의 `Control` 과 이름만 같다. getter · setter 는 `get__x` · `set__x` 꼴로 ROS 메시지와 같은 이름 규칙을 쓴다.

### 제어 · 검증 노드 — `motion_controller` · `motion_validation`

```mermaid
classDiagram
    direction LR
    class MotionController
    class Parameter
    class Control {
        -double pid_calculated_accelerate_
        -double pid_integral_
        -double pid_previous_error_
        +control_vehicle_drive(linear_x, angular_z)
        +control_vehicle_brake(pressure)
        +control_vehicle_reset(work_mode, gear)
        -calculate_pid_accelerate(target)
        -convert_angular_to_ackermann(linear, angle) double
    }
    class Motion {
        -bool is_need_to_decelerate_
        -bool is_deceleration_started_
        -bool is_deceleration_ended_
        -int8_t current_mission_type_
        -map_position_subscription_cb(position)
        -publish_deceleration_status(status)
    }
    class Vehicle {
        -int current_gear_
        -double current_rpm_
        -double current_speed_
    }
    class AckermannDriver {
        -float wheel_base_
        +convert_trans_rot_vel_to_steering_angle(velocity, angular) float
    }
    class Math
    class MotionValidation
    class Vertification {
        -vehicle_status_subscription_cb(status)
        -gps_fix_subscription_cb(fix)
        -haversine(lat1, lon1, lat2, lon2) double
        -report_vertification_result()
        -reset_verification_state()
    }
    class KalmanFilter {
        -Vector2d x_
        -Matrix2d P_
        +init(pos, vel)
        +predict(dt, vel)
        +update(pos)
    }
    MotionController *-- Control
    MotionController *-- Motion
    MotionController *-- Parameter
    Motion --> Control : 정지 · 제동 · 리셋
    Motion *-- Vehicle : 현재 상태
    Control ..> AckermannDriver : 호출마다 생성
    Control ..> Math : km/h 환산
    MotionValidation *-- Vertification
    Vertification *-- KalmanFilter
```

- `MotionController` 는 `Parameter` 를 채운 뒤 `Control` 을 만들고, 그 `Control` 을 `Motion` 에 넘긴다. 그래서 `Motion` 은 명령 퍼블리셔 없이 `Control` 을 거쳐 명령을 낸다. `Motion` 이 직접 내는 토픽은 감속 상태 하나다.
- `Math` 는 `can_utils` 의 것이다.
- 검증 노드의 클래스 이름은 코드 그대로 `Vertification` 이다.

## 오류 처리와 안전 장치

| 장치 | 어디서 | 내용 |
| --- | --- | --- |
| 선속도 상한 | `motion_controller` | `linear.x` 를 1.2 m/s 로 자른다 |
| PID 출력 제한 · 데드밴드 | `motion_controller` | 출력을 ±6.0 km/h 로 자르고, 0.5 km/h 이하는 0 으로 둔다 |
| 조향 제한 | `motion_controller` · `can_manager` | 조향 입력을 ±30.0 으로 자르고, 프레임 직전에 조향각을 `min_angle` ~ `max_angle`(±30.0 도)로 한 번 더 자른다 |
| 비상 정지 | `motion_controller` | `Emergency.stop` 이 true 면 제동 100, false 면 제동 0 을 낸다 |
| 제동 먼저 | `can_manager` 루프 | 제동이 살아 있으면 그 틱에서 속도 0 가속 프레임과 제동 프레임을 먼저 보낸다 |
| 명령 끊김 | `can_manager` 워치독 | 가속 · 제동 메시지가 1.0 s 넘게 없으면 그 명령을 더 보내지 않는다 |
| 첫 명령 전 침묵 | `can_manager` | 첫 명령이 오기 전에는 프레임을 하나도 내지 않는다 |
| 지오펜스 감속 | `motion_controller` `Motion` | 감속 기능이 꺼졌거나, 도로 영역이거나, 거리를 모르거나(−1), 미션 중이거나, R 기어로 다가가면 개입하지 않는다 |
| 송신 전 연결 확인 | `can_utils` `Adaptor` | 송신 인터페이스가 없거나 ioctl 이 실패하면 프레임을 버리고 오류 로그를 남긴다 |
| 커널 필터 | `can_utils` `Dump` · `Send` | 등록하지 않은 ID 는 커널에서 거른다. 송신 소켓은 아무것도 받지 않는다 |
| 수신 길이 확인 · 재개 | `can_utils` `Dump` | 클래식 · FD MTU 가 아닌 프레임과 인터페이스 조회 실패는 장치 오류로 본다. 소켓을 닫고 2 s 뒤 다시 연다 |
| 채널 열기 재시도 | `can_manager` `can_run` | 열릴 때까지 2 s 마다 다시 연다 |

- 장치 오류는 `Dump` 안에서 정수 예외로 던지고 같은 함수에서 받는다. 받으면 소켓을 모두 닫고, 2 s 쉬고, 처음부터 다시 연다. 이 재시도는 수신 스레드 안에서 끝나고 실행기 스레드에는 닿지 않는다.
- `epoll_wait` 가 `EINTR` 아닌 오류를 내면 수신 루프를 끝낸다.
- `can_manager` 생성자는 `can_initialize()` 가 실패하면 오류 로그를 남기고 더 진행하지 않는다.
- `can_utils` 의 `logger.hpp` 가 로그 매크로(`RCL_*`, `RCUTILS_*`)를 둔다. 매크로는 로그 앞에 함수 이름과 줄 번호를 붙인다.

## 아직 없는 것

저장소에 적혀 있거나 코드에 그대로 드러난 것만 적었다.

- 공개 트리만으로는 빌드되지 않는다. `can_dbc` 와 `can_msgs` 가 `.gitignore` 로 빠져 있다.
- 본체(등화 · 경적) 명령 송신. 구독과 프레임 조립까지 있고, 송신 호출은 주석 처리돼 있다.
- 같은 프레임을 주기적으로 되풀이해 보내는 기능과 그 중지 함수. `Adaptor` 에 있지만 코드 주석에 "currently not used" 로 적혀 있다.

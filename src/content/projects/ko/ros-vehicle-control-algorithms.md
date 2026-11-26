---
title: "ros-vehicle-control · 제어 알고리즘"
summary: "motion_controller 와 motion_validation 이 하는 계산을 코드 그대로 옮겼다. cmd_vel 을 속도 · 조향 명령으로 바꾸는 PID 와 애커만 변환, 지오펜스 자동 감속, GPS · CAN 오도미터 · rpm 세 거리 비교와 칼만 필터를 다룬다."
period: 2025-01 ~ 2025-04
role: 회사 업무 · 동료가 처음 짠 motion_controller 를 이어받아 리팩터링, motion_validation 메인테이너
kind: work
stack: [ROS 2 Humble, C++17, rclcpp, Eigen3, ament_cmake, geometry_msgs, sensor_msgs, std_msgs]
order: 702
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-vehicle-control
parent: ros-vehicle-control
tab: 제어 알고리즘
---

이 페이지는 `motion_controller` 와 `motion_validation` 두 노드가 하는 계산을 다룬다. 식과 조건은 모두 `humble/release/2.1.0` 브랜치의 코드에서 옮겼다. 저장소에는 측정 결과가 없다. 그래서 여기 나오는 숫자는 코드와 YAML 기본값뿐이다.

명령을 CAN 프레임으로 바꾸는 일은 `can_manager` 가 맡는다. 이 페이지는 명령 토픽까지만 따라간다. 차량에 맞춘 값(보정 계수, 축간거리, 기어 코드)은 적지 않고 기호로 둔다.

[//]: # "채울 것: motion_validation 을 만든 시기 (코드에 날짜 주석이 없다)"

## 한눈에

| 알고리즘 | 노드 · 클래스 | 입력 | 출력 | 파일 (줄 수) |
| --- | --- | --- | --- | --- |
| PID 속도 제어 | `motion_controller` · `Control` | `/cmd_vel` 의 `linear.x` | 속도 명령 `/can/control/accelerate` | `control.cpp` (195) |
| 애커만 조향 변환 | `Control` · `AckermannDriver` | `/cmd_vel` 의 `angular.z`, PID 가 낸 속도 | 조향 명령 `/can/control/steering` | `converter.cpp` (59) |
| 지오펜스 자동 감속 | `motion_controller` · `Motion` | `/map/position`, `/can/status/vehicle`, `/devices/mission/type`, `/motion/deceleration/activate` | 속도 · 제동 · 리셋 명령, `/motion/deceleration/status` | `motion.cpp` (284) |
| 주행 거리 검증 | `motion_validation` · `Vertification` | `/can/status/vehicle`, `/gps/fix` | 로그 | `vertification.cpp` (195) |
| 칼만 필터 | `KalmanFilter` | rpm 시간 간격, GPS 누적 거리 | 위치 추정 | `kalman.cpp` (49) |

이 페이지의 계산은 모두 타이머 없이 메시지가 올 때마다 돈다. PID 와 조향은 `/cmd_vel` 하나에 한 번, 지오펜스 판단은 `/map/position` 하나에 한 번이다.

```mermaid
flowchart LR
    cmdVel["/cmd_vel<br/>geometry_msgs/Twist"]
    mapPos["/map/position<br/>영역 종류 · 지오펜스 거리"]
    mission["/devices/mission/type<br/>std_msgs/Int8"]
    actTopic["/motion/deceleration/activate<br/>std_msgs/Bool"]
    vstatus["/can/status/vehicle<br/>VehicleStatus"]
    gps["/gps/fix<br/>sensor_msgs/NavSatFix"]
    subgraph mc["motion_controller"]
        pid["PID 속도 제어<br/>Control"]
        ack["애커만 조향각<br/>AckermannDriver"]
        geo["지오펜스 자동 감속<br/>Motion"]
    end
    subgraph mv["motion_validation"]
        ver["세 거리 비교<br/>Vertification"]
        kf["칼만 필터<br/>KalmanFilter"]
    end
    accel["/can/control/accelerate"]
    steer["/can/control/steering"]
    brake["/can/control/brake"]
    decel["/motion/deceleration/status<br/>std_msgs/Int8"]
    report["로그"]
    cmdVel --> pid
    pid -->|"속도 명령 u"| ack
    pid --> accel
    ack --> steer
    mapPos --> geo
    mission --> geo
    actTopic --> geo
    vstatus --> geo
    geo -->|"속도 0 · 리셋"| pid
    geo -->|"제동 100 · 0"| brake
    geo --> decel
    vstatus --> ver
    gps --> ver
    ver -->|"init · predict · update"| kf
    ver --> report
```

## PID 속도 제어

`Control::control_vehicle_drive` 가 `/cmd_vel` 을 받을 때마다 한 번 계산한다. 타이머가 없으므로 `dt` 는 잰 값이 아니다. 파라미터 값(0.1 s)을 그대로 쓴다.

### 목표 속도

`/cmd_vel` 의 `linear.x` 는 m/s 이고, 차량의 속도 명령은 km/h 다. 먼저 위쪽만 자르고 km/h 로 바꾼다. 단위 변환은 `can_utils` 의 `Math::convert_linear_to_kmh` 가 한다.

```text
v      = min(linear.x, 1.2)          m/s
target = v × 3.6 × c_lin             km/h
```

`c_lin` 은 `vehicle.control.twist.correction.linear` 보정 계수다.

### 갱신 식

`Control::calculate_pid_accelerate` 의 순서 그대로다. `u` 는 지금까지 낸 속도 명령(`pid_calculated_accelerate_`)이다.

```text
e      = target − u
I      = I + e × dt
D      = (e − e_prev) ÷ dt
out    = Kp × e + Ki × I + Kd × D
e_prev = e
u      = u + out
u      = clamp(u, −6.0, +6.0)            km/h
u      = 0   (abs(u) ≤ 0.5 일 때)         km/h
```

PID 출력이 곧 명령이 되지 않는다. 출력을 직전 명령 `u` 에 더한다. 오차는 목표 속도와 측정 속도의 차가 아니라 목표 속도와 지금 명령의 차다. 차량의 실제 속도는 이 계산에 들어오지 않는다.

### 제한

| 제한 | 값 | 걸리는 곳 |
| --- | --- | --- |
| 선속도 상한 | 1.2 m/s | km/h 로 바꾸기 전의 `linear.x`. 위쪽만 자른다 |
| 명령 클램프 | ±6.0 km/h | PID 갱신 직후의 `u` |
| 데드밴드 | 0.5 km/h | 절댓값이 0.5 이하이면 `u` 를 0 으로 되돌린다 |
| 적분 제한 | 없음 | 클램프는 `u` 에만 걸린다. 적분 누적값 `I` 는 따로 자르지 않는다 |

### 기어

`u` 가 음수면 R 기어, 0 이상이면 D 기어 코드를 속도 명령에 싣는다. 기어 코드는 `vehicle.mcu.gear.position.*` 파라미터에서 읽는다. 속도 명령의 유효 플래그도 파라미터 값이다.

| 파라미터 | 기본값 | 쓰임 |
| --- | --- | --- |
| `vehicle.control.twist.limit.linear` | 1.2 | `linear.x` 상한 (m/s) |
| `vehicle.control.twist.correction.linear` | 차량 설정 | `c_lin` |
| `vehicle.control.accelerate.pid.kp` · `ki` · `kd` | 0.5 · 0.1 · 0.01 | 이득 |
| `vehicle.control.accelerate.pid.dt` | 0.1 | 고정 `dt` (s) |
| `vehicle.control.accelerate.pid.integral` · `previous_error` | 0.0 · 0.0 | `I`, `e_prev` 초기값 |
| `vehicle.control.accelerate.limit.max` | 6.0 | `u` 클램프 (km/h) |
| `vehicle.control.accelerate.limit.min` | 0.5 | 데드밴드 (km/h) |

```mermaid
flowchart LR
    lin["linear.x<br/>m/s"] --> cap["상한<br/>min · 1.2"]
    cap --> kmh["km/h 로<br/>× 3.6 × c_lin"]
    kmh --> err["오차<br/>e = 목표 − u"]
    err --> law["PID 출력<br/>Kp·e + Ki·I + Kd·D"]
    law --> acc["누적<br/>u = u + 출력"]
    acc --> clampU["클램프<br/>±6.0 km/h"]
    clampU --> dead["데드밴드<br/>0.5 이하면 0"]
    dead --> gearSel["기어<br/>음수면 R · 그 외 D"]
    gearSel --> accOut["속도 명령<br/>/can/control/accelerate"]
    dead -.->|"다음 /cmd_vel 의 u"| err
```

## cmd_vel 에서 애커만 조향각으로

차량은 제자리에서 돌 수 없다. 그래서 `/cmd_vel` 의 각속도 ω 를 앞바퀴 조향각 δ 로 바꾼다. 쓰는 식은 자전거 모델의 정상 선회 관계다.

```text
R = v ÷ ω                  회전 반지름
δ = atan(L ÷ R)            = atan(L × ω ÷ v)
```

`L` 은 축간거리 `vehicle.wheel.base` 다. 계산은 `AckermannDriver::convert_trans_rot_vel_to_steering_angle` 가 한다. `v` 나 `ω` 가 0 이면 δ = 0 을 돌려준다.

[//]: # "그림: 자전거 모델 — 뒤축 중심, 축간거리 L, 앞바퀴 조향각 δ, 회전 중심까지의 반지름 R 의 기하 관계"

### 코드의 계산 순서

```text
ω'    = clamp(angular.z × c_ang, −30.0, +30.0)
v     = u ÷ 3.6 ÷ c_lin                     m/s
δ     = 0                  (v = 0 또는 ω' = 0)
δ     = atan(L ÷ (v ÷ ω'))  (그 밖)            rad
angle = −(δ × 180 ÷ π) × c_ang               deg
```

`c_ang` 은 `vehicle.control.twist.correction.angular` 보정 계수다. 클램프 값 30.0 은 `vehicle.control.steering.limit` 이다.

`v` 는 `/cmd_vel` 의 `linear.x` 가 아니다. 같은 콜백에서 내보내는 속도 명령 `u` 를 m/s 로 되돌린 값이다. 그래서 데드밴드로 `u` 가 0 이 되면 조향각도 0 이다. 라디안을 도로 바꾼 뒤 부호를 뒤집고 `c_ang` 를 곱한다. 도 단위 각도가 `/can/control/steering` 으로 나가고, `can_manager` 가 프레임으로 바꿀 때 ±30° 로 한 번 더 자른다.

```mermaid
flowchart TB
    angZ["angular.z"] --> corr["× c_ang"]
    corr --> lim["클램프 ±30.0<br/>vehicle.control.steering.limit"]
    uIn["PID 속도 명령 u<br/>km/h"] --> toMs["v = u ÷ 3.6 ÷ c_lin"]
    lim --> zeroQ{"v = 0 또는 ω' = 0"}
    toMs --> zeroQ
    zeroQ -->|"예"| dZero["δ = 0"]
    zeroQ -->|"아니오"| radius["R = v ÷ ω'"]
    radius --> atanL["δ = atan(L ÷ R)<br/>rad"]
    dZero --> deg["−δ × 180 ÷ π × c_ang<br/>deg"]
    atanL --> deg
    deg --> steerOut["조향 명령<br/>/can/control/steering"]
```

속도 명령과 조향 명령은 한 콜백 안에서 차례로 나간다.

```mermaid
sequenceDiagram
    participant P as 플래너 · 원격 조종
    participant C as Control
    participant A as AckermannDriver
    participant M as can_manager
    P->>C: /cmd_vel Twist
    C->>C: linear.x 상한, km/h 변환
    C->>C: PID 갱신, 클램프, 데드밴드
    C->>C: u 부호로 D 또는 R 기어
    C->>C: angular.z 보정 후 클램프
    C->>A: u 를 m/s 로 바꾼 v, 보정한 ω
    A-->>C: 조향각 δ, 라디안
    C->>C: 도 단위로, 부호 반전, c_ang 곱
    C->>M: /can/control/accelerate 속도 명령
    C->>M: /can/control/steering 조향 명령
    Note over C,M: 두 명령은 같은 콜백에서 발행된다
```

## 지오펜스 자동 감속

`Motion` 이 `/map/position` 을 받을 때마다 판단한다. 지도 쪽이 알려 주는 영역 종류와 지오펜스까지의 거리를 보고, 매뉴얼로 달리던 차량이 지오펜스에 다가가면 속도 0 명령과 제동을 낸다. 지오펜스 안에서는 운전자가 D 기어를 풀 때까지 제동을 유지한다. 코드 주석은 이 과정을 다섯 단계로 나눈다.

### 입력과 출력

| 방향 | 토픽 | 쓰는 값 |
| --- | --- | --- |
| 입력 | `/map/position` | 영역 종류, 지오펜스까지 거리. 거리 -1 은 값 없음 |
| 입력 | `/can/status/vehicle` | 속도, rpm, 기어 |
| 입력 | `/devices/mission/type` (`std_msgs/Int8`) | 0 이 아니면 미션 진행 중 |
| 입력 | `/motion/deceleration/activate` (`std_msgs/Bool`) | 기능 켜기 · 끄기. `vehicle.control.deceleration.trigger` (기본 false) 를 덮어쓴다 |
| 출력 | `/motion/deceleration/status` (`std_msgs/Int8`) | 1 감속 시작, 2 감속 끝, -1 D 기어 제동 유지, 3 해제 |
| 출력 | `Control` 호출 | 아래 표 |

`Motion` 은 명령을 직접 발행하지 않는다. `Control` 의 함수를 부른다.

| 호출 | 나가는 명령 |
| --- | --- |
| `control_vehicle_reset` | 유효 플래그를 끈 속도 명령, 속도 0 |
| `control_vehicle_drive(0, 0)` | 목표 0 으로 PID 를 한 번 돌린 속도 명령과 조향각 0 |
| `control_vehicle_brake(100)` · `(0)` | 제동 명령 100 · 0. 비상 정지(`/can/control/emergency`)도 같은 함수를 쓴다 |

`control_vehicle_drive(0, 0)` 도 PID 를 거친다. 감속 중의 속도 명령은 0 을 바로 쓰지 않고, 목표 0 으로 위 갱신 식을 거친 `u` 다.

### 먼저 거르는 조건

위에서부터 차례로 본다.

1. 기능이 꺼져 있으면 무시한다.
2. 영역이 도로(`map.area.road`)면 무시한다.
3. 거리가 -1 이면 오류 로그를 남기고 무시한다.
4. 영역이 지오펜스(`map.area.geo_fence`)면 감속이 필요하다고 표시한다(need). 이때 거리가 0 이면 지오펜스 안에서 출발한 것으로도 표시한다.
5. 지오펜스가 아닌 영역에서 거리가 0 이면 need 를 끈다.
6. 지오펜스가 아닌 영역에서 거리가 0 보다 크고 R 기어면 need 를 끄고 끝낸다.
7. 미션이 진행 중이면 로그만 남기고 끝낸다.

```mermaid
flowchart TB
    msg["/map/position 수신"] --> g1{"감속 기능 켜짐"}
    g1 -->|"아니오"| skip1["무시"]
    g1 -->|"예"| g2{"영역이 도로"}
    g2 -->|"예"| skip2["무시"]
    g2 -->|"아니오"| g3{"거리 = -1"}
    g3 -->|"예"| skip3["오류 로그, 무시"]
    g3 -->|"아니오"| g4{"영역이 지오펜스"}
    g4 -->|"예"| mark["need 켬<br/>거리 0 이면 지오펜스 안 출발 표시"]
    g4 -->|"아니오, 거리 0"| unmark["need 끔"]
    g4 -->|"아니오, 거리 0 초과, R 기어"| stopR["need 끄고 끝"]
    g4 -->|"아니오, 그 밖"| g5{"미션 진행 중"}
    mark --> g5
    unmark --> g5
    g5 -->|"예"| skip4["로그, 끝"]
    g5 -->|"아니오"| steps["다섯 단계 분기"]
```

### 다섯 단계

| 단계 (코드 주석) | 조건 | 하는 일 | 상태 코드 |
| --- | --- | --- | --- |
| 1. 지오펜스 근접 직후, CAN 제어권을 매뉴얼에서 자율로 | 지오펜스 밖, need 켜짐, 감속 시작 전, 속도 0 아님 | 메시지마다 리셋 명령 하나. `vehicle.mcu.heartbeat.retry` (10) 번 보낸 뒤 감속 시작으로 표시 | – |
| 2. 감속 시작 (D 기어 한정) | 감속 중, D 기어, 속도 0 아님 | rpm 이 200 이하가 될 때까지 속도 0 명령과 제동 100 | 1, 끝나면 2 |
| 3. 감속 완료, 주도권 자율에서 매뉴얼로 | 지오펜스 안, need 켜짐, 감속이 끝났거나 지오펜스 안에서 출발 | 4 단계로 이어진다 | – |
| 4. D 기어를 풀 때까지 제어권을 잡고 제동 | D 기어, rpm 0 초과 | 재시도가 남았으면 리셋, 다 썼으면 속도 0 명령 · 제동 100 | -1 |
| | D 기어, rpm 0 | 제동 0, 리셋 | – |
| | D 기어가 아님 | 재시도가 남은 동안 제동 0, 리셋 | – |
| 5. 지오펜스 해제 | need 꺼짐 | 감속 플래그와 재시도 횟수를 0 으로 되돌린다 | 3 |

5 단계는 need 가 꺼져 있는 동안 `/map/position` 마다 돈다. 그래서 상태 3 은 메시지마다 다시 나간다.

```mermaid
flowchart TB
    split{"영역과 need"}
    split -->|"지오펜스 밖, need 켜짐"| s1q{"감속 시작 전<br/>속도 0 아님"}
    split -->|"지오펜스 안, need 켜짐"| s3q{"감속 끝 또는<br/>지오펜스 안 출발"}
    split -->|"need 꺼짐"| s5["5 해제<br/>상태 3, 플래그 초기화"]
    s1q -->|"예, 재시도 남음"| s1["1 리셋 명령 하나"]
    s1q -->|"예, 재시도 다 씀"| s1done["감속 시작으로 표시"]
    s1q -->|"아니오"| s2q{"감속 중, D 기어<br/>속도 0 아님"}
    s2q -->|"예"| s2["2 상태 1 발행"]
    s2 --> rpmQ{"rpm 200 이하"}
    rpmQ -->|"예"| s2done["감속 끝<br/>상태 2"]
    rpmQ -->|"아니오"| s2brk["속도 0 명령<br/>제동 100"]
    s3q -->|"예"| dq{"기어와 rpm"}
    dq -->|"D, rpm 0 초과"| s4brk["4 재시도 남으면 리셋<br/>다 쓰면 속도 0, 제동 100, 상태 -1"]
    dq -->|"D, rpm 0"| s4rel["제동 0, 리셋"]
    dq -->|"D 아님"| s4off["제동 0, 리셋<br/>재시도 남은 동안"]
```

단계를 상태로 묶어 보면 이렇다. 어느 단계에 있든 need 가 꺼지면 다음 메시지에서 해제로 돌아간다.

```mermaid
stateDiagram-v2
    state "대기" as Idle
    state "제어권 가져오기" as Takeover
    state "감속" as Decel
    state "감속 끝" as Done
    state "지오펜스 안 제동 유지" as Hold
    [*] --> Idle
    Idle --> Takeover : need 켜짐, 지오펜스 밖, 속도 있음
    Takeover --> Decel : 리셋 명령 10번 뒤
    Decel --> Done : rpm 200 이하
    Done --> Hold : 지오펜스 안
    Idle --> Hold : 지오펜스 안에서 출발
    Takeover --> Idle : need 꺼짐
    Decel --> Idle : need 꺼짐
    Done --> Idle : need 꺼짐
    Hold --> Idle : need 꺼짐
```

## 주행 거리 검증

`motion_validation` 은 한 번 주행하는 동안 달린 거리를 세 출처에서 따로 구해 견준다. GPS, CAN 오도미터, rpm 적분이다. GPS 거리와 rpm 거리는 칼만 필터로 합친다. 결과는 로그로 남기고, 토픽으로는 내보내지 않는다.

### 주행 한 번의 경계

`VehicleStatus.speed` (km/h) 가 0.1 을 넘으면 주행이 시작되고, 0.1 이하로 떨어지면 끝난다. 시작할 때 시각, CAN 오도미터 값, rpm 누적 거리를 저장하고 칼만 필터를 초기화한다. 끝나면 결과를 로그에 쓰고 누적값을 모두 0 으로 되돌린다.

```mermaid
stateDiagram-v2
    state "첫 상태 메시지 대기" as Wait
    state "정지" as Stopped
    state "주행" as Driving
    state "결과 보고" as Report
    [*] --> Wait
    Wait --> Stopped : 시각만 기록
    Stopped --> Driving : speed 0.1 초과, 시작값 저장, 칼만 init
    Driving --> Driving : 상태 메시지마다 predict, GPS 마다 update
    Driving --> Report : speed 0.1 이하
    Report --> Wait : 누적값 초기화
```

### 세 가지 거리

| 출처 | 입력 | 언제 더하나 | 계산 |
| --- | --- | --- | --- |
| rpm | `/can/status/vehicle` 의 `rpm` | 주행 중 상태 메시지마다 | `(rpm ÷ 60) × π × size × Δt` 를 더한다 |
| GPS | `/gps/fix` (`sensor_msgs/NavSatFix`, SensorDataQoS) | 주행 중 fix 마다 | 직전 fix 와의 하버사인 거리를 더한다. 첫 fix 는 시작점으로만 쓴다 |
| CAN 오도미터 | `/can/status/vehicle` 의 오도미터 값 | 주행이 끝날 때 한 번 | `abs(끝 값 − 시작 값)` |

`size` 는 `vehicle.wheel.size` 파라미터다. `Δt` 는 직전 상태 메시지와의 시간 간격이다.

하버사인 거리는 위도 · 경도 두 점 사이의 대원 거리다. 코드 그대로 옮기면 이렇다.

```text
R_earth = 6371000 m
Δφ      = (lat2 − lat1) × π ÷ 180
Δλ      = (lon2 − lon1) × π ÷ 180
a       = sin²(Δφ ÷ 2) + cos φ1 × cos φ2 × sin²(Δλ ÷ 2)
c       = 2 × atan2(√a, √(1 − a))
d       = R_earth × c
```

### 칼만 필터

`KalmanFilter` 는 Eigen 의 `Vector2d`, `Matrix2d`, `RowVector2d` 로 만든 2 상태 필터다. 상태는 위치와 속도다. 측정은 위치 하나라서 `H` 는 1×2 행벡터이고 `S` 는 스칼라다.

```text
상태     x = [p, v]ᵀ                       p 위치 m, v 속도 m/s
초기화   x = [p0, v0]ᵀ
         P = I,  Q = 0.1·I,  H = [1 0],  R = 5.0
예측     A = [[1, dt], [0, 1]]
         x = A·x
         P = A·P·Aᵀ + Q
갱신     y = z − H·x
         S = H·P·Hᵀ + R
         K = P·Hᵀ ÷ S
         x = x + K·y
         P = (I − K·H)·P
```

| 단계 | 언제 | 넣는 값 |
| --- | --- | --- |
| `init` | 주행 시작 | `p0` = 그때의 rpm 누적 거리, `v0` = `(rpm ÷ 60) × π × size` |
| `predict` | 주행 중 상태 메시지마다 | `dt` = 직전 상태 메시지와의 간격 |
| `update` | 주행 중 GPS fix 마다 (두 번째부터) | `z` = 이번 주행의 GPS 누적 거리 |

예측은 rpm 이 들어오는 박자로, 갱신은 GPS 가 들어오는 박자로 돈다. 주행이 끝나면 상태의 위치 성분을 칼만 거리로 보고한다.

```mermaid
sequenceDiagram
    participant S as can_manager
    participant G as GPS 드라이버
    participant V as Vertification
    participant K as KalmanFilter
    S->>V: VehicleStatus, speed 0.1 초과
    V->>V: 시작 시각, CAN 오도미터, rpm 거리 저장
    V->>K: init, 위치 p0, 속도 v0
    par 상태 메시지마다
        S->>V: VehicleStatus rpm
        V->>V: rpm 거리에 Δd 더하기
        V->>K: predict, Δt
    and GPS 메시지마다
        G->>V: /gps/fix NavSatFix
        V->>V: 하버사인 구간을 GPS 거리에 더하기
        V->>K: update, z = GPS 누적 거리
    end
    S->>V: VehicleStatus, speed 0.1 이하
    V->>K: 위치 추정값 읽기
    V->>V: 결과 로그, 누적값 초기화
```

### 결과 보고

주행이 끝나면 로그에 한 묶음으로 쓴다.

| 항목 | 값 |
| --- | --- |
| 속도 | `VehicleStatus.speed` (km/h) |
| 경과 시간 | 정지 시각 − 출발 시각 |
| 예상 거리 | 속도 ÷ 3.6 × 경과 시간 |
| GPS 거리 | 하버사인 누적 거리와, 예상 거리에 대한 오차율 (%) |
| CAN 오도미터 거리 | 끝 값과 시작 값의 차 |
| rpm 거리 | rpm 적분 누적 거리 |
| CAN 과 rpm 의 차 | 두 거리 차의 절댓값 |
| 칼만 거리 | 필터 상태의 위치 `p` |

[//]: # "채울 것: 실제 차량에서 돌린 검증 결과 중 공개할 수 있는 수치 (GPS · CAN · rpm 거리 차)"

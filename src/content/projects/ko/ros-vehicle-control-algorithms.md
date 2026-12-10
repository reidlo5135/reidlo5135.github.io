---
title: "ros-vehicle-control · 제어 알고리즘"
summary: "motion_controller의 계산 로직을 코드 그대로 정리했음. cmd_vel을 속도·조향 명령으로 바꾸는 PID와 애커만 변환, 지오펜스 자동 감속을 다룸."
period: 2025-01 ~ 2025-04
role: 회사 업무 · 동료가 처음 작성한 motion_controller를 이어받아 리팩터링
kind: work
stack: [ROS 2 Humble, C++17, rclcpp, ament_cmake, geometry_msgs, sensor_msgs, std_msgs]
order: 702
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-vehicle-control
parent: ros-vehicle-control
tab: 제어 알고리즘
---

이 페이지는 `motion_controller` 노드의 계산 로직을 다룸. 식과 조건은 모두 `humble/release/2.1.0` 브랜치의 코드에서 옮겼음. 저장소에는 측정 결과가 없으므로 여기 나오는 숫자는 코드와 YAML 기본값뿐임.

명령을 CAN 프레임으로 변환하는 일은 `can_manager`가 맡음. 이 페이지는 명령 토픽까지만 따라감. 차량에 맞춘 값(보정 계수, 축간거리, 기어 코드)은 적지 않고 기호로 표기함.

## 한눈에

| 알고리즘 | 노드·클래스 | 입력 | 출력 | 파일 (줄 수) |
| --- | --- | --- | --- | --- |
| PID 속도 제어 | `motion_controller`·`Control` | `/cmd_vel`의 `linear.x` | 속도 명령 `/can/control/accelerate` | `control.cpp` (195) |
| 애커만 조향 변환 | `Control`·`AckermannDriver` | `/cmd_vel`의 `angular.z`, PID가 계산한 속도 | 조향 명령 `/can/control/steering` | `converter.cpp` (59) |
| 지오펜스 자동 감속 | `motion_controller`·`Motion` | `/map/position`, `/can/status/vehicle`, `/devices/mission/type`, `/motion/deceleration/activate` | 속도·제동·리셋 명령, `/motion/deceleration/status` | `motion.cpp` (284) |

이 페이지의 계산은 모두 타이머 없이 메시지가 들어올 때마다 실행됨. PID와 조향은 `/cmd_vel` 하나에 한 번, 지오펜스 판단은 `/map/position` 하나에 한 번임.

```mermaid
flowchart LR
    cmdVel["/cmd_vel<br/>geometry_msgs/Twist"]
    mapPos["/map/position<br/>영역 종류·지오펜스 거리"]
    mission["/devices/mission/type<br/>std_msgs/Int8"]
    actTopic["/motion/deceleration/activate<br/>std_msgs/Bool"]
    vstatus["/can/status/vehicle<br/>VehicleStatus"]
    subgraph mc["motion_controller"]
        pid["PID 속도 제어<br/>Control"]
        ack["애커만 조향각<br/>AckermannDriver"]
        geo["지오펜스 자동 감속<br/>Motion"]
    end
    accel["/can/control/accelerate"]
    steer["/can/control/steering"]
    brake["/can/control/brake"]
    decel["/motion/deceleration/status<br/>std_msgs/Int8"]
    cmdVel --> pid
    pid -->|"속도 명령 u"| ack
    pid --> accel
    ack --> steer
    mapPos --> geo
    mission --> geo
    actTopic --> geo
    vstatus --> geo
    geo -->|"속도 0·리셋"| pid
    geo -->|"제동 100·0"| brake
    geo --> decel
```

## PID 속도 제어

`Control::control_vehicle_drive`가 `/cmd_vel`을 받을 때마다 한 번 계산함. 타이머가 없으므로 `dt`는 측정값이 아니라 파라미터 값(0.1s)을 그대로 사용함.

### 목표 속도

`/cmd_vel`의 `linear.x`는 m/s 단위이고, 차량의 속도 명령은 km/h 단위임. 먼저 상한만 제한한 뒤 km/h로 변환함. 단위 변환은 `can_utils`의 `Math::convert_linear_to_kmh`가 맡음.

```text
v      = min(linear.x, 1.2)          m/s
target = v × 3.6 × c_lin             km/h
```

`c_lin`은 `vehicle.control.twist.correction.linear` 보정 계수임.

### 갱신 식

`Control::calculate_pid_accelerate`의 계산 순서 그대로임. `u`는 직전까지 출력한 속도 명령(`pid_calculated_accelerate_`)임.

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

PID 출력이 곧바로 명령이 되지는 않음. 출력을 직전 명령 `u`에 누적함. 오차도 목표 속도와 측정 속도의 차가 아니라 목표 속도와 현재 명령의 차임. 차량의 실제 속도는 이 계산에 들어오지 않음.

### 제한

| 제한 | 값 | 적용 위치 |
| --- | --- | --- |
| 선속도 상한 | 1.2m/s | km/h로 변환하기 전의 `linear.x`. 상한만 제한함 |
| 명령 클램프 | ±6.0km/h | PID 갱신 직후의 `u` |
| 데드밴드 | 0.5km/h | 절댓값이 0.5 이하면 `u`를 0으로 되돌림 |
| 적분 제한 | 없음 | 클램프는 `u`에만 걸림. 적분 누적값 `I`는 따로 제한하지 않음 |

### 기어

`u`가 음수면 R 기어, 0 이상이면 D 기어 코드를 속도 명령에 실음. 기어 코드는 `vehicle.mcu.gear.position.*` 파라미터에서 읽음. 속도 명령의 유효 플래그도 파라미터 값임.

| 파라미터 | 기본값 | 용도 |
| --- | --- | --- |
| `vehicle.control.twist.limit.linear` | 1.2 | `linear.x` 상한 (m/s) |
| `vehicle.control.twist.correction.linear` | 차량 설정 | `c_lin` |
| `vehicle.control.accelerate.pid.kp`·`ki`·`kd` | 0.5 · 0.1 · 0.01 | 이득 |
| `vehicle.control.accelerate.pid.dt` | 0.1 | 고정 `dt` (s) |
| `vehicle.control.accelerate.pid.integral`·`previous_error` | 0.0 · 0.0 | `I`, `e_prev` 초기값 |
| `vehicle.control.accelerate.limit.max` | 6.0 | `u` 클램프 (km/h) |
| `vehicle.control.accelerate.limit.min` | 0.5 | 데드밴드 (km/h) |

```mermaid
flowchart LR
    lin["linear.x<br/>m/s"] --> cap["상한<br/>min · 1.2"]
    cap --> kmh["km/h로<br/>× 3.6 × c_lin"]
    kmh --> err["오차<br/>e = 목표 − u"]
    err --> law["PID 출력<br/>Kp·e + Ki·I + Kd·D"]
    law --> acc["누적<br/>u = u + 출력"]
    acc --> clampU["클램프<br/>±6.0 km/h"]
    clampU --> dead["데드밴드<br/>0.5 이하면 0"]
    dead --> gearSel["기어<br/>음수면 R·그 외 D"]
    gearSel --> accOut["속도 명령<br/>/can/control/accelerate"]
    dead -.->|"다음 /cmd_vel의 u"| err
```

## cmd_vel에서 애커만 조향각으로

차량은 제자리에서 회전할 수 없음. 따라서 `/cmd_vel`의 각속도 ω를 앞바퀴 조향각 δ로 변환함. 사용하는 식은 자전거 모델의 정상 선회 관계임.

```text
R = v ÷ ω                  회전 반지름
δ = atan(L ÷ R)            = atan(L × ω ÷ v)
```

`L`은 축간거리 `vehicle.wheel.base`임. 계산은 `AckermannDriver::convert_trans_rot_vel_to_steering_angle`이 맡음. `v`나 `ω`가 0이면 δ = 0을 반환함.

### 코드의 계산 순서

```text
ω'    = clamp(angular.z × c_ang, −30.0, +30.0)
v     = u ÷ 3.6 ÷ c_lin                     m/s
δ     = 0                  (v = 0 또는 ω' = 0)
δ     = atan(L ÷ (v ÷ ω'))  (그 밖)            rad
angle = −(δ × 180 ÷ π) × c_ang               deg
```

`c_ang`은 `vehicle.control.twist.correction.angular` 보정 계수임. 클램프 값 30.0은 `vehicle.control.steering.limit`임.

`v`는 `/cmd_vel`의 `linear.x`가 아님. 같은 콜백에서 내보내는 속도 명령 `u`를 m/s로 되돌린 값임. 따라서 데드밴드로 `u`가 0이 되면 조향각도 0이 됨. 라디안을 도로 바꾼 뒤 부호를 반전하고 `c_ang`을 곱함. 도 단위 각도가 `/can/control/steering`으로 발행되며, `can_manager`가 프레임으로 인코딩할 때 ±30°로 한 번 더 제한함.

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

속도 명령과 조향 명령은 한 콜백 안에서 차례로 나감.

```mermaid
sequenceDiagram
    participant P as 플래너·원격 조종
    participant C as Control
    participant A as AckermannDriver
    participant M as can_manager
    P->>C: /cmd_vel Twist
    C->>C: linear.x 상한, km/h 변환
    C->>C: PID 갱신, 클램프, 데드밴드
    C->>C: u 부호로 D 또는 R 기어
    C->>C: angular.z 보정 후 클램프
    C->>A: u를 m/s로 바꾼 v, 보정한 ω
    A-->>C: 조향각 δ, 라디안
    C->>C: 도 단위로, 부호 반전, c_ang 곱
    C->>M: /can/control/accelerate 속도 명령
    C->>M: /can/control/steering 조향 명령
    Note over C,M: 두 명령은 같은 콜백에서 발행됨
```

## 지오펜스 자동 감속

`Motion`이 `/map/position`을 받을 때마다 판정함. 지도 모듈이 알려주는 영역 종류와 지오펜스까지의 거리를 보고, 수동으로 주행하던 차량이 지오펜스에 접근하면 속도 0 명령과 제동을 내림. 지오펜스 안에서는 운전자가 D 기어를 풀 때까지 제동을 유지함. 코드 주석은 이 과정을 다섯 단계로 나눔.

### 입력과 출력

| 방향 | 토픽 | 사용 값 |
| --- | --- | --- |
| 입력 | `/map/position` | 영역 종류, 지오펜스까지 거리. 거리 -1은 값 없음 |
| 입력 | `/can/status/vehicle` | 속도, rpm, 기어 |
| 입력 | `/devices/mission/type` (`std_msgs/Int8`) | 0이 아니면 미션 실행 중 |
| 입력 | `/motion/deceleration/activate` (`std_msgs/Bool`) | 기능 켜기·끄기. `vehicle.control.deceleration.trigger`(기본 `false`)를 덮어씀 |
| 출력 | `/motion/deceleration/status` (`std_msgs/Int8`) | 1 감속 시작, 2 감속 끝, -1 D 기어 제동 유지, 3 해제 |
| 출력 | `Control` 호출 | 아래 표 |

`Motion`은 명령을 직접 발행하지 않고 `Control`의 함수를 호출함.

| 호출 | 발행 명령 |
| --- | --- |
| `control_vehicle_reset` | 유효 플래그를 끈 속도 명령, 속도 0 |
| `control_vehicle_drive(0, 0)` | 목표 0으로 PID를 한 번 돌린 속도 명령과 조향각 0 |
| `control_vehicle_brake(100)`·`(0)` | 제동 명령 100·0. 비상 정지(`/can/control/emergency`)도 같은 함수를 사용함 |

`control_vehicle_drive(0, 0)`도 PID를 거침. 감속 중의 속도 명령은 0을 바로 쓰지 않고, 목표 0으로 위 갱신 식을 거친 `u`임.

### 먼저 거르는 조건

위에서부터 차례로 확인함.

1. 기능이 꺼져 있으면 무시함.
2. 영역이 도로(`map.area.road`)면 무시함.
3. 거리가 -1이면 오류 로그를 남기고 무시함.
4. 영역이 지오펜스(`map.area.geo_fence`)면 감속이 필요하다고 표시함(need). 이때 거리가 0이면 지오펜스 안에서 출발한 것으로도 표시함.
5. 지오펜스가 아닌 영역에서 거리가 0이면 need를 끔.
6. 지오펜스가 아닌 영역에서 거리가 0보다 크고 R 기어면 need를 끄고 종료함.
7. 미션이 실행 중이면 로그만 남기고 종료함.

```mermaid
flowchart TB
    msg["/map/position 수신"] --> g1{"감속 기능 켜짐"}
    g1 -->|"아니오"| skip1["무시"]
    g1 -->|"예"| g2{"영역이 도로"}
    g2 -->|"예"| skip2["무시"]
    g2 -->|"아니오"| g3{"거리 = -1"}
    g3 -->|"예"| skip3["오류 로그, 무시"]
    g3 -->|"아니오"| g4{"영역이 지오펜스"}
    g4 -->|"예"| mark["need 켬<br/>거리 0이면 지오펜스 안 출발 표시"]
    g4 -->|"아니오, 거리 0"| unmark["need 끔"]
    g4 -->|"아니오, 거리 0 초과, R 기어"| stopR["need 끄고 끝"]
    g4 -->|"아니오, 그 밖"| g5{"미션 실행 중"}
    mark --> g5
    unmark --> g5
    g5 -->|"예"| skip4["로그, 끝"]
    g5 -->|"아니오"| steps["다섯 단계 분기"]
```

### 다섯 단계

| 단계 (코드 주석) | 조건 | 동작 | 상태 코드 |
| --- | --- | --- | --- |
| 1. 지오펜스 근접 직후, CAN 제어권을 매뉴얼에서 자율로 | 지오펜스 밖, need 켜짐, 감속 시작 전, 속도 0 아님 | 메시지마다 리셋 명령 하나. `vehicle.mcu.heartbeat.retry`(10)번 보낸 뒤 감속 시작으로 표시 | – |
| 2. 감속 시작 (D 기어 한정) | 감속 중, D 기어, 속도 0 아님 | rpm이 200 이하가 될 때까지 속도 0 명령과 제동 100 | 1, 끝나면 2 |
| 3. 감속 완료, 주도권 자율에서 매뉴얼로 | 지오펜스 안, need 켜짐, 감속이 끝났거나 지오펜스 안에서 출발 | 4단계로 이어짐 | – |
| 4. D 기어를 풀 때까지 제어권을 잡고 제동 | D 기어, rpm 0 초과 | 재시도가 남았으면 리셋, 다 썼으면 속도 0 명령·제동 100 | -1 |
| | D 기어, rpm 0 | 제동 0, 리셋 | – |
| | D 기어가 아님 | 재시도가 남은 동안 제동 0, 리셋 | – |
| 5. 지오펜스 해제 | need 꺼짐 | 감속 플래그와 재시도 횟수를 0으로 초기화함 | 3 |

5단계는 need가 꺼져 있는 동안 `/map/position`마다 실행됨. 그래서 상태 3은 메시지마다 다시 발행됨.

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

단계를 상태로 묶어 보면 다음과 같음. 어느 단계에 있든 need가 꺼지면 다음 메시지에서 해제로 돌아감.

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


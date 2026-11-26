---
title: "ros-mqtt-bridge · 설계 · 통신 규약"
summary: 브리지가 ROS 그래프에서 무엇을 찾아 어떤 규칙으로 MQTT 와 잇는지, MQTT 위로는 무엇이 어떤 모양으로 오가는지 정리한 페이지. 탐색 루프, 방향별 바인딩 규칙, 토픽 템플릿, 직렬화, 서비스 봉투, 바인딩 수명, 파라미터, 클래스 구조, DFD, 오류 처리를 다룬다.
period: 2026-04
role: 혼자 설계 · 구현 (탐색 · 바인딩 규칙 · MQTT 통신 규약)
kind: personal
stack: [ROS 2 Humble, Python, rclpy, rclpy.serialization, rosidl_runtime_py, paho-mqtt, MQTT 3.1.1, JSON, base64, ament_python]
order: 901
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-mqtt-bridge
parent: ros-mqtt-bridge
tab: 설계 · 통신 규약
---

`dynamic_bridge` 노드는 고정된 publisher 나 subscriber 를 하나도 갖지 않는다. 주기마다 ROS 그래프를 읽고, 그때 보이는 토픽과 서비스에 맞춰 ROS 엔티티와 MQTT 구독을 만들고 지운다. 이 페이지는 그 판단 규칙과, MQTT 위로 오가는 바이트의 모양을 정리한다. 무엇을 하는 패키지인지는 [개요](/projects/ros-mqtt-bridge/)에 있다.

기준은 `ros_mqtt_bridge` 0.1.0 의 코드(커밋 하나, `bb27d90`)다. README 와 코드가 다른 곳은 코드를 따랐다.

## 한눈에

| 항목 | 값 |
| --- | --- |
| 노드 | `dynamic_bridge` 하나. 실행 파일도 같은 이름 하나 |
| 브리지 방향 | 4개. ROS 토픽 → MQTT, MQTT → ROS 토픽, MQTT → ROS 서비스 요청, ROS 서비스 응답 → MQTT |
| 탐색 | ROS 그래프 폴링. 기본 2.0초마다, 노드가 뜰 때 한 번 더 |
| 토픽 페이로드 | ROS 직렬화 바이트(CDR) 그대로. JSON 이 아니다 |
| 서비스 페이로드 | UTF-8 JSON 봉투 안에 base64 로 감싼 직렬화 바이트. `request_id` 로 요청과 응답을 짝짓는다 |
| MQTT | paho-mqtt, MQTT 3.1.1, TCP. 기본 QoS 1, retain 끔 |
| 파라미터 | 19개 (토픽 쪽 15, 서비스 쪽 4) |
| 클래스 | 5개. 바인딩 데이터클래스 3개, 브리지 2개 |
| 사용자 정의 메시지 | 0개. 타입은 런타임에 이름으로 불러온다 |
| 코드 | `bridge/topic.py` 565줄, `bridge/service.py` 382줄, `main.py` 34줄 |

## 탐색 루프

### 한 번의 스캔

타이머가 `_refresh_bindings` 를 부른다. 주기는 `scan_period_sec` 이고 기본은 2.0초다. 생성자 끝에서도 한 번 바로 부른다.

1. `get_topic_names_and_types()` 로 모든 토픽과 타입을 받는다.
2. 토픽마다 거르기 규칙을 적용하고, 타입이 정확히 하나인지 본다.
3. 그 토픽의 publisher 정보와 subscriber 정보를 읽고, 브리지 자신의 엔드포인트를 뺀다.
4. 외부 publisher 가 있으면 ROS → MQTT 목록에, 외부 subscriber 가 있으면 MQTT → ROS 목록에 넣는다. ROS 쪽 QoS 도 이때 정한다.
5. 두 목록을 지금 있는 바인딩과 맞춘다.
6. 서비스 쪽이 같은 일을 `get_service_names_and_types()` 로 한다.

```mermaid
flowchart TB
    T0(["스캔 타이머<br/>scan_period_sec 2.0초 · 시작할 때 한 번"])
    L0["get_topic_names_and_types"]
    subgraph PER["토픽마다"]
        F1{"거르기 규칙 통과?"}
        F2{"타입이 정확히 하나?"}
        SK["건너뜀"]
        P1["get_publishers_info_by_topic<br/>브리지 자신 빼기"]
        S1["get_subscriptions_info_by_topic<br/>브리지 자신 빼기"]
        P2{"외부 publisher 있음?"}
        S2{"외부 subscriber 있음?"}
        D1["ROS→MQTT 목록<br/>타입 · subscription QoS"]
        D2["MQTT→ROS 목록<br/>타입 · publisher QoS"]
    end
    R1["_sync_ros_to_mqtt_bindings"]
    R2["_sync_mqtt_to_ros_bindings"]
    SV["서비스 쪽 refresh_bindings<br/>get_service_names_and_types"]

    T0 --> L0 --> F1
    F1 -->|"아니오"| SK
    F1 -->|"예"| F2
    F2 -->|"0개 · 2개 이상"| SK
    F2 -->|"하나"| P1
    F2 -->|"하나"| S1
    P1 --> P2
    S1 --> S2
    P2 -->|"예"| D1
    S2 -->|"예"| D2
    PER --> R1 --> R2 --> SV
```

[//]: # "채울 것: ROS 그래프 이벤트를 기다리는 대신 주기 폴링(기본 2초)을 고른 이유"

### 외부 엔드포인트만 센다

"외부"는 노드 이름과 네임스페이스가 브리지 자신과 다른 엔드포인트다. 브리지가 만든 subscription 과 publisher 도 그래프에 그대로 보인다. 이것까지 세면 바인딩이 자기 자신 때문에 살아남는다. 브리지의 subscription 을 subscriber 로 치면 반대 방향 바인딩이 생기고, 그 바인딩의 publisher 가 다시 첫 바인딩을 붙잡는다. 외부 노드가 모두 떠나도 둘 다 사라지지 않는다. 그래서 스캔은 엔드포인트 목록에서 브리지 자신을 먼저 뺀다.

### 서비스는 이름으로만 고른다

서비스는 서버가 외부 노드인지 따로 보지 않는다. 그래프에 보이고, 이름 규칙을 지나고, 타입이 하나면 묶는다. 브리지 자신의 서비스는 이름 규칙에서 빠진다. 브리지 노드 이름(네임스페이스 포함)으로 시작하는 서비스는 모두 건너뛴다.

## 바인딩 규칙

### 방향별 규칙

| 방향 | 만드는 조건 | ROS 쪽 | MQTT 쪽 | 레지스트리 키 |
| --- | --- | --- | --- | --- |
| ROS 토픽 → MQTT | 외부 publisher 1개 이상 | `create_subscription` | 받은 메시지마다 `ros_to_mqtt_template` 토픽에 publish | ROS 토픽 이름 |
| MQTT → ROS 토픽 | 외부 subscriber 1개 이상 | `create_publisher` | `mqtt_to_ros_template` 토픽을 subscribe (연결돼 있을 때) | MQTT 토픽 |
| MQTT → ROS 서비스 요청 | 서비스가 그래프에 보임 | `create_client` (기본 QoS) | 요청 템플릿 토픽을 subscribe (연결돼 있을 때) | 서비스 이름, 요청 MQTT 토픽 두 곳 |
| ROS 서비스 응답 → MQTT | 위 요청의 호출이 끝남 | 같은 client 의 future | 응답 템플릿 토픽에 publish | 위 서비스 바인딩을 쓴다 |

네 방향 모두 앞에 공통 조건이 붙는다. 이름이 거르기 규칙을 지나야 하고, 그 이름에 타입이 정확히 하나여야 한다.

MQTT → ROS 바인딩은 MQTT 토픽을 키로 둔다. 메시지가 도착하면 그 MQTT 토픽 이름으로 바로 찾는다. 서비스 바인딩도 요청 토픽을 키로 한 번 더 등록해서 같은 방식으로 찾는다.

### 거르는 순서

| 대상 | 순서 | 건너뛰는 조건 | 기본값 |
| --- | --- | --- | --- |
| 토픽 | 1 | `excluded_topics` 와 이름이 정확히 같음 | `/parameter_events`, `/rosout` |
| 토픽 | 2 | `include_hidden_topics` 가 false 이고 `/_` 로 시작 | false |
| 토픽 | 3 | `excluded_prefixes` 의 접두로 시작 | `/_` |
| 서비스 | 1 | `excluded_services` 와 이름이 정확히 같음 | `/parameter_events`, 브리지 자신의 파라미터 서비스 6개 |
| 서비스 | 2 | 브리지 노드 이름으로 시작 | 기본 실행에서 `/dynamic_bridge` |
| 서비스 | 3 | 이름에 `/_action/` 이 들어 있음 | 코드에 고정 |
| 서비스 | 4 | `excluded_service_prefixes` 의 접두로 시작 | `/_` |

이름 규칙을 지나면 타입 수를 본다. 0개면 조용히 건너뛰고, 2개 이상이면 경고를 남기고 건너뛴다. 스캔마다 다시 판단한다.

```mermaid
flowchart TB
    subgraph TOPIC["토픽"]
        TA["토픽 이름 · 타입 목록"]
        TQ1{"excluded_topics 와 같음?"}
        TQ2{"include_hidden_topics false<br/>그리고 /_ 로 시작?"}
        TQ3{"excluded_prefixes 로 시작?"}
        TQ4{"타입 수"}
        TQ5{"외부 publisher?"}
        TQ6{"외부 subscriber?"}
        TSK["건너뜀"]
        TWN["경고 로그 후 건너뜀"]
        TRM["RosToMqttBinding<br/>ROS subscription → MQTT publish"]
        TMR["MqttToRosBinding<br/>MQTT subscribe → ROS publisher"]
    end
    subgraph SERV["서비스"]
        SA["서비스 이름 · 타입 목록"]
        SQ1{"excluded_services 와 같음?"}
        SQ2{"브리지 노드 이름으로 시작?"}
        SQ3{"/_action/ 포함?"}
        SQ4{"excluded_service_prefixes 로 시작?"}
        SQ5{"타입 수"}
        SSK["건너뜀"]
        SWN["경고 로그 후 건너뜀"]
        SBD["ServiceBinding<br/>ROS client · MQTT 요청 구독"]
    end

    TA --> TQ1
    TQ1 -->|"예"| TSK
    TQ1 -->|"아니오"| TQ2
    TQ2 -->|"예"| TSK
    TQ2 -->|"아니오"| TQ3
    TQ3 -->|"예"| TSK
    TQ3 -->|"아니오"| TQ4
    TQ4 -->|"0개"| TSK
    TQ4 -->|"2개 이상"| TWN
    TQ4 -->|"1개"| TQ5
    TQ4 -->|"1개"| TQ6
    TQ5 -->|"있음"| TRM
    TQ6 -->|"있음"| TMR

    SA --> SQ1
    SQ1 -->|"예"| SSK
    SQ1 -->|"아니오"| SQ2
    SQ2 -->|"예"| SSK
    SQ2 -->|"아니오"| SQ3
    SQ3 -->|"예"| SSK
    SQ3 -->|"아니오"| SQ4
    SQ4 -->|"예"| SSK
    SQ4 -->|"아니오"| SQ5
    SQ5 -->|"0개"| SSK
    SQ5 -->|"2개 이상"| SWN
    SQ5 -->|"1개"| SBD
```

### 한 토픽에 두 방향 — echo 막기

`/cmd_vel` 처럼 외부 publisher 와 외부 subscriber 가 둘 다 있는 토픽은 바인딩 두 개를 받는다. 두 바인딩은 MQTT 주소가 다르다. 나가는 쪽은 `bridge/ros/cmd_vel`, 들어오는 쪽은 `bridge/mqtt/cmd_vel` 이다.

주소가 같다면 브리지가 MQTT 로 낸 메시지를 브리지 자신의 MQTT 구독이 다시 받아 ROS 로 되돌린다. 방향마다 접두를 나눠서, 나가는 메시지가 들어오는 구독에 닿지 않게 했다. README 와 CHANGELOG 는 ROS 토픽 이름을 MQTT 에 1:1 로 쓰지 않고 템플릿으로 바꾸는 이유로 이 echo 루프를 든다.

### QoS 맞추기

ROS 쪽 QoS 는 파라미터가 아니라 그래프에서 정한다. 스캔이 읽은 외부 엔드포인트의 QoS 를 모아 바인딩마다 프로필 하나를 만든다. history 는 언제나 KEEP_LAST 다. depth 는 10 과, KEEP_LAST 인 엔드포인트들의 depth 가운데 큰 값이다.

| 정책 | ROS → MQTT (브리지의 subscription) | MQTT → ROS (브리지의 publisher) |
| --- | --- | --- |
| 기준 | 외부 publisher 전부 | 외부 subscriber 전부 |
| reliability | 하나라도 BEST_EFFORT 면 BEST_EFFORT, 아니면 RELIABLE | 하나라도 RELIABLE 이면 RELIABLE, 아니면 BEST_EFFORT |
| durability | 하나라도 VOLATILE 이면 VOLATILE, 아니면 TRANSIENT_LOCAL | 하나라도 TRANSIENT_LOCAL 이면 TRANSIENT_LOCAL, 아니면 VOLATILE |

subscription 은 모든 publisher 와 맞는 가장 느슨한 쪽을 고른다. publisher 는 모든 subscriber 를 만족하는 가장 엄격한 쪽을 고른다. publisher 가 모두 TRANSIENT_LOCAL 이면 subscription 도 TRANSIENT_LOCAL 이 되어, latched 토픽의 마지막 메시지를 받는다.

바인딩은 만들 때의 프로필을 들고 있다. 스캔마다 새로 계산한 프로필과 `(history, depth, reliability, durability)` 네 값을 비교하고, 다르면 바인딩을 다시 만든다. MQTT 쪽 QoS 는 이것과 별개로 `mqtt_qos` 하나다.

## MQTT 토픽 템플릿

MQTT 토픽 이름은 파라미터로 받은 템플릿 문자열에서 나온다.

| 파라미터 | 기본값 | 예 |
| --- | --- | --- |
| `ros_to_mqtt_template` | `bridge/ros/{topic_trimmed}` | `/cmd_vel` → `bridge/ros/cmd_vel` |
| `mqtt_to_ros_template` | `bridge/mqtt/{topic_trimmed}` | `bridge/mqtt/cmd_vel` → `/cmd_vel` |
| `mqtt_to_ros_service_request_template` | `bridge/service/request/{service_trimmed}` | `bridge/service/request/example_service` → `/example_service` 호출 |
| `ros_to_mqtt_service_response_template` | `bridge/service/response/{service_trimmed}` | `/example_service` 응답 → `bridge/service/response/example_service` |

| 자리표시 | 값 | 쓸 수 있는 템플릿 |
| --- | --- | --- |
| `{topic}` | ROS 이름 전체. 예 `/cmd_vel` | 토픽 · 서비스 |
| `{topic_trimmed}` | 맨 앞 `/` 를 뗀 이름. 예 `cmd_vel` | 토픽 · 서비스 |
| `{service}` | 서비스 이름 전체 | 서비스 |
| `{service_trimmed}` | 맨 앞 `/` 를 뗀 서비스 이름 | 서비스 |

- 채우기는 Python `str.format` 이다. 채운 뒤 `//` 가 남지 않을 때까지 `/` 하나로 줄인다. 그래서 `bridge/ros/{topic}` 으로 써도 `bridge/ros//cmd_vel` 이 아니라 `bridge/ros/cmd_vel` 이 된다.
- 맨 앞 `/` 만 떼므로 네임스페이스의 슬래시는 그대로 남아 MQTT 토픽의 단계가 된다.
- 서비스 템플릿에서는 `{topic}` · `{topic_trimmed}` 도 서비스 이름으로 채워진다.

```mermaid
flowchart LR
    subgraph RG["ROS 2 그래프"]
        EP["외부 publisher<br/>/cmd_vel"]
        ES["외부 subscriber<br/>/cmd_vel"]
        SS["서비스 서버<br/>/example_service"]
    end
    subgraph BR["dynamic_bridge"]
        B1["RosToMqttBinding<br/>키 /cmd_vel"]
        B2["MqttToRosBinding<br/>키 bridge/mqtt/cmd_vel"]
        B3["ServiceBinding<br/>키 /example_service"]
    end
    subgraph MB["MQTT 브로커"]
        T1["bridge/ros/cmd_vel"]
        T2["bridge/mqtt/cmd_vel"]
        T3["bridge/service/request/example_service"]
        T4["bridge/service/response/example_service"]
    end

    EP -->|"ROS 메시지"| B1
    B1 -->|"CDR 바이트"| T1
    T2 -->|"CDR 바이트"| B2
    B2 -->|"ROS 메시지"| ES
    T3 -->|"JSON 요청 봉투"| B3
    B3 <-->|"Request · Response"| SS
    B3 -->|"JSON 응답 봉투"| T4
```

## 직렬화

### 토픽 — 바이트 그대로

ROS → MQTT 쪽은 subscription 콜백이 받은 메시지 객체를 `rclpy.serialization.serialize_message` 로 바이트로 만든다. 그 바이트가 그대로 MQTT 페이로드다. 앞에 타입이나 헤더를 붙이지 않는다.

MQTT → ROS 쪽은 페이로드를 `deserialize_message(bytes, 메시지 타입)` 으로 메시지 객체로 되돌리고 바인딩의 publisher 로 낸다.

메시지 타입 클래스는 `rosidl_runtime_py.utilities` 의 `get_message` 가 `geometry_msgs/msg/Twist` 같은 타입 문자열에서 불러온다. 서비스는 `get_service` 로 같은 일을 한다. `rosidl_runtime_py` 는 이 타입 불러오기에만 쓴다. 메시지를 dict · JSON · YAML 로 바꾸는 변환은 쓰지 않는다.

- 브리지는 메시지 필드를 들여다보지 않는다. 그래서 어떤 타입이든 같은 코드로 옮긴다. 사용자 정의 메시지도 그 패키지가 브리지가 도는 환경에 설치돼 있으면 된다.
- MQTT 쪽 소비자는 같은 직렬화 규약을 알아야 한다. README 는 같은 브리지나, 같은 직렬화 계약을 이해하는 소비자와 함께 쓰라고 적었다.

[//]: # "채울 것: 토픽은 CDR 바이트 그대로 두고 서비스만 JSON 봉투로 감싼 판단 배경 (README 에 적힌 짝짓기 말고 더 있다면)"

### 서비스 — JSON 봉투 안의 base64

서비스는 요청과 응답을 짝지어야 한다. 그래서 직렬화 바이트를 그대로 보내지 않고 UTF-8 JSON 봉투에 넣는다. 바이트는 JSON 문자열에 들어가도록 base64 로 감싼다. 봉투에는 `request_id` 가 함께 실린다.

```mermaid
flowchart LR
    subgraph TYP["타입 불러오기"]
        TS["타입 문자열<br/>pkg/msg/Name · pkg/srv/Name"]
        TC["메시지 · 서비스 클래스"]
    end
    subgraph TOUT["토픽 ROS → MQTT"]
        A1["ROS 메시지 객체<br/>subscription 콜백"]
        A2["bytes CDR"]
        A3["MQTT publish<br/>bridge/ros/..."]
    end
    subgraph TIN["토픽 MQTT → ROS"]
        B1["MQTT 페이로드<br/>bridge/mqtt/..."]
        B2["ROS 메시지 객체"]
        B3["publisher.publish"]
    end
    subgraph SVC["서비스"]
        C1["JSON 요청 봉투"]
        C2["Request 객체"]
        C3["Response 객체"]
        C4["JSON 응답 봉투"]
    end

    TS -->|"get_message · get_service"| TC
    A1 -->|"serialize_message"| A2
    A2 -->|"그대로 페이로드"| A3
    B1 -->|"deserialize_message"| B2
    B2 --> B3
    C1 -->|"json.loads, b64decode,<br/>deserialize_message"| C2
    C2 -->|"call_async → 서버 → future"| C3
    C3 -->|"serialize_message, b64encode,<br/>json.dumps"| C4
    TC -.->|"대상 타입"| B2
    TC -.->|"Request · Response 타입"| C2
```

## 서비스 봉투

### 요청 봉투 (MQTT → 브리지)

요청 토픽 `bridge/service/request/<서비스 이름>` 에 이런 JSON 을 보낸다. 예는 README 의 것이다.

```json
{
  "request_id": "req-001",
  "service_type": "std_srvs/srv/SetBool",
  "payload_base64": "..."
}
```

| 필드 | 타입 | 필수 | 규칙 |
| --- | --- | --- | --- |
| `request_id` | string | 예 | 앞뒤 공백을 자른 뒤 비어 있으면 `request_id is required` 오류 |
| `service_type` | string | 아니오 | 없으면 바인딩의 타입으로 본다. 있으면 바인딩의 타입과 같아야 하고, 다르면 `service_type mismatch` 오류 |
| `payload_base64` | string | 예 | 서비스 `Request` 를 직렬화한 바이트의 base64. 비어 있으면 `payload_base64 is required` 오류 |

필드를 확인한 뒤 `client.service_is_ready()` 를 본다. 서버가 아직 없으면 `service is not ready` 오류다.

### 응답 봉투 (브리지 → MQTT)

응답 토픽 `bridge/service/response/<서비스 이름>` 에 나간다.

```json
{
  "request_id": "req-001",
  "service_name": "/example_service",
  "service_type": "std_srvs/srv/SetBool",
  "success": true,
  "payload_base64": "...",
  "error": ""
}
```

| 필드 | 타입 | 값 |
| --- | --- | --- |
| `request_id` | string | 요청의 값을 그대로. 요청에서 읽기 전에 실패했으면 빈 문자열 |
| `service_name` | string | 바인딩의 ROS 서비스 이름 |
| `service_type` | string | 바인딩의 ROS 서비스 타입 |
| `success` | bool | ROS 호출이 끝나고 응답 직렬화까지 되면 true |
| `payload_base64` | string | 서비스 `Response` 직렬화 바이트의 base64. 실패면 빈 문자열 |
| `error` | string | 실패면 예외 메시지, 성공이면 빈 문자열 |

봉투는 `json.dumps` 후 UTF-8 로 인코딩한다. publish 의 QoS 와 retain 은 토픽과 같은 `mqtt_qos`, `mqtt_retain` 이다.

### `request_id` 로 짝짓기

- 브리지는 기다리는 요청을 담는 표를 따로 두지 않는다. `call_async` 가 돌려준 future 에 완료 콜백을 걸 때, `request_id` 와 바인딩을 람다의 기본 인자로 묶는다. 응답이 오면 그 값을 응답 봉투에 다시 넣는다.
- `call_async` 는 기다리지 않으므로 같은 서비스에 여러 요청이 동시에 걸려 있을 수 있다. 요청마다 자기 `request_id` 를 들고 간다.
- 응답 토픽은 서비스마다 하나다. 같은 서비스를 부르는 요청자는 같은 응답 토픽을 구독하고, 자기 `request_id` 인 응답만 고른다. `request_id` 를 겹치지 않게 만드는 일은 요청자가 한다.

```mermaid
sequenceDiagram
    autonumber
    participant C as MQTT 요청자
    participant B as MQTT 브로커
    participant P as DynamicBridge (paho 스레드)
    participant S as DynamicServiceBridge
    participant K as rclpy Client
    participant V as ROS 서비스 서버

    C->>B: publish bridge/service/request/example_service, 요청 봉투
    B->>P: on_message
    P->>S: handle_mqtt_message
    Note over S: 요청 토픽 레지스트리에서 바인딩을 찾는다
    S->>S: json.loads, 필드 확인, service_is_ready
    alt 검증 통과
        S->>S: b64decode, deserialize_message
        S->>K: call_async(Request)
        S->>K: add_done_callback, request_id 를 람다 기본 인자로 묶음
        S-->>P: True, 토픽 바인딩 쪽으로 넘기지 않음
        K->>V: Request
        V-->>K: Response
        K->>S: 완료 콜백 (executor 스레드)
        S->>S: serialize_message, b64encode
        S->>B: publish bridge/service/response/example_service, success true
    else JSON 아님, 필드 없음, 타입 다름, 서비스 준비 안 됨
        S->>B: publish 응답 토픽, success false, error 문자열
        S-->>P: True
    end
    B->>C: 응답 봉투
    Note over C: 자기 request_id 인 응답만 고른다
```

## 바인딩 수명

### 두 단계 맞추기

스캔이 만든 목록과 지금 있는 바인딩을 두 단계로 맞춘다. 토픽 두 방향과 서비스가 같은 방식이다.

1. 지금 있는 바인딩을 돌며, 이번 목록에 없거나 타입이 달라진 것을 지운다. 토픽은 QoS 가 달라져도 지운다.
2. 목록에 있는데 레지스트리에 없는 것을 만든다.

그래서 타입이나 QoS 가 바뀐 바인딩은 한 스캔 안에서 지워졌다가 새 값으로 다시 생긴다. 외부 노드가 떠난 토픽의 바인딩은 다음 스캔에서 정리된다.

| 바인딩 | 만들 때 | 지울 때 |
| --- | --- | --- |
| ROS → MQTT | `get_message` → `create_subscription` → 레지스트리에 등록 | 레지스트리에서 빼기 → `destroy_subscription` |
| MQTT → ROS | `get_message` → `create_publisher` → 등록 → 연결돼 있으면 MQTT subscribe | 빼기 → 연결돼 있으면 MQTT unsubscribe → `destroy_publisher` |
| 서비스 | `get_service` → `create_client` → 서비스 이름 · 요청 토픽 두 곳에 등록 → 연결돼 있으면 subscribe | 두 곳에서 빼기 → 연결돼 있으면 unsubscribe → `destroy_client` |

만들고 지울 때마다 info 로그를 한 줄씩 남긴다. 예를 들면 `Bound ROS->MQTT ...`, `Removed MQTT->ROS binding ...` 이다.

```mermaid
stateDiagram-v2
    state "없음" as Absent
    [*] --> Absent
    Absent --> Bound : 조건 충족, 타입 불러오기 성공
    Absent --> Absent : 타입 불러오기 실패, 경고 후 다음 스캔에 다시
    Bound --> Absent : 외부 엔드포인트 없음, 이름 사라짐, 타입 둘 이상
    Bound --> Absent : 타입 또는 QoS 바뀜, 같은 스캔 2단계에서 다시 만듦
    Bound --> [*] : 노드 종료
    state Bound {
        state "MQTT 구독 없음" as Unsub
        state "MQTT 구독 중" as Sub
        [*] --> Unsub
        Unsub --> Sub : 연결돼 있으면 바로, 아니면 on_connect 에서
        Sub --> Unsub : 브로커 연결 끊김
    }
```

안쪽의 구독 상태는 MQTT 를 구독하는 바인딩(MQTT → ROS, 서비스)에만 있다. ROS → MQTT 바인딩은 MQTT 에 publish 만 한다.

노드를 끝낼 때 `destroy_node` 는 서비스 바인딩을 하나씩 지운다. 그다음 MQTT 루프를 멈추고 연결을 끊는다. 남은 토픽 바인딩의 rclpy 엔티티는 `Node.destroy_node` 가 정리한다.

### MQTT 연결과 다시 구독

| 설정 | 값 |
| --- | --- |
| 프로토콜 | MQTT 3.1.1, TCP |
| client id | `mqtt_client_id`, 기본 `ros_mqtt_dynamic_bridge` |
| clean session | `mqtt_clean_session`, 기본 true |
| 인증 | `mqtt_username` 이 비어 있지 않을 때만 사용자 이름 · 비밀번호를 건다 |
| 연결 | `connect_async` 후 `loop_start`. 생성자는 연결을 기다리지 않는다 |
| 재연결 간격 | 1–10초 (`reconnect_delay_set`) |
| paho 버전 | `CallbackAPIVersion` 이 있으면 VERSION1 콜백을 고른다. paho 1.x 와 2.x 에서 같은 콜백 시그니처를 쓴다 |
| QoS · retain | 모든 subscribe · publish 에 `mqtt_qos`(1) · `mqtt_retain`(false) |

생성자는 연결을 기다리지 않고 첫 스캔을 돈다. 이때 아직 연결 전이면 바인딩은 MQTT 구독을 건너뛴다. 연결이 되면 `on_connect` 가 지금 있는 MQTT → ROS 토픽과 서비스 요청 토픽을 전부 다시 구독한다. 재연결 때도 같다.

```mermaid
stateDiagram-v2
    state "연결 중" as Connecting
    state "연결됨" as Connected
    state "끊김" as Disconnected
    state "멈춤" as Stopped
    [*] --> Connecting : connect_async, loop_start
    Connecting --> Connected : on_connect rc 0, 바인딩 토픽 전부 다시 구독
    Connecting --> Disconnected : on_connect rc 0 아님, 오류 로그
    Connected --> Disconnected : on_disconnect, 예상 밖이면 경고 로그
    Disconnected --> Connecting : 예상 밖 끊김 뒤 paho 재연결, 1–10초 간격
    Connected --> Stopped : destroy_node
    Disconnected --> Stopped : destroy_node
    Stopped --> [*]
```

## 파라미터

19개 모두 생성자에서 한 번 읽는다. 토픽 쪽 15개는 `DynamicBridge` 가, 서비스 쪽 4개는 `DynamicServiceBridge` 가 같은 노드에 선언한다. `params/bridge.yaml` 의 값은 코드 기본값과 같고, 최상위 키는 노드 이름 `dynamic_bridge` 다.

| 파라미터 | 타입 | 기본값 | 뜻 |
| --- | --- | --- | --- |
| `scan_period_sec` | double | `2.0` | ROS 그래프를 다시 읽는 주기(초) |
| `mqtt_host` | string | 루프백 주소 | 브로커 호스트 |
| `mqtt_port` | int | `1883` | 브로커 포트 |
| `mqtt_keepalive_sec` | int | `30` | MQTT keepalive(초) |
| `mqtt_client_id` | string | `ros_mqtt_dynamic_bridge` | MQTT client id |
| `mqtt_clean_session` | bool | `true` | clean session 플래그 |
| `mqtt_username` | string | 빈 문자열 | 비어 있지 않으면 사용자 이름 · 비밀번호로 접속 |
| `mqtt_password` | string | 빈 문자열 | 위의 비밀번호 |
| `mqtt_qos` | int | `1` | 모든 MQTT subscribe · publish 의 QoS |
| `mqtt_retain` | bool | `false` | 모든 publish 의 retain. 토픽과 서비스 응답 모두 |
| `ros_to_mqtt_template` | string | `bridge/ros/{topic_trimmed}` | ROS 토픽 → MQTT 토픽 이름 |
| `mqtt_to_ros_template` | string | `bridge/mqtt/{topic_trimmed}` | MQTT 토픽 → ROS 토픽 이름 |
| `mqtt_to_ros_service_request_template` | string | `bridge/service/request/{service_trimmed}` | 서비스 요청 MQTT 토픽 |
| `ros_to_mqtt_service_response_template` | string | `bridge/service/response/{service_trimmed}` | 서비스 응답 MQTT 토픽 |
| `include_hidden_topics` | bool | `false` | false 면 `/_` 로 시작하는 토픽을 건너뛴다 |
| `excluded_topics` | string[] | `/parameter_events`, `/rosout` | 이름이 정확히 같은 토픽을 건너뛴다 |
| `excluded_prefixes` | string[] | `/_` | 이 접두로 시작하는 토픽을 건너뛴다 |
| `excluded_services` | string[] | `/parameter_events`, `/dynamic_bridge/` 아래 파라미터 서비스 6개 | 이름이 정확히 같은 서비스를 건너뛴다 |
| `excluded_service_prefixes` | string[] | `/_` | 이 접두로 시작하는 서비스를 건너뛴다 |

## 클래스 구조

```mermaid
classDiagram
    class Node {
        <<rclpy>>
    }
    class DynamicBridge {
        -RLock _lock
        -dict _ros_to_mqtt_bindings
        -dict _mqtt_to_ros_bindings
        -bool _mqtt_connected
        -_refresh_bindings()
        -_sync_ros_to_mqtt_bindings(desired)
        -_sync_mqtt_to_ros_bindings(desired)
        -_handle_mqtt_connect(client, rc)
        -_handle_mqtt_message(message)
        -_select_subscription_qos(infos) QoSProfile
        -_select_publisher_qos(infos) QoSProfile
        +destroy_node() bool
    }
    class DynamicServiceBridge {
        -dict _service_bindings
        -dict _service_request_bindings
        +refresh_bindings()
        +handle_mqtt_connect(client)
        +handle_mqtt_message(message) bool
        +destroy()
        -_handle_service_request(binding, payload)
        -_handle_service_response(binding, request_id, future)
    }
    class RosToMqttBinding {
        <<dataclass>>
        +str ros_topic
        +str ros_type
        +str mqtt_topic
        +type message_type
        +QoSProfile qos_profile
        +Subscription subscription
    }
    class MqttToRosBinding {
        <<dataclass>>
        +str ros_topic
        +str ros_type
        +str mqtt_topic
        +type message_type
        +QoSProfile qos_profile
        +Publisher publisher
    }
    class ServiceBinding {
        <<dataclass>>
        +str service_name
        +str service_type
        +str mqtt_request_topic
        +str mqtt_response_topic
        +type service_class
        +type request_type
        +type response_type
        +Client client
    }
    class PahoClient {
        <<paho-mqtt>>
    }
    Node <|-- DynamicBridge
    DynamicBridge *-- "1" DynamicServiceBridge
    DynamicBridge *-- "0..*" RosToMqttBinding : 키 ROS 토픽
    DynamicBridge *-- "0..*" MqttToRosBinding : 키 MQTT 토픽
    DynamicServiceBridge *-- "0..*" ServiceBinding : 키 서비스 이름과 요청 토픽
    DynamicBridge *-- "1" PahoClient
    DynamicServiceBridge ..> PahoClient : 같은 클라이언트
    DynamicServiceBridge ..> DynamicBridge : node, lock, getter 3개
```

- `DynamicBridge` 는 rclpy `Node` 이고 MQTT 클라이언트를 하나 가진다. 토픽 두 방향을 직접 맡는다. 메서드 27개와 안쪽 콜백 함수 1개다.
- `DynamicServiceBridge` 는 Node 가 아닌 일반 클래스다. 같은 노드, 같은 MQTT 클라이언트, 같은 `RLock`, 그리고 MQTT QoS · retain · 연결 여부를 읽는 getter 세 개를 생성자로 받는다. 메서드는 15개다.
- 바인딩 세 종류는 `dataclass(slots=True)` 다. 각자 rclpy 핸들 하나(`Subscription`, `Publisher`, `Client`)와 직렬화에 쓸 타입 클래스를 들고 있다.
- MQTT 메시지는 `DynamicBridge` 가 먼저 받아 서비스 쪽에 넘긴다. 서비스 요청 토픽이면 서비스 쪽이 처리하고 `True` 를 돌려준다. 아니면 MQTT → ROS 바인딩에서 찾는다. 어느 쪽에도 없는 토픽은 무시한다.

### 스레드와 잠금

| 스레드 | 도는 것 |
| --- | --- |
| executor 스레드 (`MultiThreadedExecutor`, 기본 스레드 수) | 스캔 타이머, ROS subscription 콜백(→ MQTT publish), 서비스 응답 완료 콜백(→ MQTT publish) |
| paho 네트워크 스레드 (`loop_start`) | `on_connect`(다시 구독), `on_disconnect`, `on_message`(→ ROS publish, `call_async`) |

- 콜백 그룹은 따로 정하지 않았다. 타이머, subscription, client 가 모두 노드의 기본 그룹에 든다.
- 레지스트리 dict 네 개는 `RLock` 하나로 지킨다. 서비스 쪽도 같은 잠금을 받아 쓴다. 잠금은 dict 를 읽고 쓰는 동안만 잡는다. ROS 엔티티를 만들고 지우거나 MQTT 를 부르는 동안에는 잡지 않는다.

## DFD

### 레벨 0

시스템은 노드 하나다. 바깥에는 ROS 2 그래프, MQTT 브로커(와 그 너머의 MQTT 클라이언트), 파라미터 파일을 고르는 운영자가 있다.

```mermaid
flowchart LR
    OP["운영자<br/>launch · params/bridge.yaml"]
    RG["ROS 2 그래프 · 노드들"]
    MB["MQTT 브로커 · 원격 MQTT 클라이언트"]
    LOG["화면 로그"]
    P0(["0 · dynamic_bridge"])

    OP -->|"파라미터 19개"| P0
    RG -->|"토픽 · 서비스 이름과 타입, 엔드포인트 노드 · QoS"| P0
    RG -->|"ROS 메시지"| P0
    P0 -->|"CDR 바이트 bridge/ros/*"| MB
    MB -->|"CDR 바이트 bridge/mqtt/*"| P0
    P0 -->|"ROS 메시지"| RG
    MB -->|"JSON 요청 봉투 bridge/service/request/*"| P0
    P0 -->|"서비스 Request"| RG
    RG -->|"서비스 Response"| P0
    P0 -->|"JSON 응답 봉투 bridge/service/response/*"| MB
    P0 -->|"info · warning · error"| LOG
```

### 레벨 1

DB 나 파일에 쓰는 것은 없다. 저장소는 모두 프로세스 메모리의 dict 이고, 읽는 파일은 파라미터 YAML 하나다.

```mermaid
flowchart TB
    RG["ROS 2 그래프"]
    MB["MQTT 브로커"]
    D5[("D5 · 파라미터 bridge.yaml")]
    D1[("D1 · ROS→MQTT 바인딩<br/>키 ROS 토픽")]
    D2[("D2 · MQTT→ROS 바인딩<br/>키 MQTT 토픽")]
    D3[("D3 · 서비스 바인딩<br/>키 서비스 이름")]
    D4[("D4 · 서비스 바인딩<br/>키 요청 MQTT 토픽")]
    P1(["P1 그래프 스캔"])
    P2(["P2 토픽 바인딩 맞추기"])
    P3(["P3 ROS→MQTT 전달"])
    P4(["P4 MQTT 메시지 나누기"])
    P5(["P5 MQTT→ROS 전달"])
    P6(["P6 서비스 바인딩 맞추기"])
    P7(["P7 서비스 요청 처리"])
    P8(["P8 서비스 응답 발행"])
    P9(["P9 MQTT 연결 관리"])

    D5 -->|"주기 · 거르기 규칙 · 템플릿"| P1
    RG -->|"이름 · 타입 · 엔드포인트 QoS"| P1
    P1 -->|"원하는 토픽 · 타입 · QoS"| P2
    P1 -->|"스캔 차례"| P6
    RG -->|"서비스 이름 · 타입"| P6
    P2 <-->|"만들기 · 지우기"| D1
    P2 <-->|"만들기 · 지우기"| D2
    P6 <-->|"만들기 · 지우기"| D3
    P6 -->|"요청 토픽 등록"| D4
    RG -->|"ROS 메시지"| P3
    D1 -->|"MQTT 토픽"| P3
    P3 -->|"CDR 바이트"| MB
    MB -->|"on_message"| P4
    D4 -->|"요청 토픽인가"| P4
    P4 -->|"요청 봉투"| P7
    P4 -->|"CDR 바이트"| P5
    D2 -->|"publisher · 타입"| P5
    P5 -->|"ROS 메시지"| RG
    P7 -->|"서비스 Request"| RG
    RG -->|"서비스 Response"| P8
    P7 -->|"검증 실패"| P8
    P8 -->|"JSON 응답 봉투"| MB
    P9 <-->|"CONNECT · SUBSCRIBE"| MB
    D2 -->|"다시 구독할 토픽"| P9
    D3 -->|"다시 구독할 요청 토픽"| P9
```

## 오류 처리

| 상황 | 동작 | 로그 |
| --- | --- | --- |
| 타입을 불러올 수 없음 (그 메시지 패키지가 브리지 환경에 없음) | 그 바인딩만 만들지 않는다. 아무것도 남기지 않으므로 다음 스캔에 다시 시도한다 | warning |
| 한 이름에 타입이 둘 이상 | 그 이름을 건너뛴다. 이미 있던 바인딩은 다음 맞추기에서 지운다 | warning, 스캔마다 |
| MQTT → ROS 페이로드를 역직렬화하지 못함 | 그 메시지를 버린다 | error |
| ROS → MQTT 직렬화나 publish 에서 예외 | 그 메시지를 버린다 | error |
| MQTT publish · subscribe 결과 코드가 성공이 아님 | 기록하고 넘어간다 | warning |
| 등록되지 않은 MQTT 토픽에서 메시지가 옴 | 무시한다 | 없음 |
| 서비스 요청 봉투가 틀림, 서비스가 준비 안 됨 | `success: false` 와 `error` 를 담은 응답 봉투를 보낸다 | 없음. 봉투로 알린다 |
| 서비스 호출 결과에서 예외, 응답 직렬화 실패 | 같은 실패 응답 봉투를 보낸다 | 없음. 봉투로 알린다 |
| 브로커 접속 거절 (`on_connect` rc 0 아님) | 연결 플래그를 내린다 | error |
| 브로커 연결이 끊김 | ROS → MQTT 메시지는 버리고 쌓아 두지 않는다. 서비스 응답은 보내지 않는다. 스캔은 계속 돌며 바인딩을 만들고 지우되 MQTT 구독과 해지는 건너뛴다. 다시 연결되면 전부 다시 구독한다 | 예상 밖 끊김 warning, 응답을 못 보낼 때 warning |

- 예외 처리 블록은 8곳이다. 서비스 요청 처리에서 일부러 던지는 오류는 4가지(`request_id` 없음, `payload_base64` 없음, 타입 다름, 서비스 준비 안 됨)다.
- 로그 호출은 26곳이다. info 9, warning 13, error 3, warn 1 이다. 런치 파일이 `output="screen"` 으로 띄우므로 모두 화면에 나온다.

## 규약에서 아직 열린 것

`TODO.md` 의 다음 할 일 가운데 통신 규약에 걸린 것들이다.

| 할 일 | 지금 |
| --- | --- |
| 페이로드 metadata header 가 필요한 운영 환경 검토 | 토픽 페이로드에는 직렬화 바이트만 간다. 받는 쪽이 토픽마다 타입을 알아야 한다 |
| action goal · feedback · status · result 브리지 설계와 구현 | 이름에 `/_action/` 이 든 서비스는 건너뛴다 |
| MQTT TLS · 인증서 · last will 파라미터 | TCP 와 선택적인 사용자 이름 · 비밀번호만 있다 |
| 포함 목록(allowlist)과 정규식 selector | 제외 목록과 제외 접두만 있다 |

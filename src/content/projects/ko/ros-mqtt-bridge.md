---
title: ros-mqtt-bridge
summary: ROS 2 Humble에서 ROS 그래프를 주기적으로 탐색하고, 찾은 토픽과 서비스를 타입에 맞춰 MQTT와 이어주는 rclpy 노드. 토픽은 ROS 직렬화 바이트 그대로, 서비스는 request_id를 붙인 JSON 봉투로 주고받는다.
period: 2026-04
role: 혼자 설계·구현
kind: personal
stack: [Python, rclpy, ROS 2 Humble, rosidl_runtime_py, paho-mqtt, MQTT 3.1.1, launch_ros, ament_python, colcon]
order: 9
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-mqtt-bridge
tab: 개요
tagline: ROS 그래프를 탐색해 찾은 토픽과 서비스를 MQTT와 이어주는 ROS 2 Humble rclpy 노드
contribution: 단독 프로젝트
kpis:
  - value: "1,000줄"
    label: 패키지 소스
    note: Python 5개 파일 · topic.py 565 · service.py 382
  - value: "19개"
    label: 파라미터
    note: topic.py 15 · service.py 4
  - value: "5개"
    label: 클래스
    note: dataclass 3개 · 클래스 2개
  - value: "17개"
    label: 추적 파일
    note: 첫 커밋에서 더한 줄 1,397줄
hero:
  kind: diagram
repo:
  href: https://github.com/reidlo5135/ros-mqtt-bridge
  label: GitHub
---

ROS 2 Humble의 ROS 그래프와 MQTT 브로커를 잇는 rclpy 노드다. 이어줄 토픽과 서비스를 미리 적어 두지 않는다. 노드가 2초마다 그래프를 탐색하고, 찾은 토픽과 서비스의 타입을 그 자리에서 불러와 연결을 만들고 지운다. 저장소 안의 ROS 패키지 이름은 `ros_mqtt_bridge`, 노드 이름은 `dynamic_bridge`다.

버전은 0.1.0이고 커밋은 하나다. `TODO.md`에 다음 할 일 다섯 가지가 남아 있다.

## 01 기획 의도

- **문제** ROS 그래프 밖에 있는 MQTT 클라이언트가 ROS 토픽을 구독·발행하고, ROS 서비스를 호출할 수 있어야 한다.
- **목표** 이을 대상을 설정 파일에 적지 않고 그래프가 정하게 한다. 2초마다 그래프를 탐색해 찾은 토픽·서비스를 잇고, 사라진 것은 지운다.
- **제약** MQTT TLS·last will, 포함 목록, 액션 브리지, 통합 테스트, 페이로드 메타데이터 헤더는 아직 없다(`TODO.md`의 Next).

### 무엇을 위한 패키지인가

ROS 그래프 밖에 있는 MQTT 클라이언트가 ROS 토픽을 구독하고, ROS 토픽에 발행하고, ROS 서비스를 호출하게 하는 다리다. 무엇을 이을지는 설정 파일이 아니라 그래프가 정한다. 어떤 토픽에 다른 노드가 퍼블리셔나 구독을 갖고 있으면 브리지가 그 토픽을 잇는다. 그 노드가 사라지면 연결도 사라진다.

코드가 실제로 하는 일은 다섯 가지다.

- **스캔.** 시작할 때 한 번, 그 뒤로 `scan_period_sec`(기본 2.0초)마다 토픽 이름과 타입을 모두 읽는다. 타입이 정확히 하나인 토픽만 다룬다.
- **토픽 연결.** 다른 노드가 퍼블리시하는 토픽이면 ROS 구독을 만들고, 받은 메시지를 MQTT로 보낸다. 다른 노드가 구독하는 토픽이면 ROS 퍼블리셔를 만들고, MQTT에서 받은 것을 ROS로 발행한다. 한 토픽에 둘 다 있으면 둘 다 만든다.
- **서비스 연결.** 그래프에 보이는 서비스마다 서비스 클라이언트를 만들고, 그 서비스의 MQTT 요청 토픽을 구독한다.
- **정리.** 대상이 사라졌거나 타입이 바뀐 연결은 다음 스캔에서 지운다. 토픽은 QoS가 바뀐 경우도 같다. 바뀐 것은 같은 스캔 안에서 다시 만든다.
- **직렬화.** 메시지를 JSON으로 바꾸지 않는다. 토픽은 ROS 직렬화(CDR) 바이트를 그대로 싣는다. 서비스는 그 바이트를 base64로 인코딩해 JSON 봉투에 넣는다. `rosidl_runtime_py`는 타입 이름으로 메시지·서비스 클래스를 불러오는 데만 쓴다.

그래서 MQTT 쪽 클라이언트도 같은 ROS 직렬화를 읽고 쓸 줄 알아야 한다. README의 운영 노트가 이 점을 적어 두었다.

### 범위와 제약 — 아직 없는 것

`TODO.md`의 Next에 적어 둔 다섯 가지다. 모두 열려 있다.

- **MQTT TLS, 인증서, last will 파라미터.** 지금은 TCP와 선택적인 사용자 이름·비밀번호뿐이다.
- **포함 목록과 정규식 선택자.** 지금은 제외 목록으로만 고른다.
- **액션 브리지.** goal·feedback·status·result를 잇는 설계와 구현. 지금은 액션 내부 서비스를 기본으로 뺀다.
- **launch 테스트나 통합 테스트.** `package.xml`에 테스트 의존성만 적혀 있고 테스트 디렉터리는 없다.
- **MQTT 페이로드 메타데이터 헤더.** 운영 환경에서 필요한지 검토하는 일. 지금 토픽 페이로드는 타입 정보 없이 직렬화 바이트만 싣는다.

## 02 설계 의도

### 한눈에 보는 구조

```mermaid
flowchart LR
    yaml["params/bridge.yaml<br/>파라미터 19개"]
    subgraph rosSide["ROS 2 그래프"]
        pubNode["외부 퍼블리셔<br/>예 /X"]
        subNode["외부 구독<br/>예 /cmd_vel"]
        srvNode["서비스 서버<br/>예 /example_service"]
        rosGraph["그래프 정보<br/>이름·타입·엔드포인트 QoS"]
    end
    subgraph proc["dynamic_bridge 프로세스 · Python"]
        bridgeNode["DynamicBridge<br/>rclpy Node"]
        svcBridge["DynamicServiceBridge"]
        reg["연결 사전 4개<br/>RLock 하나로 보호"]
        paho["paho-mqtt 클라이언트<br/>네트워크 스레드"]
    end
    broker["MQTT 브로커<br/>MQTT 3.1.1 · TCP"]
    remote["원격 MQTT 클라이언트"]

    yaml -->|"시작할 때 한 번"| bridgeNode
    rosGraph -->|"scan_period_sec마다"| bridgeNode
    bridgeNode -->|"스캔 위임"| svcBridge
    bridgeNode --> reg
    svcBridge --> reg
    pubNode -->|"ROS 메시지"| bridgeNode
    bridgeNode -->|"ROS 메시지"| subNode
    svcBridge <-->|"요청·응답"| srvNode
    bridgeNode <--> paho
    svcBridge <--> paho
    paho -->|"bridge/ros/... · CDR"| broker
    broker -->|"bridge/mqtt/... · CDR"| paho
    broker -->|"bridge/service/request/... · JSON"| paho
    paho -->|"bridge/service/response/... · JSON"| broker
    broker <--> remote
```

- **프로세스 하나, 노드 하나.** 실행 파일과 노드 이름이 모두 `dynamic_bridge`다. `main()`이 노드를 `MultiThreadedExecutor`에 올려 돌린다. launch 파일은 이 노드 하나를 패키지에 설치된 YAML과 함께 띄운다.
- **처음에는 연결이 없다.** 늘 있는 것은 스캔 타이머 하나다. ROS 구독·퍼블리셔·서비스 클라이언트와 MQTT 구독은 스캔이 그래프를 보고 만들고 지운다. 연결은 사전 네 개에 든다. ROS → MQTT는 ROS 토픽으로, MQTT → ROS는 MQTT 토픽으로, 서비스는 서비스 이름과 MQTT 요청 토픽 두 가지로 찾는다.
- **서비스는 따로 떼었다.** `DynamicServiceBridge`는 노드가 아닌 보통 클래스다. 노드, MQTT 클라이언트, 락을 `DynamicBridge`에게서 받아 함께 쓴다. 토픽은 `bridge/topic.py`, 서비스는 `bridge/service.py`에 있다.
- **스레드는 두 갈래다.** executor 스레드가 스캔 타이머, ROS 구독 콜백, 서비스 응답을 맡는다. paho 네트워크 스레드가 MQTT 수신을 맡고, ROS 퍼블리시와 서비스 호출은 거기서 나간다.
- **MQTT 수신은 서비스부터 본다.** 들어온 토픽이 서비스 요청 토픽이면 `DynamicServiceBridge`가 처리한다. 아니면 MQTT → ROS 토픽 연결에서 찾는다. 어느 쪽도 아니면 무시한다.
- **상태는 메모리에만 있다.** 읽는 파일은 파라미터 YAML 하나이고, 쓰는 파일과 DB는 없다. 직접 정의한 메시지·서비스·액션도 없다. 밖으로 보이는 출력은 화면 로그뿐이다.

[//]: # "그림: 브리지 로그(Bound ROS->MQTT 같은 줄)와 MQTT 구독 터미널을 나란히 놓은 실행 화면"

탐색 루프, 바인딩 규칙, MQTT 토픽 템플릿, 직렬화, 서비스 봉투, 바인딩 수명, 파라미터, 클래스 구조, DFD, 오류 처리는 [설계 · 통신 규약](/projects/ros-mqtt-bridge-design/) 탭에 정리했다.

### 결정 기록

#### ROS 토픽 이름 대신 방향별 템플릿
- **결정 질문** ROS 토픽을 MQTT의 어느 주소로 내보내고 어느 주소에서 받을 것인가?
- **검토 대안** ROS 토픽 이름을 MQTT 토픽에 1:1로 그대로 쓰는 방식.
- **선택 근거** `/cmd_vel`처럼 퍼블리셔와 구독이 모두 있는 토픽에서, 나가는 주소(`bridge/ros/...`)와 들어오는 주소(`bridge/mqtt/...`)를 나눠 에코 루프를 방지한다.

#### 토픽 페이로드는 JSON이 아닌 직렬화 바이트
- **결정 질문** 토픽 메시지를 MQTT에 어떤 형태로 실을 것인가?
- **검토 대안** 메시지를 JSON으로 바꿔 싣는 방식. README가 토픽 페이로드를 JSON이 아니라 ROS 직렬화 바이트로 정해 두었다.
- **선택 근거** 브리지가 메시지 필드를 들여다보지 않으므로 어떤 타입이든 같은 코드로 옮긴다.
- **감수한 트레이드오프** MQTT 쪽 클라이언트도 같은 ROS 직렬화를 알아야 하고, 타입 정보 없이 바이트만 가므로 받는 쪽이 토픽마다 타입을 알아야 한다.

#### 서비스만 `request_id`를 단 JSON 봉투
- **결정 질문** 서비스 요청과 응답을 MQTT에 어떤 형태로 실어야 서로 짝지을 수 있는가?
- **검토 대안** 토픽처럼 직렬화 바이트를 그대로 보내는 방식.
- **선택 근거** 요청과 응답을 짝지으려면 봉투에 `request_id`를 함께 실어야 한다. 직렬화 바이트는 JSON 문자열에 넣으려고 base64로 인코딩한다.
- **감수한 트레이드오프** 응답 토픽은 서비스마다 하나라서, 요청한 쪽이 자기 `request_id`로 응답을 골라내고 `request_id`가 겹치지 않게 관리해야 한다.

## 03 구현 과정

| 모듈 | 하는 일 |
| --- | --- |
| `main.py` | `dynamic_bridge` 노드를 `MultiThreadedExecutor`에 올려 돌린다 |
| `bridge/topic.py` · `DynamicBridge` | 스캔 타이머로 그래프를 탐색하고 토픽 두 방향 연결을 만들고 지운다. MQTT 수신을 서비스 쪽과 토픽 쪽으로 나눈다 |
| `bridge/service.py` · `DynamicServiceBridge` | 서비스마다 클라이언트와 요청 토픽 구독을 두고, 요청 봉투로 서비스를 호출해 응답 봉투를 보낸다 |
| 연결 사전 4개 | 토픽 두 방향과 서비스 연결을 담는다. `RLock` 하나로 보호한다 |
| paho-mqtt 클라이언트 | MQTT 3.1.1·TCP로 브로커에 붙고, 네트워크 스레드에서 MQTT 수신을 맡는다 |
| `bridge.launch.py` · `params/bridge.yaml` | launch 파일이 노드 하나를 파라미터 19개를 담은 YAML과 함께 띄운다 |

### 네 방향

| 방향 | 생기는 조건 | 브리지가 만드는 것 | MQTT 토픽 기본값 | 페이로드 |
| --- | --- | --- | --- | --- |
| ROS → MQTT | 다른 노드가 그 토픽을 퍼블리시한다 | ROS 구독 | `bridge/ros/{topic_trimmed}` | CDR 바이트 |
| MQTT → ROS | 다른 노드가 그 토픽을 구독한다 | ROS 퍼블리셔, MQTT 구독 | `bridge/mqtt/{topic_trimmed}` | CDR 바이트 |
| MQTT → ROS 서비스 요청 | 그래프에 서비스가 보인다 | 서비스 클라이언트, MQTT 구독 | `bridge/service/request/{service_trimmed}` | JSON 봉투 |
| ROS 서비스 응답 → MQTT | 요청한 호출이 끝났다 | — | `bridge/service/response/{service_trimmed}` | JSON 봉투 |

서비스는 MQTT 클라이언트가 ROS 서비스를 호출하는 한 방향이다. 액션은 아직 잇지 않는다.

### 템플릿 매핑과 에코 루프 방지

ROS 토픽 이름을 MQTT 토픽에 그대로 쓰지 않는다. 방향마다 템플릿을 둔다. `{topic}`에는 ROS 이름 전체가, `{topic_trimmed}`에는 맨 앞 `/`를 뗀 이름이 들어간다. 서비스 템플릿은 `{service}`와 `{service_trimmed}`를 쓴다. 채운 뒤에 생긴 `//`는 `/` 하나로 줄인다.

`/cmd_vel`처럼 ROS 쪽에 퍼블리셔와 구독이 모두 있는 토픽을 보자. ROS에서 나가는 메시지는 `bridge/ros/cmd_vel`로, MQTT에서 들어오는 메시지는 `bridge/mqtt/cmd_vel`로 다닌다. 나가는 주소와 들어오는 주소가 달라서, 브리지가 내보낸 메시지가 곧바로 브리지로 되돌아오는 루프가 생기지 않는다.

연결을 만들지 정할 때 브리지 자신의 퍼블리셔와 구독은 세지 않는다. 노드 이름과 네임스페이스가 자기와 같은 엔드포인트를 뺀다. 그래서 브리지가 만든 연결이 자기 자신을 근거로 살아남지 않는다.

### 서비스 요청·응답 봉투

요청 봉투는 UTF-8 JSON이다. `request_id`와 `payload_base64`(직렬화한 요청을 base64로 인코딩한 값)는 꼭 있어야 한다. `service_type`은 생략하면 연결된 서비스의 타입으로 보고, 적으면 그 타입과 같아야 한다.

응답 봉투에는 `request_id`, `service_name`, `service_type`, `success`, `payload_base64`, `error`가 들어간다. 요청을 해석하지 못했거나 서비스가 아직 준비되지 않았으면 `success`를 false로, `error`에 오류 문장을 담아 같은 응답 토픽에 보낸다.

응답 토픽은 서비스마다 하나다. 요청한 쪽은 자기가 보낸 `request_id`로 자기 응답을 골라낸다. 브리지는 대기 중인 요청 표를 따로 두지 않는다. 호출마다 완료 콜백에 그 호출의 `request_id`를 묶어 둔다.

### 그래프에서 QoS 고르기

브리지 쪽 ROS 엔드포인트의 QoS는 그래프에서 찾은 상대 엔드포인트를 보고 정한다.

| 브리지 쪽 | 보는 상대 | reliability | durability |
| --- | --- | --- | --- |
| 구독 (ROS → MQTT) | 외부 퍼블리셔 | 하나라도 best effort면 best effort, 아니면 reliable | 모두 transient local일 때만 transient local, 아니면 volatile |
| 퍼블리셔 (MQTT → ROS) | 외부 구독 | 하나라도 reliable이면 reliable, 아니면 best effort | 하나라도 transient local이면 transient local, 아니면 volatile |

히스토리는 늘 keep last다. 깊이는 10과 상대의 keep last 깊이 가운데 큰 값이다. 서비스 클라이언트는 rclpy 기본 QoS를 쓴다. MQTT 쪽 QoS는 `mqtt_qos`(기본 1) 하나를 모든 구독과 퍼블리시에 쓴다.

### 걸러 내는 것

기본 설정으로 잇지 않는 것은 다음과 같다. 목록은 모두 파라미터로 바꿀 수 있다.

- 토픽 `/parameter_events`, `/rosout`, 그리고 `/_`로 시작하는 토픽.
- 이름에 `/_action/`이 든 액션 내부 서비스, `/_`로 시작하는 서비스.
- 브리지 노드 자신의 서비스.
- 타입이 둘 이상으로 보이는 토픽·서비스. 경고를 남기고 건너뛴다.
- 브리지 쪽 환경에서 타입을 불러오지 못한 것. 경고를 남기고 다음 스캔에서 다시 시도한다.

### 브로커 연결과 파라미터

MQTT 클라이언트는 paho-mqtt 하나다. MQTT 3.1.1로 TCP에 붙는다. 연결은 비동기로 시작하고, paho의 네트워크 스레드가 따로 돈다. 끊기면 1초에서 10초 사이 간격으로 다시 붙는다. 다시 붙으면 MQTT → ROS 토픽과 서비스 요청 토픽을 모두 다시 구독한다. `mqtt_username`이 비어 있지 않으면 사용자 이름과 비밀번호를 함께 쓴다.

파라미터는 19개이고 `params/bridge.yaml` 하나에 모았다. YAML의 값은 코드 기본값과 같다. 노드가 시작할 때 한 번 읽는다.

| 묶음 | 파라미터 |
| --- | --- |
| 스캔 | `scan_period_sec` (2.0) |
| 브로커 | `mqtt_host`, `mqtt_port` (1883), `mqtt_keepalive_sec` (30), `mqtt_client_id`, `mqtt_clean_session`, `mqtt_username`, `mqtt_password` |
| 전송 | `mqtt_qos` (1), `mqtt_retain` (false) |
| 매핑 템플릿 | `ros_to_mqtt_template`, `mqtt_to_ros_template`, `mqtt_to_ros_service_request_template`, `ros_to_mqtt_service_response_template` |
| 거르기 | `include_hidden_topics`, `excluded_topics`, `excluded_prefixes`, `excluded_services`, `excluded_service_prefixes` |

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Humble. README와 브랜치 이름 `humble/develop/0.1.0`이 그렇게 적고 있다 |
| 언어 | Python. 코드가 Python 3.10부터 되는 문법(`dataclass(slots=True)`, `list[str] \| None`)을 쓴다 |
| 의존 패키지 | `rclpy`, `rosidl_runtime_py`, `python3-paho-mqtt`, `launch`, `launch_ros`, `ament_index_python` |
| MQTT | paho-mqtt, MQTT 3.1.1, TCP. paho에 `CallbackAPIVersion`이 있으면 VERSION1을 넘겨 1.x와 2.x 생성자에 모두 맞춘다. 기본 브로커는 같은 머신의 1883 포트다 |
| 빌드 | `ament_python`. `colcon build --packages-select ros_mqtt_bridge`. 저장소 루트가 곧 패키지다. `scripts/rosdep.sh`가 `rosdep install`을 감싼다 |
| 실행 | `ros2 launch ros_mqtt_bridge bridge.launch.py`는 설치된 YAML을 함께 넘긴다. `ros2 run ros_mqtt_bridge dynamic_bridge --ros-args --params-file params/bridge.yaml`로 직접 띄워도 된다 |
| 로봇·시뮬레이터 | 저장소에 없다. 타입을 실행 중에 불러오므로 특정 메시지 패키지에 묶이지 않는다. 이을 메시지·서비스 타입은 브리지가 도는 환경에 설치되어 있어야 한다 |

### 마일스톤

| 날짜 | 버전 | 내용 |
| --- | --- | --- |
| 2026-04-08 | 0.1.0 | 첫 커밋이자 마지막 커밋 `feat: scaffold dynamic ros mqtt bridge`. 파일 17개, 1,397줄이 한 번에 들어왔다 |

`CHANGELOG.rst`의 0.1.0 항목은 여섯 줄이다.

- 단일 `ros_mqtt_bridge` rclpy 패키지로 저장소를 세웠다.
- 그래프에서 토픽을 찾아 MQTT 연결을 만드는 동적 브리지를 구현했다.
- 실행 모듈을 `main.py`, `bridge/topic.py`, `bridge/service.py`로 나눴다.
- MQTT JSON 봉투로 서비스 요청·응답을 잇는 브리지를 구현했다.
- 같은 토픽에서 에코 루프가 생기지 않도록 템플릿 매핑을 넣었다.
- launch와 파라미터 파일을 루트 패키지로 끌어올렸다.

브랜치는 `humble/develop/0.1.0` 하나이고 태그는 없다. 커밋이 하나라서 그 전의 작업 순서는 이력에 남아 있지 않다.

### 규모

마지막 커밋(2026-04-08) 기준으로 집계한 수치다.

- **커밋** 1개, 브랜치 1개, 태그 0개.
- **패키지·실행 파일·노드** 각 1개. launch 파일 1개, 파라미터 파일 1개.
- **파라미터** 19개 (`topic.py` 15, `service.py` 4).
- **클래스** 5개 — dataclass 3개(연결 레코드)와 클래스 2개. `DynamicBridge` 메서드 27개, `DynamicServiceBridge` 메서드 15개.
- **추적 파일** 17개. 첫 커밋에서 더한 줄은 1,397줄.
- **Python** — 7개 파일 1,058줄(빈 줄을 빼면 878줄). 그중 패키지 소스는 5개 파일 1,000줄(`topic.py` 565, `service.py` 382, `main.py` 34, `__init__.py` 두 개 19).
- **그 밖** — README 125줄, TODO 18줄, CHANGELOG 12줄, YAML 31줄, `package.xml` 25줄, rosdep 스크립트 25줄.
- **로그 호출** 26곳 (info 9, warning 13, error 3, warn 1).
- **직접 정의한 인터페이스** 0개. **테스트** 0개.

## 내 역할

혼자 한 프로젝트다. 커밋 하나의 작성자는 나다. 코드, README, TODO, CHANGELOG가 그 한 커밋에 함께 들어왔다. 커밋 메시지에 AI 공동 작성 표시는 없다.

저장소에는 코딩 규약 문서(`docs/coding_template.txt`)가 있고, 코드는 그 규약을 따른다. 모든 지역 변수에 타입을 적고, `setup.py`를 뺀 `.py` 파일마다 끝에 `__all__`을 둔다.

[//]: # "채울 것: 이 브리지를 만든 계기와 어디에 붙여 썼는지, 토픽은 바이트 그대로 · 서비스는 JSON 봉투로 나눈 이유"

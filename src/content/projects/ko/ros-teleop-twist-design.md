---
title: "ros-teleop-twist · 설계"
summary: "키보드 원격 조종 노드 teleop_twist_rclc 의 안쪽 설계. 파일과 모듈, 세 스레드와 공유 상태, rclc 객체를 만드는 순서, 파라미터 읽기, 터미널 화면, 속도 계산, 상태와 종료 경로를 코드 기준으로 정리한다."
period: 2026-03
role: 혼자 설계 · 구현 (스레드 모델 · rclc 노드 · 터미널 UI)
kind: personal
stack: [C, ROS 2 Humble, rcl, rclc, rclc_parameter, rcl_yaml_param_parser, geometry_msgs, POSIX threads, termios, ament_cmake]
order: 601
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-teleop-twist
parent: ros-teleop-twist
tab: 설계
---

이 페이지는 `teleop_twist_rclc` 의 안쪽을 다룬다. 무엇을 하는 패키지인지는 [개요](/projects/ros-teleop-twist/)에 있다.

기준은 브랜치 `humble/develop/0.1.0` 의 마지막 커밋 `2894340`, 패키지 버전 0.1.0 이다. 저장소 이름은 `ros-teleop-twist` 이고, 안의 ROS 패키지 · 실행 파일 · 노드 이름은 모두 `teleop_twist_rclc` 다.

## 파일과 모듈

### 파일

추적하는 파일은 11개다. `.gitignore` 를 빼면 아래와 같다.

| 파일 | 줄 | 내용 |
| --- | --- | --- |
| `CMakeLists.txt` | 65 | `ament_cmake`. C 실행 파일 하나를 만들고 `config` · `launch` 를 설치한다 |
| `package.xml` | 23 | format 3, 버전 0.1.0, `<depend>` 5개 |
| `README.md` | 119 | 기능, 구조, 설치, 빌드, 실행, 키 맵, 파라미터, 발행 방식 |
| `config/teleop_twist_rclc.yaml` | 8 | `/teleop_twist_rclc` 블록에 파라미터 6개 |
| `launch/teleop_twist_rclc.launch.py` | 22 | 노드 하나. YAML 을 파라미터로 넘기고 `output="screen"` |
| `include/teleop_twist_rclc/node.h` | 80 | rclc 전역 변수 선언, 기본값 `#define`, 노드 API |
| `include/teleop_twist_rclc/teleop.h` | 44 | `teleop_context_t` 구조체, 키보드 API |
| `src/main.c` | 72 | 프로세스 수명. 스레드를 만들고, 실행 플래그를 지켜보고, 정리한다 |
| `src/teleop_twist_rclc/node.c` | 838 | rclc support · 노드 · 파라미터 서버, 인자 파싱, 타이머 · 퍼블리셔 · executor, 정리 |
| `src/teleop_twist_rclc/teleop.c` | 305 | 원시 모드 터미널, 키보드 스레드, 키 → 속도, 배너 · 상태 줄 |

### 모듈

C 번역 단위 셋이 곧 모듈이다. 함수 정의는 모두 33개다(`main.c` 2, `node.c` 19, `teleop.c` 12).

| 모듈 | 맡은 일 | 주요 공개 함수 | 내부(`static`) 함수 |
| --- | --- | --- | --- |
| `main.c` | 프로세스 수명과 스레드 배치 | `main` | `rcl_executor_thread_main` |
| `node.c` | rcl · rclc 객체 전부, 파라미터, 발행, 정리 | `rclc_initialize`, `rclc_parameter_initialize`, `rclc_run`, `rclc_stop`, `rclc_terminate`, `rclc_bind_teleop_context`, `rclc_twist_publish_timer_cb`, `rclc_parameter_onchanged_cb` | `is_target_node_name`, `find_param_in_node`, `find_override_param`, `clamp_absf` |
| `teleop.c` | 터미널, 키보드 스레드, 키 → 속도, 화면 출력 | `teleop_init`, `teleop_start_listener`, `teleop_stop_listener`, `teleop_shutdown`, `teleop_print_status` | `clampf`, `teleop_enable_raw_mode`, `teleop_restore_terminal`, `teleop_print_usage`, `teleop_apply_key`, `teleop_listener_main` |

의존은 한 방향이다. `teleop.c` 는 ROS 헤더를 하나도 include 하지 않는다. 키보드 모듈은 ROS 를 모르고 pthread · termios · POSIX 입출력만 쓴다. `node.h` 가 `teleop.h` 를 include 하는 까닭은 하나다. 타이머 콜백이 키보드 컨텍스트를 읽는다. 둘을 잇는 것은 `main.c` 다.

```mermaid
flowchart LR
    MAINC["src/main.c<br/>프로세스 수명 · 스레드 배치"]
    NODEH["node.h<br/>rclc 전역 · 기본값 · 노드 API"]
    TELEH["teleop.h<br/>teleop_context_t · 키보드 API"]
    NODEC["node.c<br/>rclc 노드"]
    TELEC["teleop.c<br/>키보드 · 터미널"]
    ROSLIB["rcl · rclc · rclc_parameter<br/>rcl_yaml_param_parser · geometry_msgs"]
    POSIXLIB["pthread · stdatomic · termios<br/>fcntl · unistd"]

    MAINC -->|"include"| NODEH
    MAINC -->|"include"| TELEH
    NODEH -->|"include"| TELEH
    NODEC -->|"구현"| NODEH
    TELEC -->|"구현"| TELEH
    NODEH --> ROSLIB
    TELEH --> POSIXLIB
    TELEC --> POSIXLIB
```

### 데이터 구조

상태는 두 곳에 있다.

키보드 쪽 상태는 구조체 `teleop_context_t` 하나에 모았다. 인스턴스는 `main` 의 스택에 하나 있다. 키보드 스레드에는 `pthread_create` 의 인자로, executor 스레드에는 전역 포인터 `teleop_ctx_` 로 건너간다. 이 포인터는 `rclc_bind_teleop_context` 가 채운다.

| 묶음 | 필드 | 쓰임 |
| --- | --- | --- |
| 스레드 · 동기화 | `listener_thread`, `mutex`, `running` | 키보드 스레드 핸들, 명령 값을 지키는 뮤텍스, 실행 플래그(`atomic_bool`) |
| 터미널 | `original_termios`, `termios_saved`, `input_fd`, `owns_input_fd`, `original_stdin_flags`, `stdin_flags_saved` | 원시 모드로 바꾸기 전 상태를 저장했다가 되돌린다 |
| 명령 | `linear`, `angular`, `updated` | 지금 내보낼 값. `mutex` 로 지킨다 |
| 설정 | `linear_step`, `angular_step`, `max_linear`, `max_angular` | 시작할 때 파라미터에서 `float` 로 복사한다 |

rcl · rclc 객체와 파라미터 값은 `node.c` 의 전역 변수다. 여기에 `static bool` 플래그 7개(`support_initialized_` … `timer_added_to_executor_`)가 무엇을 만들었는지 기억한다. 정리할 때는 이 플래그가 선 것만 해제한다.

```mermaid
classDiagram
    class teleop_context_t {
        +pthread_t listener_thread
        +pthread_mutex_t mutex
        +atomic_bool running
        +termios original_termios
        +bool termios_saved
        +int input_fd
        +bool owns_input_fd
        +int original_stdin_flags
        +bool stdin_flags_saved
        +float linear
        +float angular
        +bool updated
        +float linear_step
        +float angular_step
        +float max_linear
        +float max_angular
    }
    class NodeGlobals {
        <<node.c 전역>>
        +rclc_support_t support_
        +rcl_node_t node_
        +rclc_parameter_server_t parameter_server_
        +rcl_timer_t twist_publish_timer_
        +rcl_publisher_t twist_publisher_
        +rclc_executor_t executor_
        +double linear_step_
        +double angular_step_
        +double max_linear_
        +double max_angular_
        +unsigned int twist_rate_
        +bool 수명 플래그 7개
    }
    NodeGlobals --> teleop_context_t : teleop_ctx_ 포인터
```

## 스레드 모델

OS 스레드는 셋이고 rclc executor 는 하나다. executor 는 단일 스레드다. 타이머 콜백과 파라미터 서비스 콜백은 같은 T2 에서 차례로 돈다.

| 스레드 | 진입 함수 | 만드는 곳 | 하는 일 |
| --- | --- | --- | --- |
| T0 메인 | `main` | 프로세스 시작 | rclc · 파라미터 초기화, 키보드 컨텍스트 준비, T1 · T2 생성. 그 뒤 10 ms 마다 `running` 을 본다. 내려가면 정리한다 |
| T1 키보드 | `teleop_listener_main` | `teleop_start_listener` 의 `pthread_create` | 논블로킹 `read` 로 1바이트씩 읽는다. 읽으면 `teleop_apply_key`, 없으면 10 ms 쉰다 |
| T2 executor | `rcl_executor_thread_main` → `rclc_run` | `main` 의 `pthread_create` | 타이머 · 퍼블리셔 · executor 를 만들고 `rclc_executor_spin` 에 들어간다. 반환 코드는 `run_rc` 에 남긴다 |

`rclc_executor_spin` 은 컨텍스트가 무효가 될 때까지 돌아오지 않는다. 그래서 spin 은 T2 가 맡는다. T0 는 `running` 만 지켜보다가 `rclc_stop` 으로 컨텍스트를 내려 spin 을 끝낸다. 키 읽기(T1)와 발행(T2)은 서로를 기다리지 않는다. 둘이 만나는 곳은 뮤텍스로 감싼 명령 값뿐이다.

[//]: # "채울 것: 메인 · 키보드 · executor 를 세 스레드로 나눈 이유"

```mermaid
flowchart TB
    subgraph S0["T0 메인"]
        A1["rclc_initialize<br/>teleop_init"]
        A2["teleop_start_listener<br/>T2 생성"]
        A3["10 ms 마다 running 확인"]
        A4["rclc_stop · T2 join · 정리"]
    end
    subgraph S1["T1 키보드"]
        B1["teleop_listener_main<br/>read 1바이트, 없으면 10 ms 쉼"]
        B2["teleop_apply_key"]
    end
    subgraph S2["T2 executor"]
        C1["rclc_run<br/>rclc_executor_spin"]
        C2["rclc_twist_publish_timer_cb"]
        C3["rclc_parameter_onchanged_cb"]
    end
    CTX[("teleop_context_t<br/>linear · angular · updated<br/>ctx 뮤텍스")]
    RUN[("running<br/>atomic_bool")]
    OUT["stdout 상태 줄<br/>console_mutex_"]
    TOPIC["cmd_vel<br/>geometry_msgs/msg/Twist"]

    A1 --> A2 --> A3 --> A4
    A2 -.->|"pthread_create"| B1
    A2 -.->|"pthread_create"| C1
    B1 --> B2
    B2 -->|"쓰기"| CTX
    B2 -->|"q 면 false"| RUN
    RUN -->|"읽기"| A3
    C1 --> C2
    C1 --> C3
    CTX -->|"복사"| C2
    C2 -->|"rcl_publish"| TOPIC
    C2 -->|"다시 그리기"| OUT
    A4 -->|"rcl_shutdown"| C1
```

### 공유 상태와 보호

| 공유 대상 | 보호 | 쓰는 쪽 | 읽는 쪽 |
| --- | --- | --- | --- |
| 명령 `linear` · `angular` · `updated` | `ctx->mutex` | T1 `teleop_apply_key`. T2 는 복사하면서 `updated` 를 지운다 | T2 타이머 콜백 |
| 실행 플래그 `running` | `atomic_bool` (`atomic_load` · `atomic_store` · `atomic_exchange`) | T0 시작 · 정지, T1 `q` · 읽기 오류 | T1 루프, T0 대기 루프 |
| stdout 상태 줄 | `console_mutex_` (`teleop.c` 의 정적 뮤텍스) | T2 `teleop_print_status` | — |
| 배너, 출력 모드 `status_is_tty_` | 잠금 없음. T2 가 생기기 전에 T0 가 쓴다 | T0 | T2 |
| 파라미터 전역 `max_linear_` 등 | 잠금 없음. T1 · T2 가 생기기 전에 T0 가 쓴다 | T0 | T2 타이머 콜백 |
| rcl 컨텍스트 | `rcl_context_is_valid` 로 확인 | T0 `rclc_stop` 의 `rcl_shutdown` | T2 spin, 타이머 콜백 |

뮤텍스를 잡는 구간은 짧다. T1 은 키 하나를 반영하는 동안만, T2 는 두 값을 복사하는 동안만 잡는다. 두 번째 자르기와 발행은 잠금 밖에서 한다.

### 키 하나가 발행되기까지

키가 바꾼 값은 다음 타이머 만료에 나간다. 키를 누른 뒤 최대 `twist_rate` ms 걸린다. 배포 YAML 이면 100 ms 안이다.

```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant T1 as T1 키보드
    participant CTX as teleop_context_t
    participant T2 as T2 타이머 콜백
    participant PUB as rcl 퍼블리셔
    participant OUT as stdout

    U->>T1: w 키
    T1->>CTX: 뮤텍스 잠금
    T1->>CTX: linear = clampf(linear + linear_step, -max_linear, max_linear), updated = true
    T1->>CTX: 뮤텍스 해제
    Note over T2: 다음 타이머 만료까지 최대 twist_rate ms
    T2->>T2: timer · teleop_ctx_ · 컨텍스트가 유효한지 확인
    T2->>CTX: 잠금, linear · angular 복사, updated = false, 해제
    T2->>T2: clamp_absf 로 한 번 더 자르기
    T2->>PUB: rcl_publish Twist, linear.x 와 angular.z
    alt 발행 성공
        T2->>OUT: console_mutex_ 잡고 상태 줄 다시 그리기
    else 발행 실패
        T2->>T2: 컨텍스트가 살아 있으면 오류 로그
    end
    loop 다음 키가 올 때까지
        T2->>PUB: 주기마다 같은 값 발행
    end
```

## rclc 설정 순서

rclc 객체는 두 스레드에 나뉘어 생긴다. support · 노드 · 파라미터 서버와 파라미터 값은 T0 의 `rclc_initialize` 가 만든다. 타이머 · 퍼블리셔 · executor 는 T2 의 `rclc_run` 이 만든다. 키보드 리스너는 그 사이에 시작한다.

```mermaid
sequenceDiagram
    autonumber
    participant T0 as T0 main
    participant N as node.c
    participant K as teleop.c
    participant T1 as T1 키보드
    participant T2 as T2 executor
    participant RCL as rcl · rclc

    T0->>N: rclc_initialize(argc, argv)
    N->>RCL: rclc_support_init
    N->>RCL: rclc_node_init_default, 이름 teleop_twist_rclc, 네임스페이스 없음
    N->>RCL: rclc_parameter_server_init_default
    N->>N: rclc_parameter_initialize, 인자에서 6개 읽고 서버에 5개 등록
    N-->>T0: RCL_RET_OK, rclc initialized 로그
    T0->>K: teleop_init, 스텝 · 한계를 float 로
    T0->>N: rclc_bind_teleop_context
    T0->>K: teleop_start_listener
    K->>K: /dev/tty 열기, 원시 모드, O_NONBLOCK
    K->>T1: pthread_create
    K->>K: 배너와 첫 상태 줄 출력
    T0->>T2: pthread_create
    T2->>N: rclc_run
    N->>RCL: rcl_timer_init, RCL_STEADY_TIME, 주기 twist_rate ms
    N->>RCL: rcl_publisher_init, Twist, 토픽 twist_topic
    N->>RCL: rclc_executor_init, 핸들은 파라미터 서버 몫 + 1
    N->>RCL: 대기 타임아웃 2000 ms, 파라미터 서버 추가, 타이머 추가
    N->>RCL: rclc_executor_spin
    T0->>T0: 10 ms 마다 running 확인
```

| 대상 | 설정 |
| --- | --- |
| 노드 | 이름 `teleop_twist_rclc` (`#define NODE_NAME`), 네임스페이스 `""` |
| 타이머 | `rcl_timer_init`. 시계는 `RCL_STEADY_TIME`, 주기는 `RCL_MS_TO_NS(twist_rate_)`, 콜백은 `rclc_twist_publish_timer_cb` |
| 퍼블리셔 | `rcl_publisher_init`. 타입 `geometry_msgs/msg/Twist`, 토픽 `twist_topic_`, 옵션 `rcl_publisher_get_default_options()` |
| 메시지 | 전역 `twist_msgs_` 하나를 매 주기 다시 채운다 |
| executor | `rclc_executor_t` 하나. 핸들 수 `RCLC_EXECUTOR_PARAMETER_SERVER_HANDLES + 1`, 곧 파라미터 서버 몫에 타이머 하나 |
| 대기 타임아웃 | `rclc_executor_set_timeout` 2000 ms |
| 붙이는 순서 | 파라미터 서버(`rclc_parameter_onchanged_cb`) → 타이머 |
| 돌리는 방법 | T2 에서 `rclc_executor_spin` |

기본 토픽 `cmd_vel` 은 상대 이름이다. 루트 네임스페이스에서는 `/cmd_vel` 이 된다.

## 파라미터

값마다 어디에 담기고, 파라미터 서버에 어떻게 올라가고, 누가 쓰는지를 적었다. 기본값과 배포 YAML 값은 [개요](/projects/ros-teleop-twist/)의 표에 있다.

| 이름 | C 변수 | 읽는 함수 | 파라미터 서버 | 쓰는 곳 |
| --- | --- | --- | --- | --- |
| `linear_step` | `double linear_step_` | `rclc_parameter_get_double_from_override` | `RCLC_PARAMETER_DOUBLE` 로 등록 | `teleop_init` → `ctx->linear_step` |
| `angular_step` | `double angular_step_` | 같음 | `RCLC_PARAMETER_DOUBLE` 로 등록 | `teleop_init` → `ctx->angular_step` |
| `max_linear` | `double max_linear_` | 같음 | `RCLC_PARAMETER_DOUBLE` 로 등록 | `ctx->max_linear`, 타이머 콜백의 두 번째 자르기 |
| `max_angular` | `double max_angular_` | 같음 | `RCLC_PARAMETER_DOUBLE` 로 등록 | `ctx->max_angular`, 타이머 콜백의 두 번째 자르기 |
| `twist_rate` | `unsigned int twist_rate_` | `rclc_parameter_get_int_from_override` | `RCLC_PARAMETER_INT` 로 등록 | 타이머 주기 |
| `twist_topic` | `char twist_topic_[128]` | `rclc_parameter_get_string_from_override` | 등록하지 않음 | 퍼블리셔 토픽 |

`twist_rate` 는 이름과 달리 주파수가 아니라 ms 단위 주기다. README 도 주기라고 적는다. 코드 기본값은 500 ms, 배포 YAML 은 100 ms 다. YAML 없이 `ros2 run` 으로 띄우면 2 Hz, `ros2 launch` 로 띄우면 10 Hz 로 발행한다.

### 읽는 방법

파라미터 값은 시작 인자(`--params-file`, `-p`)를 직접 파싱해 얻는다. 파라미터 하나마다 `rcl_parse_arguments` 로 인자를 파싱한다. `rcl_arguments_get_param_overrides` 로 덮어쓰기 목록(`rcl_params_t`)을 얻고, 그 안에서 이 노드의 값을 찾는다. 그래서 인자 목록은 모두 6번 파싱된다.

노드 블록은 두 번에 걸쳐 찾는다. 먼저 노드 이름 블록이다. 이름이 정확히 `teleop_twist_rclc` 나 `/teleop_twist_rclc` 이거나, `/teleop_twist_rclc` 로 끝나면 된다. 거기 없으면 와일드카드 `/**` 블록을 본다. 노드 이름 블록의 값이 와일드카드보다 앞선다.

타입은 너그럽게 받는다. double 파라미터에 정수를 적어도 읽는다. int 파라미터에 실수를 적으면 소수점 아래를 버린다. `twist_topic` 은 128바이트 버퍼에 `snprintf` 로 복사한다.

파싱이 실패하면 경고(`Failed to parse <name> override. Using default: ...`)를 남기고 기본값으로 계속한다. 덮어쓰기가 없으면 조용히 기본값을 쓴다. 다 읽으면 값 여섯 개를 한 줄로 로그에 남긴다.

```mermaid
flowchart TB
    ARGS["argc · argv<br/>--params-file · -p"]
    PARSE["rcl_parse_arguments<br/>rcl_arguments_get_param_overrides"]
    WARN["WARN 로그<br/>기본값 유지"]
    PASS1{"노드 이름 블록에<br/>그 이름이 있나"}
    PASS2{"/** 블록에<br/>그 이름이 있나"}
    HIT["값 꺼내기<br/>double · int 서로 변환"]
    DEF["컴파일 기본값 유지"]
    GLOB["C 전역<br/>linear_step_ · angular_step_ · max_linear_<br/>max_angular_ · twist_rate_ · twist_topic_"]
    SRV["rclc 파라미터 서버<br/>rclc_add_parameter · rclc_parameter_set_*"]
    CTXP["teleop_context_t<br/>스텝 · 한계 float"]
    TMR["타이머 주기 · 퍼블리셔 토픽<br/>두 번째 자르기의 한계"]

    ARGS --> PARSE
    PARSE -->|"파싱 실패"| WARN
    PARSE -->|"덮어쓰기 목록"| PASS1
    PARSE -->|"덮어쓰기 없음"| DEF
    PASS1 -->|"있다"| HIT
    PASS1 -->|"없다"| PASS2
    PASS2 -->|"있다"| HIT
    PASS2 -->|"없다"| DEF
    HIT --> GLOB
    DEF --> GLOB
    WARN --> GLOB
    GLOB -->|"숫자 5개"| SRV
    GLOB -->|"teleop_init 에서 복사"| CTXP
    GLOB -->|"T2 에서 사용"| TMR
```

읽은 숫자 다섯 개는 `rclc_add_parameter` 로 서버에 등록하고 같은 값으로 설정한다. `twist_topic` 은 서버에 올리지 않는다. README 도 문자열 파라미터는 YAML 덮어쓰기에서 바로 읽어 퍼블리셔 토픽에 쓴다고 적는다. 서버의 변경 콜백 `rclc_parameter_onchanged_cb` 는 T2 에서 돈다. 바뀐 이름과 이전 값 · 새 값을 로그로 남기고 변경을 받아들인다.

## 터미널 화면

GUI 는 없다. 화면은 터미널에 찍는 배너 하나와 상태 줄 하나다. 배너는 `teleop_print_usage`, 상태 줄은 `teleop_print_status` 가 찍는다. 배너 앞에는 초기화 로그가 먼저 나온다. 덮어쓰기 결과, `Parameters: ...` 요약, `rclc initialized` 순이다.

```text

Control Your Robot!
---------------------------
        w
   a    s    d
        x

w/x : increase/decrease linear x
a/d : increase/decrease angular z
s or <space> : stop
q : quit

cmd_vel | linear.x: +0.000 | angular.z: +0.000
```

[//]: # "그림: 실행 중인 터미널 캡처 — 초기화 로그, 배너, 제자리에서 값이 바뀌는 상태 줄"

### 영역

| 영역 | 내용 |
| --- | --- |
| 제목 | `Control Your Robot!` 과 대시 27개짜리 줄 |
| 키 그림 | `w` 위, `a s d` 가운데, `x` 아래의 십자 |
| 범례 | 네 줄. 전진 · 회전 올리고 내리기, 정지, 끝내기 |
| 상태 줄 | 토픽 라벨, `linear.x`, `angular.z`. 부호를 붙이고 소수점 아래 세 자리(`%+0.3f`) |

### 키 맵

키는 바이트 하나 단위로 해석한다. `teleop_apply_key` 의 `switch` 가 곧 키 맵이다. 값을 바꾸는 키는 모두 `ctx->mutex` 안에서 바꾸고 `updated` 를 세운다.

| 바이트 | 바뀌는 값 | 식 |
| --- | --- | --- |
| `w`, `W` | `linear` 증가 | `clampf(linear + linear_step, -max_linear, max_linear)` |
| `x`, `X` | `linear` 감소 | `clampf(linear - linear_step, -max_linear, max_linear)` |
| `a`, `A` | `angular` 증가 | `clampf(angular + angular_step, -max_angular, max_angular)` |
| `d`, `D` | `angular` 감소 | `clampf(angular - angular_step, -max_angular, max_angular)` |
| `s`, `S`, 스페이스 | 둘 다 | `linear = 0`, `angular = 0` |
| `q`, `Q` | 실행 플래그 | `running = false` |
| 그 밖 | 없음 | 무시 |

에코도 줄 버퍼도 없어서 Enter 없이 바로 반영된다. 키를 누르고 있으면 터미널의 자동 반복이 같은 바이트를 계속 보낸다. `w` 를 누르고 있으면 한계까지 올라간다.

### 상태 줄 갱신

상태 줄은 발행이 성공할 때마다 다시 찍는다. 그래서 갱신 주기는 발행 주기와 같다. 출력 모드는 배너를 찍을 때 `isatty(STDOUT_FILENO)` 로 한 번 정한다.

| stdout | 처음 | 발행할 때마다 |
| --- | --- | --- |
| 터미널(TTY) | 줄바꿈 없이 한 줄 | `\r` 로 줄 앞에 돌아가 다시 쓰고, `\033[K` 로 줄 끝까지 지운다. 한 줄이 제자리에서 바뀐다 |
| 터미널 아님 (파이프, `ros2 launch` 로그) | 줄바꿈이 있는 한 줄 | 새 줄을 하나 더한다 |

출력할 때마다 `fflush(stdout)` 한다. 색이나 스타일은 없다. 이스케이프 시퀀스는 `\033[K` 하나뿐이고 ncurses 를 쓰지 않는다.

### 원시 모드

키를 Enter 없이 한 글자씩 받으려고 터미널 설정을 바꾼다. 정규 모드(`ICANON`)와 에코(`ECHO`)를 끄고, 읽기를 논블로킹으로 만든다.

```mermaid
flowchart TB
    OPEN{"/dev/tty 열기"}
    FD1["input_fd = /dev/tty<br/>owns_input_fd = true"]
    FD2["input_fd = STDIN_FILENO"]
    SAVE["tcgetattr<br/>original_termios 저장"]
    RAW["ICANON · ECHO 끄기<br/>VMIN = 0 · VTIME = 0<br/>tcsetattr TCSANOW"]
    NB["fcntl F_GETFL 저장<br/>F_SETFL 에 O_NONBLOCK 추가"]
    GO["running = true<br/>키보드 스레드 시작"]
    ERR["teleop_restore_terminal<br/>-1 반환"]

    OPEN -->|"성공"| FD1
    OPEN -->|"실패"| FD2
    FD1 --> SAVE
    FD2 --> SAVE
    SAVE --> RAW
    RAW --> NB
    NB --> GO
    SAVE -->|"실패"| ERR
    RAW -->|"실패"| ERR
    NB -->|"실패"| ERR
```

`/dev/tty` 를 먼저 열기 때문에 stdin 이 터미널이 아니어도 키를 읽는다. `ros2 launch` 아래가 그렇다. 열 수 없으면 stdin 으로 물러선다. stdin 도 터미널이 아니면 `tcgetattr` 가 실패한다. 이때 `main` 은 stderr 에 `Failed to start keyboard listener. Check terminal/TTY availability.` 를 찍고 끝낸다.

`VMIN = 0`, `VTIME = 0` 에 `O_NONBLOCK` 까지 걸었으므로 `read` 는 기다리지 않고 바로 돌아온다. 읽을 것이 없으면 T1 이 10 ms 쉰다.

복원은 반대 순서다. 파일 플래그를 되돌리고, 저장해 둔 termios 를 되돌리고, 직접 연 `/dev/tty` 면 닫는다. 저장했다는 플래그가 선 것만 되돌린다.

## 속도 계산

명령은 축 두 개다. `linear` 와 `angular` 는 서로 따로 움직이는, 위아래가 막힌 카운터다. 시작값은 `teleop_init` 의 `memset` 으로 (0, 0) 이다.

자르기는 두 번 한다. 키를 반영할 때 `clampf` 로 한 번, 발행할 때 `clamp_absf` 로 한 번 더 자른다. 발행 쪽은 한계의 절댓값을 쓴다.

```text
clampf(v, lo, hi)   = lo       v < lo 일 때
                    = hi       v > hi 일 때
                    = v        그 밖

clamp_absf(v, m)    = |m|      v > |m| 일 때
                    = -|m|     v < -|m| 일 때
                    = v        그 밖

linear.x  = clamp_absf(ctx.linear,  max_linear_)
angular.z = clamp_absf(ctx.angular, max_angular_)
linear.y = linear.z = angular.x = angular.y = 0
```

- 배포 YAML 값(스텝 0.01, 한계 0.1)이면 0 에서 한계까지 키 10번이다(0.1 / 0.01).
- 명령 값은 컨텍스트 안에서 `float` 이고 파라미터는 `double` 이다. 스텝 · 한계는 시작할 때 `float` 로 바뀌고, 발행할 때 `double` 로 메시지에 들어간다.
- 코드는 단위를 적지 않는다. `geometry_msgs/Twist` 의 ROS 관례로는 m/s 와 rad/s 다.
- 명령은 유지된다. 다음 키가 올 때까지 같은 값을 주기마다 다시 보낸다.

```mermaid
flowchart TB
    KEY["키 바이트"]
    APPLY["teleop_apply_key<br/>step 더하고 빼기 · clampf"]
    CMD[("ctx.linear · ctx.angular<br/>float")]
    CLAMP["clamp_absf<br/>한계의 절댓값"]
    MSG["Twist<br/>linear.x · angular.z<br/>나머지 넷은 0"]
    TOP["twist_topic<br/>기본 cmd_vel"]

    KEY --> APPLY
    APPLY -->|"뮤텍스 안에서"| CMD
    CMD -->|"타이머마다 복사"| CLAMP
    CLAMP --> MSG
    MSG -->|"rcl_publish"| TOP
```

## 키보드 리스너의 상태

`teleop.c` 의 리스너는 아래 상태를 지난다. 실패하면 터미널을 먼저 되돌리고 -1 을 돌려준다. 어느 길로 와도 마지막은 `teleop_shutdown` 의 뮤텍스 해제다.

```mermaid
stateDiagram-v2
    state "초기화 전" as Uninit
    state "초기화됨" as Init
    state "원시 모드" as Raw
    state "듣는 중" as Listening
    state "멈춤" as Stopped
    state "터미널 복원됨" as Restored
    state "정리됨" as Destroyed

    [*] --> Uninit
    Uninit --> Init: teleop_init, memset · 뮤텍스 초기화 · 스텝과 한계 복사
    Init --> Raw: teleop_enable_raw_mode 성공
    Raw --> Listening: running = true, 스레드 생성, 배너 출력
    Listening --> Listening: 바이트면 teleop_apply_key, 없으면 10 ms 쉼
    Listening --> Stopped: q · Q, EAGAIN 이 아닌 읽기 오류, 정지 요청
    Stopped --> Restored: teleop_stop_listener 의 teleop_restore_terminal
    Init --> Restored: 원시 모드 실패, -1
    Raw --> Restored: 스레드 생성 실패, -1
    Restored --> Destroyed: teleop_shutdown 의 pthread_mutex_destroy
    Destroyed --> [*]
```

## 종료 경로

끝나는 길은 둘이다. 사용자가 `q` · `Q` 를 누르거나, 터미널 읽기가 `EAGAIN` · `EWOULDBLOCK` 이 아닌 오류로 실패할 때다. 둘 다 T1 이 `running` 을 `false` 로 내리고 루프를 빠져나간다. 그 뒤는 T0 가 같은 순서로 정리한다.

```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant T1 as T1 키보드
    participant T0 as T0 main
    participant N as node.c
    participant T2 as T2 executor
    participant K as teleop.c
    participant TTY as 터미널

    alt 끝내기 키
        U->>T1: q 또는 Q
    else 터미널 읽기 오류
        T1->>T1: EAGAIN 이 아닌 오류
    end
    T1->>T1: running = false, 루프를 빠져나와 끝남
    T0->>T0: 10 ms 안에 running 이 false 임을 봄
    T0->>N: rclc_stop
    N->>N: rcl_shutdown, 컨텍스트 무효화
    T0->>T2: pthread_join 으로 기다림
    Note over T2: 타이머 콜백은 컨텍스트가 무효면 바로 돌아간다
    T2->>T2: spin 이 돌아옴, 무효 컨텍스트의 실패는 RCL_RET_OK 로
    T2-->>T0: 스레드 끝, run_rc 기록
    T0->>K: teleop_shutdown
    K->>K: teleop_stop_listener, running 을 내리고 돌고 있었으면 join
    K->>TTY: 파일 플래그와 termios 되돌리기, /dev/tty 닫기
    K->>K: pthread_mutex_destroy
    T0->>N: rclc_terminate
    N-->>T0: 반환 코드
    T0->>T0: 실패면 그 코드, 아니면 run_rc 로 종료
```

종료 중에 생기는 실패는 오류 로그로 남기지 않는다. 타이머 콜백은 컨텍스트가 무효면 아무것도 하지 않는다. 발행이 실패해도 컨텍스트가 무효면 로그 없이 돌아간다. spin 이 실패 코드를 돌려줘도 컨텍스트가 무효면 `RCL_RET_OK` 로 바꾼다.

### 만드는 순서와 해제 순서

```mermaid
flowchart LR
    subgraph MAKE["만드는 순서"]
        direction TB
        I1["T0 · rclc_support_init<br/>support_initialized_"]
        I2["T0 · rclc_node_init_default<br/>node_initialized_"]
        I3["T0 · rclc_parameter_server_init_default<br/>parameter_server_initialized_"]
        I4["T2 · rcl_timer_init<br/>twist_timer_initialized_"]
        I5["T2 · rcl_publisher_init<br/>twist_publisher_initialized_"]
        I6["T2 · rclc_executor_init<br/>executor_initialized_"]
        I7["T2 · rclc_executor_add_timer<br/>timer_added_to_executor_"]
        I1 --> I2 --> I3 --> I4 --> I5 --> I6 --> I7
    end
    subgraph FREE["rclc_terminate 의 해제 순서"]
        direction TB
        F1["rclc_executor_remove_timer"]
        F2["rclc_executor_fini"]
        F3["rclc_parameter_server_fini"]
        F4["rcl_timer_fini"]
        F5["rcl_publisher_fini"]
        F6["rcl_node_fini"]
        F7["rclc_support_fini<br/>ALREADY_SHUTDOWN 은 정상"]
        F1 --> F2 --> F3 --> F4 --> F5 --> F6 --> F7
    end
    MAKE -.->|"플래그가 선 것만 해제"| FREE
```

`rclc_terminate` 는 executor 에서 support 까지 내려가며 해제한다. 단계마다 플래그를 확인하고, 해제한 뒤 플래그를 내린다. 그래서 일부만 만든 상태에서도 같은 함수로 정리할 수 있다. support 해제에서 `RCL_RET_ALREADY_SHUTDOWN` 은 정상으로 본다. `rclc_stop` 이 이미 컨텍스트를 내렸기 때문이다. 그 밖의 실패는 `Failed to rclc_terminate` 를 남기고 -1 을 돌려준다.

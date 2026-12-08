---
title: ros-teleop-twist
summary: ROS 2 Humble에서 로봇을 키보드로 조종하는 노드. rclcpp나 rclpy가 아니라 micro-ROS에서도 쓰는 C 클라이언트 라이브러리 rclc 위에 순수 C로 작성했고, 터미널 키 입력을 전진·회전 속도로 바꿔 주기마다 Twist로 발행한다.
period: 2026-03
role: 혼자 설계·구현
kind: personal
stack: [C, rclc, rclc_parameter, rcl, ROS 2 Humble, geometry_msgs, POSIX threads, termios, ament_cmake, colcon]
order: 6
category: ros-package
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-teleop-twist
tab: 개요
tagline: ROS 2 Humble에서 로봇을 키보드로 조종하는 순수 C·rclc 노드
contribution: 100% — 혼자 한 프로젝트, 커밋 3개 모두 작성
kpis:
  - value: "3개"
    label: 커밋
    note: 2026-03-06 하루
  - value: "1,215줄"
    label: C 소스
    note: 3개 파일 · main.c 72 · node.c 838 · teleop.c 305
  - value: "3개"
    label: 스레드
    note: 메인 · 키보드 리스너 · rclc executor
  - value: "6개"
    label: 파라미터
    note: 그중 5개를 파라미터 서버에 등록
hero:
  kind: diagram
repo:
  href: https://github.com/reidlo5135/ros-teleop-twist
  label: GitHub
---

ROS 2 Humble에서 로봇을 키보드로 조종하는 노드다. 터미널에서 키를 한 글자씩 읽어 전진 속도와 회전 속도를 정한다. 그 값을 타이머 주기마다 `geometry_msgs/msg/Twist`로 `cmd_vel`에 발행한다.

하는 일은 흔히 쓰는 `teleop_twist_keyboard`와 같은 종류다. 다른 것은 언어와 클라이언트 라이브러리다. rclcpp나 rclpy 대신, micro-ROS에서도 쓰는 C 클라이언트 라이브러리 `rclc` 위에 순수 C로 작성했다. 스레드도 `pthread`로 직접 나눴다. 저장소 안의 ROS 패키지 이름은 `teleop_twist_rclc`다.

## 01 기획 의도

### 무엇을 위한 패키지인가

`cmd_vel`로 움직이는 로봇을 터미널 하나로 조종하기 위한 패키지다. 보내는 값은 `linear.x`와 `angular.z` 둘뿐이고, 나머지 네 성분은 늘 0이다. 평면 위의 전진 속도와 회전 속도만 담은 명령이다.

코드가 실제로 하는 일은 세 갈래다.

- **키보드 스레드**가 raw 모드 터미널에서 1바이트씩 읽는다. 키를 속도 명령으로 바꿔 공유 구조체에 쓴다.
- **executor 스레드**가 타이머가 울릴 때마다 그 명령을 복사한다. 범위를 한 번 더 자르고 `Twist`로 보낸 뒤, 터미널의 상태 줄을 고친다.
- **메인 스레드**는 시작과 정리를 맡는다. 그 사이에는 10ms마다 실행 플래그만 본다.

명령은 유지된다. 키를 다시 누르기 전까지 마지막 값을 주기마다 다시 보낸다.

### 범위와 제약 — 아직 없는 것

- **패키지 설명과 라이선스.** `package.xml`의 `<description>`과 `<license>`가 `TODO`로 남아 있다. LICENSE 파일도 없다.
- **어디서나 같은 한 줄 상태 표시.** README의 Notes에, 상태 줄 렌더링은 실행 환경(TTY인지, launch가 로그를 모으는지)에 따라 달라서 터미널마다 다르게 보일 수 있다고 적어 두었다.

## 02 설계 의도

### 한눈에 보는 구조

```mermaid
flowchart LR
    op["운영자"]
    yaml["teleop_twist_rclc.yaml<br/>--params-file"]
    pcli["파라미터 클라이언트<br/>ros2 param 등"]
    tty["터미널<br/>/dev/tty·표준 출력"]
    topic["/cmd_vel<br/>geometry_msgs/msg/Twist"]
    sink["cmd_vel을 받는 쪽<br/>이 저장소 밖"]
    subgraph proc["teleop_twist_rclc 프로세스 · C"]
        t0["메인 스레드<br/>main.c"]
        t1["키보드 리스너 스레드<br/>teleop.c"]
        ctx["teleop_context_t<br/>linear·angular·mutex"]
        t2["rclc executor 스레드<br/>node.c"]
        tmr["타이머<br/>twist_rate ms"]
        psrv["rclc_parameter 서버"]
    end

    op -->|"키 입력"| tty
    tty -->|"1바이트씩 · raw 모드"| t1
    yaml -->|"시작할 때만"| t0
    t0 -->|"숫자 파라미터 5개"| psrv
    t0 -->|"스레드 생성"| t1
    t0 -->|"스레드 생성"| t2
    t1 -->|"쓰기"| ctx
    ctx -->|"주기마다 복사"| t2
    tmr -->|"콜백"| t2
    t2 -->|"상태 줄"| tty
    t2 -->|"퍼블리시"| topic
    topic --> sink
    pcli <-->|"파라미터 서비스"| psrv
    t2 -.->|"요청 처리"| psrv
```

- **프로세스 하나, 노드 하나, 스레드 셋.** 실행 파일과 노드 이름은 모두 `teleop_twist_rclc`다. 노드는 루트 네임스페이스에 뜬다.
- **시작 순서.** 메인 스레드가 rclc 지원 객체, 노드, 파라미터 서버를 만들고 파라미터를 읽는다. 다음으로 키보드 리스너를 띄우고, 마지막에 executor 스레드를 띄운다. 타이머, 퍼블리셔, executor는 executor 스레드 안에서 만든다.
- **나가는 것은 토픽 하나다.** `cmd_vel`에 `geometry_msgs/msg/Twist`를 기본 QoS로 발행한다. 구독하는 토픽, TF, 직접 정의한 메시지는 없다. 파라미터 서비스는 `rclc_parameter`가 제공하고, 그 요청은 executor 스레드에서 처리한다.
- **끝낼 때.** `q`를 누르면 키보드 스레드가 실행 플래그를 내린다. 메인 스레드가 그것을 보고 rcl 컨텍스트를 닫는다(`rcl_shutdown`). 그러면 executor의 spin이 끝나고, 메인 스레드는 executor 스레드가 끝나기를 기다린다. 그다음 터미널 설정을 되돌리고, 만든 자원을 플래그로 하나씩 확인하며 정리한다.

파일과 모듈, 스레드 모델, rclc 설정 순서, 파라미터, 터미널 화면, 속도 계산, 키보드 리스너의 상태, 종료 경로는 [설계](/projects/ros-teleop-twist-design/) 탭에 정리했다.

## 03 구현 과정

### 키 하나에 한 단계

| 키 | 하는 일 |
| --- | --- |
| `w`·`x` | `linear.x`를 `linear_step`만큼 올리거나 내린다 |
| `a`·`d` | `angular.z`를 `angular_step`만큼 올리거나 내린다 |
| `s`·스페이스 | 두 값을 0으로 되돌린다 |
| `q` | 노드를 끝낸다 |

대문자도 같은 키로 받는다. 그 밖의 바이트는 무시한다. 값은 `±max_linear`, `±max_angular`에서 멈춘다. 배포한 YAML은 한 단계가 0.01, 한계가 0.1이다. 한계가 한 단계의 열 배다.

### 정해진 주기로 보내기

퍼블리시는 타이머 하나가 맡는다. `rcl_timer_init`으로 만든 타이머를 rclc executor에 붙였다. 주기는 `twist_rate` 밀리초다. 배포한 YAML은 100ms, 곧 10Hz다. 타이머 콜백은 명령을 `max_linear`·`max_angular`로 한 번 더 잘라서 보낸다. 범위 제한은 키보드 쪽과 퍼블리시 쪽에 두 번 걸린다.

### 세 스레드와 공유 상태

메인, 키보드 리스너, rclc executor가 각자 스레드를 갖는다. 키보드와 executor는 `teleop_context_t` 하나를 함께 쓴다. 속도 값은 그 안의 mutex로 지킨다. 실행 여부는 `atomic_bool` 하나로 주고받는다. 상태 줄 출력은 따로 둔 mutex(`console_mutex_`)로 지킨다.

키보드 모듈 `teleop.c`는 ROS 헤더를 하나도 넣지 않는다. rcl·rclc 호출은 `node.c`에 모았다.

### 터미널 화면

시작하면 키 배치와 설명을 한 번 찍는다. 그 아래에 상태 줄 하나를 둔다.

```text
cmd_vel | linear.x: +0.000 | angular.z: +0.000
```

상태 줄은 퍼블리시가 성공할 때마다 고친다. 표준 출력이 터미널이면 `\r`과 `\033[K`로 그 자리에서 다시 그린다. `ros2 launch`의 로그처럼 터미널이 아니면 한 줄씩 새로 찍는다.

키 입력은 `/dev/tty`를 먼저 열고, 열리지 않으면 표준 입력으로 돌아간다. 그러면 표준 입력이 터미널이 아니어도 키를 읽을 수 있다.

### YAML 파라미터를 직접 찾기

파라미터는 여섯 개다.

| 이름 | 타입 | 코드 기본값 | 배포 YAML | 뜻 |
| --- | --- | --- | --- | --- |
| `linear_step` | double | 0.01 | 0.01 | 키 한 번에 바뀌는 전진 속도 |
| `angular_step` | double | 0.01 | 0.01 | 키 한 번에 바뀌는 회전 속도 |
| `max_linear` | double | 0.1 | 0.1 | 전진 속도의 절댓값 한계 |
| `max_angular` | double | 0.1 | 0.1 | 회전 속도의 절댓값 한계 |
| `twist_rate` | int | 500 | 100 | 퍼블리시 주기, 밀리초 |
| `twist_topic` | string | `cmd_vel` | `cmd_vel` | 내보낼 토픽 |

노드는 시작할 때 rcl 인자를 직접 파싱한다(`rcl_parse_arguments`, `rcl_arguments_get_param_overrides`). 그래서 `--params-file`과 `-p`로 준 값을 읽는다. YAML에서는 자기 이름의 블록을 먼저 찾는다. 이름이 정확히 같거나, 어떤 네임스페이스든 `/teleop_twist_rclc`로 끝나면 된다. 없으면 와일드카드 `/**` 블록을 쓴다. 값이 없으면 코드 기본값을 쓴다. 인자 파싱이 실패하면 경고 로그를 남기고 기본값을 쓴다.

숫자 파라미터 다섯 개는 읽은 뒤 `rclc_parameter` 서버에 올린다. `twist_topic`은 시작할 때 읽어 퍼블리셔 토픽으로 쓴다.

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| ROS | ROS 2 Humble. README의 설치 절은 apt로 `ros-humble-rclc`·`ros-humble-rclc-examples`·`ros-humble-rclc-lifecycle`를 깔고 `rclc_parameter`까지 들어왔는지 확인한다. 브랜치 이름도 `humble/develop/0.1.0`이다 |
| 의존 패키지 | `rcl`, `rclc`, `rclc_parameter`, `rcl_yaml_param_parser`, `geometry_msgs` |
| 시스템 | POSIX 터미널(`termios`, `/dev/tty`)과 `pthread`를 쓴다 |
| 빌드 | `ament_cmake`. CMake 프로젝트의 언어는 C 하나다(`LANGUAGES C`). `colcon build --packages-select teleop_twist_rclc` |
| 실행 | `ros2 launch teleop_twist_rclc teleop_twist_rclc.launch.py`는 배포한 YAML을 함께 넘긴다. `ros2 run teleop_twist_rclc teleop_twist_rclc`는 YAML 없이 코드 기본값으로 뜬다 |
| 로봇·시뮬레이터 | 저장소에 없다. 이 노드는 `cmd_vel`을 내보내는 데까지만 맡는다 |

키를 읽을 터미널은 꼭 있어야 한다. 없으면 `Failed to start keyboard listener. Check terminal/TTY availability.`를 찍고 끝난다.

### 마일스톤

커밋 세 개가 모두 2026-03-06 하루에 있다.

| 시각 | 커밋 | 내용 |
| --- | --- | --- |
| 11:18 | `feat : initial commit` | 패키지 이름은 `teleop_rclc`. 키보드 모듈(raw 모드, 리스너 스레드, 키 매핑)이 먼저 들어왔다. ROS 쪽은 자리만 있었다 |
| 16:43 | `feat : add teleop & rclc logics` | 이름을 `teleop_twist_rclc`로 바꿨다. rclc 노드·파라미터·타이머·퍼블리셔·executor, 스레드 구성, `/dev/tty` 입력, 상태 줄, YAML, README |
| 16:44 | `docs : update README.md` | README에 rclc 설치 절을 더했다 |

버전은 처음부터 0.1.0이다. 브랜치는 `humble/develop/0.1.0` 하나이고, 태그와 CHANGELOG는 없다.

### 규모

마지막 커밋(2026-03-06) 기준으로 집계한 수치다.

- **커밋** 3개. 첫 커밋 11:18, 마지막 커밋 16:44.
- **패키지·실행 파일·노드** 각 1개. 스레드 3개.
- **ROS 인터페이스** — 퍼블리셔 1개, 구독 0개, 타이머 1개, 파라미터 6개(그중 5개를 파라미터 서버에 등록). 직접 정의한 메시지는 없다.
- **추적 파일** 11개.
- **C** — 소스 3개 파일 1,215줄(`main.c` 72, `node.c` 838, `teleop.c` 305), 헤더 2개 파일 124줄. 함수 정의 33개.
- **그 밖** — launch 파일(Python) 22줄, YAML 8줄, README 119줄.
- **테스트** 0개.

## 내 역할

혼자 한 프로젝트다. 커밋 세 개의 작성자는 모두 나다. 오전 첫 커밋에 키보드 모듈을 먼저 넣었고, 같은 날 오후 커밋에서 rclc 노드와 스레드 구성을 붙였다. 커밋 메시지에 AI 공동 작성 표시는 없다.

[//]: # "채울 것: rclc 와 C 를 고른 이유, 이 노드로 어떤 로봇이나 시뮬레이터를 몰았는지"

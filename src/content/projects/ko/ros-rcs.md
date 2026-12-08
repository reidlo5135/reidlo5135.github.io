---
title: ros-rcs
summary: MQTT 브로커에 WebSocket으로 직접 연결해 AMR의 지도·코스트맵·경로·LiDAR 스캔·TF를 3D 장면에 시각화하고, 경유점 주행·초기 위치·조이스틱 명령을 전송하는 운영 콘솔. 단일 React 화면을 웹 앱과 Electron 앱이 공용으로 사용하며 AI 탭에는 채팅 패널을 갖췄다.
period: 2026-04
role: 단독 설계·구현 (일부 Claude Code 협업)
kind: personal
stack: [React 18, TypeScript, Three.js, Vite, Electron 33, MQTT.js, WebSocket, MCP (TypeScript SDK), Ollama, Zod, npm workspaces]
order: 10
category: application
links:
  - label: GitHub (Electron 0.1.8)
    href: https://github.com/reidlo5135/ros-rcs/tree/humble/develop/0.1.8
tab: 개요
tagline: AMR을 모니터링하고 제어하는 운영 콘솔
contribution: 단독 프로젝트
kpis:
  - value: "22"
    label: 커밋
    note: 커밋일 4일 · 2026-04
  - value: "5,646줄"
    label: TypeScript(.tsx)
    note: .tsx 18개 · .ts 6개 377줄
  - value: "29개"
    label: MQTT 토픽
    note: 시각화 12 · 명령 9 · 결과 8
  - value: "10개"
    label: 3D 장면 레이어
    note: 개별 토글 · 카메라 모드 3개
hero:
  kind: video
  src: /projects/rcs/ai.webm
  poster: /projects/rcs/ai.webp
  alt: RCS AI 탭에서 채팅으로 지시한 순회 주행
  caption: "AI 탭에서 채팅으로 지시한 순회 주행(3배속). \"burger1을 map 기준 (5.0, 0) → (5.0, -2.0) → (2.0, -2.0) → (0, 0) 순서로 경유해서 출발점으로 돌아와줘\"를 입력하면 채팅 서버의 로컬 LLM(Ollama · qwen3 8B)이 이를 경유점 4개짜리 navigate_to_poses MCP 도구 호출로 바꾸고, 로봇이 주행하는 동안 명령 전송·주행 시작·진행·완료가 하나의 타임라인에 기록된다. 이어서 상태를 물으면 ping 왕복 시간으로 답한다. 우측 장면은 같은 시각 MQTT로 수신한 지도·코스트맵·경로·스캔이다."
repo:
  href: https://github.com/reidlo5135/ros-rcs/tree/humble/develop/0.1.8
  label: GitHub
---

RCS(Robot Control System)는 AMR을 모니터링하고 제어하는 운영 콘솔이다. 로봇이 MQTT 브로커로 발행하는 지도·코스트맵·경로·LiDAR 스캔·TF·로봇 모델을 Three.js 3D 장면에 시각화하며, 같은 화면에서 경유점 주행·취소·초기 위치 설정·조이스틱 제어 명령을 전송한다.

단일 React 화면을 웹 앱과 Electron 데스크톱 앱에서 공용으로 사용한다. Electron은 창을 띄우는 얇은 데스크톱 셸 역할만 맡고, 통신과 렌더링은 모두 화면 계층에서 처리한다.

이 페이지는 Electron 버전 라인(0.1.0 ~ 0.1.8)만 다룬다. README의 토픽 목록과 폴더 구조는 0.1.0 시점 기준이므로 본문 설명은 0.1.8 코드를 기준으로 작성했다.

## 01 기획 의도

- **문제** 기존 시각화 클라이언트는 ROS 없이 브라우저에서 열리는 장점이 있었지만, 조회용 뷰어를 넘어 운영자가 ROS를 몰라도 상태를 파악하고 명령을 내릴 도구가 필요했다.
- **목표** 지도·코스트맵·경로·스캔·TF를 3D 장면으로 보고 같은 화면에서 경유점 주행·초기 위치·조이스틱 명령을 보내는 콘솔을, 브라우저와 데스크톱 앱에서 똑같이 쓰게 한다.
- **제약** 0.1.8에는 시뮬레이션 런타임, 매핑·지도 저장, 경보·명령 감사 이력, 설치 패키지, 멀티 로봇이 없고 단일 로봇 ID 접속만 지원한다.

### 무엇을 위한 콘솔인가

README에서는 기존 시각화 클라이언트의 가장 큰 장점으로 운영 화면이 ROS에 종속되지 않고 브라우저에서 바로 열린다는 점을 꼽았다. RCS는 그 장점을 계승하되 단순 조회용 뷰어를 넘어 실제 운영 도구로 발전시키는 것을 목표로 삼았다. TODO에도 운영자가 ROS를 몰라도 상태를 파악하고 명령을 내릴 수 있는 구조를 명시했다.

이에 따라 화면은 ROS에 직접 연결하지 않는다. 브라우저 내 MQTT.js가 WebSocket으로 브로커에 직접 접속하며, ROS 측 연동은 로봇에서 실행되는 MQTT 서버가 담당한다(해당 서버는 별도 저장소에 위치).

주요 사용자는 현장 운영자다. 운영자가 브라우저와 데스크톱 앱 어디서든 동일한 화면과 기능을 쓸 수 있도록 설계 원칙을 세웠다.

0.1.8 코드는 단일 페이지 콘솔 구조이며 상단 탭으로 두 모드를 전환한다.

| 모드 | 화면 구성 |
| --- | --- |
| Manual | 3단 레이아웃. 좌측 연결·명령·레이어 패널, 중앙 3D 장면, 우측 주행 상태·이벤트·조이스틱 |
| AI | 2단 레이아웃. 좌측 절반 채팅 패널, 우측 절반 동일 3D 장면 |

README에는 시뮬레이션 런타임도 목표로 기재했으나 0.1.8 시점에는 시뮬레이터 코드가 포함되어 있지 않다.

### 범위와 제약 — 아직 구현되지 않은 범위

README와 TODO 로드맵에 후속 단계로 정리되어 있으나 0.1.8에는 미포함된 항목들이다.

- **시뮬레이션 런타임.** README에 `pgm + yaml` 지도 위에서 포즈·TF·스캔을 생성하는 시뮬레이터를 목표로 명시했다(로드맵 0.3.x ~ 0.4.x). `sdk`, `map-core`, `sim-core`, `services/gateway`, `services/simulator`는 계획 목록에만 존재한다.
- **매핑 모드 및 지도 저장.** 로드맵 0.5.x 항목으로 지도 저장 토픽 이름만 사전 정의해 두었다.
- **경보 및 명령 감사 이력.** README에 이벤트 타임라인·경보·명령 감사 이력을 명시했으나 현재는 메모리에 최근 24건의 이벤트만 유지한다.
- **데스크톱 설치 패키지.** 로드맵 0.6.x 항목으로 인스톨러 패키징 설정은 없다.
- **멀티 로봇·멀티 세션 전환 및 역할별 제어.** 로드맵 0.7.x 항목으로 현재는 단일 로봇 ID 접속만 지원한다.

## 02 설계 의도

```mermaid
flowchart LR
    user["운영자"]
    subgraph appBox["RCS 운영 콘솔"]
        desktop["apps/desktop<br/>Electron 셸"]
        web["apps/web<br/>Vite 진입점"]
        ui["packages/ui<br/>화면 · 3D 장면 · MQTT 클라이언트"]
        proto["packages/protocol<br/>토픽 표"]
    end
    store[("브라우저 저장소<br/>토픽 설정")]
    broker["MQTT 브로커<br/>WebSocket"]
    robotSrv["로봇 측 MQTT 서버<br/>ROS 2 · 별도 저장소"]
    chatSrv["외부 채팅 서버<br/>WebSocket · 저장소 외부"]

    user --> desktop
    user -->|"브라우저"| web
    desktop -->|"개발 시 Vite 개발 서버, 빌드 후 dist"| web
    web --> ui
    ui --> proto
    ui <-->|"저장 · 복원"| store
    ui -->|"경유점 · 취소 · 초기 위치 · 조이스틱 · ping"| broker
    broker -->|"지도 · 코스트맵 · 경로 · 스캔 · TF · URDF · 결과"| ui
    broker <--> robotSrv
    ui <-->|"채팅 요청 · 이벤트"| chatSrv
```

- **화면은 ROS에 직접 연결하지 않는다.** 렌더러가 WebSocket으로 MQTT 브로커에 직접 접속하며, ROS 2와의 연동은 로봇 측 MQTT 서버가 맡는다. 해당 서버는 [ros-amr-navigation](/projects/ros-amr-navigation/) 저장소에 포함되어 있다.
- **Electron은 얇은 데스크톱 셸 역할만 한다.** 창 하나만 띄우며 preload나 IPC 없이 `contextIsolation`·`sandbox`가 활성화된 일반 웹 페이지로 동작한다. 개발 시에는 Vite 개발 서버를, 빌드 후에는 `apps/web/dist/index.html`을 로드해 웹과 데스크톱이 동일한 화면을 유지한다.
- **토픽 규격은 단일 표로 통합했다.** `packages/protocol`에 시각화 12개, 명령 9개, 결과 8개 토픽을 정의했으며 모두 `/amr/{robot_id}/...` 패턴을 따른다.
- **상태는 단일 페이지 컴포넌트가 관리한다.** `VizDashboardPage`가 MQTT 클라이언트, 수신 데이터, 경유점, 조이스틱 상태를 보유하고 하위 패널에 내려준다. 별도 상태 관리 라이브러리나 React Context는 쓰지 않으며, 수신 메시지는 패치로 모아 프레임마다 한 번씩 반영한다.
- **3D 장면은 온디맨드 방식으로 렌더링한다.** 상시 렌더 루프를 돌리지 않고 카메라가 움직이거나 데이터가 갱신될 때만 그리며, 입력이 바뀐 레이어만 선택적으로 재구성한다.
- **영속 저장 대상은 토픽 설정뿐이다.** 브라우저 저장소에 명령·시각화 토픽 두 묶음만 보관하며 데이터베이스나 로컬 파일 입출력은 없다.

### 결정 기록

#### 웹 공통 화면과 얇은 Electron 셸
- **결정 질문** 웹 앱과 데스크톱 앱을 어떤 구조로 함께 제공할 것인가?
- **검토 대안** Electron을 중심에 두는 `Electron-first` 구조 대신, 웹 기술로 만든 공통 화면에 Electron 셸만 씌우는 구조를 택했다.
- **선택 근거** 웹 앱은 배포와 원격 접근이 쉽고, 공통 React·Three.js 코어를 두면 두 채널의 기능 격차가 줄며, Electron을 셸로 제한하면 UI 복잡도가 늘지 않는다.
- **감수한 트레이드오프** 데스크톱 앱이 preload·IPC 없이 웹 페이지만 띄우므로 README가 데스크톱의 장점으로 꼽은 파일 접근·로컬 설정 저장은 쓰지 못하고, 토픽 설정도 브라우저 저장소에만 남는다.

#### 브라우저에서 MQTT 브로커로 직접 접속
- **결정 질문** 운영 화면이 로봇 데이터를 어떤 경로로 받고 명령을 보낼 것인가?
- **선택 근거** 화면이 ROS에 종속되지 않아야 운영자가 ROS를 몰라도 브라우저·데스크톱 어디서든 상태를 보고 명령을 내릴 수 있어, MQTT.js가 WebSocket으로 브로커에 직접 붙는다.
- **감수한 트레이드오프** ROS 2 연동은 로봇 측 MQTT 서버가 맡으므로 콘솔만으로는 동작하지 않고, 브로커와 그 서버를 따로 띄워야 한다.

#### 로봇별 제어 토픽 체계로 전환
- **결정 질문** 명령·결과 토픽 이름을 어떤 규격에 맞출 것인가?
- **검토 대안** 0.1.0은 로봇 ID 없는 공용 명령 토픽(`/amr/command/navigate_to_pose` 등 3개)을 썼고, TODO에는 `rcs/<targetKind>/<targetId>/...` 체계를 초안으로 적었다.
- **선택 근거** 실제 연동 대상인 로봇 측 MQTT 서버의 v2 제어 토픽 규격에 맞추기 위해서다. 명령 토픽에도 `{robot_id}`를 넣어 `/amr/{robot_id}/...` 패턴으로 통일하고, 결과 토픽으로 명령별 수락·거부를 돌려받는다.
- **감수한 트레이드오프** 전환 중 시각화 토픽을 `telemetry/*`로 옮겼다가 `viz/*`로 되돌리면서 저장된 토픽 설정을 옮기는 변환 코드가 남았고, README의 토픽 목록은 0.1.0 기준 그대로다.

## 03 구현 과정

| 모듈 | 하는 일 |
| --- | --- |
| `apps/desktop` | Electron 셸. 창 하나를 띄워 개발 시 Vite 개발 서버, 빌드 후 `apps/web/dist/index.html`을 연다 |
| `apps/web` | Vite 진입점. 브라우저용 화면이자 Electron이 여는 페이지 |
| `packages/ui` | 화면·3D 장면·MQTT 클라이언트. `VizDashboardPage`가 상태를 보유하고 하위 패널에 내려준다 |
| `packages/protocol` | 토픽 표. 시각화 12·명령 9·결과 8 토픽을 `/amr/{robot_id}/...` 패턴으로 정의한다 |

### 3D 장면

지도, 전역·지역 코스트맵, 전역·지역 경로, LaserScan, TF, URDF 로봇 모델, 로봇 풋프린트를 단일 3D 장면에 겹쳐 렌더링한다. 총 10개 레이어를 개별 토글할 수 있으며 고정 프레임은 `map`이다.

초기 시점은 탑다운(위에서 내려다보는) 뷰이며, 지도가 갱신되면 카메라가 지도 중심으로 이동한다. 카메라 모드는 자유 시점·로봇 추적·1인칭 시점 3가지를 지원하고 버튼 하나로 초기 시점으로 복귀할 수 있다.

로봇이 정지한 원인은 풋프린트 색상으로 표시한다. 안전 게이트에 의해 차단되면 빨간색, 코스트맵 충돌로 막히면 파란색으로 바뀌며, 차단 지점 좌표가 수신되면 해당 위치에 초록색 풋프린트를 추가로 표시한다.

<figure>
<img src="/projects/rcs/manual.webp" alt="RCS Manual 화면 — 드래그로 지정한 경유점 3개를 차례로 주행" width="2160" height="1350" loading="lazy">
<figcaption>Manual 화면 — 중앙에 상단 시점의 지도와 전역·지역 코스트맵, 경유점 3개 및 경로를 배치하고, 좌측에 연결·명령·레이어 패널, 우측에 주행 상태·이벤트·조이스틱을 구성했다. 경유점은 지도 위를 드래그해 지정했고(주황 화살표가 목표 방향), 좌측 목록에서 1번은 완료, 2번은 진행 중으로 표시된다. 로봇이 1번 경유점 (3.06, 0)에 도착해 2번 (5.05, −1.50)으로 선회하는 순간이다. 0.1.8을 로컬에서 실행하고 로봇 측에는 실제 스택(ros-amr-navigation의 내비게이션·MQTT 서버, slam_toolbox)을 연동했다. 로봇은 사무실 SLAM 지도의 벽면을 그대로 세운 Gazebo 월드 안의 TurtleBot3이며, 화면의 지도는 복도를 주행하며 새로 매핑한 결과다.</figcaption>
</figure>

### 경유점 주행과 초기 위치

`+ Add Waypoint`를 누르고 지도 위를 드래그하면 경유점이 생성된다. 클릭 지점이 위치, 드래그 방향이 로봇의 목표 방향이다. 여러 경유점을 지정한 뒤 `Send`를 누르면 `navigation/command` 토픽에 `goal_poses` 목록으로 한 번에 전송한다.

로봇의 피드백을 받아 현재 이동 중인 경유점과 통과한 경유점을 목록에 표시한다. 주행이 성공·취소·중단으로 종료되면 경로를 지우고 1.5초 후 경유점 마커도 정리한다. `Cancel` 버튼은 `navigation/cancel`을 발행한다.

`Init Pose` 역시 동일한 드래그 방식으로 지도 위에 위치와 방향을 지정해 `pose/set` 명령을 전송하며, 처리 결과는 이벤트 목록에 표시된다.

### 조이스틱

화면의 가상 조이스틱을 조작하는 동안 프레임 갱신 주기에 맞춰 `motion/command`로 `linear_x`·`angular_z`를 전송한다. 상한은 0.18 m/s, 1.2 rad/s이며, 중앙 부근의 미세 조작성을 높이기 위해 1.35제곱 곡선을 적용했다. 조작을 놓으면 정지 명령(0)을 한 번 전송한다.

### 연결 상태와 이벤트

좌측 상단에 브로커 주소와 로봇 ID를 입력해 연결한다. 연결 중에는 2.5초마다 ping을 보내 왕복 지연 시간(RTT)을 측정하고 상단 신호 막대 4칸과 ms 수치를 갱신한다. 상단 바에는 배터리, 현재 위치, 연결 상태도 함께 표시한다.

우측 주행 상태 패널은 동작 상태, 남은 거리, 방향, 목표 상태, 차단 원인을 표시하며 이벤트 목록은 최근 24건을 보관한다.

### 토픽 설정

명령 토픽 9개와 시각화 토픽 12개를 설정 모달에서 변경할 수 있다. 토픽 이름의 `{robot_id}` 자리표시자는 접속한 로봇 ID로 자동 치환된다. 변경 사항은 브라우저 저장소에 유지되어 재실행 후에도 그대로 적용되며, 시각화 토픽을 변경할 때는 브로커 연결을 끊지 않고 구독만 동적으로 교체한다.

### AI 채팅

상단 탭을 AI로 전환하면 채팅 패널이 열린다. 자연어 요청을 WebSocket으로 외부 채팅 서버에 전송하고, 서버가 반환하는 응답과 주행 이벤트를 하나의 타임라인에 누적 표시한다. 선택한 모델 제공자(Claude·ChatGPT·Ollama)는 이름만 요청과 함께 서버로 전달한다.

채팅 패널이 로봇에 직접 명령을 내리지는 않는다. LLM 호출과 로봇 제어 명령 실행은 모두 서버 측에서 처리한다. 우측 3D 장면은 MQTT 구독을 그대로 유지하므로, 누가 보낸 목표든 로봇의 경로와 위치를 실시간으로 확인할 수 있다.

<figure>
<img src="/projects/rcs/ai-chat.webp" alt="RCS AI 탭 — 채팅으로 지시한 순회 주행의 진행" width="2160" height="1350" loading="lazy">
<figcaption>AI 탭 — 채팅창에 "burger1을 map 기준 (2.5, 0) → (5.0, 0) → (5.0, -2.0) → (2.0, -2.0) 순서로 경유해서 한 바퀴 돌아줘"라고 입력하면 채팅 서버의 로컬 LLM(Ollama · qwen3 8B)이 경유점 4개짜리 주행 명령으로 바꾸고, 명령 전송·주행 시작·진행이 지시 아래 하나의 타임라인에 기록된다. 주행 진행은 초당 여러 번 들어오지만 한 줄로 갱신해 지시가 화면에서 밀려나지 않게 했다. 로봇이 (5.0, 0)을 돌아 3번째 경유점 (5.0, −2.0)으로 이동하는 중이다. 위 Manual 화면과 동일한 실제 스택 및 사무실 월드에서 촬영했다.</figcaption>
</figure>

### 실행 환경

| 항목 | 내용 |
| --- | --- |
| 형태 | ROS 패키지가 아니다. `package.xml`이나 launch 파일이 없는 npm 워크스페이스 모노레포이며, ROS 2 Humble은 브랜치 이름과 README의 선택 연동 항목에만 등장한다 |
| 실행 화면 | Electron 33 데스크톱 창 또는 동일한 웹 브라우저 화면 (저장소 스크린샷은 Windows Electron 창 기준) |
| 언어·라이브러리 | TypeScript 5(`strict`), React 18.3, Three.js 0.173, MQTT.js 5 |
| 빌드 | Vite 5. 워크스페이스 패키지가 TypeScript 소스를 그대로 export하고 Vite가 한 번에 번들링한다 |
| 개발 실행 | `npm install` 후 `npm run dev`. `wait-on`이 Vite 개발 서버(5173 포트) 기동을 기다린 뒤 Electron을 실행한다 |
| 배포 빌드 | `npm run build`가 `apps/web/dist`를 생성하며, Electron은 개발 서버 URL 환경 변수가 없을 때 해당 `index.html`을 연다 |
| 대상 로봇 | 기본 로봇 ID는 `burger1`이며 구형 접두어 `turtlebot3`를 자동 변환한다. 기본 대상은 TurtleBot3 Burger다 |
| 로봇 측 의존성 | MQTT 브로커와 로봇 측 MQTT 서버가 별도로 필요하며, AI 탭 사용 시 외부 채팅 서버가 추가로 필요하다 |
| 정적 검사 | `npm run typecheck` (`tsc --noEmit`). 자동화 테스트는 미구성 |

### 마일스톤

- **04-10 · 0.1.0** — 첫 커밋. `apps/desktop`·`apps/web`·`packages/protocol`·`packages/scene3d`·`packages/ui` 5개 워크스페이스와 README·TODO·CHANGELOG 구성
- **04-13 · 0.1.4** — 다중 경유점 주행 및 경유점별 진행률 표시, 1인칭·추적 카메라 추가
- **04-14 · 0.1.6** — 로봇 측 MQTT 서버 v2 제어 토픽(`navigation/command`, `pose/set`, 결과 토픽, ping)으로 전환, 조이스틱을 `motion/command`로 변경
- **04-24 · 0.1.8** — 외부 채팅 서버 WebSocket 연동, 상단 탭 이름을 Manual·AI로 변경
- **04-28 ~ 29 · 0.2.x** — 이후 Godot 4 기반 재작성 작업으로 이행

<details>
<summary>전체 타임라인 (9개 항목)</summary>

| 날짜 | 버전 | 내용 |
| --- | --- | --- |
| 2026-04-10 | 0.1.0 | 첫 커밋. `apps/desktop`·`apps/web`·`packages/protocol`·`packages/scene3d`·`packages/ui` 5개 워크스페이스와 README·TODO·CHANGELOG 구성 |
| 04-10 | 0.1.1 | 화면 코드를 `features/viz` 아래 layout·panels·scene·hooks·pages·styles로 구조화, 패널명을 Command·Visualization으로 정리 |
| 04-10 | 0.1.2 | `scene3d` 패키지를 `packages/ui`로 통합 |
| 04-13 | 0.1.4 | 다중 경유점 주행 및 경유점별 진행률 표시, 1인칭·추적 카메라 추가 (0.1.3은 별도 브랜치 없이 버전만 증가) |
| 04-13 | 0.1.5 | 점유 격자를 `DataTexture`로 렌더링하고 스캔 버퍼 인플레이스 갱신 및 프레임 조회 캐시로 렌더링 최적화 |
| 04-14 | 0.1.6 | 로봇 측 MQTT 서버 v2 제어 토픽(`navigation/command`, `pose/set`, 결과 토픽, ping)으로 전환, 조이스틱을 `motion/command`로 변경, TF·스캔 프레임 처리 수정 |
| 04-24 | 0.1.7 | AI 채팅 화면 및 상단 MCP 탭 추가 (네트워크 연동 전 정적 목업 응답) |
| 04-24 | 0.1.8 | 외부 채팅 서버 WebSocket 연동, 상단 탭 이름을 Manual·AI로 변경 |
| 04-28 ~ 29 | 0.2.x | 이후 Godot 4 기반 재작성 작업으로 이행 |

</details>

버전마다 별도 브랜치(`humble/develop/<버전>`)를 운용했으며 Git 태그는 없다. CHANGELOG는 0.1.2까지 기록되어 있고 `package.json` 버전은 0.1.6에 머물러 있다.

### 규모

0.1.8 브랜치의 마지막 커밋(2026-04-24) 기준으로 집계한 수치다.

- **커밋** 22개, 커밋일 4일. 유형별: fix 8·feat 6·refactor 3·docs 3·perf 1·chore 1.
- **워크스페이스** 4개 — `apps/desktop`, `apps/web`, `packages/protocol`, `packages/ui`.
- **파일** 52개.
- **TypeScript** — `.tsx` 18개 5,646줄, `.ts` 6개 377줄. 주요 파일: 3D 장면 `SceneViewport.tsx` 2,624줄, 페이지 `VizDashboardPage.tsx` 1,711줄, 채팅 패널 `MCPChatPanel.tsx` 606줄.
- **기타 코드** — Electron 메인 프로세스 `main.mjs` 61줄, CSS 2개 4,338줄.
- **MQTT 토픽** 29개 — 시각화 12, 명령 9, 결과 8 (코드에서 실제 발행하는 명령 토픽은 5개).
- **3D 장면** — 개별 토글 레이어 10개, 카메라 모드 3개.
- **화면** — 모드 2개(Manual·AI), 설정 모달 3개.
- **테스트** 0개.

## 내 역할

단독으로 진행한 프로젝트이며 모든 커밋의 작성자다. 버전마다 브랜치를 분기해 개발했고, 0.1.0 ~ 0.1.2는 하루(04-10), 0.1.4 ~ 0.1.6은 이틀(04-13 ~ 14), AI 채팅 두 버전은 04-24 하루 만에 구현했다.

전체 커밋 22개 중 6개에 Claude 공동 작성 표시가 있다(1인칭 카메라, v2 제어 토픽 전환, TF 처리 수정 2건, 주행 종료 시 경로 초기화, README 이미지 경로 — 모두 04-13 ~ 14 커밋).

[//]: # "채울 것: 이 콘솔을 만든 계기, 직접 정한 것과 Claude 에게 맡긴 것의 경계, Electron 줄을 접고 다시 쓰기로 한 이유"

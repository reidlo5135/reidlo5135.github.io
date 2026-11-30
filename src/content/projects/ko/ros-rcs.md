---
title: ros-rcs
summary: MQTT 브로커에 WebSocket 으로 바로 붙어 AMR 의 지도 · 코스트맵 · 경로 · LiDAR 스캔 · TF 를 3D 장면에 그리고, 경유점 주행 · 초기 위치 · 조이스틱 명령을 보내는 운영 콘솔. React 화면 하나를 웹 앱과 Electron 앱이 함께 쓰고, AI 탭에는 채팅 패널이 있다.
period: 2026-04
role: 혼자 설계 · 구현, 일부 Claude Code 와 함께
kind: personal
stack: [React 18, TypeScript, Three.js, Vite, Electron 33, MQTT.js, WebSocket, MCP (TypeScript SDK), Ollama, Zod, npm workspaces]
order: 10
category: application
links:
  - label: GitHub (Electron 0.1.8)
    href: https://github.com/reidlo5135/ros-rcs/tree/humble/develop/0.1.8
tab: 개요
---

RCS(Robot Control System)는 AMR 을 지켜보고 움직이는 운영 콘솔이다. 로봇이 MQTT 브로커로 내보내는 지도, 코스트맵, 경로, LiDAR 스캔, TF, 로봇 모델을 Three.js 3D 장면에 그린다. 같은 화면에서 경유점 주행, 취소, 초기 위치, 조이스틱 명령을 보낸다.

React 화면 하나를 웹 앱과 Electron 데스크톱 앱이 함께 쓴다. Electron 은 창을 띄우는 껍데기일 뿐이고, 통신과 그리기는 모두 화면 쪽에서 한다.

이 페이지는 Electron 줄(0.1.0 ~ 0.1.8)만 다룬다. README 의 토픽 목록과 폴더 구조는 0.1.0 무렵의 것이라, 설명은 0.1.8 코드를 따랐다.

<figure>
<video src="/projects/rcs/drive.webm" poster="/projects/rcs/drive.webp" width="1440" height="900" controls muted loop playsinline autoplay preload="metadata"></video>
<figcaption>Manual 화면에서 본 주행(8배속). 로봇은 사무실 Gazebo 월드의 원점에서 출발하고, <code>slam_toolbox</code> 가 지도를 처음부터 그려 가는 동안 0.5 m 앞으로 나간 뒤 경유점 일곱 개로 복도 한 바퀴를 돈다. 목표는 스택의 <code>/navigate_to_pose</code> 액션으로 보냈고, 화면은 MQTT 로 받은 지도 · 코스트맵 · 경로 · 스캔 · 주행 상태를 그대로 그린다.</figcaption>
</figure>

<figure>
<img src="/projects/rcs/manual.webp" alt="RCS Manual 화면" width="2160" height="1350" loading="lazy">
<figcaption>Manual 화면 — 가운데에 위에서 내려다본 지도와 전역 · 지역 코스트맵, 경유점 세 개와 전역 · 지역 경로, 왼쪽에 연결 · 명령 · 레이어 패널, 오른쪽에 주행 상태 · 이벤트 · 조이스틱. 0.1.8 을 로컬에서 띄우고, 로봇 쪽은 실제 스택 — ros-amr-navigation 의 내비게이션과 MQTT 서버, slam_toolbox — 을 붙였다. 로봇은 사무실 SLAM 지도의 벽을 그대로 세운 Gazebo 월드 안의 TurtleBot3 이고, 화면의 지도는 그 로봇이 복도를 돌며 새로 그린 것이다. 경유점 네 개로 복도 한 바퀴를 실제로 주행하는 중에 찍었다.</figcaption>
</figure>

## 무엇을 위한 콘솔인가

README 는 이전 시각화 클라이언트의 가장 큰 장점으로, 운영 화면이 ROS 에 묶이지 않고 브라우저에서 바로 열린다는 점을 꼽는다. RCS 는 그 장점을 이어받되, 보기만 하는 클라이언트가 아니라 운영 도구가 되는 것을 목표로 했다. TODO 에는 운영자가 ROS 를 몰라도 상태를 읽고 명령을 보낼 수 있는 구조를 적었다.

그래서 화면이 ROS 에 붙지 않는다. 브라우저 안에서 MQTT.js 로 브로커에 WebSocket 으로 접속한다. ROS 쪽 일은 로봇에서 도는 MQTT 서버가 맡는다. 그 서버는 이 저장소에 없다.

쓰는 사람은 운영자다. README 는 운영자가 브라우저와 데스크톱 앱에서 같은 화면과 기능을 쓰는 것을 원칙으로 적었다.

0.1.8 의 코드는 페이지 하나짜리 콘솔이다. 위쪽 탭으로 두 모드를 오간다.

| 모드 | 화면 |
| --- | --- |
| Manual | 세 칸. 왼쪽은 연결 · 명령 · 레이어, 가운데는 3D 장면, 오른쪽은 주행 상태 · 이벤트 · 조이스틱 |
| AI | 두 칸. 왼쪽 절반은 채팅 패널, 오른쪽 절반은 같은 3D 장면 |

README 는 시뮬레이션 런타임도 목표로 적었다. 0.1.8 까지 시뮬레이터 코드는 없다.

## 주요 기능

### 3D 장면

지도, 전역 · 지역 코스트맵, 전역 · 지역 경로, LaserScan, TF, URDF 로봇 모델, 로봇 풋프린트를 한 장면에 겹쳐 그린다. 레이어 10개를 하나씩 켜고 끈다. 고정 프레임은 `map` 이다.

처음에는 위에서 내려다보는 시점이다. 지도가 바뀌면 카메라가 지도 가운데로 간다. 카메라는 자유 시점, 로봇 따라가기, 1인칭 시점 세 가지이고, 버튼 하나로 처음 시점으로 돌아온다.

풋프린트 색으로 로봇이 왜 멈췄는지 보여 준다. 안전 게이트에 막히면 빨강, 코스트맵에 막히면 파랑이다. 막힌 위치가 오면 그 자리에 초록 풋프린트를 하나 더 그린다.

### 경유점 주행과 초기 위치

`+ Add Waypoint` 를 누르고 지도 위를 끌면 경유점이 하나 생긴다. 누른 곳이 위치, 끈 방향이 로봇의 방향이다. 여러 개를 놓고 `Send` 를 누르면 `navigation/command` 하나에 `goal_poses` 목록으로 보낸다.

로봇이 보내는 피드백으로 지금 가는 경유점과 지난 경유점을 목록에 표시한다. 성공 · 취소 · 중단으로 끝나면 경로를 지우고, 1.5초 뒤 경유점도 지운다. `Cancel` 은 `navigation/cancel` 을 보낸다.

`Init Pose` 를 누르고 지도 위를 끌면 같은 방식으로 `pose/set` 을 보낸다. 결과는 이벤트 목록에 뜬다.

### 조이스틱

화면의 가상 조이스틱을 밀고 있는 동안 화면이 새로 그려질 때마다 `motion/command` 로 `linear_x` · `angular_z` 를 보낸다. 상한은 0.18 m/s, 1.2 rad/s 다. 가운데 근처는 덜 민감하도록 1.35 제곱 곡선을 쓴다. 손을 떼면 0 을 한 번 보낸다.

### 연결 상태와 이벤트

왼쪽 위에 브로커 주소와 로봇 ID 를 넣고 연결한다. 연결 중에는 2.5초마다 ping 을 보내고 왕복 시간으로 위쪽 신호 막대 4칸과 ms 값을 채운다. 위쪽에는 배터리, 현재 위치, 연결 상태도 있다.

오른쪽 주행 상태 패널은 동작, 남은 거리, 방향, 목표 상태, 막힌 원인을 보여 준다. 이벤트 목록은 최근 24개를 남긴다.

### 토픽 설정

명령 토픽 9개와 시각화 토픽 12개를 설정 모달에서 바꾼다. 토픽 이름에는 `{robot_id}` 자리가 있고, 접속한 로봇 ID 로 바뀐다. 바꾼 값은 브라우저 저장소에 남아 다시 켜도 그대로다. 시각화 토픽을 바꾸면 연결을 끊지 않고 구독만 바꾼다.

### AI 채팅

위쪽 탭을 AI 로 바꾸면 채팅 패널이 열린다. 자연어 요청을 외부 채팅 서버로 WebSocket 을 통해 보내고, 서버가 보내는 답과 주행 이벤트를 한 타임라인에 쌓는다. 모델 제공자(Claude · ChatGPT · Ollama)는 고른 이름만 서버로 함께 간다.

채팅 패널은 로봇에 직접 명령하지 않는다. LLM 호출과 로봇 명령은 서버 쪽 일이다. 오른쪽 장면은 MQTT 구독을 그대로 유지해, 누가 보낸 목표든 로봇의 경로와 위치를 보여 준다. 자세한 흐름은 AI 탭에 정리했다.

<figure>
<img src="/projects/rcs/ai.webp" alt="RCS AI 탭 — 채팅으로 내린 주행 명령과 주행 이벤트" width="2160" height="1350" loading="lazy">
<figcaption>AI 탭 — 채팅에 "burger1 을 map 기준 x=3.0, y=0 으로 보내줘" 라고 쓰면, 채팅 서버가 로컬 LLM(Ollama · qwen3 8B)으로 명령을 해석해 로봇에 주행 목표를 보내고, 명령 전송 · 주행 시작 · 남은 거리 · 완료가 같은 타임라인에 쌓인다. 오른쪽 장면은 사무실 복도와 로봇이 지나간 경로. 위 Manual 화면과 같은 실제 스택 · 같은 사무실 월드에 붙여 찍었다.</figcaption>
</figure>

## 한눈에 보는 구조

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
    robotSrv["로봇 쪽 MQTT 서버<br/>ROS 2 · 다른 저장소"]
    chatSrv["외부 채팅 서버<br/>WebSocket · 이 저장소 밖"]

    user --> desktop
    user -->|"브라우저"| web
    desktop -->|"개발 때 Vite 개발 서버, 빌드 후 dist"| web
    web --> ui
    ui --> proto
    ui <-->|"저장 · 복원"| store
    ui -->|"경유점 · 취소 · 초기 위치 · 조이스틱 · ping"| broker
    broker -->|"지도 · 코스트맵 · 경로 · 스캔 · TF · URDF · 결과"| ui
    broker <--> robotSrv
    ui <-->|"채팅 요청 · 이벤트"| chatSrv
```

- **화면은 ROS 에 붙지 않는다.** 렌더러가 MQTT 브로커에 WebSocket 으로 직접 붙는다. ROS 2 와 이어 주는 것은 로봇 쪽 MQTT 서버다. 그 서버는 [ros-amr-navigation](/projects/ros-amr-navigation/) 저장소에 있다.
- **Electron 은 껍데기다.** 창 하나만 띄운다. preload 도 IPC 도 없고, 렌더러는 `contextIsolation` · `sandbox` 를 켠 보통 웹 페이지다. 개발 때는 Vite 개발 서버를, 빌드 후에는 `apps/web/dist/index.html` 을 연다. 그래서 웹과 데스크톱이 같은 화면이다.
- **토픽은 표 하나에 모았다.** `packages/protocol` 에 시각화 12개, 명령 9개, 결과 8개 토픽이 있다. 모두 `/amr/{robot_id}/...` 꼴이다.
- **상태는 페이지 하나가 가진다.** `VizDashboardPage` 가 MQTT 클라이언트, 받은 데이터, 경유점, 조이스틱 값을 들고 패널에 내려 준다. 상태 관리 라이브러리와 React Context 는 쓰지 않는다. 받은 메시지는 패치로 모았다가 화면 프레임마다 한 번만 반영한다.
- **3D 장면은 필요할 때만 그린다.** 렌더 루프를 돌리지 않는다. 카메라를 움직이거나 데이터가 바뀔 때 그리고, 입력이 바뀐 레이어만 다시 만든다.
- **저장하는 것은 토픽 설정뿐이다.** 브라우저 저장소에 명령 · 시각화 토픽 두 묶음을 둔다. 데이터베이스와 파일 읽기 · 쓰기는 없다.

## 실행 환경

| 항목 | 내용 |
| --- | --- |
| 형태 | ROS 패키지가 아니다. `package.xml` 도 launch 파일도 없는 npm 워크스페이스 모노레포다. ROS 2 Humble 은 브랜치 이름과 README 의 선택 연동 항목에만 나온다 |
| 실행 화면 | Electron 33 데스크톱 창, 또는 같은 화면을 연 웹 브라우저. 저장소의 스크린숏은 Windows 의 Electron 창이다 |
| 언어 · 라이브러리 | TypeScript 5 (`strict`), React 18.3, Three.js 0.173, MQTT.js 5 |
| 빌드 | Vite 5. 워크스페이스 패키지는 TypeScript 소스를 그대로 내보내고, Vite 가 한 번에 컴파일한다 |
| 개발 실행 | `npm install` 뒤 `npm run dev`. Vite 개발 서버(5173 포트)가 뜨기를 `wait-on` 이 기다렸다가 Electron 을 띄운다 |
| 배포 빌드 | `npm run build` 가 `apps/web/dist` 를 만든다. Electron 은 개발 서버 주소 환경 변수가 없으면 그 `index.html` 을 연다 |
| 대상 로봇 | 기본 로봇 ID 는 `burger1` 이고, 옛 토픽 접두어 `turtlebot3` 를 지금 꼴로 바꿔 준다. 기본값은 TurtleBot3 Burger 를 가리킨다 |
| 로봇 쪽 | MQTT 브로커와 로봇 쪽 MQTT 서버가 따로 있어야 한다. AI 탭은 외부 채팅 서버가 따로 있어야 한다 |
| 검사 | `npm run typecheck` (`tsc --noEmit`). 테스트는 없다 |

## 타임라인

| 날짜 | 버전 | 내용 |
| --- | --- | --- |
| 2026-04-10 | 0.1.0 | 첫 커밋. `apps/desktop` · `apps/web` · `packages/protocol` · `packages/scene3d` · `packages/ui` 다섯 워크스페이스와 README · TODO · CHANGELOG |
| 04-10 | 0.1.1 | 화면 코드를 `features/viz` 아래 layout · panels · scene · hooks · pages · styles 로 나눔. 패널 이름을 Command · Visualization 으로 |
| 04-10 | 0.1.2 | `scene3d` 패키지를 `packages/ui` 에 합침 |
| 04-13 | 0.1.4 | 여러 경유점 주행과 경유점별 진행 표시, 1인칭 · 따라가기 카메라. 0.1.3 은 브랜치 없이 버전만 올렸다 |
| 04-13 | 0.1.5 | 점유 격자를 `DataTexture` 로 그림. 스캔 버퍼를 제자리에서 고치고 프레임 조회를 캐시하는 렌더링 최적화 |
| 04-14 | 0.1.6 | 로봇 쪽 MQTT 서버의 v2 제어 토픽(`navigation/command`, `pose/set`, 결과 토픽, ping)으로 옮김. 조이스틱을 `motion/command` 로. TF · 스캔 프레임 처리 수정 |
| 04-24 | 0.1.7 | AI 채팅 화면. 위쪽 탭에 MCP 가 생김. 네트워크 없이 정해진 답을 하는 목업 |
| 04-24 | 0.1.8 | 채팅을 외부 채팅 서버의 WebSocket 에 연결. 탭 이름을 Manual · AI 로 |
| 04-28 ~ 29 | 0.2.x | 이후 프로젝트는 Godot 4 로 다시 쓰는 작업으로 이어졌다 |

브랜치는 버전마다 하나(`humble/develop/<버전>`)이고 태그는 없다. CHANGELOG 는 0.1.2 까지 적혀 있고, `package.json` 버전은 0.1.6 에 머물러 있다.

## 규모

0.1.8 브랜치의 마지막 커밋(2026-04-24) 기준으로 센 값이다.

- **커밋** 22개, 커밋한 날 4일. 종류별로 fix 8 · feat 6 · refactor 3 · docs 3 · perf 1 · chore 1.
- **워크스페이스** 4개 — `apps/desktop`, `apps/web`, `packages/protocol`, `packages/ui`.
- **파일** 52개.
- **TypeScript** — `.tsx` 18개 5,646줄, `.ts` 6개 377줄. 큰 파일은 3D 장면 `SceneViewport.tsx` 2,624줄, 페이지 `VizDashboardPage.tsx` 1,711줄, 채팅 패널 `MCPChatPanel.tsx` 606줄.
- **그 밖의 코드** — Electron 메인 프로세스 `main.mjs` 61줄, CSS 2개 4,338줄.
- **MQTT 토픽** 29개 — 시각화 12, 명령 9, 결과 8. 코드가 실제로 보내는 명령 토픽은 5개다.
- **장면** — 켜고 끄는 레이어 10개, 카메라 모드 3개.
- **화면** — 모드 2개(Manual · AI), 설정 모달 3개.
- **테스트** 0개.

## 아직 없는 것

README 와 TODO 로드맵에 다음 단계로 적혀 있고, 0.1.8 에는 없는 것들이다.

- **시뮬레이션 런타임.** README 는 `pgm + yaml` 지도 위에서 포즈 · TF · 스캔을 내는 시뮬레이터를 목표로 적었다(로드맵 0.3.x ~ 0.4.x). `sdk`, `map-core`, `sim-core`, `services/gateway`, `services/simulator` 는 계획 목록에만 있다.
- **매핑 모드와 지도 저장.** 로드맵 0.5.x. 지도 저장 토픽은 이름만 정해 두었다.
- **경보와 명령 감사 이력.** README 는 이벤트 타임라인, 경보, 명령 감사 이력을 적었다. 지금 이벤트 목록은 메모리에 최근 24개만 둔다.
- **데스크톱 설치 패키지.** 로드맵 0.6.x. 설치 파일을 만드는 설정은 없다.
- **여러 로봇 · 여러 세션 전환, 역할별 제어.** 로드맵 0.7.x. 지금은 로봇 ID 하나에 접속한다.

## 내 역할

혼자 한 프로젝트다. 커밋 작성자는 나 하나다. 버전마다 브랜치를 따서 그 위에 커밋했다. 0.1.0 ~ 0.1.2 는 하루(04-10)에, 0.1.4 ~ 0.1.6 은 이틀(04-13 ~ 14)에, AI 채팅 두 버전은 04-24 하루에 나왔다.

커밋 22개 가운데 6개에 Claude 공동 작성 표시가 있다. 1인칭 카메라, v2 제어 토픽으로 옮기기, TF 처리 두 건, 주행이 끝날 때 경로 지우기, README 그림 경로다. 모두 04-13 ~ 14 의 커밋이다.

[//]: # "채울 것: 이 콘솔을 만든 계기, 직접 정한 것과 Claude 에게 맡긴 것의 경계, Electron 줄을 접고 다시 쓰기로 한 이유"

## 돌아보며

[//]: # "채울 것: 배운 것, 다시 한다면 다르게 할 것"

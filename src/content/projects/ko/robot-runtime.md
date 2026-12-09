---
title: "Robot Runtime API (VRR · PRR)"
summary: RES 아래에서 로봇 한 대마다 붙는 로봇 쪽 런타임 서버. VRR은 Gazebo 시뮬레이션 로봇을 REST·WebSocket·MQTT로 여는 C++17·ROS 2 서버이고, PRR은 엠엑스온이 구매한 B사 AMR을 열 .NET 9 서버다. PRR은 VRR 계약의 부분집합에 실물 전용 확장을 더하도록 설계했고, 지금은 설계 문서·API 명세와 계약 타입 뼈대까지다.
period: 2026-08 ~
role: 실무 프로젝트 — (주)엠엑스온 (VRR · PRR 기획·설계, Claude Code와 협업 구현)
kind: work
stack: [C++17, ROS 2 Jazzy, Nav2, Gazebo, Boost.Beast, PostgreSQL, Redis, Kafka, MQTT, Docker, .NET 9, ASP.NET Core, xUnit]
order: 13
links: []
tagline: 시뮬레이션·실물 로봇을 같은 API로 다루기 위한 로봇 쪽 런타임 서버
contribution: VRR 서버·이미지 내용 단독 개발(컨테이너 배포·네트워크는 DevOps), PRR 설계·API 명세
kpis:
  - value: "581"
    label: VRR 커밋
    note: 이 저장소 기준 · 2026-08-10 ~ 11-11
  - value: "93개"
    label: VRR REST 엔드포인트
    note: 옛 경로 안내(410) 6개 제외 · GET 51 · POST 27 · PATCH 11 · DELETE 4
  - value: "6대"
    label: 한 호스트에서 동시에 돌린 시뮬레이션 로봇
    note: 2026-10-23 ~ 10-29 · 로봇 1대 = 컨테이너 1개
  - value: "8편"
    label: PRR 설계 문서
    note: API 계약·명세 포함 · 2026-12-09 커밋
hero:
  kind: image
  src: /projects/robot-runtime/vrr-prr.webp
  alt: "VRR | PRR 구성도 — RES 아래 시뮬레이션 로봇 런타임과 실물 로봇 런타임"
  caption: "RES(GUI · 관리 서버) 아래 로봇 쪽 런타임 두 갈래. VRR은 로봇 1대마다 컨테이너 1개에 ROS 2 · Nav2와 그 로봇만의 Gazebo 월드를 함께 띄운다. PRR은 엠엑스온이 구매한 B사 AMR을 열 ASP.NET Core 서버와 H/W Abstraction C++ SDK로 설계했고, 점선은 아직 없는 연결이다."
---

[//]: # "채울 것: 시연 영상 1 — RES 화면에서 VRR API로 시뮬레이션 로봇을 조종하는 장면 (녹화 뒤)"
[//]: # "채울 것: 시연 영상 2 — B사 로봇을 PRR로 제어하는 장면 (서버와 C++ SDK를 엮고 현장 시험을 마친 뒤)"

(주)엠엑스온에서 맡은 로봇 쪽 런타임 서버 두 개다. VRR(Virtual Robot Runtime)은 Gazebo와 연동되는 시뮬레이션 로봇 서버다. PRR(Physical Robot Runtime)은 엠엑스온이 구매한 B사 AMR을 제어할 서버다. 우리 로봇 소프트웨어와 제어기를 이 로봇으로 연구·실증한다.

GUI와 관리 서버는 [RES](/projects/res/)가 맡고, 이 페이지는 그 아래 로봇 쪽이다.

## 01 기획 의도

- **문제** RES 관리 서버는 로봇에 명령하지 않는다. 그래서 로봇을 움직이는 요청을 마지막으로 거르는 일은 로봇 쪽 서버가 맡아야 한다. 시뮬레이션 로봇과 실물 로봇이 서로 다른 API를 쓰면 화면도 두 벌이 된다.
- **목표** 로봇 한 대에 런타임 하나를 붙인다. 실물 런타임(PRR)이 시뮬레이션 런타임(VRR) 계약의 부분집합에 실물 전용 확장을 더해 내서, RES가 둘을 같은 방식으로 다루게 한다.
- **제약** 실물 로봇의 안전 판단은 장치에 가장 가까운 H/W Abstraction C++ SDK에 둔다. PRR은 아직 실물 로봇을 상대로 돌지 않는다.

### 무엇을 위한 서버인가

VRR은 ROS 2 로봇을 HTTP·WebSocket·MQTT로 감싸 밖에서 다룰 수 있게 하는 계층이다. rcl 통신은 따로 둔 SDK가 맡고, 서버는 그 SDK로 로봇을 다루면서 프로토콜과 기록을 맡는다. 서버 하나가 로봇 한 대를 맡는다. 로봇 id가 없거나 형식에 맞지 않으면 core가 뜨지 않는다.

VRR은 RES와 같은 시기에 만들었지만 작업 저장소는 따로다. RES 관리 서버는 VRR에서 읽기만 한다. 5초마다 생존과 신원을 묻고, 최근 초기 위치와 최근 주행 한 건, 주행 설정 지문을 읽는다. 주행 기록 DB도 읽기 전용으로 쓴다. 명령은 보내지 않는다.

실물 로봇은 엠엑스온이 구매한 B사 AMR이다. PRR은 RES 쪽 계약을 내는 ASP.NET Core 서버와, 장치를 다루는 H/W Abstraction C++ SDK 두 층으로 설계했다. 이 로봇을 시뮬레이션 로봇과 같은 방식으로 RES에 여는 것이 목표다.

### 범위와 제약 — 아직 없는 것

- **PRR 서버 본체.** 계약 타입과 시험만 커밋했다. 호스트에는 경로가 하나도 없고, 계약 포트(REST·스트림)도 아직 열지 않는다. RES에 붙여 본 적도 없다.
- **실물 LiDAR 경로.** 실물 `/scan` 경로 코드가 없다. 실물에서 SLAM과 Nav2를 막는 가장 큰 빈칸이다.
- **H/W Abstraction C++ SDK.** 설계 단계다. 코드는 아직 없다.
- **실물 로봇 접근 제어.** 다음 단계다.

## 02 설계 의도

```mermaid
flowchart TB
    user["운영자 · 엔지니어"]
    subgraph resBox["RES"]
        app("GUI")
        server("RES 관리 서버")
    end
    subgraph simBox["VRR · 시뮬레이션 로봇 (로봇 1대 = 컨테이너 1개)"]
        subgraph c1["컨테이너 · 로봇 한 대"]
            vcore("VRR core · REST · 주행 기록 · Nav2 지휘")
            vstream("VRR stream · WebSocket · MQTT")
            vros["ROS 2 · Nav2 · 그 로봇만의 Gazebo 월드"]
        end
        cn["다음 로봇의 컨테이너 …"]
    end
    rundb[("VRR 주행 기록 DB")]
    subgraph realBox["PRR · 실물 로봇 (엠엑스온이 구매한 B사 AMR)"]
        subgraph pc["로봇 Windows PC"]
            prr("PRR · ASP.NET Core 서버 (뼈대)")
            hal("H/W Abstraction C++ SDK · 안전 판단 (설계)")
        end
        dev["CAN 드라이브 · BMS · IMU · 원격 I/O"]
    end

    user --> app
    app -->|"플리트 · 월드"| server
    app -->|"명령 · 경로 · 이력"| vcore
    app <-->|"지도 · 포즈 · cmd_vel"| vstream
    server -->|"읽기만 · 생존 · 신원"| vcore
    server -->|"읽기 전용"| rundb
    vcore --> rundb
    vcore <-->|"중계 토픽 · 녹화 서비스"| vstream
    vcore --- vros
    vstream --- vros
    app -.->|"부분집합 계약 + 실물 확장 "| prr
    prr -.->|"연동"| hal
    hal --- dev
```

- **위는 RES, 아래는 로봇 쪽 서버다.** GUI는 로봇 쪽 서버에 직접 붙어 명령과 스트림을 주고받는다. RES 관리 서버는 로봇 쪽에서 읽기만 한다.
- **시뮬레이션 로봇은 컨테이너 하나에 한 대다.** 컨테이너 안에 VRR, ROS 2·Nav2, 그 로봇만의 Gazebo 월드가 같이 뜬다.
- **실물 로봇에서는 PRR 서버가 C++ SDK 위에 서도록 설계했다.** 안전 값과 정지 판단은 C++ SDK에 둔다. 점선은 아직 없는 연결이다.

### VRR | PRR — 시뮬레이션 선 검증과 실물 제어

RES 아래에서 로봇을 맡는 서버는 두 갈래로 나눠 설계했다.

RES는 로봇을 HTTP 주소와 WebSocket 주소 한 쌍으로 등록한다. 5초마다 `identity`를 물어 로봇이 살아 있는지, 어느 로봇인지 확인한다. 로봇 id를 넣은 경로 접두어가 통하는 로봇이면 그 방식을 기억하고, 명령 주소와 스트림 주소에 그 접두어를 붙여 조립한다.

PRR은 이 계약의 부분집합을 같은 경로·JSON 필드·오류 본문·스트림 봉투로 말하도록 설계 중이다. 그래서 같은 GUI와 시나리오를 먼저 시뮬레이션 로봇에서 돌려 보고, 그다음 주소만 실물 로봇으로 바꿔 붙이는 순서를 목표로 한다. 지금까지 이 순서에서 실제로 돌려 본 쪽은 시뮬레이션뿐이다. PRR은 설계 문서·API 명세와 계약 타입 뼈대까지다.

시뮬레이션과 실물을 가르는 축은 계약 안에 이미 있다. VRR은 `identity` 응답에 자기가 붙은 환경(`environment`)을 `SIMULATION`·`PHYSICAL`·`UNKNOWN` 중 하나로 싣고, RES는 이 세 값을 받는다. 설정에서 이 값을 `AUTO`로 두면 기동할 때 Gazebo 월드 토픽이 있는지 본다. 토픽이 없으면 실물이라고 추측하지 않고 `UNKNOWN`으로 둔다. VRR 통계 API는 이 값을 묶음·필터 축으로 둔다. 그래서 시뮬레이션과 실물 기록을 한 평균에 섞지 않고 나눠 볼 수 있다.

랩 시작점 저장·되돌리기 같은 시뮬레이션 전용 API는 `SIMULATION` 환경이 아니면 409 `simulation_only`로 거절된다. 파라미터 자동 튜닝은 이 경로에 기대므로 시뮬레이션에서만 돈다. 점수도 시뮬레이터의 참값 위치로 매긴다.

PRR이 맡을 계약은 VRR 계약의 부분집합에 구동 켜기·끄기·고장 해제 같은 실물 전용 확장을 더한 것이다. 시뮬레이션 전용 경로는 PRR에 없다. 자세한 규칙과 명세는 아래 03의 PRR 절에 적었다.

| | VRR | PRR |
|---|---|---|
| 한 줄 | Gazebo와 연동되는 시뮬레이션 로봇 서버 | 실물 로봇 제어 서버 |
| 어디서 도나 | 로봇 1대당 Docker 컨테이너 1개, 호스트 한 대에 여러 대 | 목표는 실물 로봇의 PC. 다음 단계는 개발 PC에서 가짜 장치를 상대로 도는 것이고, 아직 연결하지 않았다 |
| 로봇 쪽 | Gazebo 월드 안의 시뮬레이션 몸체(TurtleBot3 6대, B사 로봇 몸체 1대) | B사 AMR의 장치 — H/W Abstraction C++ SDK 경유 |
| 아래로 말하는 것 | 같은 컨테이너 안의 ROS 2 그래프 — Nav2, Gazebo 브리지 | C++ SDK — CAN 드라이브·BMS·원격 I/O를 다루도록 설계 |
| 언어·스택 | C++17 · ROS 2 Jazzy · Nav2 · Gazebo | C# · .NET 9 · ASP.NET Core, C++ SDK |
| `environment` | `SIMULATION` | `PHYSICAL`로 설계 |
| 상태 | 2026-09 ~ 11에 컨테이너로 돌렸다. 6대 동시 최적화 회차를 10-23 ~ 10-29에 여러 차례 돌렸다 | 설계 문서·API 명세와 계약 타입 뼈대. 서버 경로는 아직 없다 |

### 로봇 쪽 안전·접근 경계

아래는 지금 코드에 실제로 있는 장치다.

#### VRR — 로봇 지정과 신원

- **다른 로봇 앞으로 온 요청은 거절한다.** VRR은 로봇 id 접두어가 붙은 경로와 붙지 않은 경로를 모두 받는다. 접두어에 다른 로봇의 id가 적혀 있으면 `wrong_robot`으로 거절하고, core REST에서는 404다. 이 검사는 WebSocket 업그레이드보다 먼저 돈다. 접두어는 라우터가 아니라 세션에서 떼어 내서, 컨트롤러는 경로 하나만 안다.
- **재시작을 알아챈다.** core와 stream은 프로세스를 띄울 때마다 각자 새 인스턴스 id를 만든다. core는 identity와 healthz 응답에, stream은 구독 응답에 로봇 id와 함께 싣는다. RES 화면은 로봇 id가 기대와 다르면 소켓을 닫고, 인스턴스 id가 바뀌면 그 로봇의 세션 상태를 초기화한다.
- **DB 읽기는 자기 로봇으로 한정한다.** 주행 기록 DB를 여러 VRR이 함께 쓰므로, 모든 저장소 접근에 로봇 id를 넘긴다.

#### VRR — 원격 조종과 브라우저 출처

- **stream이 먼저 거르고 core가 다시 본다.** stream은 다른 로봇(`wrong_robot`), 미션 중(`mission_active`), 명령을 받을 core가 없음(`no_commander`)을 바로 거절한다. 주행 상태가 REQUESTED·ACCEPTED·EXECUTING·PAUSING·PAUSED·CANCELING이거나 상태를 읽지 못하면 미션 중으로 본다. core는 주행 기록 DB에서 진행 중인 미션을 다시 찾는다. 이 값은 200 ms 동안 캐시하고, DB를 읽지 못하면 미션 중으로 본다.
- **자율 주행과 같은 길로 보낸다.** 조종 명령은 core가 선언된 속도 한계로 자른 뒤 `/cmd_vel_nav`로 내보낸다. 그래서 velocity smoother와 collision monitor를 자율 주행과 같은 순서로 지난다. 선언된 한계가 0이면 자르지 않는다.
- **500 ms 데드맨.** 조종 명령이 500 ms 동안 끊기면 core가 0 속도를 한 번 내보내고 발행을 멈춘다.
- **송신자 확인과 송신자 잠금은 일부러 미뤘다.** 시뮬레이션 런타임은 지금 송신자를 확인하지 않고, 같은 LAN 안에서만 쓰는 것을 전제로 한다. 여러 곳에서 동시에 보내면 들어오는 대로 전달하고, 송신자가 바뀐 사실은 로그에 남긴다.
- **브라우저 출처 허용 목록은 core에만 둔다.**

### 결정 기록

#### core와 stream을 두 프로세스로
- **결정 질문** REST와 스트림을 한 프로세스에서 낼지, 나눌지?
- **선택 근거** 나누는 기준을 프로토콜이 아니라 "ROS와 DB를 가진 쪽"과 "클라이언트를 마주하는 쪽"으로 잡았다. Nav2를 지휘하는 곳과 기록을 쓰는 곳을 하나씩만 두려는 것이다. stream은 DB 연결이 없고 Nav2 명령 기능도 끈 채 뜬다. 클라이언트가 stream을 폭주시켜도 주행 명령 경로에 닿지 않는다.
- **감수한 트레이드오프** 두 프로세스는 ROS 2 중계 토픽과 녹화 서비스로 이야기해야 한다. 인스턴스 id도 따로 만든다.

#### 실물 안전 판단은 C++ SDK에
- **결정 질문** 실물 로봇의 속도 상한·명령 임대·링크 판정을 어디에 둘지?
- **선택 근거** 장치에 가장 가까운 C++ SDK를 안전 값의 정본으로 둔다. 속도 상한·명령 임대·링크 판정은 SDK가 정하고, ASP.NET Core 서버는 명령원을 고르기만 하며 임대를 늘리지 않도록 설계했다. 그러면 안전 계층을 C#으로 다시 짤 필요가 없다.
- **감수한 트레이드오프** 서버와 SDK 사이에 경계가 하나 생기고, C#과 C++ 두 빌드를 함께 맞춰야 한다.

## 03 구현 과정

| 모듈 | 하는 일 |
| --- | --- |
| VRR core | 로봇별 REST, 주행 기록 DB, Nav2 지휘. 원격 조종의 최종 검사와 데드맨. |
| VRR stream | 로봇별 WebSocket·MQTT, rosbag2 캡처. DB와 Nav2 명령 기능이 없다. |
| VRR 로봇 SDK | rcl 통신을 맡는다. 두 프로세스가 이 SDK로 로봇을 다룬다. |
| PRR 서버 | .NET 9 · ASP.NET Core 실물 로봇 서버. 지금은 설계 문서·API 명세와 계약 타입 뼈대까지. |
| H/W Abstraction C++ SDK | 실물 장치(CAN 드라이브·BMS·원격 I/O)를 다루고 안전 판단을 맡을 C++ 층. 설계 단계다. |

### VRR — 시뮬레이션 로봇 서버

C++17 ament 패키지 하나에서 공통 정적 라이브러리 하나와 프로세스 둘(core, stream)을 만든다. HTTP는 Boost.Beast 위에 직접 만든 라우터로 처리한다. 두 프로세스는 2026-08-18에 나눴다.

- **REST(core).** 컨트롤러 15개에 엔드포인트 93개다. 옛 경로 6개는 따로 둔 안내 컨트롤러가 410 Gone으로 받아 새 경로를 알려 준다. 가장 큰 묶음은 주행(navigation) 26개다. 작업·경로·프리셋·최적화·시뮬레이션·초기 위치 요청은 본문에 모르는 필드가 있으면 거절한다. 오류는 YAML 오류 카탈로그에서 상태 코드·출처·재시도 여부를 찾아 낸다.
- **스트림(stream).** WebSocket과 MQTT가 같은 스트림 23종을 똑같이 다룬다. 로봇에서 클라이언트로 가는 것이 22종, 클라이언트에서 로봇으로 가는 것은 `cmd_vel` 하나다. WebSocket은 stream 프로세스의 HTTP 리스너에서 업그레이드로 받는다(core REST와는 다른 포트). 지도와 코스트맵 격자는 기본으로 deflate해서 보낸다. 설정 주석에 적힌 측정값으로는 1006×1674 격자가 JSON 3.63 MB·54.1 ms에서 deflate 0.16 MB·4.4 ms가 된다.
- **Nav2 지휘(core).** NavigateToPose·NavigateThroughPoses·FollowWaypoints 액션을 쓴다. 일시정지는 Nav2 목표를 취소하되 주행 기록 행은 열어 두고, 재개는 현재 위치에서 다시 계획한다. configure 때만 읽는 파라미터를 바꾸면 Nav2 노드를 다시 구성한 뒤 응답한다.
- **기록.** 주행 기록은 PostgreSQL(libpqxx)에 쓴다. 마이그레이션은 43개다. Redis와 Kafka도 필수 의존이다. 주행마다 rosbag2 mcap을 캡처할 수 있지만 기본은 꺼져 있다. 한 바퀴에 약 180 MB라서다.

#### 1 컨테이너 = 1 로봇 = VRR + ROS 2 + Gazebo 월드

컨테이너 쪽은 분담이 나뉜다. 이미지 안에 무엇이 들어가는지는 내가 만들었고 이미지 빌드도 내가 돌렸다. compose·네트워크(macvlan)·배포는 DevOps가 맡았다.

VRR의 배포 단위는 "로봇 1대 = 컨테이너 1개 = 월드 1개"다. 컨테이너 하나 안에 그 로봇의 Gazebo 월드, ROS 2 그래프, Nav2, VRR이 모두 들어 있다. 로봇들은 서로의 시뮬레이션에 존재하지 않는다.

처음에는 월드 컨테이너 하나에 여러 로봇이 함께 들어가는 방식으로 시작했다. 하루 만에 다섯 가지 문제가 나왔다. 참값 배분, 재기동 뒤 남는 유령 몸체, 반쯤 죽은 공유 Gazebo 서버, 기동 순서 경합, 모델 캐시 소유권 문제다. 그래서 2026-09-16에 공유 월드를 버리고 로봇마다 자기 월드를 갖게 바꿨다. 대가는 로봇끼리 시뮬레이션 안에서 서로를 보지 못한다는 점이고, 이것은 알고 내린 선택이다.

이미지는 하나다. `ros:jazzy-ros-base` 위에 소스 빌드한 Nav2, Gazebo 시뮬레이터와 브리지, VRR 순으로 층을 쌓았다. 어느 로봇으로 뜰지는 이미지에 굽지 않고 실행할 때 환경 변수로 정한다.

컨테이너는 launch 파일 하나로 headless Gazebo 서버, 로봇 몸체, Nav2, VRR을 한 프로세스 트리로 띄운다. 컨테이너 하나가 로봇 전체의 고장 단위다. 컨테이너가 끝나면 Docker가 로봇 전체를 다시 띄운다(`restart: unless-stopped`). 브리지 노드가 시뮬레이터의 참값 위치를 그 로봇의 ROS 도메인으로 실어 온다. VRR은 이 값으로 초기 위치를 스스로 잡는다.

로봇끼리 겹치지 않게 하는 장치는 아래와 같다.

| 겹치면 안 되는 것 | 장치 |
|---|---|
| ROS 2 통신 | 로봇마다 다른 `ROS_DOMAIN_ID` |
| Gazebo 통신 | 로봇 id로 만든 고유 `GZ_PARTITION`. 겹치면 같은 L2 위에서 두 월드가 하나로 붙는다 |
| 컨테이너 이름·API 경로 | 로봇 id |
| 메시지 브로커 클라이언트 | 로봇별 client id. 겹치면 브로커가 기존 세션을 끊는다 |
| 주행 녹화 파일(rosbag2) | 로봇별 이름이 붙은 볼륨 |
| 네트워크 주소 | macvlan으로 로봇마다 고정 LAN 주소를 주고, 포트 매핑 없이 REST·스트림 포트를 직접 연다 |

로봇마다 compose 파일을 따로 두지 않는다. 모든 로봇이 compose 한 장을 쓰고, 로봇마다 다른 값은 로봇별 env 파일에만 있다. 반대로 Gazebo 모델 캐시 볼륨과 GPU 한 장은 모든 로봇이 함께 쓴다.

macvlan 컨테이너는 자기 호스트와 직접 통신할 수 없다. 그래서 호스트 프로세스로 도는 RES가 로봇에 닿도록 호스트 쪽 shim 인터페이스를 따로 둔다. 띄우기·내리기·재기동은 스크립트 하나로 한다. 확인은 Docker 없이 밖에서 하는 스모크 시험으로, 주소·포트와 `identity`가 돌려주는 로봇 id를 잰다. 컨테이너 헬스체크도 로봇 id 접두어가 붙은 `identity` 경로를 친다.

#### 몇 대를, 무엇을 위해 동시에 돌렸나

로봇 대장에는 시뮬레이션 로봇 7대(TurtleBot3 6대, B사 로봇 몸체 1대)가 있다. 모두 한 호스트(32코어, 메모리 30 GB, GPU 한 장)에 올렸다.

동시에 돌린 최적화 회차(측정 포함)는 2026-10-01에 2대, 10-20에 4대, 10-23에 6대로 늘었다. 6대 동시 회차의 목적은 샘플러 2종(TPE, GP-BO) × 컨트롤러 3종(MPPI, Graceful, RPP)의 여섯 조합을 한 번에 돌리는 것이었다. 10-23의 첫 6대 학습은 컨트롤러 4축과 EKF 관련 5축, 모두 9축이었고, 10-26부터는 컨트롤러 축을 넓혀 9~11축으로 돌렸다. 같은 분에 시작한 6대 묶음은 10-26부터 10-29까지 열한 번이다. 그중 40 trial 학습은 10-26의 세 번이고, 나머지는 이어 돌리기와 3 trial 재측정·조건 측정이다.

2026-10-23에 6대가 함께 주행하는 동안 925개 표본을 남겼다. 호스트 사용 코어는 중앙값 18.1개(최대 31개), 메모리는 중앙값 21.6 GB였다. 로봇 한 대의 컨테이너는 중앙값으로 2.6코어, 1.25 GB를 썼다. 같은 날 각 TurtleBot3 시뮬레이션의 실시간 배율(RTF) 중앙값은 1.009였고, 가장 낮게 떨어진 값은 0.79였다. 10-26에는 최저값이 0.685까지 내려갔다.

10-29에는 6대 모두 가상 깊이 카메라를 켠 이미지로 재기동했다. 6대 모두 Nav2 전 노드가 active로 올라왔고, 모두 12바퀴의 점검 주행을 완주했다. 6대가 모두 카메라를 켜고 떠 있을 때 호스트 CPU는 95%까지 올랐다. 그래서 카메라 융합 학습은 2대씩 짝으로 돌리고, 쉬는 4대는 월드를 멈췄다. 쉬는 카메라 로봇의 Gazebo도 대당 약 1.35코어를 쓰기 때문이다. 짝으로 돌 때 RTF는 0.96~1.00이었다.

이미지 버전은 함대 전체에 하나로 맞춘다. 한 대가 한 버전 앞서는 것까지만 두고 다음 배포에서 맞춘다. 배포마다 버전별 스크립트를 쓰고 대장에 한 줄씩 남긴다. 최적화 프로세스가 살아 있거나 어느 로봇에서든 회차가 돌고 있으면 스크립트가 배포를 거부한다. 2026-10-01부터 11-10까지 기록된 최적화 회차 시작은 545건이다(20 trial 이상 학습 136건, 2~12 trial 측정·재측정 409건).

#### 다음 단계: k3s로 묶기

6대 동시 실행은 Docker Compose와 스크립트로 했다. k3s 매니페스트와 PoC는 아직 없다.

<figure>
<img src="/projects/robot-runtime/k3s-pods.webp" alt="k3s 클러스터에 시뮬레이션 로봇마다 Pod 하나씩 올리는 목표 구성" width="2160" height="1350" loading="lazy">
<figcaption>목표 구성 — 호스트 1대·GPU 1장(time-slicing) 위 k3s 클러스터에 시뮬레이션 로봇 6대를 Pod 하나씩 올린다. Pod 하나에는 컨테이너 하나(VRR · ROS 2 · Nav2 · Gazebo)가 든다. RES는 로봇마다 고정 주소로 붙고, 주행 기록과 메시지는 클러스터 밖 공용 인프라로 간다. 실물 로봇 PC의 PRR과 HAL은 클러스터 밖에 남는다.</figcaption>
</figure>

초기 운영 문서는 이 규모에는 오케스트레이터를 붙이지 않고, 배포 대상이 수십 대가 되면 다시 판단한다고 적었다. 그 뒤 로봇 컨테이너가 7개까지 늘면서, 로봇별 값·재기동·GPU·주소를 스크립트로 맞추는 일이 커졌다. 7대는 그 기준보다 작다. 그래도 k3s를 시험하려는 이유는 대수가 아니라, 이 일을 선언형으로 옮기려는 데 있다.

그래서 TurtleBot3 6대를 k3s 클러스터 하나로 묶는 것을 다음 단계로 둔다. B사 로봇 몸체는 대부분의 배포에서 내려 두었으므로 첫 대상에서 뺀다. 얻으려는 것은 네 가지다. 첫째, 로봇별 설정을 선언형으로 둔다. 둘째, 재기동과 상태 확인을 클러스터에 맡긴다. 셋째, GPU 한 장을 나눠 쓰는 방식을 명시한다. 넷째, 로봇별 네트워크 주소를 매니페스트로 관리한다. 첫 단계는 이미지를 바꾸지 않고 매니페스트만 얹어 1대, 그다음 2대로 시험하는 것이다.

지금의 Compose 요소는 이렇게 옮길 계획이다.

| 지금 (Docker Compose) | k3s (옮긴 뒤) |
|---|---|
| 로봇 컨테이너 1개(`container_name` = 로봇 id) | 로봇마다 워크로드 1개(Deployment 또는 StatefulSet, replicas 1) → Pod 1개 |
| 로봇별 env 파일(로봇 id·도메인·파티션·주소) | 로봇별 ConfigMap |
| DB 비밀번호 secret 파일 | Secret |
| 로봇별 녹화 볼륨 | 로봇별 PVC |
| 공유 Gazebo 모델 캐시 볼륨 | 여러 Pod가 함께 쓰는 볼륨(단일 노드면 hostPath) |
| `healthcheck`(로봇 id가 붙은 `identity` 호출) | startupProbe(기동 대기) · readinessProbe · livenessProbe(같은 경로 httpGet) |
| `restart: unless-stopped` | Pod `restartPolicy: Always` |
| macvlan 네트워크 + 로봇별 고정 LAN 주소 | Multus(따로 설치) + macvlan NetworkAttachmentDefinition. Pod마다 static IPAM으로 고정 주소 |
| NVIDIA GPU 예약(`count: all`) | NVIDIA device plugin + time-slicing |

- **로봇마다 워크로드를 하나씩 둔다.** 로봇마다 id·도메인·파티션·주소가 달라 한 템플릿의 서수 복제본(StatefulSet replicas N)으로 묶기 어렵다. 로봇당 Deployment(replicas 1, `Recreate`)로 할지 StatefulSet(replicas 1)으로 할지는 시험 단계에서 정한다. `Recreate`는 옛 Pod를 먼저 내리므로 롤아웃 중 같은 로봇이 두 개 뜨지 않는다.
- **클러스터 밖에 남는 것.** RES 서버는 지금처럼 호스트 프로세스로 남는다. 공용 인프라(DB·메시지 브로커)는 이미 별도 머신에 있다. 파라미터 최적화 프로세스는 이미지에 들어 있지 않은 호스트 프로세스다. PRR은 실물 로봇의 PC에서 돌 서버라 클러스터에 넣지 않는다.
- **k3s와 k8s.** k3s는 Kubernetes를 단일 바이너리로 묶은 배포판이라, 표준 API만 쓴 매니페스트는 다른 Kubernetes 클러스터로도 옮길 수 있다(저장소·네트워크·GPU 설정은 다시 맞춘다).

옮기기 전에 풀어야 할 것도 남아 있다.

- **GPU 공유.** device plugin은 기본적으로 GPU 한 장을 컨테이너 하나에만 준다. 그래서 time-slicing을 켜고 Pod에 `runtimeClassName: nvidia`를 지정할 계획이다. time-slicing은 연산 시간만 나누고 GPU 메모리는 나누지 않는다. Docker에서는 6대가 GPU 한 장을 함께 썼지만, k3s time-slicing 아래에서 6대를 얹어 본 적은 없고 6대 기준 GPU 메모리도 재지 않았다.
- **옵티마이저와의 연결.** 호스트의 옵티마이저와 Pod 안 ROS 2 그래프 사이의 연결 방식을 아직 정하지 않았다.
- **고정 주소와 shim.** RES는 로봇 주소를 함대 전체에서 중복 없이 등록하므로, Pod 주소가 바뀌지 않게 고정해야 한다(위 표의 Multus macvlan 고정 주소). macvlan 컨테이너가 자기 호스트와 통신하지 못하는 제약은 Pod에서도 같으므로, 호스트에 남는 RES와 옵티마이저를 위한 shim 인터페이스는 k3s에서도 필요하다.
- **Pod 겹침.** Pod를 지우거나 노드가 멈출 때 같은 로봇이 잠깐 두 개 뜨는 일을 어떻게 막을지 정해야 한다.
- **모델 캐시.** 모델 캐시 볼륨을 여러 Pod가 동시에 쓰는 문제가 남아 있다.

### PRR — 실물 로봇 서버 (설계·API 명세)

PRR은 엠엑스온이 구매한 B사 AMR을 RES에 열 .NET 9 서버다(설계). 우리 로봇 소프트웨어와 제어기를 이 로봇으로 연구·실증하려면, RES가 시뮬레이션 로봇과 같은 방식으로 실물 로봇을 다룰 수 있어야 한다. 지금 단계는 설계 문서, API 명세, 계약 타입 뼈대까지다. 서버 구현은 그다음 순서로 이어 간다.

#### 설계 문서

문서 여덟 편, 3,456줄, mermaid 그림 61개다. 절마다 만들 기능 표, 데이터 흐름(DFD), 순서도(SQD)를 둔다. 정하지 않은 것은 (안)으로 표시하고 문서마다 열린 항목 절에 모은다. 그림은 모두 렌더링해서 확인했다.

| 주제 | 담는 것 |
| --- | --- |
| 개요 | 왜 만드는지, VRR과 나란히 두는 이유, 단계별 목표와 완료 기준, 범위와 하지 않는 것 |
| 저장소 구조 | 운영 프로젝트 다섯과 한 방향 참조, 시험 프로젝트, SDK·패키지 판 고정 |
| 배포와 실행 | 개발 PC 실행, 로봇 PC로 가져갈 폴더, 기동·종료 순서 |
| API 계약 | 주소 규칙, 오류 본문과 카탈로그, 명령 응답 대기, 스트림 봉투·op·`gap`, 계약에서 뺀 것 |
| API 명세 | REST 경로와 스트림 하나하나의 필드·오류, RES 쪽에서 메워야 할 빈 곳 |
| 기록(영속화) | 선택 모듈인 기록의 쓰는 길, 테이블 초안, DB 장애 때 동작 |
| 결정 기록 | 결정 17건(내용·이유·버린 대안)과 열린 항목 11건 |
| 프로젝트 세팅 | 공유 개발 PC에서 쓰는 빌드·시험·publish 명령과 순서 |

#### API 계약

PRR은 VRR 계약의 부분집합을 같은 경로, 같은 JSON 필드 이름, 같은 오류 본문, 같은 스트림 봉투로 낸다. RES 쪽 계약은 바꾸지 않는다. 모자란 것은 PRR이 맞춘다. 응답 모양과 코드 이름은 계약 타입으로 커밋했고, 서버 동작은 모두 설계다.

- **받는 것.** REST는 신원·상태·기구학·로봇 형상·메시 파일이다. WS는 op `subscribe`·`unsubscribe`·`list`·`publish`다. 스트림은 `odom`·`battery`·`joint_states`·`telemetry`를 내고 상행 `cmd_vel`을 받는다.
- **실물 전용 확장.** 새로 더한 것은 셋뿐이다. 명령 경로 셋(`command/enable`·`disable`·`reset_fault`), 오류 코드 셋(`robot_refused`·`robot_timeout`·`hal_unavailable`), WS 거절 detail 하나(`estop_active`)다.
- **주소.** 로봇 id 접두어를 붙인 주소와 맨 주소를 둘 다 받는다. 접두어는 라우팅 전에 앞단에서 벗긴다. 접두어가 다른 로봇을 가리키면 REST·스트림 포트 모두 404 `wrong_robot`이다.

**명령은 C++ SDK의 답을 기다린다.** 세 명령은 보내고 잊지 않는다. HTTP 응답이 SDK의 수락·거절·시간 초과 가운데 하나를 그대로 말한다. 202는 쓰지 않는다.

| 상황 | 응답 |
| --- | --- |
| SDK가 받아들임 | 200 `{request_id, result, hal_state}`. 200은 "보냈다"가 아니라 "SDK가 받아들였다"는 뜻이다 |
| SDK가 거절함 | 409 `robot_refused`. `detail`에 거절 이유를 코드와 이름, 그때의 SDK 상태로 싣는다. 같은 요청은 그 이유가 바뀔 때까지 같은 답을 받는다 |
| 2 s 안에 답이 없음 | 504 `robot_timeout`. 효과는 모른다. 포기한 enable은 곧바로 끄기 요청으로 되돌린다 |
| SDK와 연결이 없음 | 503 `hal_unavailable`. 아무것도 보내지 않았다 |

**오류 본문은 하나다.** 2xx가 아닌 응답은 모두 `{error, message, source, retryable}`에 선택 `detail`을 더한 모양이다. 핸들러는 코드 이름만 고르고, 상태·출처·재시도 여부·문구는 카탈로그에서 온다. 카탈로그는 11개 코드다. 8개는 VRR 카탈로그의 값을 그대로 옮겼고 3개가 PRR 고유다.

- **출처(`source`)는 RES가 이미 아는 세 값만 쓴다.** 요청 쪽을 고쳐야 하는 오류, 런타임 쪽 오류, 로봇(C++ SDK) 쪽 오류다. PRR 자신의 오류도 새 값을 만들지 않고 런타임 쪽 값을 쓴다. 새 값을 만들면 RES 쪽 계약이 바뀌기 때문이다.
- **코드 하나에 상태 하나다.** `healthz`는 늘 200이고, 로봇이 일할 수 있는지는 본문이 말한다.
- **501과 503은 RES에서 뜻이 다르다.** RES는 503을 "기다리면 생김"으로 보고 다시 묻고, 501은 다시 묻지 않는다. 그래서 501은 로봇 형상이 아예 없을 때만 쓴다.

**스트림은 VRR의 봉투와 op를 그대로 쓴다.** 데이터 프레임은 `{robot_id, stream, stamp, payload}`이고 로봇 id가 맨 앞이다. 순번(`seq`)은 없다. 클라이언트 큐가 넘쳐 버린 프레임은 다음 프레임 앞에 `{op:"gap", dropped}` 한 프레임으로 따로 알린다. 원격 조종 `publish`는 성공하면 답이 없고 거절만 `{op:"error", detail}`로 말한다. op 검사 순서는 11단계로 정했다(설계, 두 단계의 앞뒤는 (안)). 디스패처는 아직 없고, 거절 detail 이름만 계약 타입과 시험으로 고정했다. RES 화면은 `unknown_stream`에는 거절 문구를 보이고 `unknown_op`에는 아무것도 보이지 않으므로, 순서가 바뀌면 화면이 달라진다. NaN과 무한대는 `null`로 쓴다.

**일부러 뺀 것.**

| 뺀 것 | PRR의 답 | 이유 |
| --- | --- | --- |
| 시뮬레이션 전용 경로(시뮬레이션 제어·월드·최적화) | 404 `not_found` | 시뮬레이터에만 있는 기능이다 |
| 참값(`ground_truth`) 스트림 | `unknown_stream` | 참값은 시뮬레이터만 안다 |
| 주행·궤적·경로·작업·통계 경로 | 404 `not_found` | 실물 로봇에 아직 주행 스택이 없다 |
| `scan`·`map`·`costmap`·`plan`·`particle_cloud`·`transform`·`camera` 등 | `unknown_stream` | 실물 쪽에 생산자(LiDAR·위치 추정·카메라 코드)가 없다 |
| MQTT 전송 | 두지 않는다 | RES는 WS만 쓴다 |

생산자는 없지만 RES 화면이 이미 구독하는 이름(`navigation_status`·`navigation_feedback`·`pose`·`collision_monitor`·`clock`)은 이름표에 남겼다. 구독 응답은 가고 프레임은 오지 않는다. `unknown_stream`으로 답하면 화면에 거절 문구가 뜨기 때문이다.

#### API 명세

경로는 모두 `/v1/api/` 아래이고, 로봇 id 접두어를 붙인 주소로도 받는다. 서버에는 아직 경로가 없으므로 모든 행이 명세(설계)다. "타입"은 응답 모양이 계약 타입으로 커밋되어 있다는 뜻이다.

| 메서드 | 경로 | 하는 일 | 주요 오류 | 상태 |
| --- | --- | --- | --- | --- |
| GET | `…/robot/identity` | 로봇 id, 실행 인스턴스 id, 시작 시각, 환경(`SIMULATION`·`PHYSICAL`·`UNKNOWN`), 빌드 버전. RES가 주기적으로 묻는 프로브 대상 | 공통 오류만 | 명세(설계) · 타입 |
| GET | `…/healthz` | 늘 200. 의존 항목의 UP·DOWN에서 `OPERATIVE`·`DEGRADED`·`INOPERATIVE`를 끌어낸다. 필수 의존은 C++ SDK 연결 | 공통 오류만 | 명세(설계) · 타입 |
| GET | `…/robot/kinematics` | 선언값과 관측값을 나란히 낸다. 선언을 넘는 관측은 따로 표시한다. 원격 조종 속도 상한의 근거 | 공통 오류만 | 명세(설계) · 타입 |
| GET | `…/robot/description` | URDF와 메시 목록. 찾지 못한 메시 수를 따로 낸다 | 501 `robot_model_unavailable`, 503 `robot_description_unavailable` | 명세(설계) · 타입 |
| GET | `…/maps/resources/{묶음}/{경로}` | 메시 파일 바이트 | 400·403·404(본문 모양은 (안)) | 명세(설계) |
| POST | `…/robot/command/enable` | 구동 켜기. 받아들여지면 소프트웨어 정지를 푼다 | 409 `robot_refused`, 504 `robot_timeout`, 503 `hal_unavailable` | 명세(설계) · 타입 |
| POST | `…/robot/command/disable` | 소프트웨어 정지로 두고 정지 명령을 한 번 보낸 뒤 구동 끄기를 요청한다 | 위와 같음 | 명세(설계) · 타입 |
| POST | `…/robot/command/reset_fault` | 고장 해제 요청 | 위와 같음 | 명세(설계) · 타입 |
| GET | `…/initial-pose/latest`, `…/navigation/execution` | 주행 스택이 없어 404로 답한다. RES는 카드 칸만 비우고 로봇을 OFFLINE으로 두지 않는다 | 404 `not_found` | 명세(설계) |
| 아무것 | 없는 경로, 시뮬레이션 전용 경로 | 카탈로그 본문으로 답한다 | 404 `not_found`, 405 `method_not_allowed` | 명세(설계) |

스트림은 스트림 포트의 `…/stream`에서 연다. 모두 명세(설계)다.

- **내보내는 것(필수).** `odom`, `battery`, `joint_states`. 페이로드 타입이 커밋되어 있다.
- **내보내는 것(선택).** `telemetry`. 지금은 시스템 카테고리 하나만 둔다. 카테고리마다 키가 달라서, 틀린 키는 RES가 오류 없이 "데이터 없음"으로 읽기 때문이다.
- **받는 것.** `cmd_vel` 하나. 원격 조종 화면이 20 Hz로 보낸다. 빠지거나 숫자가 아닌 성분은 0으로 읽어, 잘못된 명령이 로봇을 세우는 쪽으로 읽힌다.
- **이름만 둔 것.** `navigation_status`, `navigation_feedback`, `pose`, `collision_monitor`, `clock`. 생산자가 없다.

```mermaid
sequenceDiagram
  participant G as RES
  participant P as PRR 명령 처리
  participant H as C++ SDK
  G->>P: POST command/enable
  alt SDK 연결 없음
    P-->>G: 503 hal_unavailable
  else 링크 있음
    P->>H: enable 요청 (요청 id)
    alt 받아들임
      H-->>P: 수락 · SDK 상태
      Note over P: 소프트웨어 정지를 푼다
      P-->>G: 200 request_id · result · hal_state
    else 거절
      H-->>P: 거절 · 이유
      P-->>G: 409 robot_refused · detail
    else 2 s 안에 답 없음
      P->>H: 끄기 요청 (포기한 enable 되돌리기)
      P-->>G: 504 robot_timeout
      Note over P: 다음 enable 이 받아들여질 때까지 속도 명령을 보내지 않는다
    end
  end
```

#### 구조와 배포 (설계)

운영 프로젝트는 다섯이고 참조는 위에서 아래로만 간다. `Prr.Contracts`가 바닥이고 `Prr.Server`가 맨 위다. 넷을 모두 아는 곳은 `Prr.Server` 하나다.

- **`Prr.Core`는 `Prr.HalLink`를 참조하지 않는다.** 이 방향은 csproj와 시험으로 고정했다. C++ SDK에는 인터페이스로만 닿게 해서 중재와 값 변환을 소켓 없이 시험할 수 있게 둔다(설계). Core는 지금 프로젝트 파일뿐이다.
- **`Prr.Persistence`는 선택 모듈이다.** Core와 HalLink는 Persistence를 모른다.
- **빠른 길과 느린 길을 상한 채널로 끊는다.** SDK 연동과 중재가 지나는 길은 느린 WS 클라이언트나 DB를 기다리지 않는다. 채널마다 버린 수를 세도록 한다.
- **명령원은 우선순위로 고른다.** 순서는 소프트웨어 정지(ESTOP) > 수동 조종(MANUAL) > 자율(AUTO) > 대기(IDLE)다. 자율 주행이 로봇을 잡고 있으면 원격 조종은 `mission_active`로, 소프트웨어 정지 중이면 `estop_active`로 거절한다. PRR의 소프트웨어 정지는 요청일 뿐 안전 기능이 아니다.

```mermaid
flowchart LR
  RES["RES<br/>GUI · 관리 서버"]
  subgraph SRV["Prr.Server — 조립"]
    EP["REST · WS 끝점 (설계)"]
    MAP["Core 입력과 SDK 메시지 사이 변환 (설계)"]
  end
  CT["Prr.Contracts<br/>계약 타입 · 오류 카탈로그 (커밋)"]
  CO["Prr.Core<br/>중재 · 상태 · 스트림 허브 (설계)"]
  HL["Prr.HalLink<br/>C++ SDK 연동 (설계)"]
  PE["Prr.Persistence<br/>선택 · 기본 꺼짐 (설계)"]
  SDK["H/W Abstraction C++ SDK (설계)"]
  DB[("DB<br/>선택")]

  RES -->|"REST · WS"| EP
  EP -->|"명령 · 구독"| CO
  CO -->|"응답 · 스트림 값"| CT
  CT -->|"JSON"| EP
  EP -->|"응답 · 스트림 프레임"| RES
  CO -->|"SDK 송신 인터페이스"| MAP
  MAP -->|"속도 명령 · 요청"| HL
  HL -->|"상태 · 응답"| MAP
  MAP -->|"Core 입력"| CO
  HL -->|"연동"| SDK
  SDK -->|"연동"| HL
  CO -.->|"기록"| PE
  PE -.-> DB
```

| 단계 | 어디서 | 무엇을 | 상태 |
| --- | --- | --- | --- |
| 개발 PC | 루프백 주소에서만, 가짜 장치 상대 | PRR을 가짜 장치에 붙여 RES 화면에 실물 로봇 한 대로 보이게 한다. 신원의 환경 값은 실물도 시뮬레이션도 아니므로 `UNKNOWN` | 다음 단계 |
| 로봇 PC | B사 AMR의 Windows PC | self-contained win-x64 폴더 하나를 승인 뒤 사람이 복사한다. 런타임 설치·서비스 등록 없이 앞 창 콘솔 프로세스로 띄운다. 환경 값은 `PHYSICAL` | 설계 |

**기록은 선택이고 기본은 꺼져 있다(설계).** DB는 기록만 받는다. DB가 없거나 느리거나 죽어도 로봇 제어와 스트림은 그대로 돈다.

- MSSQL은 개발 호스트의 Docker Compose에 두고 로봇 PC에는 두지 않을 계획이다.
- 생산자는 상한 채널에 넣고 곧바로 돌아간다. 채널이 차면 가장 오래된 것부터 버리고 수를 센다.
- 쓰는 일은 BatchWriter 하나가 맡는다. 500 ms 또는 500행 가운데 먼저 오는 쪽으로 묶어 쓴다.
- 저장 프로시저는 왕복과 트랜잭션에서 이득이 분명한 셋(묶음 insert, 주행 종료 KPI 집계, 롤업과 정리)만 두고, 나머지는 Dapper와 SQL로 한다. 테이블 초안은 일곱 개다.
- 마이그레이션이 실패해도 호스트 기동은 막히지 않는다. DB가 닿지 않는 동안 잃는 것은 그동안의 기록뿐이다.

#### 뼈대 (커밋된 코드)

커밋된 코드는 뼈대다. .NET 9 솔루션 하나에 본 프로젝트 다섯 개와 시험 프로젝트 일곱 개(공용 시험 도우미 포함)를 둔다.

| 프로젝트 | 맡을 일 | 커밋 기준 |
| --- | --- | --- |
| Prr.Contracts | REST·스트림 응답 모양 | 계약 코드가 들어 있는 유일한 프로젝트 |
| Prr.HalLink | C++ SDK 연동 | 빈 프로젝트 |
| Prr.Core | 명령 중재, 스트림 | 빈 프로젝트. HalLink를 참조하지 않는다. 설계상 C++ SDK에는 인터페이스로만 닿는다 |
| Prr.Persistence | 기록 (선택) | 빈 프로젝트 |
| Prr.Server | ASP.NET Core 호스트 | 경로가 하나도 없는 빈 호스트. 계약 포트(REST·스트림)는 아직 열지 않는다 |

- **계약 타입.** identity, healthz, kinematics, description 응답과 enable·disable·reset_fault 명령 응답, 오류 본문과 오류 카탈로그가 있다. 로봇 형상 응답은 URDF와 메시 목록을 싣는다. 메시 파일을 내려받는 경로는 이름만 정했다. 스트림 이름은 로봇에서 나가는 9종(odom, battery, joint_states, telemetry, navigation_status, navigation_feedback, pose, collision_monitor, clock)과 들어오는 `cmd_vel` 하나다. 그중 페이로드 모양까지 정한 것은 odom·battery·joint_states·telemetry와 `cmd_vel`이다. 봉투는 로봇 id를 맨 앞에 두고 순번이 없으며, 유실은 `gap`으로 알린다. NaN과 무한대는 null로 쓴다.
- **시험.** 103건이다(커밋 메시지 기준). 그중 93건이 계약 JSON 모양 시험이다. 나머지는 프로젝트 참조가 층 구조 표와 맞는지, 빈 호스트가 매핑 안 된 경로에 404를 내는지 등을 본다.
- **빌드 설정.** net9.0, C# 13, nullable, 경고를 오류로 처리, 결정적 빌드다. 패키지 버전은 한곳에서 고정한다.
- **설계 문서.** 위 여덟 편을 2026-12-09에 커밋했다.
- **배포물.** Linux 개발 PC에서 win-x64 self-contained publish가 폴더 하나(파일 340개, 약 107 MB)로 나오는 것까지 확인했다. 로봇 PC에서 실행하지는 않았다.

### 진행 중 · 계획

| 항목 | 상태 |
| --- | --- |
| C++ SDK · 서버 연동 | 다음 단계. 커밋 기준 코드는 아직 없다. |
| PRR 서버 · 명령 중재 | 미착수. 다음 목표는 PRR을 개발 PC에서 가짜 장치에 붙여, RES에 실물 로봇 한 대로 보이게 하는 것이다. |
| 실물 LiDAR `/scan` | 미착수. 코드가 없다. |
| 현장 검증 | 실물 로봇 현장 시험 전이다. |
| 로봇 접근 제어 | 계획. 다음 단계다. |

[//]: # "채울 것: PRR 덤프 분석(WinDbg) — 시나리오 분석을 실제로 마친 뒤에만 한 줄"

### 규모

- **VRR** — 커밋 581개(이 저장소 기준, 2026-08-10 ~ 11-11, 8월 200·9월 270·10월 102·11월 9). 첫 커밋은 이전 저장소에서 옮겨 온 코드로 시작한다. C++ 약 6.3만 줄, 그중 서버 약 5.2만 줄(빈 줄 제외, 주석 포함, 3D 모델 자산·문서 제외). gtest 케이스 서버 127건, 저장소 전체 175건(소스 기준 개수). REST 엔드포인트 93개(410 안내 경로 6개 제외), 스트림 23종, 마이그레이션 43개, Bruno 요청 101개.
- **PRR** — 커밋 2개(2026-12-09 — 뼈대·계약 타입 1, 설계 문서 1), 시험 103건(뼈대 커밋 메시지 기준).

## 내 역할

두 런타임의 코드와 VRR 이미지 내용은 내가 설계하고 결정했다. 구현은 Claude Code와 협업했다.

- **VRR** — 이 저장소의 커밋 581개 전부의 작성자다. 그중 532개에 Claude 공동 작성 표시가 있다. 서버 코드와 이미지 안에 들어가는 것은 내가 만들었고 이미지 빌드도 내가 돌렸다. 컨테이너 compose·네트워크·배포는 DevOps가 맡았다.
- **PRR** — 커밋 2개(뼈대·설계 문서) 모두의 작성자이고, 둘 다 Claude 공동 작성 표시가 있다.

동작 검증은 VRR은 Gazebo 시뮬레이션 로봇으로 했고, PRR은 계약 시험까지다.

[//]: # "채울 것: 내가 직접 한 일과 AI 에게 맡긴 일의 경계, 가장 중요했던 설계 판단 한두 개"

---
title: "Robot Runtime API"
summary: 로봇 제어 서버(VRR · PRR, Robot Runtime API). 로봇 한 대마다 하나씩 붙어 ROS 2 로봇을 REST·WebSocket·MQTT API로 제공하는 로봇 런타임 패키지. 런타임 서버 PC에서 ROS 2 Jazzy(navigation2·slam_toolbox)와 함께 돌고, 엔지니어링 PC의 RES가 이 API로 로봇을 다룸. 가상 로봇 제어 서버(VRR, Virtual Robot Runtime)로 로봇 6대를 서버 한 대에서 동시에 돌렸고(Docker Compose 배치), 실물 로봇 제어 서버(PRR, Physical Robot Runtime)는 H/W Abstraction C++ SDK를 거쳐 실물 장치를 다루는 ASP.NET Core 서버로, API 명세·공통 타입과 시험 103건을 작성·실행하고 MSSQL 8테이블 DDL·TVP 1종·Stored Procedure 4종을 작성해 Stored Procedure 시험 21건으로 검증함.
period: 2026-08 ~
role: 실무 프로젝트 — (주)엠엑스온 (기획·설계·구현)
kind: work
stack: [C++17, C#, ROS 2 Jazzy, navigation2, slam_toolbox, Gazebo, Boost.Beast, .NET 9, ASP.NET Core, PostgreSQL, MSSQL, Redis, Kafka, MQTT, Docker, k3s (배포는 팀 DevOps)]
order: 13
links: []
tagline: ROS 2 로봇 한 대를 REST·WebSocket·MQTT API로 제공하는 로봇 런타임
contribution: 런타임 서버·시뮬레이션 이미지 내용 기획·설계·구현(컨테이너 배포·네트워크는 DevOps)
kpis:
  - value: "581"
    label: 커밋
    note: 시뮬레이션 런타임 저장소 기준 · 2026-08-10 ~ 11-11
  - value: "93개"
    label: REST 엔드포인트
    note: 옛 경로 안내(410) 6개 제외 · GET 51 · POST 27 · PATCH 11 · DELETE 4
  - value: "23종"
    label: 스트림
    note: WebSocket · MQTT 공통 · 로봇→클라이언트 22 · 클라이언트→로봇 1
  - value: "6대"
    label: 서버 한 대에서 동시에 돌린 시뮬레이션 로봇
    note: 2026-10-23 ~ 10-29 · 로봇 1대 = 컨테이너 1개
hero:
  kind: image
  src: /projects/robot-runtime/runtime-deploy.webp
  alt: "Robot Runtime API 구성도 — 엔지니어링 PC, 런타임 서버 PC, 로봇"
  caption: "엔지니어링 PC의 RES(GUI · 관리 서버)가 REST · WebSocket으로 런타임 서버 PC의 Robot Runtime API에 붙고, 런타임은 같은 PC의 ROS 2 Jazzy(navigation2 · slam_toolbox)로 로봇을 움직임. 로봇은 로봇마다 따로 띄운 Gazebo 월드의 시뮬레이션 몸체이거나 실물 로봇 H/W임."
---

(주)엠엑스온에서 맡은 로봇 런타임 패키지임. 로봇 한 대마다 런타임 하나가 붙어, ROS 2 로봇을 REST·WebSocket·MQTT API로 제공함. 런타임은 런타임 서버 PC에서 ROS 2 Jazzy(navigation2·slam_toolbox)와 함께 돌고, 엔지니어링 PC의 [RES](/projects/res/)가 이 API로 로봇을 다룸.

구현은 둘임. VRR(Virtual Robot Runtime)은 Gazebo 시뮬레이션 로봇을, PRR(Physical Robot Runtime)은 실물 로봇을 맡음. 화면은 어느 쪽이든 하나의 API로 다룸.

## 01 기획 의도

- **문제** RES 관리 서버는 로봇에 명령하지 않음. 그래서 로봇을 움직이는 요청을 마지막으로 거르는 일은 로봇 곁의 런타임이 맡아야 함. 로봇마다 API가 다르면 화면도 로봇마다 따로 만들어야 함.
- **목표** 로봇 한 대에 런타임 하나를 붙여, ROS 2 로봇을 하나의 API로 제공함. 시뮬레이션 로봇과 실물 로봇은 이 API의 두 구현으로 둠.
- **제약** 시뮬레이션과 실물은 위치 참값과 장치 응답이 다름. 그래서 API는 자기가 붙은 환경을 밝히고, 시뮬레이션에서만 뜻이 있는 기능은 실물에서 거절해야 함.

### 무엇을 하는 패키지인가

Robot Runtime API는 ROS 2 로봇을 HTTP·WebSocket·MQTT로 감싸 밖에서 다룰 수 있게 하는 계층임. 런타임 하나가 로봇 한 대를 맡음. 로봇 id가 없거나 형식에 맞지 않으면 런타임이 뜨지 않음. 런타임은 프로토콜과 주행 기록, 원격 조종의 최종 검사를 맡고, 주행은 같은 PC의 navigation2에 맡김.

RES 관리 서버는 런타임에서 읽기만 함. 5초마다 생존 여부와 로봇 식별 정보를 조회하고, 최근 초기 위치와 최근 주행 한 건, 주행 설정 지문을 읽음. 주행 기록 DB도 읽기 전용으로 씀. 명령은 보내지 않음.

시뮬레이션 런타임에서 slam_toolbox는 새 지도를 만들 때 켬(`slam:=True`). 평소 주행은 AMCL과 map_server로 위치를 잡음.

## 02 설계 의도

```mermaid
flowchart TB
    user["운영자 · 엔지니어"]
    subgraph engPC["엔지니어링 PC"]
        app("RES GUI")
        server("RES 관리 서버")
    end
    subgraph rtPC["런타임 서버 PC · 로봇마다 런타임 하나"]
        subgraph api["Robot Runtime API"]
            core("core · REST · 주행 기록 · 원격 조종 검사")
            stream("stream · WebSocket · MQTT")
        end
        ros["ROS 2 Jazzy · navigation2 · slam_toolbox"]
    end
    rundb[("주행 기록 DB")]
    subgraph robotTier["로봇"]
        sim["시뮬레이션 몸체 · 로봇마다 따로 띄운 Gazebo 월드"]
        hw["실물 로봇 H/W · H/W Abstraction C++ SDK<br/>CAN 드라이브 · BMS · 원격 I/O"]
    end

    user --> app
    app -->|"로봇 목록 · 월드"| server
    app -->|"명령 · 경로 · 이력"| core
    app <-->|"지도 · 포즈 · cmd_vel"| stream
    server -->|"읽기만 · 생존 여부 · 식별 정보"| core
    server -->|"읽기 전용"| rundb
    core --> rundb
    core <-->|"중계 토픽 · 녹화 서비스"| stream
    api -->|"rclcpp"| ros
    ros -->|"Gazebo 브리지"| sim
    ros -->|"브리지 노드 · TCP"| hw
```

- **RES는 엔지니어링 PC 쪽, 런타임 서버 PC에는 로봇마다 런타임 하나와 그 ROS 2 그래프가 동작.** GUI는 런타임에 직접 붙어 명령과 스트림을 주고받음. RES 관리 서버는 런타임에서 읽기만 함. 시뮬레이션 로봇 6대를 돌릴 때는 RES도 같은 서버에 호스트 프로세스로 띄웠음.
- **시뮬레이션 로봇은 컨테이너 하나에 한 대임.** 런타임, ROS 2·navigation2와 그 로봇만의 Gazebo 월드가 한 컨테이너에 같이 뜸.
- **실물 로봇 제어기 PC에는 H/W 층만 둠.** H/W Abstraction C++ SDK가 장치를 다루고, 런타임 서버 PC의 ROS 2 브리지 노드에 TCP로 붙음.

### 로봇 등록과 환경 구분

RES는 로봇을 HTTP 주소와 WebSocket 주소 한 쌍으로 등록함. 5초마다 `identity`를 물어 로봇이 살아 있는지, 어느 로봇인지 확인함. 로봇 id를 넣은 경로 접두어를 지원하는 런타임이면 그 방식을 기억하고, 명령 주소와 스트림 주소에 그 접두어를 붙여 조립함.

런타임은 `identity` 응답에 자기가 붙은 환경(`environment`)을 `SIMULATION`·`PHYSICAL`·`UNKNOWN` 중 하나로 싣고, RES는 이 세 값을 받음. 설정에서 이 값을 `AUTO`로 두면 기동할 때 Gazebo 월드 토픽이 있는지 봄. 토픽이 없으면 실물이라고 추측하지 않고 `UNKNOWN`으로 둠. 통계 API는 이 값을 묶음·필터 축으로 둠. 그래서 시뮬레이션과 실물 기록을 한 평균에 섞지 않고 나눠 볼 수 있음.

랩 시작점 저장·되돌리기 같은 시뮬레이션 전용 API는 `SIMULATION` 환경이 아니면 409 `simulation_only`로 거절됨. 파라미터 자동 튜닝은 이 경로에 기대므로 시뮬레이션에서만 동작. 점수도 시뮬레이터의 참값 위치로 매김.

### 로봇 쪽 안전·접근 경계

아래는 시뮬레이션 런타임(VRR)에 들어 있는 장치임.

#### 로봇 지정과 신원

- **다른 로봇 ID가 지정된 요청은 거절함.** 런타임은 로봇 id 접두어가 붙은 경로와 붙지 않은 경로를 모두 받음. 접두어에 다른 로봇의 id가 적혀 있으면 `wrong_robot`으로 거절하고, core REST에서는 404임. 이 검사는 WebSocket 업그레이드보다 먼저 동작. 접두어는 라우터가 아니라 세션에서 떼어 내서, 컨트롤러는 경로 하나만 인지.
- **재시작을 감지함.** core와 stream은 프로세스를 띄울 때마다 각자 새 인스턴스 id를 만듦. core는 identity와 healthz 응답에, stream은 구독 응답에 로봇 id와 함께 실음. RES 화면은 로봇 id가 기대와 다르면 소켓을 닫고, 인스턴스 id가 바뀌면 그 로봇의 세션 상태를 초기화함.
- **DB 읽기는 자기 로봇으로 한정함.** 주행 기록 DB를 여러 런타임이 함께 쓰므로, 모든 저장소 접근에 로봇 id를 넘김.

#### 원격 조종과 브라우저 출처

- **stream이 먼저 거르고 core가 다시 봄.** stream은 다른 로봇(`wrong_robot`), 미션 중(`mission_active`), 명령을 받을 core가 없음(`no_commander`)을 바로 거절함. 주행 상태가 REQUESTED·ACCEPTED·EXECUTING·PAUSING·PAUSED·CANCELING이거나 상태를 읽지 못하면 미션 중으로 봄. core는 주행 기록 DB에서 실행 중인 미션을 다시 찾음. 이 값은 200 ms 동안 캐시하고, DB를 읽지 못하면 미션 중으로 봄.
- **자율 주행과 같은 길로 보냄.** 조종 명령은 core가 선언된 속도 한계로 자른 뒤 `/cmd_vel_nav`로 내보냄. 그래서 velocity smoother와 collision monitor를 자율 주행과 같은 순서로 지남. 선언된 한계가 0이면 자르지 않음.
- **500 ms 데드맨.** 조종 명령이 500 ms 동안 끊기면 core가 0 속도를 한 번 내보내고 발행을 멈춤.
- **송신자 경계는 LAN에 둠.** 시뮬레이션 런타임은 같은 LAN 안에서만 쓰는 것을 전제로 함. 여러 곳에서 동시에 보내면 들어오는 대로 전달하고, 송신자가 바뀐 사실은 로그에 남김.
- **브라우저 출처 허용 목록은 core에만 둠.**

### 결정 기록

#### core와 stream을 두 프로세스로
- **결정 질문** REST와 스트림을 한 프로세스에서 낼지, 나눌지?
- **선택 근거** 프로토콜별 구분보다 책임 분리를 우선했음. core는 로봇 제어와 DB 기록을, stream은 클라이언트 스트리밍을 담당해 제어·기록의 책임을 core에 모았음. stream은 DB 연결이 없고 navigation2 명령 기능도 끈 채 뜸. stream의 클라이언트 부하가 주행 명령 처리에 영향을 주지 않도록 프로세스를 분리했음.
- **감수한 트레이드오프** 두 프로세스는 ROS 2 중계 토픽과 녹화 서비스로 통신해야 함. 인스턴스 id도 따로 만듦.

#### 실물 안전 판단은 C++ SDK에
- **결정 질문** 실물 로봇의 속도 상한·명령 임대·링크 판정을 어디에 둘지?
- **선택 근거** 장치에 가장 가까운 C++ SDK를 안전 값의 정본으로 둠. 속도 상한·명령 임대·링크 판정은 SDK가 정하므로, 그 위 층에서 안전 계층을 다시 짤 필요가 없음.
- **감수한 트레이드오프** SDK와 그 위 층 사이에 경계가 하나 생기고, 양쪽 빌드를 함께 맞춰야 함.

#### 기록 저장소는 런타임마다
- **결정 질문** 주행 기록 DB를 두 구현이 하나로 맞출지, 구현마다 자기 스택에 맞게 둘지?
- **선택 근거** 구현마다 자기 스택에 맞는 저장소를 둠. VRR(C++17)은 PostgreSQL(libpqxx, 마이그레이션 43개)에 씀. PRR(ASP.NET Core)은 MSSQL을 쓰고, 드라이버(Microsoft.Data.SqlClient)와 Dapper로 .NET 서버와 같은 생태계 안에서 다루도록 설계함. 50 Hz 텔레메트리는 테이블 값 매개변수(TVP)로 묶어 Stored Procedure 한 번에 넣는 구조라, 묶음마다 왕복이 한 번이 됨. 주행 종료 KPI 계산과 롤업·보존 정리는 T-SQL Stored Procedure 안에서 처리함. 런타임 서버 PC용으로 MSSQL(SQL Server 2022) 공식 Linux 컨테이너의 Docker Compose 구성 파일을 작성했음.
- **감수한 트레이드오프** DB 엔진 두 가지를 운영해야 함. RES 관리 서버가 주행 기록을 읽는 길도 엔진마다 하나씩 필요함.

## 03 구현 과정

| 모듈 | 하는 일 |
| --- | --- |
| core | 로봇별 REST, 주행 기록 DB, navigation2 지휘. 원격 조종의 최종 검사와 데드맨. |
| stream | 로봇별 WebSocket·MQTT, rosbag2 캡처. DB와 navigation2 명령 기능이 없음. |
| 로봇 SDK | rcl 통신을 맡음. 두 프로세스가 이 SDK로 로봇을 다룸. |
| 실물 런타임(PRR) | 실물 로봇용 구현. ASP.NET Core 서버가 브리지 노드와 C++ SDK를 거쳐 장치를 다룸. |
| H/W Abstraction C++ SDK | 실물 장치(CAN 드라이브·BMS·원격 I/O)를 다루고 안전 판단을 맡는 C++ 층. |

### VRR — 시뮬레이션 런타임

C++17 ament 패키지 하나에서 공통 정적 라이브러리 하나와 프로세스 둘(core, stream)을 만듦. HTTP는 Boost.Beast 위에 직접 만든 라우터로 처리함. 두 프로세스는 2026-08-18에 나눴음.

- **REST(core).** 컨트롤러 15개에 엔드포인트 93개임. 옛 경로 6개는 따로 둔 안내 컨트롤러가 410 Gone으로 받아 새 경로를 알려 줌. 가장 큰 묶음은 주행(navigation) 26개임. 작업·경로·프리셋·최적화·시뮬레이션·초기 위치 요청은 본문에 모르는 필드가 있으면 거절함. 오류는 YAML 오류 카탈로그에서 상태 코드·출처·재시도 여부를 찾아 냄.
- **스트림(stream).** WebSocket과 MQTT가 같은 스트림 23종을 똑같이 다룸. 로봇에서 클라이언트로 가는 것이 22종, 클라이언트에서 로봇으로 가는 것은 `cmd_vel` 하나임. WebSocket은 stream 프로세스의 HTTP 리스너에서 업그레이드로 받음(core REST와는 다른 포트). 지도와 코스트맵 격자는 기본으로 zlib 레벨 1로 deflate한 뒤 base64로 보냄. 압축하지 못하면 원본 바이트를 그대로 base64로 보내고, 어느 방식인지 메시지의 encoding 필드에 적음. 설정 주석에 적힌 측정값으로는 1006×1674 격자의 프레임 크기와 런타임 쪽 인코딩 시간이 JSON 3.63 MB·54.1 ms에서 deflate 0.16 MB·4.4 ms로 감소. 모든 스트림에 공통으로, WebSocket 접속은 송신 큐가 64프레임 또는 8 MiB를 넘으면 오래된 프레임부터 버리고 버린 수를 `gap`으로 알림.
- **카메라 영상(stream).** 카메라 쪽에서 만든 JPEG(`CompressedImage`)를 다시 인코딩하지 않고 base64로 JSON에 실어 보내고, 프레임 사이를 최소 33 ms(최대 30 Hz)로 둠. 0.5초마다 구독자 수를 확인해, 보는 사람이 있을 때만 카메라 토픽을 구독함.
- **카메라 프로파일.** 시뮬레이션 카메라를 실물 RGB-D 센서의 기본 사양(컬러 1280×720 · 깊이 848×480 · 30 Hz)으로 모델링한 단일 로봇 시험 프로파일을 만들었음. 로봇 1대 시험에서 30 Hz 기대 프레임 대비 컬러 100%, 깊이 97~100%를 받았음. 운영 중인 로봇의 가상 카메라는 640×400 · 15 fps임.
- **시각 주행 거리계(VO) 정확도.** 5 m 직진과 제자리 1회전을 15·30·60 Hz로 두 번씩 녹화한 12건을 오프라인으로 재생해, VO · VIO · EKF 추정 72건을 시뮬레이터 참값과 비교했음. VO 단독 기준 직진 끝 거리 오차는 0.1~1.0%, 1회전 끝 각도 오차는 0.2° 미만임. VO의 진행 방향 속도만 EKF에 입력하도록 변경한 작업 기록에는 위치 오차 0.3 m 초과 주행 비율이 44%와 7%로 관측됐다고 남아 있음. 집단별 분모와 동일 측정 조건은 현재 보관 자료에서 확인되지 않아 통제된 A/B 실험이나 인과 효과로 해석하지 않음.
- **navigation2 지휘(core).** NavigateToPose·NavigateThroughPoses·FollowWaypoints 액션을 씀. 일시정지는 navigation2 목표를 취소하되 주행 기록 행은 열어 두고, 재개는 현재 위치에서 경로를 다시 생성함. configure 때만 읽는 파라미터를 바꾸면 navigation2 노드를 다시 구성한 뒤 응답함.
- **기록.** 주행 기록은 PostgreSQL(libpqxx)에 씀. 마이그레이션은 43개임. Redis와 Kafka도 필수 의존임. 주행마다 rosbag2 mcap을 캡처할 수 있지만 기본은 꺼져 있음. 한 바퀴에 약 180 MB라서임.

#### 1 컨테이너 = 1 로봇 = 런타임 + ROS 2 + Gazebo 월드

컨테이너 쪽은 분담이 나뉨. 이미지 안에 무엇이 들어가는지는 내가 만들었고 이미지 빌드도 내가 돌렸음. compose·네트워크(macvlan)·배포는 DevOps가 맡았음.

시뮬레이션 로봇의 배포 단위는 "로봇 1대 = 컨테이너 1개 = 월드 1개"임. 컨테이너 하나 안에 그 로봇의 Gazebo 월드, ROS 2 그래프, navigation2, 런타임이 모두 들어 있음. 로봇들은 서로의 시뮬레이션에 존재하지 않음.

처음에는 월드 컨테이너 하나에 여러 로봇이 함께 들어가는 방식으로 시작했음. 하루 만에 다섯 가지 문제가 나왔음. 참값 배분, 재기동 뒤 남는 유령 몸체, 반쯤 죽은 공유 Gazebo 서버, 기동 순서 경합, 모델 캐시 소유권 문제임. 그래서 2026-09-16에 공유 월드를 버리고 로봇마다 자기 월드를 갖게 바꿨음. 대가는 로봇끼리 시뮬레이션 안에서 서로를 보지 못한다는 점이고, 이것은 알고 내린 선택임.

이미지는 하나임. `ros:jazzy-ros-base` 위에 소스 빌드한 navigation2, Gazebo 시뮬레이터와 브리지, 런타임 순으로 층을 쌓았음. 어느 로봇으로 뜰지는 이미지에 굽지 않고 실행할 때 환경 변수로 정함.

컨테이너는 launch 파일 하나로 headless Gazebo 서버, 로봇 몸체, navigation2, 런타임을 한 프로세스 트리로 띄움. 컨테이너 하나가 로봇 전체의 고장 단위임. 컨테이너가 끝나면 Docker가 로봇 전체를 다시 띄움(`restart: unless-stopped`). 브리지 노드가 시뮬레이터의 참값 위치를 그 로봇의 ROS 도메인으로 실어 옴. 런타임은 이 값으로 초기 위치를 스스로 잡음.

로봇끼리 겹치지 않게 하는 장치는 아래와 같음.

| 겹치면 안 되는 것 | 장치 |
|---|---|
| ROS 2 통신 | 로봇마다 다른 `ROS_DOMAIN_ID` |
| Gazebo 통신 | 로봇 id로 만든 고유 `GZ_PARTITION`. 겹치면 같은 L2 위에서 두 월드가 하나로 붙음 |
| 컨테이너 이름·API 경로 | 로봇 id |
| 메시지 브로커 클라이언트 | 로봇별 client id. 겹치면 브로커가 기존 세션을 끊음 |
| 주행 녹화 파일(rosbag2) | 로봇별 이름이 붙은 볼륨 |
| 네트워크 주소 | macvlan으로 로봇마다 고정 LAN 주소를 주고, 포트 매핑 없이 REST·스트림 포트를 직접 개방 |

로봇마다 compose 파일을 따로 두지 않음. 모든 로봇이 compose 한 장을 쓰고, 로봇마다 다른 값은 로봇별 env 파일에만 있음. 반대로 Gazebo 모델 캐시 볼륨과 GPU 한 장은 모든 로봇이 함께 씀.

macvlan 컨테이너는 자기 호스트와 직접 통신할 수 없음. 그래서 호스트 프로세스로 도는 RES가 로봇에 닿도록 호스트 쪽 shim 인터페이스를 따로 둠. 띄우기·내리기·재기동은 스크립트 하나로 함. 확인은 Docker 없이 밖에서 하는 스모크 시험으로, 주소·포트와 `identity`가 돌려주는 로봇 id를 잼. 컨테이너 헬스체크도 로봇 id 접두어가 붙은 `identity` 경로를 호출함.

#### 몇 대를, 무엇을 위해 동시에 돌렸나

로봇 목록에는 시뮬레이션 로봇 7대(TurtleBot3 6대, AMR 몸체 1대)가 있음. 모두 런타임 서버 한 대(32코어, 메모리 30 GB, GPU 한 장)에 올렸음. 7대의 누적 주행 기록은 20,422건임(주행 요청 전체, 2026-08-13~11-23, 완주 19,214건).

동시에 돌린 최적화 회차(측정 포함)는 2026-10-01에 2대, 10-20에 4대, 10-23에 6대로 늘었음. 6대 동시 회차의 목적은 샘플러 2종(TPE, GP-BO) × 컨트롤러 3종(MPPI, Graceful, RPP)의 여섯 조합을 한 번에 돌리는 것이었음. 10-23의 첫 6대 학습은 컨트롤러 4축과 EKF 관련 5축, 모두 9축이었고, 10-26부터는 컨트롤러 축을 넓혀 9~11축으로 돌렸음. 같은 분에 시작한 6대 묶음은 10-26부터 10-29까지 열한 번임. 그중 40 trial 학습은 10-26의 세 번이고, 나머지는 이어 돌리기와 3 trial 재측정·조건 측정임.

2026-10-23에 6대가 함께 주행하는 동안 925개 표본을 남겼음. 호스트 사용 코어는 중앙값 18.1개(최대 31개), 메모리는 중앙값 21.6 GB였음. 로봇 한 대의 컨테이너는 중앙값으로 2.6코어, 1.25 GB를 썼음. 같은 날 각 TurtleBot3 시뮬레이션의 실시간 배율(RTF) 중앙값은 1.009였고, 가장 낮게 떨어진 값은 0.79였음. 10-26에는 최저값이 0.685까지 내려갔음.

10-29에는 6대 모두 가상 깊이 카메라를 켠 이미지로 재기동했음. 6대 모두 navigation2 전 노드가 active로 올라왔고, 모두 12바퀴의 점검 주행을 완주했음. 6대가 모두 카메라를 켜고 떠 있을 때 호스트 CPU는 95%까지 올랐음. 그래서 카메라 융합 학습은 2대씩 짝으로 돌리고, 쉬는 4대는 월드를 멈췄음. 쉬는 카메라 로봇의 Gazebo도 대당 약 1.35코어를 쓰기 때문임. 짝으로 돌 때 RTF는 0.96~1.00이었음.

이미지 버전은 전체 로봇에 하나로 맞춤. 한 대가 한 버전 앞서는 것까지만 두고 다음 배포에서 맞춤. 배포마다 버전별 스크립트를 쓰고 배포 이력에 기록함. 최적화 프로세스가 살아 있거나 어느 로봇에서든 회차가 돌고 있으면 스크립트가 배포를 거부함. navigation2 컨트롤러 4종(MPPI·RPP·Graceful·DWB)을 대상으로 한 자동 파라미터 튜닝은 2026-09-08부터 11-10까지 567회, 시도(trial) 4,750회임.

#### k3s로 묶기

위의 6대 동시 실행 수치는 Docker Compose와 스크립트 배치에서 잰 것임. k3s 배치는 같은 이미지를 로봇마다 Pod 하나로 올림.

<figure>
<img src="/projects/robot-runtime/k3s-pods.webp" alt="Multi-Robot Pods on k3s — 로봇마다 Pod 하나, 런타임 서버 한 대에 시뮬레이션 로봇 6대" width="2160" height="1350" loading="lazy">
<figcaption>런타임 서버 1대·GPU 1장(time-slicing) 위 k3s 클러스터에 시뮬레이션 로봇 6대를 Pod 하나씩 올림. Pod 하나에 Runtime API · ROS 2 · navigation2 · Gazebo가 듦. RES는 클러스터 밖 호스트 프로세스로 로봇마다 고정 주소에 붙고, 주행 기록과 메시지는 공용 인프라(DB · 메시지 브로커)로 감. 동시 주행 실측 수치는 위 Docker Compose 배치 기준임.</figcaption>
</figure>

초기 운영 문서는 이 규모에는 오케스트레이터를 붙이지 않고, 배포 대상이 수십 대가 되면 다시 판단한다고 적었음. 그 뒤 로봇 컨테이너가 7개까지 늘면서, 로봇별 값·재기동·GPU·주소를 스크립트로 맞추는 일이 커졌음. 7대는 그 기준보다 작음. 그래도 k3s로 묶는 이유는 대수가 아니라, 이 일을 선언형으로 두는 데 있음.

그래서 TurtleBot3 6대를 k3s 클러스터 하나로 묶음. AMR 몸체는 대부분의 배포에서 내려 두었으므로 클러스터에 넣지 않음. 얻는 것은 네 가짐. 첫째, 로봇별 설정을 선언형으로 둠. 둘째, 재기동과 상태 확인을 클러스터에 맡김. 셋째, GPU 한 장을 나눠 쓰는 방식을 명시함. 넷째, 로봇별 네트워크 주소를 매니페스트로 관리함. 이미지는 Docker 배치와 같은 것을 그대로 쓰고, 그 위에 매니페스트만 얹음.

Compose 요소는 k3s에서 이렇게 대응함.

| Docker Compose | k3s |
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

- **로봇마다 워크로드를 하나씩 둠.** 로봇마다 id·도메인·파티션·주소가 달라 한 템플릿의 서수 복제본(StatefulSet replicas N)으로 묶기 어려움. 그래서 로봇마다 replicas 1 워크로드를 둠. Deployment라면 `Recreate` 전략으로 옛 Pod를 먼저 내리고, StatefulSet은 Pod를 하나씩 내리고 다시 올리므로, 어느 쪽이든 롤아웃 중 같은 로봇이 두 개 뜨지 않음.
- **고정 주소와 shim.** RES는 로봇 주소를 전체 로봇에 걸쳐 중복 없이 등록하므로, Pod 주소는 Multus macvlan과 static IPAM으로 고정함. macvlan 컨테이너가 자기 호스트와 통신하지 못하는 제약은 Pod에서도 같으므로, 호스트에 남는 RES와 옵티마이저를 위한 shim 인터페이스를 k3s에서도 둠.
- **GPU 공유.** device plugin은 기본적으로 GPU 한 장을 컨테이너 하나에만 줌. 그래서 time-slicing을 켜고 Pod에 `runtimeClassName: nvidia`를 지정함. time-slicing은 연산 시간만 나누고 GPU 메모리는 나누지 않으므로, Docker 배치에서처럼 6대가 GPU 메모리 한 장을 함께 씀.
- **클러스터 밖에 남는 것.** RES 서버는 호스트 프로세스로 동작. 공용 인프라(DB·메시지 브로커)는 별도 머신에 있음. 파라미터 최적화 프로세스는 이미지에 들어 있지 않은 호스트 프로세스임.
- **k3s와 k8s.** k3s는 Kubernetes를 단일 바이너리로 묶은 배포판이라, 표준 API만 쓴 매니페스트는 다른 Kubernetes 클러스터로도 옮길 수 있음(저장소·네트워크·GPU 설정은 다시 맞춤).

### PRR — 실물 로봇 런타임

PRR은 Robot Runtime API의 실물 로봇 구현임. 런타임 서버 PC에서 ROS 2 곁에 돌고, 실물 로봇 제어기 PC에는 H/W 층만 둠. H/W Abstraction C++ SDK(C++ HAL)가 CAN 드라이브·BMS·RS485 IMU·원격 I/O를 다루고, 런타임 서버 PC의 ROS 2 브리지 노드에 TCP로 붙음. navigation2는 VRR과 같은 방식으로, rclcpp로 만든 C++ ROS 2 SDK를 서버가 프로세스 안에서 불러 지휘함.

실물에만 있는 명령은 구동 활성화·비활성화·고장 해제임. 이 명령은 전송으로 끝나지 않음. 장치의 응답을 기다려 수락(200)·거절(409 `robot_refused`)·시간 초과(504 `robot_timeout`) 가운데 하나를 HTTP 응답으로 그대로 반환하고, 장치 쪽과 연결이 없으면 아무것도 보내지 않고 503으로 응답함.

서버는 C#·.NET 9·ASP.NET Core임. 설계 문서와 REST API 명세를 먼저 쓰고 공통 응답·오류·스트림 타입 기준을 정했으며, 시험 103건(JSON 계약 93건·구조 및 연동 경계 10건)을 작성·실행했음. 기록 DB는 MSSQL 8테이블 DDL과 TVP 1종, T-SQL Stored Procedure 4종을 작성하고 Stored Procedure 시험 21건으로 동작을 검증했음.

Stored Procedure는 텔레메트리 일괄 적재, 주행 종료 KPI 계산, 분·일 롤업과 보존 정리, KPI 재계산을 담당함. `telemetry_sample`에는 월 파티션과 클러스터드 컬럼스토어를 적용했음. 기록 채널은 제어·스트림과 분리하고, 500 ms 또는 500행 중 먼저 도달하는 조건으로 묶어 TVP로 전달하는 배치 적재 경로를 설계했음(위 결정 기록). MSSQL 공식 Linux 컨테이너용 Docker Compose 구성 파일도 작성했음.

이 설계에서 DB는 기록만 받으므로, DB가 없거나 느리거나 죽어도 로봇 제어와 스트림은 그대로 동작. 텔레메트리 표본(50 Hz ODOM 등), 명령 이벤트와 장치 거절(NACK), 주행 시작·끝 기록이 모두 기록 채널 하나로 들어오고, BatchWriter 하나가 이 채널을 읽어 묶음. 텔레메트리는 값마다 한 행(이름·값·단위)으로 남기므로, 표본 하나에서 속도·자세처럼 여러 값을 남기면 그만큼 행이 늘어남. 묶음마다 텔레메트리는 TVP로 Stored Procedure 한 번에, 이벤트·NACK는 트랜잭션 한 번에 씀.

검증 범위: API 계약·구조 시험과 DB의 Stored Procedure 시험. 앱 배치 적재 경로는 설계 범위.

### 규모

- **VRR** — 커밋 581개(이 저장소 기준, 2026-08-10 ~ 11-11, 8월 200·9월 270·10월 102·11월 9). 첫 커밋은 이전 저장소에서 옮겨 온 코드로 시작함. C++ 약 6.3만 줄, 그중 서버 약 5.2만 줄(빈 줄 제외, 주석 포함, 3D 모델 자산·문서 제외). gtest 케이스 서버 127건, 저장소 전체 175건(소스 기준 개수). REST 엔드포인트 93개(410 안내 경로 6개 제외), 스트림 23종, 마이그레이션 43개, Bruno 요청 95개. 시뮬레이션 로봇 7대의 누적 주행 기록 20,422건(2026-08-13~11-23, 완주 19,214건), 자동 파라미터 튜닝 567회 · 시도 4,750회(2026-09-08~11-10).
- **PRR** — 공통 타입과 API 시험 103건(JSON 계약 93건·구조 및 연동 경계 10건). MSSQL 8테이블 DDL·TVP 1종·Stored Procedure 4종, Stored Procedure 시험 21건(API 시험과 별도 집계).

## 내 역할

런타임 패키지의 설계와 결정, 구현을 맡았음.

- **VRR** — 이 저장소의 커밋 581개 전부의 작성자임. 서버 코드와 이미지 안에 들어가는 것은 내가 만들었고 이미지 빌드도 내가 돌렸음. 컨테이너 compose·네트워크·배포는 DevOps가 맡았음.
- **PRR** — API 명세와 문서, 공통 타입과 시험 103건, MSSQL 8테이블 DDL·TVP 1종·Stored Procedure 4종과 Stored Procedure 시험 21건, Docker Compose 구성 파일을 작성했고, 기록 채널의 배치 적재 경로를 설계했음. C++ HAL을 구현해 CAN·RS485·원격 I/O를 장치별 경계로 나눴음.

동작 검증은 VRR은 Gazebo 시뮬레이션 로봇으로 했고, PRR은 API 시험 103건으로 응답 구조와 계층 경계를, Stored Procedure 시험 21건으로 롤업·보존·KPI 계산 값을 확인했음.


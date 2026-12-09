---
title: "Robot Engineering Studio · 화면 설계"
summary: "화면 설계 — 설계 원칙, 색·글꼴 토큰, 화면 목록과 주요 화면 정의, 그리고 원격 운전 기어·2D 지도와 3D 렌더링·카메라 영상·Form/YAML 편집기의 상호작용."
period: 2026-08 ~ 2026-10
role: 혼자 설계·구현 (GUI)
kind: personal
stack: [React 19, TypeScript, Vite, React Router 7, Zustand, TanStack Query, Three.js, React Three Fiber, ECharts, lucide-react]
order: 102
parent: res
tab: 화면 설계
---

RES의 화면은 로봇 여러 대를 다루는 계기판이다. 글씨는 작고, 패널은 촘촘하고, 프레임은 카드보다 도면에 가깝다. 이 페이지는 그 화면을 어떤 원칙으로 정했는지, 어떤 토큰으로 그렸는지, 화면마다 무엇이 어디에 있고 어떻게 움직이는지를 정리한다.

기준은 `@res/app` 0.19.1의 코드다. 예전 기획 문서와 코드가 다른 곳은 코드를 따랐다.

## 설계 원칙

코드 주석과 설계 문서에 적어 두고 지킨 규칙들이다. 끝에 근거 파일을 붙였다.

1. **빈 것은 비어 있다고 보인다.** 가짜 데이터가 진짜 행세를 하지 않는다. 등록된 로봇이 없으면 "No robots", 짧은 한국어 안내, 등록 버튼만 나온다. 포즈를 모르면 로봇을 그리지 않는다. 2D 지도는 데이터가 없는 레이어를 숨기지, 가짜 도형으로 채우지 않는다. 월드 편집기의 합성 지도 하나는 직접 골라야 열리고 DEMO 표시가 붙는다. 설정 화면의 fixture에는 STUB 표시가 붙는다. — `HomePage.tsx`, `demoMap.ts`, 대시보드 화면 정의 §4
2. **모르는 것은 통과가 아니다.** 출발 전 점검(preflight)은 ok·fail·unknown 세 값이다. unknown은 황색, fail은 적색이다. 위치 추정처럼 확인되지 않은 항목이 있으면 Start가 막힌다. 모르는 값은 `—`로 두고, 진행률을 모르면 0% 대신 빗금 막대를 그린다. 예외가 하나 있다. 로봇 쪽이 비상정지 상태를 아예 내보내지 않으면 `N/A`로 보이되 막지는 않는다. 막으면 영영 출발할 수 없기 때문이다. — `dashboardStore.ts`, 대시보드 화면 정의 §3
3. **가장 위험한 실패가 가장 초록색일 수 있다.** 로봇 카드의 판정 순서는 신원 충돌 → 서버의 생존 확인 → 스트림 소켓이다. 자기가 다른 로봇이라고 말하는 VRR은 멀쩡히 응답하면서 남의 이력에 쓴다. 그래서 Conflict가 초록을 덮는다. 생존 확인은 되는데 소켓만 끊겼다면 로봇이 죽은 게 아니라 스트림을 잃은 것이다. 이건 No Stream(황색)으로 따로 말한다. — `fleetModel.ts`
4. **계획만 있는 화면은 정의만 보인다.** 아직 만들지 않은 워크스페이스는 흉내 낸 도구 대신 무엇을 맡을지 적은 정의 페이지를 띄운다. 쓸 수 없는 컨트롤은 없는 것보다 나쁘다. — `workspaces.ts`, `PlannedWorkspacePage.tsx`
5. **그린 것에 대한 컨트롤만 둔다.** 경로 & 태스크 화면은 로봇을 그리지 않는다. 그래서 로봇 가운데 두기·따라가기·로봇 기준 회전 버튼을 빼고, 따라가기도 꺼 둔다. — 경로 화면 정의 §1
6. **첫 상태는 그 화면의 일에 맞춘다.** 원격 운전은 P에 주차된 채 바로 조작할 수 있는 상태로 열린다. 3D 뷰는 로봇 뒤를 따라가는 카메라로 열린다. 운전하는 사람은 로봇이 가는 쪽을 보기 때문이다. 통계는 분포부터 보이는 Charts 모드로 열린다. — `TeleopPage.tsx`, `useViewMode.ts`
7. **실물로 그린 컨트롤은 실물처럼 움직인다.** 기어 셀렉터는 색만 바꾸지 않고 움직인다. 스틱은 게이트를 따라 미끄러지고, 다이얼은 돌고, 거절된 변속은 튕긴다. 페달에는 유격과 밟히는 시간이 있고, 방향키 조향은 가운데에서 한 번 멈춘다. 운전대·페달·계기판은 두 테마 모두 어둡다. 라이트 테마라고 운전대가 베이지색이면 다른 차가 된다. — `GearSelector.tsx`, `teleopModel.ts`, `SteeringCockpit.tsx`
8. **자율 주행이 로봇을 잡으면 수동 조작은 잠기고, 이유를 보인다.** 미션이 RUNNING·PAUSED·CANCELLING이면 원격 운전은 P로 잠기고 안내가 뜬다. 미션이 끝나도 P에 그대로 있다. 제어권은 돌려주되 떠밀지 않는다. 설정 화면도 다른 쪽이 설정을 쥐고 있으면 Locked 배너와 그쪽으로 가는 링크를 띄운다. — `useTeleopController.ts`, `ConfigWorkspace.tsx`
9. **SLAM 지도는 RViz와 같은 모양으로 그린다.** 지도 색은 취향이 아니라 ROS에서의 의미다. 그래서 2D·3D 캔버스는 두 테마 모두 어둡고, 상수는 RViz의 navigation2 기본 설정에서 그대로 옮겨 왔다. — `tokens.css`, `rvizNavigation2ViewConfig.ts`
10. **완성된 화면에 설명 문장을 넣지 않는다.** 설명은 올리면 바로 뜨는 `HoverHint`로 둔다. 브라우저 기본 `title` 툴팁은 늦게 뜨고, 글씨가 작고, 꾸밀 수 없어서 아이콘 버튼의 짧은 이름에만 쓴다(대시보드·런처·이력·설정 화면 몇 곳에는 아직 설명 문장이 `title`에 남아 있다). 다만 판정 문장(주의 목록, 출발 전 점검 사유, 잠금 사유)은 한국어 문장으로 쓴다. 라벨은 영어, 판정은 한국어다. — GUI 문서 07 §4, 런처 디자인 브리프
11. **접근성은 잰다.** 대비를 재서 토큰 옆 주석에 적었다. 9–11px 글자에 쓰는 muted 색은 WCAG AA 4.5:1을 넘기도록 값을 올렸다. `prefers-reduced-motion`을 따르고, 아이콘만 있는 버튼에는 `aria-label`을 단다. — `tokens.css`, GUI 문서 07 §3
12. **성능 때문에 화면을 깎지 않는다.** 바뀐 게 없으면 그리지 않는다. 2D는 요청이 있을 때만 한 프레임, 3D는 `frameloop="demand"`다. 픽셀 비율은 1.5에서 자른다. 스트림은 50ms·250ms 단위로 모아 store에 쓰고, 그래서 생기는 끊김은 포즈 보간으로 메운다.

## 색과 토큰

화면 틀(패널·글자·배지·버튼·표·대화상자)의 색은 모두 역할 토큰에서 온다. 토큰은 라이트와 다크로 두 번 정의한다. 전역 CSS의 화면 틀 규칙에는 색 값을 직접 쓰지 않는다. 색 값 하나가 남아 있으면 그 패널은 테마를 따라가지 못한다. 전역 CSS에 남은 색 값은 두 테마에서 같아 보여야 하는 것들이다. 캔버스와 그 위에 뜨는 오버레이, 범례, 원격 운전 하드웨어, 그림자, 모달 뒤를 덮는 막.

- 라이트 값이 기본 토큰 세트다. 처음 설치하면 System이라 `<html data-theme>`이 비어 있고 OS 설정을 따른다. Light·Dark를 고르면 값이 들어간다. 토글은 Light·Dark·System 세 버튼이다.
- 캔버스와 데이터 색은 테마를 따라 바뀌지 않는다.

### 면

| 토큰 | 라이트 | 다크 | 쓰임 |
|---|---|---|---|
| `--app-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#eef1f5;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#eef1f5` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#07111c;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#07111c` | 페이지 바탕 |
| `--header-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffffff` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#09131f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#09131f` | 헤더 |
| `--rail-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#f7f9fb;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#f7f9fb` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0a1420;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0a1420` | 내비게이션 레일 |
| `--panel-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffffff` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0d1824;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0d1824` | 패널 |
| `--panel-bg-elevated` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffffff` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#111d2a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#111d2a` | 떠 있는 패널 |
| `--panel-header-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#fbfcfd;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#fbfcfd` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0c1722;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0c1722` | 패널 머리 |
| `--inset-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#f2f5f8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#f2f5f8` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#08121b;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#08121b` | 들어간 칸 |
| `--hover-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#f4f7fa;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#f4f7fa` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#111d2a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#111d2a` | 올렸을 때 |
| `--overlay-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(255 255 255 / 94%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(255 255 255 / 94%)` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(9 21 32 / 94%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(9 21 32 / 94%)` | 떠 있는 판 |
| `--scrim` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(18 26 36 / 42%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(18 26 36 / 42%)` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(2 8 14 / 76%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(2 8 14 / 76%)` | 대화상자 뒤 |

### 선과 글자

| 토큰 | 라이트 | 다크 | 쓰임 |
|---|---|---|---|
| `--border-subtle` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#e7ebf0;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#e7ebf0` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#1b2938;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#1b2938` | 패널 안 구분선 |
| `--border` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#d3dae2;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#d3dae2` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#243244;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#243244` | 패널 테두리 |
| `--color-border-strong` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#adb8c4;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#adb8c4` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#34465a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#34465a` | 가리키는 대상의 테두리 |
| `--text-primary` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#10161d;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#10161d` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#e7edf5;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#e7edf5` | 본문 |
| `--text-secondary` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#4c5762;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#4c5762` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#93a1b3;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#93a1b3` | 보조 글자 |
| `--text-muted` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#626d78;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#626d78` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#7e8ea2;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#7e8ea2` | 9–11px 라벨. AA 4.5:1을 넘기도록 올린 값 |
| `--on-solid` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffffff` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffffff` | 채운 버튼 위 글자 |

### 주 색과 판정 색

판정 색은 선·틴트·잉크(틴트 위 글자) 세 가지가 한 벌이다. 배지는 이 셋으로 이루어지고, 셋은 같이 움직여야 한다.

| 토큰 | 라이트 | 다크 | 메모 |
|---|---|---|---|
| `--primary` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#1668d6;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#1668d6` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0e6ff7;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0e6ff7` | 다크 값은 흰 글자 대비 4.53:1. 원래 쓰던 #1677ff는 4.10:1이었다 |
| `--primary-ink` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#14559f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#14559f` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#9ec4ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#9ec4ff` | |
| `--primary-soft` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(22 104 214 / 8%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(22 104 214 / 8%)` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(22 119 255 / 14%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(22 119 255 / 14%)` | |
| `--success` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#16884a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#16884a` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#21c76a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#21c76a` | |
| `--success-ink` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#10683a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#10683a` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#67e99a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#67e99a` | |
| `--warning` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#9a6a06;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#9a6a06` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#d7a522;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#d7a522` | |
| `--warning-ink` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#7d5605;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#7d5605` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffe089;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffe089` | |
| `--danger` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#c22c33;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#c22c33` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#df454a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#df454a` | |
| `--danger-ink` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#9d2229;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#9d2229` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffc5c8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffc5c8` | |
| `--info` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#006fa8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#006fa8` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#25a7e8;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#25a7e8` | 라이트 값은 자기 틴트 위 4.56:1, 흰 바탕 위 5.47:1 |
| `--info-ink` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0c6693;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0c6693` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#6fc7ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#6fc7ff` | |

- **명령 버튼:** 흰 바탕에서 틴트는 물 빠진 색처럼 보인다. 실제로 Place Goal 버튼이 꺼진 버튼처럼 읽혔다. 그래서 라이트는 색을 100% 채우고 흰 글자를 쓴다. 다크는 34% 틴트를 그대로 쓴다(`--action-fill-mix`).
- **상태 배지:** 정상·연결은 success, 진행 중(running)은 info 파랑, 경고는 warning, 오류는 danger, 오프라인은 회색 글자에 들어간 칸 바탕이다. 진행 중이 파랑인 이유가 있다. 완료(SUCCEEDED)와 진행 중이 같은 초록이었을 때는 글자를 읽어야만 둘을 구분할 수 있었다.
- **플리트 목록의 작은 배지:** 채운 알약 대신 테두리만 있는 각진 배지(4px, 모노 9px)다. 열 개가 세로로 늘어서도 불빛 기둥이 아니라 라벨 기둥으로 읽힌다.
- **주행 방식:** AGV는 주 색 파랑, AMR은 warning 호박색이다.

### 캔버스와 데이터 색 (테마 무관)

| 토큰 | 값 | 쓰임 |
|---|---|---|
| `--canvas-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#0d1620;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#0d1620` | 캔버스 바탕 |
| `--canvas-ink` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#d4dde2;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#d4dde2` | 캔버스 위 글자 |
| `--canvas-ink-muted` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#93a1b3;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#93a1b3` | 캔버스 위 보조 글자 |
| `--canvas-panel-bg` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(9 18 27 / 88%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(9 18 27 / 88%)` | 캔버스 위 툴바·범례 |
| `--canvas-panel-border` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:rgb(64 86 104 / 78%);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`rgb(64 86 104 / 78%)` | 그 테두리 |
| `--data-route` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#72e69a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#72e69a` | 경로 |
| `--data-sim` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#9c46ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#9c46ff` | 시뮬레이터 계열 |
| `--data-goal` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ffd166;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ffd166` | 목표 |
| `--data-sim-ink` | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#8a34ed;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#8a34ed` / <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#b45eff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#b45eff` | 글자로 쓰는 시뮬레이터 색. 이것만 테마를 따라 바뀐다 |

데이터 색은 그 색 자체가 대상이다. 차트 범례의 초록과 지도 위 경로의 초록이 다르면 읽는 사람에게는 서로 다른 두 물체가 된다. 그래서 바꾸지 않는다. 다만 `--data-sim` 보라를 9px 글자로 틴트 위에 쓰면 대비가 3.6:1 정도라 읽히지 않는다. SIMULATION 칩은 색이기 전에 단어라서 글자용 잉크를 따로 두었다.

### 원격 운전 하드웨어 (두 테마 모두 어둡게)

| 부분 | 색 |
|---|---|
| 계기판 유리 | <span style="display:inline-block;width:28px;height:14px;border-radius:3px;background:linear-gradient(180deg, #2a323c, #1e242b 58%, #191e25);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2a323c → #1e242b → #191e25` |
| 다이얼·바늘 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#21c76a;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#21c76a` |
| 들어간 기어 글자 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#2fe37c;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#2fe37c` |
| 운전대 림 (가죽) | <span style="display:inline-block;width:28px;height:14px;border-radius:3px;background:radial-gradient(circle at 35% 28%, #414a55, #2a3038 52%, #191d22);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#414a55 → #2a3038 → #191d22` |
| 스포크 (금속) | <span style="display:inline-block;width:28px;height:14px;border-radius:3px;background:linear-gradient(180deg, #59646f, #3a434c 45%, #22282e);vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#59646f → #3a434c → #22282e` |

## 글꼴과 레이아웃

### 글꼴

| 토큰 | 값 |
|---|---|
| `--font-sans` | Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif |
| `--font-mono` | 'Ubuntu Sans Mono', 'Ubuntu Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', monospace |

웹 폰트는 싣지 않는다. 주로 쓰는 리눅스 작업용 PC에는 Inter가 없어서 `system-ui`, 곧 Ubuntu가 잡힌다. 모노 글꼴은 거기에 맞춰 Ubuntu Sans Mono를 앞에 두었다. 코드, 측정값, 표, 헤더 시계는 모노에 `tabular-nums`를 써서 자릿수가 세로로 맞는다.

### 글자 크기

| 쓰임 | 크기·굵기 |
|---|---|
| 본문 | clamp(11px, 0.75vw, 13px), 줄 높이 1.4 |
| 패널 제목 | clamp(11px, 0.8vw, 13px), 650 |
| 제품 이름 | clamp(15px, 1vw, 17px), 자간 -0.02em |
| 배지 | 9px, 700, 대문자, 자간 0.04em |
| 내비게이션 라벨 | 9px |

CSS에 쓰인 글자 크기를 세면 10px 146번, 11px 117번, 9px 92번, 12px 45번이고 15–22px는 몇 번뿐이다. 작은 글씨로 빽빽하게 채운 계기판 UI다.

### 모서리와 간격

| 토큰 | 값 | 메모 |
|---|---|---|
| `--panel-radius`·`--chip-radius` | 2px | 카드보다 도면에 가까운 사각 프레임 |
| `--header-height` | 47px | |
| `--nav-rail-width` | 57px | 1920px 이상에서는 64px |
| `--panel-gap` | clamp(4px, 0.4vw, 6px) | |
| `--panel-padding` | clamp(8px, 0.65vw, 11px) | |
| `--compact-row-height` | clamp(25px, 1.75vw, 28px) | |
| 패널 머리 높이 | 39px | |

### 반응형

| 폭 | 레이아웃 |
|---|---|
| 1920px 이상 | 레일 64 · 왼쪽 220 · 가운데 · 오른쪽 370 |
| 1440–1919px | 레일 · clamp(195px, 13vw, 220px) · 가운데 · clamp(330px, 23.1vw, 370px) |
| 1200–1439px | 열을 좁히고 레일을 촘촘하게 |
| 1199px 이하 | 양쪽 도구 열이 160ms 슬라이드 서랍으로 바뀌고, 헤더에 서랍 버튼이 생긴다 |
| 899px 이하 | 레일이 화면 아래 탭 바가 된다. 시계를 숨기고 캔버스를 한 열로 |

### 만드는 방식

- 스타일은 토큰 파일과 전역 CSS 하나(약 13,700줄)뿐이고, BEM 클래스와 `clsx`를 쓴다. CSS Modules·CSS-in-JS·Tailwind는 쓰지 않는다. 아이콘은 lucide-react다.
- 공용 UI는 `Panel`, `SectionHeader`, `StatusBadge`, `IconButton`, `Spinner`(라벨 필수), `HoverHint`, `ThemeToggle`, `ToggleRow`, `ResponsiveDrawer` 아홉 개로 적게 둔다.

## 화면 목록

```mermaid
flowchart LR
    subgraph proj["프로젝트 쪽 · 만든다"]
        P0["/project"]
        W["월드 워크스페이스"]
        WE["월드 편집기"]
        C["설정·태스크·장치 엔지니어링"]
    end
    subgraph ops["운영 쪽 · 쓴다"]
        H["/home 런처"]
        R["/robot/:id 로봇 워크스페이스"]
        M["멀티 로봇"]
    end
    H -->|Open Workspace| R
    H -->|Project| P0
    P0 --> W --> WE
    P0 -.-> C
    style C stroke-dasharray: 5 4
    style M stroke-dasharray: 5 4
```

점선으로 그린 화면은 아직 만들지 않았고, 지금은 정의 페이지만 띄운다.

| 주소 | 화면 | 하는 일 | 상태 |
|---|---|---|---|
| `/home` | 런처 | 등록된 로봇 전체의 상태와 활동을 한 화면에. 로봇을 고르고 들어간다. 로봇은 움직이지 않는다 | 구현 |
| `/robot/:id/dashboard` | 대시보드 | 2D 지도·3D 월드·텔레메트리. 초기 포즈, 목표, 경로 실행, 일시정지·재개·취소 | 구현 |
| `/robot/:id/teleop` | 원격 운전 | `/cmd_vel` 수동 운전. 운전대 콕핏 또는 조이스틱 | 구현 |
| `/robot/:id/route` | 경로 & 태스크 | 경로 목록, 노드 편집, 노드별 태스크, 실행·저장·삭제 | 구현. 로봇 쪽 저장은 빌드 플래그 뒤에 있고 기본은 stub |
| `/robot/:id/history` | 이력 | 지난 주행 필터, 한 건 상세, 여러 건 겹쳐 비교 | 구현 |
| `/robot/:id/optimization` | 최적화 | 파라미터 자동 튜닝 시작, 실시간 진행, 수렴 차트, 적용. 결론부터 보인다 | 구현 (실행은 로봇 쪽) |
| `/robot/:id/statistics` | 통계 | Report·Charts·Comparison 세 모드 | 구현 |
| `/robot/:id/config` | 설정 | ROS 2 파라미터 YAML을 폼 또는 YAML로 편집 | 화면만. 설정 API가 아직 없어 fixture로 돈다 |
| `/project` | 프로젝트 | 프로젝트 쪽 모듈 카드. 구현된 것은 열고, 계획된 것은 정의로 | 구현 |
| `/project/worlds` | 월드 | SLAM 지도(PGM + YAML) 올리기, 서버에 있는 지도 다시 열기, DEMO 표시가 붙은 데모 지도 열기 | 구현 |
| `/project/worlds/editor` | 월드 편집기 | 지도에 벽·물체·가상 벽과 높이를 달고, 3D로 미리 본 뒤 .glb로 생성(Bake) | 구현 |
| `/project/…` 3개 | 설정·태스크·장치 엔지니어링 | 아티팩트를 만드는 워크스페이스 | 계획 (정의 페이지) |
| `/operations/multi-robot` | 멀티 로봇 | 층 전체를 지도 하나에 | 계획 (정의 페이지) |
| — | 튜닝 뷰 | 파라미터 트리와 변경 비교 | 설계 문서만, 주소 없음 |

- `/`와 모르는 주소는 `/home`으로 간다.
- 로봇 화면 일곱 개는 `/dashboard`처럼 로봇 없는 주소로도 열린다. 그때는 마지막에 연 로봇을 쓴다.
- 로봇 워크스페이스는 원래 있던 단일 로봇 대시보드를 그대로 감싼 껍데기다. 껍데기는 로봇을 더할 뿐 기존 화면에서 아무것도 빼지 않는다.
- 왼쪽 레일 순서: Dashboard·Teleop·Route & Task·History·Optimization·Statistics·Config, 빈칸, Project·Operations.

## 화면 정의

### 런처 — `/home`

<figure>
<picture>
<source media="(prefers-color-scheme: light)" srcset="/projects/res/launcher-light.webp">
<img src="/projects/res/launcher-dark.webp" alt="플리트 런처" width="2160" height="1350" loading="lazy">
</picture>
<figcaption>플리트 런처 — 로봇 7대 가운데 2대가 주행 중이고 3대는 연결이 끊겨 주의 목록에 올라 있다. 가운데 지도에는 고른 로봇과 같은 지도의 다른 로봇이 함께 보인다. 캡처는 시뮬레이션 로봇으로 찍었고, 로봇·월드 이름과 주소 일부는 공개용으로 바꿨다.</figcaption>
</figure>

등록된 로봇이 어떤 상태인지, 무엇을 하고 있는지를 한 화면에 모은다. 로봇은 여기서 고르기만 하고 움직이지 않는다. 세 열이 각각 질문 하나에 답한다. 왼쪽은 어떤 로봇이 있고 어떤 상태인가, 가운데는 고른 로봇이 어디 있는가, 오른쪽은 무엇에 사람이 필요하고 방금 무슨 일이 있었는가.

| 영역 | 크기 | 내용 |
|---|---|---|
| 헤더 | 47px | 제품 이름, 플리트 요약 칩 `Robots N · Driving x/N · Attention x/N · Offline x/N`, 테마 토글, Project 링크, + Register Robot |
| 로봇 목록 | 216px | 로봇마다 이름과 작은 상태 배지 한 줄 |
| 지도 미리보기 | 나머지 | 고른 로봇의 2D 지도. 같은 지도의 다른 로봇은 작게 같이 그린다. 지도 구독은 로봇 수와 상관없이 하나 |
| 오른쪽 열 | 336px | 고른 로봇 카드(지도·위치·속도·VRR의 CPU/RAM·마지막 주행, Open Workspace·History), 주의 목록(없으면 숨김), 월드 목록, 최근 주행 피드 |

- **요약 칩:** Driving·Attention·Offline은 전체 수에 대한 분수(`x/N`)로 쓴다. 셋을 더해 보는 사람이 없도록. Attention이 1 이상이면 칩이 강조된다.
- **갱신 주기:** 플리트 스냅샷 5초, 로봇별 스트림 탐침은 1초마다 화면 반영, 최근 주행 10초. 새 프레임이 없어도 1초마다 "얼마나 오래됐나"를 다시 판정한다.
- **배지 판정:** Conflict → Offline → Connecting → No Stream → 주행 상태 순으로 앞의 것이 이긴다. 그 옆에 서버의 생존 확인 배지가 따로 붙는다. DEGRADED는 회색이 아니라 호박색이다. 힘겹게 응답하는 로봇과 꺼진 로봇은 다르게 보여야 한다. 화면이 모르는 새 상태가 와도 지우지 않고, 서버가 쓴 단어 그대로 호박색으로 보인다.
- **빈 상태:** "No robots", 짧은 한국어 안내, Register Robot 버튼.
- **로봇 등록:** 모달에서 서버에 등록하면 플리트 스냅샷을 바로 다시 받는다.

### 대시보드 — `/robot/:id/dashboard`

<figure>
<picture>
<source media="(prefers-color-scheme: light)" srcset="/projects/res/dashboard-light.webp">
<img src="/projects/res/dashboard-dark.webp" alt="로봇 대시보드" width="2160" height="1350" loading="lazy">
</picture>
<figcaption>로봇 대시보드 — 경로 주행 중인 로봇. 2D SLAM 지도와 3D 월드를 나란히 놓고, 아래에 텔레메트리 차트 6개.</figcaption>
</figure>

로봇 한 대를 시운전하는 콘솔이다. 2D 지도와 3D 월드에 로봇·경로·센서를 같이 그리고, 주행을 시작하고 멈춘다.

| 영역 | 폭 | 내용 |
|---|---|---|
| 헤더 | 높이 47px | 런처로 가는 로고, 로봇 전환(보던 화면 유지), 로봇 쪽 프로세스 상태(VRR·navigation2·시뮬레이터), 벽시계·ROS·steady 시계와 수신률, 테마 토글 |
| 레일 | 57px | 화면 전환 |
| 왼쪽 도구 | clamp(195px, 13vw, 220px) | 주행 방식 AGV(노드)·AMR(점 대 점), 도구(Select·Pan·Nodes·Goal Pose·Initial Pose), 자동 초기 포즈, 지도 레이어 16개, 2D·3D 보기, 로봇 제어(점검 목록 → Start 또는 Place Goal·Pause·Resume·Cancel) |
| 가운데 | 나머지 | 2D SLAM 패널, 3D 시뮬레이션 월드 패널, 텔레메트리 차트 6개(선속도·각속도·경로 이탈·위치 추정 오차·CPU·RAM) |
| 오른쪽 도구 | clamp(330px, 23.1vw, 370px) | 로봇 상태(미션 진행 + 텔레메트리·스트림·알람 탭), 경로 편집 패널(작은 지도, 저장된 경로, 프리셋, 동기화 칩) |

- **2D 패널:** 확대·이동·맞춤·로봇 따라가기·로봇 기준 회전·노드 추가·레이어·설정 툴바. 머리에는 PNG 캡처·맞춤·초기화·전체 화면. 지도 위에 고정 프레임, 배율, m/px, FPS, TF 지연 경고를 띄운다.
- **3D 패널:** 월드 선택, 새로고침, 캡처, 맞춤, Follow robot(뒤따르기), Ride robot(1인칭), 초기화, 전체 화면. 표시 설정에는 다른 로봇 투명도, 월드 투명도, 가림 페이드, 그림자, 바닥 격자, 축 표시, 카메라 모니터가 있다.
- **출발 전 점검:** Localization, Route valid(AGV) 또는 Goal(AMR), E-stop. 하나라도 통과하지 못하면 Start가 꺼지고 사유가 한 줄 나온다. 고장(fail)이 미확인(unknown)보다 먼저 보인다.
- **미션 진행:** 모르는 값은 `—`, 진행률을 모르면 빗금 막대.
- **대기 상태:** 2D는 연결됐지만 지도가 아직 없으면 지도 데이터를 기다린다고 보이고, WebGL이 없으면 대체 문구를 보인다. 3D는 로딩 / 월드 데이터 대기 / API 오류를 구분한다.
- **데모용 비상정지 우회**를 켜면 "SAFETY SOURCE MOCKED" 배너가 계속 떠 있다.

주행 제어는 클릭이 아니라 로봇이 보낸 상태로 확정한다. Pause·Resume은 낙관적으로 바꾸지 않고 스트림을 기다린다. Cancel은 한 번 누르면 바로 CANCELLING으로 가고, 요청이 실패하면 되돌린다. BLOCKED는 저장하는 상태가 아니라, IDLE인데 점검이 통과하지 않을 때 그리는 모습이다. 그래서 상태 칩과 꺼진 버튼이 서로 다른 말을 하지 않는다.

```mermaid
stateDiagram-v2
    state "BLOCKED (저장 안 함)" as BLOCKED
    [*] --> IDLE
    IDLE --> BLOCKED: 점검 미통과
    BLOCKED --> IDLE: 모두 통과
    IDLE --> RUNNING: 스트림이 active
    RUNNING --> PAUSED: 스트림이 paused
    PAUSED --> RUNNING: 스트림이 active
    RUNNING --> CANCELLING: Cancel 클릭
    PAUSED --> CANCELLING: Cancel 클릭
    CANCELLING --> RUNNING: 요청 실패
    RUNNING --> IDLE: 스트림이 종료
    PAUSED --> IDLE: 스트림이 종료
    CANCELLING --> IDLE: 스트림이 종료
```

### 원격 운전 — `/robot/:id/teleop`

<figure>
<img src="/projects/res/teleop.webp" alt="원격 운전 콕핏" width="2160" height="1350" loading="lazy">
<figcaption>원격 운전 콕핏 — 기어(P R N D)가 곧 게이트다. P에서는 속도 명령이 나가지 않는다.</figcaption>
</figure>

`/cmd_vel`로 로봇을 직접 운전한다. 측면 도구 열은 없다. 패널 머리도 숨겨서 콕핏에 실제 대시보드만큼의 자리를 준다.

| 영역 | 크기 | 내용 |
|---|---|---|
| 시각화 줄 | 나머지 높이 | 2D 지도, 3D 월드(뒤따르기 카메라로 열림) |
| 조종 띠 | 432px | Steering·Joystick 전환, 계기판(km/h·바퀴 rpm 다이얼), 브레이크 페달, 운전대(±135°), 가속 페달, 운전대 위 기어 표시 P R N D, 오른쪽 기어 셀렉터(스틱 또는 다이얼), 맨 아래 발행 상태 한 줄 |

| 키 | 동작 |
|---|---|
| ← / → | 조향 (한 번에 6°) |
| ↑ | 가속 페달 |
| ↓ 또는 S | 브레이크 |
| G | 게이트를 따라 다음 기어 |

- **한계 속도**는 로봇의 운동학 API가 선언한 값을 쓴다. 응답 전에는 1.0 m/s·1.9 rad/s로 둔다. 운전대를 끝까지 돌려도 각속도 한계의 60%만 쓴다. 운전대는 선을 따라 달리는 도구지 제자리에서 도는 도구가 아니어서다.
- **계기판:** km/h는 m/s × 3.6이다. rpm은 로봇이 선언한 바퀴 반지름으로 계산한다.
- **페달:** 누르는 순간 유격만큼 바로 물리고(가속 0.25, 브레이크 0.35), 누르고 있을수록 깊어진다. 기어가 D·R이면 페달을 놓아도 0.5 m/s로 기어간다(크리프). 브레이크는 가속보다 세다. 둘을 같이 밟으면 브레이크가 이긴다.
- **조작 방식 전환**은 넘겨주기다. 아무것도 이어지지 않고 셀렉터는 P로 간다.
- **발행 상태 한 줄:** 미션 잠금 / 스트림 끊김 / 로봇 쪽 거절 / 충돌 감시가 막는 중 / `P — 기어를 넣으면 /cmd_vel 발행 (G)` / `publishing /cmd_vel · 20 Hz`.
- **잠김:** 미션이 로봇을 쥐고 있으면 조종면이 비활성되고 가운데에 "미션 수행 중 — 자율 주행이 로봇을 잡고 있어 수동 조작이 잠겼습니다" 안내가 뜬다.

<figure>
<img src="/projects/res/teleop-locked.webp" alt="미션 중 잠긴 콕핏" width="2160" height="1350" loading="lazy">
<figcaption>미션이 로봇을 잡고 있으면 조종면이 잠기고, 왜 잠겼는지를 가운데에 보여준다.</figcaption>
</figure>

### 경로 & 태스크 — `/robot/:id/route`

<figure>
<img src="/projects/res/route.webp" alt="경로 편집" width="2160" height="1350" loading="lazy">
<figcaption>경로 편집 — 노드 97개짜리 경로를 고른 상태. 노드가 지나치게 많으면 지도 위에서 바로 알려준다.</figcaption>
</figure>

| 영역 | 크기 | 내용 |
|---|---|---|
| 지도 캔버스 | 나머지 | 대시보드와 같은 2D 뷰포트. 레이어는 SLAM 지도·격자·노드·경로만. Node·Drawing 생성 모드, Undo, Clear, 노드가 너무 촘촘하면 경고 |
| 카탈로그 | 420px | 검색, 정렬(Recent·Name·Nodes), 행마다 ID·이름·상대 시각·노드/구간 수·버전. 고르면 Inspector(이름·frame·버전·길이), 노드 표(#·Key·X·Y·Yaw°), 노드별 태스크(태스크 카탈로그 모달), Save·Duplicate·Delete(확인 대화상자). 반복 주행 시험용 코스(직선·P자·O자)를 좌표 입력 없이 만드는 프리셋 생성기 |

- Ctrl/Cmd+Z로 50단계까지 되돌린다.
- 이 화면의 레이어 스위치는 대시보드와 따로 둔다. 둘이 같은 기록을 쓸 때는 여기서 경로를 끄면 대시보드에서도 꺼졌다.
- **상태:** 불러오는 동안 스켈레톤, "No routes are saved on the server yet.", 오류 시 Retry. SLAM 지도가 없거나 노드가 0개면 Save가 꺼진다. 저장 API 플래그가 꺼진 빌드에서는 STUB 표시가 붙는다.

### 이력 — `/robot/:id/history`

<figure>
<img src="/projects/res/history.webp" alt="주행 이력과 한 건 상세" width="2160" height="1350" loading="lazy">
<figcaption>주행 이력 — 로봇 한 대의 주행 973건 가운데 AGV 경로 주행 한 건(6분 6초)을 연 상태. Replay 슬라이더를 옮기면 지도 위 노란 점이 그 시각의 위치로 간다. 빨간 구간은 위치 추정 오차가 0.22 m를 넘은 곳이다. 캡처는 시뮬레이션 로봇의 실제 주행 기록으로 찍었고, 로봇 이름은 공개용으로 바꿨다.</figcaption>
</figure>

지난 주행을 찾아서 한 건을 다시 보고, 여러 건을 겹쳐 비교한다. 데이터는 모두 로봇 런타임(VRR)이 주행마다 쌓아 둔 기록에서 읽는다. 이 화면은 로봇에 아무것도 보내지 않는다.

| 영역 | 내용 |
|---|---|
| 필터 | ID·오류 검색, 기간(24h·7d·30d·All·Range), 로봇, 모드, 경로, 결과(succeeded·aborted·rejected·canceled·running, 칩마다 건수), 소요 시간 범위. 고치는 중인 값과 적용된 값을 나눠 두고 Apply로 적용한다. 필터에 이름을 붙여 저장할 수 있고, 저장은 브라우저에 남는다 |
| 목록 | 한 페이지 50행. ID·시작·로봇·모드·경로·목표 수·결과·소요 시간·Planner·Controller·Goal/Progress Checker·오류. 보이는 목록을 표와 같은 열 순서의 CSV로 내보낸다 |
| 한 건 상세 | 궤적(계획·실제, 계획기 경로는 범례에서 켠다), 선속도·각속도·경로 이탈(CTE)·위치 추정 오차·CPU·RAM 차트, 지표 요약(소요 시간, 평균·최대 속도, CTE, 경로 길이 비, 최종 위치 오차, 위치 추정 오차와 튐, 복구 횟수, 주행에 쓴 플러그인) |
| 비교 | 두 건 이상 체크하면 Compare. 건마다 궤적과 Replay를 따로 두고, 아래에 출발 시각을 맞춘 속도 겹침 차트와 지표 표(결과·소요 시간·평균 속도·평균/최대 CTE·복구)를 둔다. 표의 값에는 첫 건과의 차이를 함께 쓴다 |

<figure>
<img src="/projects/res/history-compare.webp" alt="같은 경로 두 주행 비교" width="2160" height="1350" loading="lazy">
<figcaption>비교 — 같은 경로를 달린 두 주행. 궤적은 건마다 따로 그리고, 속도는 출발 시각을 맞춰 한 차트에 겹친다.</figcaption>
</figure>

- **Replay:** 기록된 자세 사이를 선형 보간해 슬라이더 위치의 시각에 로봇이 있던 곳을 찍는다. 실제 궤적은 약 200 ms·5 cm 간격으로 기록되므로 보간으로 충분하다. 시각이 없는 기록이면 샘플 순서로 넘긴다.
- **복구는 시각보다 자리:** 처음에는 복구를 차트 위 시간 줄에 점으로만 찍었다. 하지만 운영자가 가서 봐야 하는 것은 로봇이 막힌 자리다. 그래서 지도 위 그 위치에 표시한다. 복구 수는 누적값으로 오므로, 수가 오른 순간만 사건으로 센다.
- **위치 추정 이탈:** 추정 위치와 시뮬레이터의 정답 위치 사이 거리가 0.22 m를 넘은 구간을 궤적 위에 빨갛게 칠한다. 400 ms 안에 다시 넘으면 한 구간으로 묶는다. 정답 위치가 없는 주행은 칠하지 않는다. 이때 "이탈 없음"이라고도 말하지 않는다.
- **목록 상한:** 로봇에서 200행씩 커서로 받아 25번(5000행)에서 멈추고, 잘렸다는 경고를 남긴다. 주행이 수천 건 쌓인 로봇에서도 화면이 멈추지 않게 하기 위해서다.

<figure>
<img src="/projects/res/history-recovery.webp" alt="복구가 일어난 자리 표시" width="1665" height="502" loading="lazy">
<figcaption>복구 표시 — 목표 지점 주행 한 건(31.4초). 지도 위 노란 점 두 개가 복구가 일어난 자리다.</figcaption>
</figure>

### 설정 — `/robot/:id/config`

<figure>
<img src="/projects/res/config-form.webp" alt="설정 Form 보기" width="2160" height="1350" loading="lazy">
<figcaption>설정 · Form — 값을 바꾸면 행에 표시가 붙고, 오른쪽 변경 목록에 이전 값 → 새 값이 쌓인다.</figcaption>
</figure>

<figure>
<img src="/projects/res/config-yaml.webp" alt="설정 YAML 보기" width="2160" height="1350" loading="lazy">
<figcaption>설정 · YAML — 같은 변경을 YAML로 본다. 바뀐 줄 번호에 M이 붙는다.</figcaption>
</figure>

ROS 2 파라미터 파일을 폼과 YAML 두 가지로 편집하고, 바꾼 것만 묶어서 적용하는 화면이다. 화면은 다 만들었지만 로봇 쪽 설정 API가 아직 없다. 그래서 기본 빌드는 fixture를 읽고, 아래에 STUB 표시를 단다.

| 영역 | 크기 | 내용 |
|---|---|---|
| 파일 | 296px | 검색, 바뀐 파일 표시 점, 아래에 원본 경로 |
| 편집기 | 나머지 | Form·YAML 전환, 파라미터 검색, All·Changed·Restart 필터, YAML 되돌리기, 내려받기·올리기 |
| 오른쪽 | 372px | Parameter Detail(설명·타입·현재/파일/기본값·범위), Change Set(노드·이름·이전 → 새 값, Apply to Server, Revert All) |

- **Form:** 노드마다 머리가 붙어 있는(sticky) 섹션, "RESTART REQUIRED · n" 배지, 타입별 입력.
- **YAML:** 구문 색을 입힌 `<pre>` 위에 투명한 textarea를 겹쳤다. 줄 번호, 바뀐 줄의 "M" 표시, 오류 줄의 물결 밑줄.
- **상태:** 불러오는 동안 스켈레톤, 오류 시 Retry, "No parameter files are available.". YAML에 구문 오류가 있으면 Form 전환과 Apply를 막는다. 노드를 다시 시작해야 반영되는 파라미터가 섞인 채로 적용하면 "Restart required" 대화상자가 뜬다. Apply anyway와 Cancel 중 초점은 Cancel에 있다. 다른 쪽(설정 잠금이나 자동 튜닝 실행)이 설정을 쥐고 있으면 Locked 배너와 "최적화 보기" 링크가 뜬다.

### 월드 편집기 — `/project/worlds/editor`

<figure>
<img src="/projects/res/world-editor.webp" alt="월드 편집기" width="2160" height="1350" loading="lazy">
<figcaption>월드 편집기 — 실제 사무실 SLAM 지도를 2D | 3D 분할로 열고 정리 조건을 맞춘 뒤 요소 높이를 확정하는 중(21/26). 확정한 요소는 파랑, 추정 높이는 주황.</figcaption>
</figure>

SLAM 지도(PGM + YAML)에 벽·선반 같은 요소와 높이를 달고, 3D 월드(.glb)로 생성(Bake)하는 저작 도구다. 캔버스가 화면을 다 쓰고, 나머지는 모두 그 위에 뜬다. 어떤 패널도 그림을 밀어내지 않는다. 그래서 이 화면은 대시보드 틀을 쓰지 않는다.

| 영역 | 내용 |
|---|---|
| 위 막대 | 뒤로, DEMO 표시, 지도 정보, 높이 확인 진행 막대, 재추출 시각, 짝 잃은 주석 칩, split·2d·3d, 생성(Bake) |
| 2D 캔버스 | Canvas 2D. 도구 레일·범례·요소 목록·정리 패널·Inspector·프리셋 핫바가 위에 뜬다 |
| 가름대 | 끌어서 2D 비율 25–75% 조절. 이 브라우저에 기억 |
| 3D 미리보기 | React Three Fiber. `@res/world-builder`의 `buildWorld()` 결과 |

- **요소 종류:** WALL·OBJECT·VIRTUAL(가상 벽, 점선).
- **키보드가 주 경로다.** N이 기계가 추정한 다음 요소로 가고, 숫자 하나로 프리셋 높이를 답하면 선택이 다음으로 넘어간다. 요소 하나에 키 두 번이면 지도 전체를 확인할 수 있다. 마우스는 예외를 처리할 때 쓴다.

| 키 | 동작 |
|---|---|
| Ctrl/Cmd+Z | 되돌리기 |
| N | 다음 미확인 요소 |
| V·H | 선택·이동 도구 |
| D | 가상 벽 그리기 |
| 1–9 | 핫바 프리셋 적용 |
| Shift+숫자 | 그 프리셋을 계속 쓰기 |

- **빈 상태:** 열린 지도가 없으면 빈 화면과 돌아가기 링크만 보인다.

### 통계 — `/robot/:id/statistics`

세 모드가 각각 질문 하나에 답한다. 모드를 바꿔도 다시 요청하지 않고 표현만 바뀐다.

| 모드 | 질문 | 형태 |
|---|---|---|
| Report | 값이 정확히 얼마인가 | 순위표, 층화 |
| Charts (기본) | 분포가 어떻게 생겼나 | 측정 카드 격자 |
| Comparison | A와 B 중 뭐가 낫고, 믿을 수 있나 | A/B 슬롯, 버터플라이 차트 |

조회 조건은 고치는 중인 값과 적용된 값을 나눠 둔다. 비교할 수 있는 조건인지 알려주는 카드가 있고, 결과를 Markdown으로 내보낼 수 있다.

## 상호작용 설계

### 원격 운전 — 기어가 곧 잠금 장치

처음에는 ARM 토글, 비상정지 버튼, 명령 수치 칸이 따로 있었다. 지금은 자동 변속기의 P·R·N·D 셀렉터 하나가 방향과 게이트를 다 맡는다. P는 문이 닫힌 상태다. 아무것도 움직이지 않고, 굴러가던 로봇도 세워서 붙잡는다. 그래서 따로 ARM할 필요가 없다. 안전 규칙은 컴포넌트의 CSS가 아니라 순수 상태 모델(`teleopModel.ts`)의 전이에 있어서, 키보드도 포인터도 소켓도 없이 테스트한다.

남은 인터록은 방향 하나다. 후진 중에는 D가, 전진 중에는 R이 들어가지 않는다. 로봇을 운전자 손 밑에서 반대로 돌리는 변속이기 때문이다. N은 언제나 들어간다. P도 속도와 상관없이 들어간다. 실제 차의 파킹 폴은 굴러가는 중에 걸면 안 되지만, 여기에는 부러질 폴이 없다. 게다가 크리프 때문에 D·R에서는 완전히 서는 순간이 없어서, P를 막으면 P에 갈 길이 없었다. 그래서 P는 주차 브레이크로 동작한다.

```mermaid
flowchart TD
    A["기어 요청 (클릭 또는 G)"] --> L{"미션이 로봇을 쥐고 있나"}
    L -->|예| X0["받지 않음 (셀렉터 비활성, 잠금 안내)"]
    L -->|아니오| Dq{"D 요청이고 후진 중인가"}
    Dq -->|예| X1["거절: 후진 중 — 멈춘 뒤 D"]
    Dq -->|아니오| Rq{"R 요청이고 전진 중인가"}
    Rq -->|예| X2["거절: 전진 중 — 멈춘 뒤 R"]
    Rq -->|아니오| OK(["체결"])
    X1 --> K["셀렉터가 튕기고 이유를 1.8초 보임"]
    X2 --> K
```

G 키는 레버를 손으로 미는 것처럼 게이트를 한 칸씩 간다. 게이트는 고리가 아니라 선이다. D에서 다시 누르면 N → R → P로 거슬러 올라가고, P에서는 다시 내려간다. 들어가지 않는 칸에 닿으면 건너뛰지 않고 거기서 튕긴다. 아무도 원하지 않은 기어에 떨어지는 것보다 "먼저 브레이크"라는 말을 듣는 편이 낫다.

```mermaid
stateDiagram-v2
    state "P (주차)" as P
    state "R·N·D" as G
    state "잠김 (P 고정)" as L
    [*] --> P: 화면 진입
    [*] --> L: 미션 진행 중에 진입
    P --> G: 기어 넣음
    G --> P: P는 속도와 무관
    G --> G: 탭 숨김이면 D·R을 N으로
    P --> L: 미션 시작
    G --> L: 미션 시작
    L --> P: 미션 종료, P 유지
```

- **미션이 시작되면** 페달을 놓고, 셀렉터를 P로 보내 잠그고, 0 twist를 한 번 보낸다. 미션이 끝나면 잠금은 풀리지만 기어는 P에 남는다. 다시 움직이려면 운전자가 직접 기어를 넣어야 한다.
- **창 포커스를 잃으면** 페달만 놓는다. 기어는 운전자의 것이라 그대로 둔다. 창을 오가는 건 운전 중에 흔한 일이다.
- **탭을 60초 넘게 숨겨 연결이 잠들면** 발행이 로봇에 닿지 않는다. 이때는 페달을 놓고, 운전대를 가운데로, D·R을 N으로 내린다. P까지 가면 운전자가 하지 않은 주차가 되고, N은 움직임을 더 요구하지 않을 뿐이다.

```mermaid
sequenceDiagram
    participant Op as 운전자
    participant UI as 원격 운전 화면
    participant VRR as VRR 스트림
    Op->>UI: 기어 D, 가속 페달
    loop 50ms마다 (20 Hz)
        UI->>VRR: publish cmd_vel
    end
    Op->>UI: 브레이크, 정지
    UI->>VRR: 0 twist, 600ms 동안
    Note over UI: 그 뒤로는 발행하지 않음
    Note over VRR: 발행이 끊기면 로봇 쪽 500ms deadman
```

멈춘 뒤 600ms 동안만 0 twist를 보내고 조용해진다. 열어 둔 원격 운전 탭이 20 Hz의 0을 계속 보내면 다른 발행자와 싸운다. 실제로 탭 두 개가 그렇게 싸운 적이 있다. 사람이 없는 로봇의 안전은 로봇 쪽 VRR의 500ms deadman이 맡는다고 설계했다. 이건 VRR의 동작이라 RES 코드에서는 확인하지 않았다.

### 2D 지도 렌더링

2D 지도는 RViz의 navigation2 기본 설정과 같은 색과 규칙으로 그린다. 캔버스 위에 뜨는 범례·상태 표시·툴바도 밝은 글자에 어두운 판을 쓴다(`--canvas-*`).

| 요소 | 색 |
|---|---|
| 배경 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#303030;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#303030` |
| 격자 (투명도 0.5) | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#a0a0a4;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#a0a0a4` |
| x축·y축 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#a56363;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#a56363` · <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#62966f;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#62966f` |
| 점유 격자 | 비어 있음 흰색 → 점유 검정, 미지 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#708986;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#708986` |
| 코스트맵 | 파랑 → 빨강, 내접(inscribed) 칸은 시안 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#00ffff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#00ffff`, 치명(lethal) 칸은 마젠타 <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff00ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff00ff` |
| 전역 경로 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#ff0000;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#ff0000` |
| 지역 경로 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#00b7ff;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#00b7ff` |
| footprint | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#19ff00;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#19ff00` |
| 파티클 클라우드 | <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#00b400;vertical-align:middle;box-shadow:inset 0 0 0 1px rgb(128 128 128 / 40%)"></span>&nbsp;`#00b400` |
| 레이저 스캔 | 세기(intensity) 무지개 |

- **경로 화면**은 같은 뷰포트에 레이어를 SLAM 지도·격자·노드·경로로 제한해서 쓴다.
- **WebGL로 그린다.** Canvas 2D가 아니라 three.js `WebGLRenderer`에 정사영 카메라를 쓴다. 레이어마다 렌더 순서가 있다. SLAM 지도 1, 코스트맵 3·4, 레이저 스캔 8, 로봇 외곽선 9, 내 로봇 10, 목표 화살표 13, 그리드 16 순이다. 다른 로봇은 점과 이름표로 15에 두고 깊이 검사를 꺼서 지도와 경로에 가리지 않는다.
- **그릴 일이 있을 때만 한 프레임을 그린다.** 상시 도는 루프가 없다. 데이터·설정·카메라·입력·창 크기가 바뀌면 같은 예약기에 프레임 하나를 요청한다. 예약기는 대기 중인 프레임을 하나만 쥐고, 이미 예약돼 있으면 새 요청을 버린다. 그리는 쪽은 다음 프레임을 스스로 예약하지 않는다. 예외는 로봇 포즈 보간 하나로, 아직 움직이는 중일 때만 다음 프레임을 부른다. 그래서 로봇이 서 있으면 포즈 보간은 프레임을 요청하지 않고, 새 데이터도 입력도 없으면 지도는 아무것도 그리지 않는다.
- 2D·3D의 FPS 표시는 실제로 그린 프레임만 센다. 멈춰 있으면 0에 가까운 게 정상이다.
- 처음에는 데이터가 오는 순간 바로 그렸다. 데이터는 50 ms 타이머로 오는데 화면은 16.7 ms마다 갱신되니, 평균 속도는 같아도 프레임 간격이 들쭉날쭉해 끊겨 보였다. 화면 갱신에 맞춰 그리게 바꾸자 간격이 고르게 됐고, 함께 도착한 갱신은 한 번에 그려 일도 줄었다.
- **스트림은 모아서 한 번에 쓴다.** 스트림 전체로 초당 약 240번 갱신이 온다. 하나씩 store에 쓰던 때는 뷰포트가 그 속도로 다시 렌더되느라 지도가 있는 두 화면 사이를 오가는 데 5초가 걸렸다. 지금은 프레임을 합쳐 두었다가 50 ms마다 한 번 쓰고, 바뀐 값이 없으면 구독자를 깨우지 않는다. 차트용 텔레메트리는 250 ms마다 쓴다. 구독도 앱 전체에서 한 번만 연다. 화면을 옮길 때마다 구독을 다시 열던 때는 168만 칸 SLAM 지도를 다시 받아 풀며 몇 초를 기다렸다.
- **점유 격자는 칸마다 1바이트 텍스처로 올리고, 색은 셰이더가 입힌다.** SLAM 지도와 두 코스트맵은 칸 값을 그대로 단일 채널 `DataTexture`에 올린다(최근접 필터, 밉맵 없음). 프래그먼트 셰이더가 256칸짜리 팔레트 텍스처에서 색을 찾는다. 처음에는 CPU가 칸마다 RGBA를 썼다. 1006×1674(168만 칸) 전역 코스트맵을 다시 칠할 때마다 메인 스레드 8 ms(측정)와 6.4 MiB 업로드가 들었다. 0.35 Hz로 갱신되니 약 3초마다 프레임 예산을 넘겨 뒤따르기 카메라가 주기적으로 걸렸다. 지금 CPU가 하는 일은 복사뿐이고, GPU로 올리는 양은 4분의 1이다.
- **크기가 바뀔 때만 새로 만든다.** 폭·높이·해상도가 같으면 기존 버퍼에 칸만 복사하고 텍스처를 다시 올리라는 표시만 한다. 원점만 바뀌면 메시를 옮기기만 한다. 코스트맵 패치는 그 사각형만 CPU 쪽 배열에 쓰지만, 텍스처는 통째로 다시 올린다(부분 업로드는 하지 않았다). 레이어마다 자기 입력이 바뀌었을 때만 갱신한다.
- **빠른 레이어는 버퍼를 다시 쓴다.** 레이저 스캔과 파티클 클라우드는 미리 잡은 `Float32Array` 하나를 쓰고, 모자랄 때만 필요한 크기 이상의 2의 거듭제곱으로 키운 뒤 그릴 범위만 바꾼다. 경로는 굵은 선(`Line2`)으로 그리고, 선분 수가 용량을 넘을 때만 두 배(최소 64)로 다시 만든다.
- **격자는 압축된 채 받아 브라우저 내장 기능으로 푼다.** 런타임은 칸을 deflate해 base64로 보낸다. 1006×1674 격자 한 장이 JSON 숫자 배열로는 3.6 MB, deflate로는 0.16 MB다. 화면은 `DecompressionStream('deflate')`로 풀고, 별도 압축 라이브러리나 Web Worker는 쓰지 않는다. base64는 `Uint8Array.fromBase64`가 있으면 중간 문자열 없이 바로 바이트로 바꾸고, 없으면 재사용 버퍼에 푼다. 전에는 전역 코스트맵 프레임마다 중간 문자열과 새 바이트 버퍼로 약 0.4 MB를 새로 잡았는데, 지금은 둘 중 하나만 남는다. 격자 디코드는 직렬 큐 하나로 돌려 작은 패치가 168만 칸짜리 기준 격자보다 먼저 끝나지 않게 하고, 런타임이 프레임을 버렸다고 알리거나(`gap`) 숨겨 둔 탭이 깨어나면 다음 전체 격자가 올 때까지 패치를 버린다.
- **픽셀 비율은 1.5에서 자른다.** 고해상도 화면에서 픽셀 수가 불어나지 않게 하고, 레이저 점 크기와 굵은 선 해상도는 실제 픽셀 비율에 맞춰 보정한다.
- **확대·이동은 카메라만 바꾼다.** 정사영 카메라의 zoom은 54 px/m × 배율(0.01~128)이다. 휠 한 칸에 1.16배씩, 커서 아래 지점을 고정한 채 확대·축소한다. 격자 텍스처는 건드리지 않고, 그리드 선은 화면에서의 선 굵기가 바뀔 때만 다시 만든다. 화면 맞춤은 지도마다 한 번 한다.
- **포즈 보간:** 2D는 각도를 최단 호로 보간한다. 2D·3D 모두 한 번에 2m 넘게 뛰면 보간하지 않고 바로 옮긴다.

### 3D 렌더링 성능

3D 뷰는 React Three Fiber로 그린다. 장면 구조는 JSX로 선언하고, 매 프레임 바뀌는 값은 React를 거치지 않는다. 개선은 프레임 시간, 할당·복제 수, 누수 노드 수로 쟀다. FPS나 GPU 사용률의 전후 수치는 남기지 않았다.

#### 렌더 루프·보간

- **`frameloop="demand"`로 필요할 때만 그린다.** 그리기를 깨우는 것은 포즈 store의 변경, 참값 위치가 실제로 바뀐 프레임, 보기 설정 변경, 메시·텍스처 로드 완료, 경로·목표 변경, 관절 각도 변경, 궤도 조작이다. 프레임 안에서는 아직 움직이는 것(포즈 보간, 가림 페이드, 뒤따르기 카메라)이 있을 때만 다음 프레임을 부른다. 포즈가 목표와 거의 같아지면(거리 제곱 1e-8 m², 각 1e-4 rad 이내) 루프가 멈춘다. 멈춰 선 시뮬레이션 로봇의 포즈 때문에 초당 50번 창고 전체를 다시 그리던 것을 없앴다. 참값이 30 Hz로 같은 포즈를 보내도, 직전과 같으면 그리기를 요청하지 않는다.
- **로봇·카메라·그리기는 한 시계로 돈다.** 처음에는 로봇 보간, 뒤따르기 카메라, R3F 루프가 각자 `requestAnimationFrame`을 돌려 한 프레임 안의 순서가 매번 달랐다. 카메라가 이번 프레임에 움직이기 전의 로봇을 읽기도 했다. 창고 전체 렌더 2.2 ms, 포즈 도착 간격 50.0 ms(p95 50.2), 가림 판정 0.2 ms였고, 메인 스레드에서 50 ms를 넘는 작업도 없었다. 비용이 아니라 순서가 문제였다. 지금은 R3F의 `useFrame` 하나에서 로봇 → 카메라 → 가림 페이드 → 그리기 순으로 돈다. 우선순위는 음수로 둔다. 양수를 주면 R3F가 자동 렌더를 꺼 버리기 때문이다.
- **포즈는 React 렌더를 일으키지 않는다.** store를 구독 콜백과 `getState()`로 읽어 보이지 않는 목표 객체에 놓고, `useFrame`에서 로봇의 위치와 회전을 직접 바꾼다. 예외는 관절 각도다. `joint_states`는 React 구독이라 50 ms마다 장면이 다시 렌더된다. 처음에는 그때마다 로봇 모델을 새로 만들었다. 서 있는 로봇에서도 초당 `Object3D` 복제가 2,330번, 재질 해제가 2,494번이었다. 그리기는 2.2 ms인데, 이 작업이 메인 스레드를 9~17 ms(가끔 29 ms) 막아 16.7 ms 프레임 예산을 넘겼다. 지금은 모양이 같으면 이미 만든 객체에 위치만 옮겨 쓴다. 한 번 쓸 때마다 복제·재질 생성·형상 데이터 해제가 0개이고, 막는 시간은 중앙값 3.6 ms다.
- **포즈 보간:** 50 ms 간격을 `1 − exp(−min(dt, 0.1) / 0.09)` 지수 감쇠로 메운다. 위치는 lerp, 방향은 slerp로 보간한다. 다른 로봇은 시간 상수를 0.15초로 둔다. 참값이 끊기면 쓰는 추정 위치는 2D·3D 모두 AMCL이 아니라 odometry의 빠르기로 움직인다. AMCL은 1.2 Hz(중앙 간격 792 ms, 최악 2.2 s)라 로봇이 1초마다 순간 이동했다. 28 Hz odometry 포즈를 AMCL의 `map → odom` 보정으로 지도 좌표에 옮기니 움직임 갱신이 23배가 됐다.

#### 메모리·리소스 해제

- **메시와 텍스처는 캐시하고, 다 쓰면 늦게 해제한다.** 월드의 메시·텍스처는 응답의 ETag(없으면 URL)를 키로 한 번만 해석해 참조 수로 함께 쓴다. 메시는 인스턴스마다 복제하고, 텍스처는 그대로 함께 쓴다. 참조가 0이 되면 15초 기다렸다가 해제한다. 로봇을 바꾸면 곧바로 거의 같은 메시를 다시 쓰기 때문이다. 메시 로더는 필요할 때 불러오고, 3D 패널 자체도 나중에 불러온다.
- **떠난 캔버스가 화면 전체를 붙잡던 누수를 막았다.** 대시보드를 떠났다 돌아올 때마다 DOM 노드 1,408개와 리스너 82개가 남았다(6회 반복, 강제 GC 측정). 계속 살아 있는 로봇 메시 템플릿 캐시의 형상 데이터에 걸린 해제 리스너가 죽은 렌더러를 붙잡고, 그 캔버스가 떠난 화면의 DOM 트리를 통째로 붙잡은 것이다. 2D는 해제할 때 캔버스를 DOM에서 떼어 이 문제가 없었다. 3D도 렌더러를 해제하면서 캔버스를 떼게 바꿨다. 고친 뒤에는 남는 노드가 0개(측정값 −43, 잡음 범위)이고, 남는 리스너는 82개에서 17개로 줄었다.

#### 표시·카메라·좌표계

- 다른 로봇은 불투명도 0.72로 그리고, 사용자가 조절할 수 있으며 0이면 그리지 않는다. 반투명일 때는 깊이 쓰기를 꺼서 겹쳐도 뒤가 비친다. 슬라이더를 움직여도 모델을 다시 만들지 않고 재질 설정만 바꾼다.
- **벽이 로봇을 가리면 벽을 흐리게 한다.** 카메라에서 로봇으로 광선을 쏴 맞은 물체를 불투명도 0.22로 흐린다. 처음에는 매 프레임 광선을 쐈다. 그런데 뒤따르기 카메라가 매 프레임 그리게 만들자 창고의 모든 메시를 매 프레임 훑게 되어 화면이 끊겼다. 지금은 판정을 초당 12번으로 줄이고, 페이드만 매 프레임 진행한다. 표시 설정에서 끌 수 있다.
- 두께 1cm 이하의 바닥 물체는 `polygonOffset`으로 띄워 바닥과 깜빡이며 겹치지(z-fighting) 않게 한다. 높이에 따라 띄우는 양을 달리해 겹친 바닥 표시도 순서가 지켜진다.
- **3D 뒤따르기 카메라**는 낮게 꼬리를 문다. 거리 2.2, 높이는 거리 × 0.23(약 13°)이다. 로봇이 아니라 로봇 앞 거리 × 0.6 지점을 본다. 로봇을 보면 시선이 바닥으로 꺾여 지평선이 화면 밖으로 나간다. 앞을 보면 로봇이 화면 아래쪽에 놓이고 그 너머 통로가 보인다. 모든 값이 거리에 비례해서, 휠로 확대해도 구도가 그대로다.
- 사용자가 궤도를 돌리면 구도 잡기를 멈추고, 손을 뗀 뒤 3초 후에 다시 잡는다. 카메라 보간은 `1 − exp(−dt / 0.12)`라 프레임률과 상관없이 같은 속도로 따라온다. 1인칭(Ride robot) 시점도 있다.
- **좌표계:** ROS는 z가 위이고 three.js는 y가 위다. 지도 좌표의 포즈는 `(x, y, z) → (x, z, −y)`, 쿼터니언은 `[x, z, −y, w]`로 바꿔 3D에 놓는다. roll·pitch까지 함께 옮긴다. 변환은 한 함수(`rosMapPoseToThree`)에만 두고 테스트로 고정했다. 2D 지도는 위에서 내려다보는 정사영이라 변환하지 않는다.
- **같은 지도의 다른 로봇:** 같은 지도(`mapName`)에 있는 로봇만 함께 띄우고, `map` 프레임의 포즈만 받는다. 원점이 다른 지도끼리 맞추는 기능은 없어서, 다른 지도의 로봇은 띄우지 않는다.
- **월드 편집기의 3D 미리보기**는 서버가 생성(Bake)하는 것과 같은 `@res/world-builder` 패키지로 브라우저에서 만든다. 그래서 미리보기와 생성된 결과가 같다. 위의 필요할 때만 그리기는 대시보드와 원격 운전의 3D 뷰에만 적용했고, 미리보기는 R3F 기본값인 연속 루프로 돈다.

### 카메라 영상

로봇 카메라 영상은 3D 캔버스 위에 떠 있는 작은 모니터로 보이고, 크게 보기 버튼으로 키울 수 있다. 영상 코덱은 쓰지 않는다. 카메라 쪽에서 만든 JPEG를 런타임이 그대로 실어 보내고, 브라우저의 `<img>`가 푼다.

```mermaid
flowchart LR
    subgraph robot["시뮬레이션 로봇"]
        CAM["가상 카메라<br/>640×400 · 15 fps"]
        REP["image_transport republish<br/>JPEG 압축"]
    end
    subgraph rt["VRR stream 프로세스"]
        SUB["CompressedImage 구독<br/>보는 사람이 있을 때만"]
        PACK["base64로 감싼 JSON 한 장<br/>최소 간격 33 ms"]
        Q["세션별 송신 큐<br/>64프레임 · 8 MiB"]
    end
    subgraph gui["RES 화면"]
        CHK["JSON 해석 · jpeg만 통과"]
        BLOB["바이트 → Blob URL<br/>이전 URL 해제"]
        IMG["img 요소가 JPEG 디코드"]
    end
    CAM -->|"컬러 원본 영상"| REP
    REP -->|"압축 토픽"| SUB
    SUB --> PACK --> Q
    Q -->|"WebSocket 텍스트 프레임"| CHK
    CHK --> BLOB --> IMG
```

#### 송출 — 런타임 stream 프로세스

- **보내는 쪽:** VRR의 stream 프로세스는 컬러 영상의 `sensor_msgs/CompressedImage` 토픽 하나만 구독한다. 시뮬레이션 로봇 6대 모두 가상 카메라(640×400, 15 fps)를 달았고, 압축 토픽은 image_transport republish가 만든다. 깊이 영상은 화면으로 보내지 않는다. 카메라가 설정되지 않은 로봇은 아무것도 보내지 않는다.
- **다시 인코딩하지 않는다.** JPEG 바이트를 base64로 감싸 JSON 텍스트 프레임 하나에 싣는다. 폭과 높이는 JPEG 헤더에서 읽는다.
- **프레임 간격은 최소 33 ms(30 Hz)다.** 15 fps 카메라의 프레임이 모두 지나간다. 처음에는 10 Hz였는데, 15 fps와 어긋나 초당 7.5장만 도착했다. 마지막 프레임을 붙잡아 두지 않아서, 새로 보는 사람에게 지난 장면이 뜨지 않는다. 주석에 적힌 추정치로는 640×400 JPEG 한 장이 60~80 KB이고 base64로 3분의 1이 커져, 15 fps면 로봇 하나에 초당 약 1.5 MB다.
- **보는 사람이 있을 때만 카메라를 구독한다.** stream 프로세스가 0.5초마다 카메라 스트림의 구독자 수를 확인해, 있으면 카메라 토픽을 구독하고 0이 되면 놓는다. republish도 압축 토픽을 받는 쪽이 있을 때만 압축한다. 그래서 아무도 보지 않는 카메라는 JPEG 인코딩 비용이 없다.
- **밀리면 오래된 프레임부터 버린다.** 접속마다 송신 큐가 64프레임 또는 8 MiB를 넘으면 앞에서부터 버리고, 버린 수를 `gap` 알림으로 따로 보낸다. 다른 스트림과 같은 규칙이다.

#### 표출 — RES 화면

- **받는 쪽:** 프레임을 검사해 `jpeg`가 아니면 버린다. base64를 바이트로 바꿔 Blob URL을 만들고 `<img>`에 넣는다. 초당 여러 번 오는 큰 문자열을 data URL로 쌓지 않으려는 것이다. 새 URL을 만들면 이전 URL은 바로 해제하고, 모니터가 사라질 때도 해제한다.
- **React 렌더는 모니터 하나에서 끝난다.** 프레임마다 모니터 컴포넌트의 지역 state가 바뀌어 그 컴포넌트만 다시 렌더된다. 모니터는 3D 캔버스 밖의 HTML이라 3D 장면은 다시 렌더되지 않는다.
- **구독 수명:** 모니터를 닫거나 표시 설정에서 끄면 구독이 풀리고, 런타임은 0.5초 안에 카메라를 놓는다. 대시보드나 원격 운전 화면을 떠나도 풀린다. 탭을 60초 넘게 숨기면 다른 스트림과 함께 구독을 내리고(연결은 유지), 다시 보면 곧바로 다시 구독한다. 한 번에 보는 카메라는 연결된 로봇 하나의 것이다.
- **신호 없음:** 2초 동안 새 프레임이 없으면 마지막 그림 위에 "신호 없음"을 띄우고, 프레임이 오면 지운다. 한 장도 받지 못했으면 모니터 자체가 뜨지 않는다. 그래서 카메라가 없는 로봇이면 빈 모니터를 띄우지 않는다. 라벨의 fps는 최근 2초 동안 받은 장 수로 센다.
- 데스크톱·모바일 셸에도 카메라만을 위한 코드는 없다. 웹과 같은 WebSocket과 `<img>` 경로를 쓴다.

### 끊김과 모르는 상태

연결이 흔들릴 때 화면이 거짓말하지 않게 하는 규칙이다.

| 상황 | 화면이 하는 일 |
|---|---|
| 스트림 소켓 끊김 | 2초 간격으로 횟수 제한 없이 다시 붙는다. 탭을 60초 넘게 숨기면 구독을 끊는다. 2D 지도에 "dropped N frames · display may skip data", 받기 전에는 "waiting for …"를 띄운다 |
| 오래된 값 | 헤더의 로봇 쪽 프로세스 표시는 6초가 지나면 끊김으로 바뀐다. TF가 오래되면 `TF stale: N`, 카메라는 "신호 없음"으로 표시한다. 3D의 참값 위치가 1초 넘게 끊기면 추정 위치로 바꿔 그린다 |
| 모르는 상태 | 판정은 ok·fail·unknown 셋이고, unknown은 "관측 못 함"이라 fail과 다르게 그린다. 소켓이 안 붙었으면 unknown이다. 원격 운전은 아직 프레임이 없으면 "막힘 없음"이 아니라 UNKNOWN으로 본다 |
| 명령의 결과 | 주행 시작은 먼저 실행 중으로 그리고, 요청이 실패하면 대기로 되돌리며 오류 문구를 띄운다. 취소는 202를 받으면 CANCELLING이 되고, 스트림에서 종료 상태를 받아야 대기로 돌아온다. 타이머로 끝났다고 판정하지 않는다. 원격 운전 거부는 이유("미션이 로봇을 잡고 있음")와 함께 보여 준다 |

명령마다 Pending → Ack를 따로 표시하거나 명령별 시간 초과 타이머를 두지는 않았다. REST 요청의 기본 시간 초과는 10초다.

### 한 소스, 네 셸 — WebView에서 겪은 것

`src/` 하나를 웹·Electron·Android·iOS 셸에 그대로 싣는다. `src/`에 플랫폼 분기 코드는 0줄이다. 셸마다 페이지 origin이 달라서 생긴 문제와 해결은 다음과 같다.

| 겪은 문제 | 해결 |
|---|---|
| Electron 페이지 origin `app://res`가 서버의 CORS 허용 목록에 없다 | main 프로세스가 CORS 헤더가 **없는** 응답에만 허용 헤더를 붙인다. 서버가 이미 허용한 응답은 건드리지 않는다 |
| Node의 `URL`이 모르는 scheme(`app:`)의 origin을 `"null"`로 돌려줘, 헤더에 넣으면 모든 요청이 거절된다 | origin을 `scheme://host`로 직접 만든다 |
| 셸이 페이지를 https(secure)로 띄우면 LAN의 `http`·`ws`가 mixed content로 막힌다 | Electron은 `secure`를 끈다. Android는 `androidScheme: http`와 `allowMixedContent`를 쓴다 |
| 모바일에서 three.js 텍스처(`<img crossorigin>`)는 CapacitorHttp를 타지 않아 3D 모델 일부가 `resource_load_failed`로 빠진다 | 로봇 런타임의 CORS 허용 목록에 앱 origin 세 개를 넣었다. 목록에 없는 origin은 여전히 막는다 |

iOS는 macOS가 없어 검증하지 못했다. 앱 서명·자동 업데이트·플랫폼 빌드 CI는 아직 없다.

### 설정 — Form | YAML, 변경 묶음 하나

폼과 YAML은 두 개의 사본을 편집하지 않는다. 불러온 파일 하나와 그 위에 얹는 override 맵 하나가 있고, 두 편집기 모두 같은 맵을 고친다. 그래서 둘이 어긋날 수 없다. 파라미터 하나를 되돌리는 일은 이력을 거꾸로 가는 게 아니라 맵에서 그 키를 지우는 일이다.

```mermaid
flowchart LR
    B[("불러온 파일")] --> WC["작업 사본"]
    O[("override 맵")] --> WC
    F["Form 편집"] --> O
    Y["YAML 편집"] --> O
    WC --> F
    WC --> Y
    O --> CS["Change Set"]
    CS -->|Apply to Server| API["설정 API (아직 없음)"]
```

YAML 구문 색은 눈으로 고르지 않고 테마 토큰을 섞어서 만든다. 그래서 테마를 바꿔도 편집기 색이 나머지 화면과 어긋나지 않는다.

| 구문 | 색 |
|---|---|
| 키 | `--info` 82% + 본문색 |
| 문자열 | `--success` 78% + 본문색 |
| 숫자 | `--warning` 84% + 본문색 |
| 참/거짓·null | `--primary` 62% + 본문색, 굵게 |
| 주석 | `--text-muted`, 기울임 |
| 오류 줄 | `--danger` 물결 밑줄 |

오류 줄은 배경을 칠하지 않고 밑줄을 긋는다. 줄바꿈 없는 코드에서 배경을 칠하면 글자 끝에서 멈춰 오른쪽이 들쭉날쭉해진다.

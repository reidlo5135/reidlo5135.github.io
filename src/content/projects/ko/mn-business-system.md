---
title: 사내 업무 시스템
summary: Jira 와 사내 데이터를 한 화면에 모은 React SPA 대시보드와 NestJS 백엔드. OpenAI API 로 만든 AI Agent 가 DES 기반 KPI · 재무 · 현금흐름 분석을 자동으로 낸다.
period: 2025-12 ~ 2026-01
role: (주)모빌리티네트웍스 부설연구소 연구원 — 요구사항 · 권한 설계, 백엔드, 프론트엔드, AI Agent
kind: work
stack: [Node.js, NestJS, TypeScript, C++, MariaDB, Prisma, React, OpenAI API, Ubuntu 20.04, Git, Jira]
order: 21
links: []
---

(주)모빌리티네트웍스 부설연구소에서 만든 사내 업무 시스템 웹 서비스다. Jira 와 사내 데이터를 모아 React SPA 대시보드로 보여 준다. Jira API 연동, DB, 비즈니스 로직, 대시보드까지 처음부터 끝까지 개발했다.

## 무엇을 위한 시스템인가

이 시스템은 Jira 와 사내 데이터를 묶어 업무, 일정, 조직 운영 지표를 한 화면에서 조회하게 한다.

분석과 정산성 계산은 사람이 손으로 하던 일이었다. 이 시스템에서는 AI Agent 가 DES 기반으로 KPI, 재무회계, 현금흐름을 계산해 낸다. 리포트를 만들고 결정을 내리기까지 걸리는 시간을 줄이는 것이 목표다.

다루는 업무 도메인은 캘린더, HR, ERP 성격의 기능이다.

[//]: # "채울 것: DES 가 무엇의 약자이고 이 시스템에서 무엇을 뜻하는지, 누가 이 대시보드를 쓰는지"

## 구성

```mermaid
flowchart LR
    JIRA["Jira"]
    IN["사내 데이터"]
    subgraph BE["백엔드 · NestJS"]
        ETL["적재 · 가공"]
        BL["비즈니스 로직 · 권한"]
        API["API"]
    end
    DB[("MariaDB · Prisma")]
    AG["AI Agent"]
    OAI["OpenAI API"]
    FE["React SPA 대시보드"]

    JIRA -->|"Jira API"| ETL
    IN --> ETL
    ETL --> DB
    DB <--> BL
    BL --> API
    BL <--> AG
    AG <--> OAI
    API --> FE
```

- **백엔드는 NestJS 다.** Jira 와 사내 데이터를 적재 · 가공하고, 비즈니스 로직과 권한을 맡고, API 를 낸다. 백엔드에는 C++ 도 함께 썼다.
- **저장소는 MariaDB 다.** Prisma 로 연동한다.
- **프론트엔드는 React SPA 다.** 현황, 지표, 업무 흐름을 보여 준다.
- **AI Agent 는 OpenAI API 를 쓴다.** DES 기반 분석과 계산 결과를 도출한다.

[//]: # "채울 것: C++ 가 백엔드에서 맡은 부분, 권한 모델의 단위(역할 · 부서 등)"

## 흐름

AI Agent 로 분석 결과를 받는 길이다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant FE as React 대시보드
    participant BE as NestJS 백엔드
    participant DB as MariaDB
    participant AI as AI Agent · OpenAI API
    U->>FE: 분석 요청
    FE->>BE: API 호출
    BE->>DB: 업무 · 재무 데이터 조회
    DB-->>BE: 데이터
    BE->>AI: DES 기반 분석 · 계산
    AI-->>BE: KPI · 재무 · 현금흐름 결과
    BE-->>FE: 결과
    FE-->>U: 대시보드에 표시
```

[//]: # "채울 것: 분석이 사용자 요청마다 도는지 정해진 주기로 도는지, AI Agent 가 백엔드 안에서 도는지 따로 도는지"

## 맡은 일

| 영역 | 한 일 |
| --- | --- |
| 요구사항 · 설계 | Jira API 연동. 캘린더 · HR · ERP 성격 기능의 요구사항 정의. 정책 · 권한 설계 |
| 백엔드 | 데이터 적재 · 가공, 비즈니스 로직, RDBMS 연동, API 설계 |
| 프론트엔드 | React 대시보드 SPA. 현황 · 지표 · 업무 흐름 화면 |
| AI Agent | OpenAI API 연동. DES 기반 KPI · 재무회계 · 현금흐름 분석 결과를 기능으로 만듦 |

[//]: # "채울 것: 팀 안에서 혼자 맡은 부분과 함께 한 부분"

## 결과

- Jira 와 사내 데이터를 묶어 업무 · 일정 · 조직 운영 지표를 한 화면에서 조회하는 대시보드 체계를 만들었다.
- 손으로 하던 분석 · 정산성 계산을 AI Agent 로 자동화했다. 리포트 생성과 의사결정까지의 시간이 줄었다.
- 데이터 모델과 인터페이스를 표준화했다. 도메인을 더할 때 다시 쓸 수 있는 구조가 됐다.

[//]: # "채울 것: 줄어든 시간이나 자동화한 리포트 수 같은 구체적인 수치, 대시보드 화면 그림"

## 기술

| 구분 | 기술 |
| --- | --- |
| 백엔드 | Node.js, NestJS, TypeScript, C++ |
| DB | MariaDB, Prisma |
| 프론트엔드 | React |
| AI | OpenAI API |
| 인프라 · 도구 | Ubuntu 20.04, Git, Jira |

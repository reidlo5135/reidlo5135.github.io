---
title: 사내 업무 시스템
summary: Jira와 사내 데이터를 한 화면에 통합한 React SPA 대시보드와 NestJS 백엔드. OpenAI API 기반 AI Agent가 DES 기반 KPI·재무·현금흐름 분석을 자동으로 수행한다.
period: 2025-12 ~ 2026-01
role: (주)모빌리티네트웍스 부설연구소 연구원 — 요구사항·권한 설계, 백엔드, 프론트엔드, AI Agent
kind: work
stack: [Node.js, NestJS, TypeScript, C++, MariaDB, Prisma, React, OpenAI API, Ubuntu 20.04, Git, Jira]
order: 21
links: []
---

(주)모빌리티네트웍스 부설연구소에서 개발한 사내 업무 시스템 웹 서비스다. Jira와 사내 데이터를 통합해 React SPA 대시보드로 시각화하며, Jira API 연동·DB·비즈니스 로직·대시보드까지 전 과정을 처음부터 끝까지 구현했다.

## 무엇을 위한 시스템인가

Jira와 사내 데이터를 하나로 묶어 업무·일정·조직 운영 지표를 단일 화면에서 조회할 수 있도록 만든 시스템이다.

기존에는 수작업으로 처리하던 분석과 정산 계산을 AI Agent가 DES 기반으로 KPI·재무회계·현금흐름까지 자동 산출하도록 구성했다. 리포트 작성과 의사결정에 걸리는 리드타임을 단축하는 것이 핵심 목표다.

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

- **백엔드는 NestJS 기반이다.** Jira와 사내 데이터를 적재·가공하고 비즈니스 로직과 권한 제어, API 제공을 맡는다. 백엔드 일부 처리에는 C++도 함께 사용했다.
- **저장소는 MariaDB다.** Prisma ORM으로 연동했다.
- **프론트엔드는 React SPA다.** 현황·지표·업무 흐름을 대시보드 형태로 시각화한다.
- **AI Agent는 OpenAI API를 활용한다.** DES 기반 분석과 재무 계산 결과를 자동으로 도출한다.

[//]: # "채울 것: C++ 가 백엔드에서 맡은 부분, 권한 모델의 단위(역할 · 부서 등)"

## 흐름

AI Agent를 통해 분석 결과를 받아오는 처리 흐름이다.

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

| 영역 | 수행 내용 |
| --- | --- |
| 요구사항·설계 | Jira API 연동 및 캘린더·HR·ERP 성격 기능의 요구사항 정의, 정책·권한 체계 설계 |
| 백엔드 | 데이터 적재·가공, 비즈니스 로직 구현, RDBMS 연동 및 API 설계 |
| 프론트엔드 | 현황·지표·업무 흐름을 시각화한 React 대시보드 SPA 개발 |
| AI Agent | OpenAI API 연동, DES 기반 KPI·재무회계·현금흐름 자동 분석 기능 구현 |

[//]: # "채울 것: 팀 안에서 혼자 맡은 부분과 함께 한 부분"

## 결과

- Jira와 사내 데이터를 통합해 업무·일정·조직 운영 지표를 단일 화면에서 조회하는 대시보드 체계를 구축했다.
- 수작업으로 진행하던 분석 및 정산 계산을 AI Agent로 자동화해 리포트 생성과 의사결정 리드타임을 단축했다.
- 데이터 모델과 인터페이스를 표준화해 신규 업무 도메인 추가 시 재사용할 수 있는 확장 구조를 마련했다.

[//]: # "채울 것: 줄어든 시간이나 자동화한 리포트 수 같은 구체적인 수치, 대시보드 화면 그림"

## 기술

| 구분 | 기술 |
| --- | --- |
| 백엔드 | Node.js, NestJS, TypeScript, C++ |
| DB | MariaDB, Prisma |
| 프론트엔드 | React |
| AI | OpenAI API |
| 인프라·도구 | Ubuntu 20.04, Git, Jira |

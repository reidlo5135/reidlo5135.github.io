---
title: K사 현금 · 의약품 수송 사업 효율성 분석
summary: K사 현금 · 의약품 수송 현장의 엑셀 운영 데이터를 Python ETL 로 정제해 JSON/JSONL 로 표준화하고, OEE · CTE · FEE KPI 와 리포트를 자동으로 내는 분석 기반을 만들었다.
period: 2025-10 ~ 2025-12
role: 회사 업무 — (주)모빌리티네트웍스 부설연구소 연구원. ETL 파이프라인 설계 · 구현, KPI 산출 로직, 리포트 정리
kind: work
stack: [Python 3.12.10, Pandas, Ubuntu 20.04, Git]
order: 22
links: []
---

K사 현금 · 의약품 수송 사업의 효율을 분석한 회사 업무다. (주)모빌리티네트웍스 부설연구소 연구원으로 맡았다. 현장 운영의 엑셀 원본을 모아 정제하고, Python ETL 파이프라인으로 JSON/JSONL 형식에 맞춰 표준화했다. 그 위에 OEE · CTE · FEE 를 계산하는 로직과 리포트 흐름을 얹었다.

## 무엇을 위한 시스템인가

현장 운영 데이터는 엑셀 원본으로 쌓여 있었다. 형식이 정해져 있지 않아 그대로는 반복 분석이 어렵다. 이 작업의 목표는 그 데이터를 분석할 수 있는 형태로 바꾸고, 같은 입력에서 같은 KPI 가 나오게 하는 것이다.

KPI 는 OEE, CTE, FEE 세 가지다.

[//]: # "채울 것: OEE · CTE · FEE 가 이 사업에서 각각 무엇을 재는지, 산출식의 개요"

## 구성

```mermaid
flowchart LR
    X["현장 운영 엑셀<br/>Raw Data"] --> E["ETL<br/>수집 · 정제"]
    E --> V["데이터 검증 규칙"]
    V --> J["JSON / JSONL<br/>표준 데이터"]
    J --> K["KPI 산출<br/>OEE · CTE · FEE"]
    K --> R["KPI 리포트"]
    R --> I["개선 인사이트"]
```

- **입력은 엑셀 원본이다.** 현장에서 운영하며 쌓은 Raw Data 다.
- **ETL 은 Python 과 Pandas 로 짰다.** 수집, 정제, 형식 변환을 맡는다.
- **검증은 ETL 안에 있다.** 데이터 검증 · 정제 규칙을 따로 두지 않고 ETL 단계에 넣었다.
- **ETL 의 결과는 JSON/JSONL 이다.** KPI 산출은 이 표준 데이터 위에서 한다.

[//]: # "채울 것: 데이터 원본의 종류와 규모, 검증 규칙의 예"

## 흐름

```mermaid
sequenceDiagram
    participant X as 엑셀 원본
    participant E as ETL
    participant J as JSON/JSONL
    participant K as KPI 산출
    participant R as 리포트
    X->>E: Raw Data 수집
    E->>E: 정제 · 검증 규칙 적용
    E->>J: 표준 형식으로 변환
    J->>K: OEE · CTE · FEE 계산
    K->>R: 리포트 생성
```

반복 분석은 같은 파이프라인을 다시 돌려서 한다. 결과가 매번 같은 절차에서 나오므로 분석의 재현성과 일관성이 유지된다.

## 맡은 일

- 현장 운영 Raw Data(기존 엑셀 원본) 수집 · 정제와 ETL 파이프라인 설계 · 구현
- JSON/JSONL 변환과 KPI 산출 로직(OEE, CTE, FEE) 개발
- KPI 리포트 생성, 분석 결과 정리, 개선 인사이트 도출 지원

## 결과

- 엑셀 중심의 비정형 운영 데이터를 JSON/JSONL 로 표준화했다. 반복 분석이 가능한 기반이 생겼다.
- OEE · CTE · FEE 산출 파이프라인과 리포트 생산 흐름을 자동화했다. 분석의 재현성과 일관성을 확보했다.
- 데이터 검증 · 정제 규칙을 ETL 단계에 넣어 KPI 신뢰도를 높였다. 그 결과를 후속 개선 과제 도출에 썼다.

[//]: # "채울 것: 리포트에서 나온 개선 과제의 예, 공개할 수 있는 범위의 수치"

## 기술

| 항목 | 내용 |
| --- | --- |
| 언어 | Python 3.12.10 |
| 데이터 처리 | Pandas |
| 데이터 형식 | 엑셀(입력), JSON · JSONL(표준화 결과) |
| OS | Ubuntu 20.04 |
| 버전 관리 | Git |

## 돌아보며

[//]: # "채울 것: 배운 것, 다시 한다면 다르게 할 것"

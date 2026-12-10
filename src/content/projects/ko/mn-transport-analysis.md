---
title: K사 현금·의약품 수송 차량 효율성 분석 시스템 개발
summary: K사 현금·의약품 수송 차량의 운행 DB(MSSQL) 데이터를 Python ETL로 정제해 JSON/JSONL로 표준화하고, OEE·CTE·FEE 세 가지 효율 지표와 리포트를 자동 산출하는 분석 시스템을 개발했음.
period: 2025-08 ~ 2025-11
role: 실무 프로젝트 — (주)모빌리티네트웍스 부설연구소 연구원 (ETL 파이프라인 설계·구현, KPI 산출 로직, 리포트 자동화) · GitHub Copilot·ChatGPT Codex 협업 구현
kind: work
stack: [Python 3.12.10, Pandas, MSSQL, Ubuntu 20.04, Git]
order: 22
links: []
tagline: K사 수송 차량 운행 DB를 정제해 OEE·CTE·FEE 효율 지표와 리포트를 자동 산출하는 분석 시스템
hero:
  kind: diagram
---

(주)모빌리티네트웍스 부설연구소 연구원으로 개발한 K사 현금·의약품 수송 차량 효율성 분석 시스템임. K사는 현금·의약품 호송 사업을 하며 노후 차량 교체와 운영 효율화를 원했고, 전기차 유통사인 모빌리티네트웍스와 FMS·경로 최적화 AI 기업 C사가 함께 이 일을 맡았음. 그 출발점이 지금 차량들이 얼마나 효율적으로 운행되는지를 숫자로 보는 일이었음.

K사 운행 DB(MSSQL)에서 받은 차량 GPS 좌표, 임무 시작·종료 시각 같은 운행 기록을 Python ETL로 정제해 표준 JSON/JSONL로 바꾸고, 그 위에서 OEE·CTE·FEE를 산출해 리포트로 만들었음.

## 01 기획 의도

- **문제** K사 차량이 얼마나 효율적으로 운행되는지 숫자로 봐야 했으나, 운행 기록 원본으로는 같은 분석을 되풀이하기 어려웠음.
- **목표** 운행 기록을 표준 분석 형식으로 정제하고, 같은 입력에서 언제나 같은 OEE·CTE·FEE가 나오게 함.

### 무엇을 위한 시스템인가

운행 기록은 그대로는 반복 분석이 어려움. 데이터를 표준 분석 형식으로 정제하고, 같은 입력에 대해 언제나 같은 KPI가 나오게 만드는 것이 목표임.

산출 지표는 세 가짐.

| 지표 | 뜻 |
| --- | --- |
| OEE | Overall Equipment Effectiveness. 차량의 종합 가동 효율 |
| CTE | Cycle Time Efficiency. 임무 시작부터 종료까지의 운행 주기 효율 |
| FEE | 재무 효율. 운행에 드는 비용 대비 효율 |

## 02 설계 의도

### 구성

```mermaid
flowchart LR
    X["K사 운행 DB<br/>MSSQL"] --> E["ETL<br/>추출 · 정제"]
    E --> V["데이터 검증 규칙"]
    V --> J["JSON / JSONL<br/>표준 데이터"]
    J --> K["KPI 산출<br/>OEE · CTE · FEE"]
    K --> R["KPI 리포트"]
```

- **입력은 K사 운행 DB(MSSQL)임.** 차량 GPS 좌표, 임무 시작·종료 시각 같은 운행 기록임.
- **ETL은 Python과 Pandas로 구현했음.** 추출·정제·형식 변환을 맡음.
- **검증 규칙을 ETL 단계에 넣었음.** 따로 사후 검증에 기대지 않고 변환 과정에서 데이터 품질을 지킴.
- **ETL 출력은 표준 JSON/JSONL임.** KPI 산출은 모두 이 표준 데이터를 기준으로 함.

### 흐름

```mermaid
sequenceDiagram
    participant X as K사 운행 DB
    participant E as ETL
    participant J as JSON/JSONL
    participant K as KPI 산출
    participant R as 리포트
    X->>E: 운행 기록 추출
    E->>E: 정제 · 검증 규칙 적용
    E->>J: 표준 형식으로 변환
    J->>K: OEE · CTE · FEE 계산
    K->>R: 리포트 생성
```

분석을 다시 할 때는 같은 파이프라인을 다시 돌리기만 하면 같은 절차로 결과가 나오므로, 분석의 재현성과 일관성이 유지됨.

### 결정 기록

#### ETL 단계 안의 데이터 검증
- **결정 질문** 운행 데이터의 품질을 어느 단계에서 지킬 것인가?
- **검토 대안** ETL과 따로 두는 사후 검증
- **선택 근거** 추출·정제·변환 과정에 검증 규칙을 넣어, 표준 데이터로 나가기 전에 품질을 지킴.

## 03 구현 과정

| 모듈 | 하는 일 |
| --- | --- |
| ETL(Python·Pandas) | K사 운행 DB(MSSQL)에서 운행 기록을 추출·정제하고 형식을 바꿈 |
| 데이터 검증 규칙 | ETL 단계에서 데이터 품질을 지킴 |
| JSON/JSONL 표준 데이터 | ETL 출력이자 KPI 산출의 기준이 됨 |
| KPI 산출 | 표준 데이터로 OEE·CTE·FEE를 계산함 |
| KPI 리포트 | 산출 결과를 리포트로 자동 생성함 |

### 맡은 일

- K사 운행 DB 데이터 추출·정제와 ETL 파이프라인 설계·구현
- JSON/JSONL 표준화 변환과 OEE·CTE·FEE 산출 로직 개발
- KPI 리포트 자동 생성과 분석 결과 정리
- 구현은 GitHub Copilot·ChatGPT Codex 협업

### 결과

- 운행 기록을 JSON/JSONL로 표준화해 반복 분석이 가능한 기반을 마련했음.
- OEE·CTE·FEE 산출과 리포트 생성을 자동화해 분석의 재현성과 일관성을 확보했음.
- 분석 리포트는 C사에 넘겨, C사 AI 배차·경로 최적화 엔진 연동의 기초 자료로 쓰였음. 이어진 작업은 [AI 배차·경로 최적화 FMS 연동](/projects/mn-fms-dispatch/)에 있음.

### 기술

| 항목 | 내용 |
| --- | --- |
| 언어 | Python 3.12.10 |
| 데이터 처리 | Pandas |
| 데이터 | MSSQL(입력), JSON·JSONL(표준화 결과) |
| OS | Ubuntu 20.04 |
| 버전 관리 | Git |

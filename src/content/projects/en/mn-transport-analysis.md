---
title: Efficiency Analysis for a Cash and Medicine Transport Fleet (Client K)
summary: An analysis system that cleans the trip database (MSSQL) of client K's cash and medicine transport fleet with a Python ETL, standardises it into JSON/JSONL, and computes three efficiency KPIs - OEE, CTE and FEE - with reports.
period: 2025-08 – 2025-11
role: Work — researcher at the Mobility Networks Co., Ltd. R&D lab. ETL pipeline design and build, KPI logic, reports
kind: work
stack: [Python 3.12.10, Pandas, MSSQL, Ubuntu 20.04, Git]
order: 22
links: []
---

The efficiency analysis system for client K's cash and medicine transport fleet, built as a researcher at the Mobility Networks Co., Ltd. R&D lab. Client K runs cash and medicine escort transport and wanted to replace an ageing fleet and run it more efficiently; Mobility Networks, an EV distributor, and partner C, an FMS and route-optimization AI company, took the work on together. It started with putting numbers on how efficiently the current vehicles run.

Trip records from K's database (MSSQL) - vehicle GPS positions, mission start and end times and so on - are cleaned with a Python ETL into standard JSON/JSONL, and OEE, CTE and FEE are computed on top and turned into reports.

## What it is for

Trip records as they are do not lend themselves to repeated analysis. The goal was to clean them into a standard format so the same input always gives the same KPIs.

There are three KPIs.

| KPI | Meaning |
| --- | --- |
| OEE | Overall equipment effectiveness: how well a vehicle is used overall |
| CTE | Cycle time efficiency: how efficient a run is from mission start to end |
| FEE | Financial efficiency: what the runs return for what they cost |

[//]: # "TODO: an outline of each formula, FEE's full name"

## Architecture

```mermaid
flowchart LR
    X["Client K trip DB<br/>MSSQL"] --> E["ETL<br/>extract · clean"]
    E --> V["Validation rules"]
    V --> J["JSON / JSONL<br/>standard data"]
    J --> K["KPI calculation<br/>OEE · CTE · FEE"]
    K --> R["KPI report"]
```

- **The input is client K's trip database (MSSQL):** vehicle GPS positions, mission start and end times and similar records.
- **The ETL is Python and Pandas.** It extracts, cleans and converts the data.
- **Validation lives inside the ETL.** Data quality is kept during conversion, not checked afterwards.
- **The ETL outputs JSON/JSONL.** The KPI calculation works on this standardised data.

[//]: # "TODO: the data's size (vehicles, period), examples of validation rules"

## Flow

```mermaid
sequenceDiagram
    participant X as Client K trip DB
    participant E as ETL
    participant J as JSON/JSONL
    participant K as KPI calculation
    participant R as Report
    X->>E: Extract trip records
    E->>E: Clean and validate
    E->>J: Convert to standard format
    J->>K: Compute OEE · CTE · FEE
    K->>R: Generate report
```

Repeating an analysis means rerunning the same pipeline, so each result comes out of the same procedure.

## My role

- Extracting and cleaning client K's trip data, and designing and building the ETL pipeline
- The JSON/JSONL conversion and the OEE, CTE and FEE logic
- Automatic KPI reports and writing up the results

## Results

- Trip records standardised into JSON/JSONL, a base for repeated analysis.
- OEE, CTE and FEE and the reports automated, so the analysis is reproducible and consistent.
- The reports became the baseline for the link to partner C's AI dispatch and route-optimization engine and FMS; that work is the [AI dispatch and FMS integration](/en/projects/mn-fms-dispatch/).

[//]: # "TODO: examples of improvements the reports surfaced, and any figures that can be published"

## Tech

| Area | Details |
| --- | --- |
| Language | Python 3.12.10 |
| Data processing | Pandas |
| Data | MSSQL (input), JSON · JSONL (standardised output) |
| OS | Ubuntu 20.04 |
| Version control | Git |

## Looking back

[//]: # "TODO: what I learned, what I would do differently"

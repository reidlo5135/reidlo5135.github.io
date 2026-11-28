---
title: Cash and Pharmaceutical Transport Efficiency Analysis for Client K
summary: Turned the Excel operating data of client K's cash and pharmaceutical transport business into standard JSON/JSONL through a Python ETL pipeline, and built the OEE, CTE and FEE KPI calculations and reports on top of it.
period: 2025-10 – 2025-12
role: Work — researcher at the Mobility Networks Co., Ltd. R&D lab. ETL pipeline design and build, KPI logic, reports
kind: work
stack: [Python 3.12.10, Pandas, Ubuntu 20.04, Git]
order: 22
links: []
---

An efficiency analysis of client K's cash and pharmaceutical transport business, done as a researcher at the Mobility Networks Co., Ltd. R&D lab. I collected and cleaned the field operation data, which lived in Excel files, and standardised it into JSON/JSONL with a Python ETL pipeline. On top of that sit the OEE, CTE and FEE calculations and the report flow.

## What it is for

The field operation data existed as raw Excel files with no fixed structure, which made repeated analysis hard. The goal was to turn that data into something that can be analysed, so the same input always gives the same KPIs.

There are three KPIs: OEE, CTE and FEE.

[//]: # "TODO: what OEE, CTE and FEE each measure in this business, and an outline of how they are calculated"

## Architecture

```mermaid
flowchart LR
    X["Field Excel<br/>raw data"] --> E["ETL<br/>collect · clean"]
    E --> V["Validation rules"]
    V --> J["JSON / JSONL<br/>standard data"]
    J --> K["KPI calculation<br/>OEE · CTE · FEE"]
    K --> R["KPI report"]
    R --> I["Improvement insights"]
```

- **The input is the original Excel data** recorded during field operations.
- **The ETL is Python and Pandas.** It collects, cleans and converts the data.
- **Validation lives inside the ETL.** The data validation and cleaning rules are part of the ETL stage, not a separate step.
- **The ETL outputs JSON/JSONL.** The KPI calculation works on this standardised data.

[//]: # "TODO: the kinds and volume of source data, examples of validation rules"

## Flow

```mermaid
sequenceDiagram
    participant X as Excel source
    participant E as ETL
    participant J as JSON/JSONL
    participant K as KPI calculation
    participant R as Report
    X->>E: Collect raw data
    E->>E: Clean and validate
    E->>J: Convert to standard format
    J->>K: Compute OEE · CTE · FEE
    K->>R: Generate report
```

Repeating an analysis means rerunning the same pipeline. Each result comes out of the same procedure, which keeps the analysis reproducible and consistent.

## My role

- Collecting and cleaning the raw field data (the original Excel files), and designing and building the ETL pipeline
- The JSON/JSONL conversion and the KPI logic (OEE, CTE, FEE)
- Generating the KPI reports, writing up the analysis, and helping draw out improvement insights

## Results

- Unstructured, Excel-centred operating data was standardised into JSON/JSONL, giving a base for repeated analysis.
- The OEE, CTE and FEE pipeline and the report flow were automated, making the analysis reproducible and consistent.
- Validation and cleaning rules built into the ETL made the KPIs more trustworthy, and the results fed into identifying follow-up improvements.

[//]: # "TODO: examples of improvements the reports surfaced, and any figures that can be published"

## Tech

| Area | Details |
| --- | --- |
| Language | Python 3.12.10 |
| Data processing | Pandas |
| Data formats | Excel (input), JSON · JSONL (standardised output) |
| OS | Ubuntu 20.04 |
| Version control | Git |

## Looking back

[//]: # "TODO: what I learned, what I would do differently"

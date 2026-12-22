---
title: AI Dispatch and Route Optimization, FMS Integration for a Cash and Medicine Transport Fleet (Client K)
summary: Three-company development by client K, Mobility Networks and partner C - an Excel → JSON ETL links K's fleet trip data to C's AI dispatch and route-optimization engine, and a direct API link between the trip database and the engine was designed.
period: 2025-11 – 2026-01
role: Work — researcher at the Mobility Networks Co., Ltd. R&D lab. Three-company integration design, integration ETL development, API link design, work with partner C
kind: work
stack: [MSSQL, Python]
order: 21
links: []
---

The AI dispatch and route-optimization FMS integration for client K's cash and medicine transport fleet, built with partner C as a researcher at the Mobility Networks Co., Ltd. R&D lab. It is a separate project that builds on the [efficiency analysis system](/en/projects/mn-transport-analysis/).

## What it is for

Three companies worked on one project.

| Company | Part |
| --- | --- |
| Client K | Cash and medicine escort transport; wanted to replace an ageing fleet and run it more efficiently |
| Mobility Networks Co., Ltd. | EV distribution; analysis of K's trip data and the three-company data link |
| Partner C | FMS and an AI route-optimization engine |

From K's trip data and the efficiency results, C's AI engine optimizes the routes and its FMS dispatches the vehicles. I developed the phase 1 ETL link, which hands K's trip data over as JSON in the input format of C's engine, and worked with C on the design that replaces it with an API link.

## Architecture

```mermaid
flowchart LR
    DB[("Client K trip DB<br/>MSSQL")]
    AN["Efficiency analysis<br/>OEE · CTE · FEE"]
    subgraph BR["Mobility Networks integration layer"]
        ETL["Phase 1<br/>Python ETL · Excel → JSON"]
        API["Phase 2<br/>direct API link"]
    end
    OPT["Partner C<br/>AI dispatch · routing"]
    FMS["Partner C<br/>FMS dispatch"]

    XL["Client K trip records<br/>Excel"]

    DB --> XL
    XL --> ETL
    ETL --> OPT
    DB --> API
    API --> OPT
    AN -->|report| OPT
    OPT --> FMS
```

- **A three-company link: client K, Mobility Networks, partner C.** K's trip data reaches C's engine through the integration layer.
- **Phase 1 is an ETL.** Trip records such as vehicle GPS positions and mission start and end times were extracted from K's trip database (MSSQL) to Excel, then turned by a Python ETL into JSON in the input format of C's engine and handed over.
- **Phase 2 is designed as a direct API link.** Instead of converting Excel files as in phase 1, it joins K's trip database and C's engine by API, which removes the step of converting an extracted Excel file and handing it over.
- **The efficiency report went to C too.** It holds the OEE, CTE and FEE results of the earlier project, as groundwork for C's dispatch and route-optimization engine.

## My role

- Designed the three-company data link: client K, Mobility Networks, partner C
- Phase 1: developed a Python ETL that turns K's Excel trip records into JSON in the input format of C's AI dispatch and route-optimization engine
- Phase 2: designed a direct API link to replace the Excel file hand-off
- Provided the OEE, CTE and FEE efficiency report as groundwork for C's dispatch and route-optimization engine

## Tech

| Area | Details |
| --- | --- |
| Data source | MSSQL (client K's trip database): phase 1 uses Excel extracted from it, phase 2 is designed to read it by API |
| Language | Python |
| Integration | Phase 1 ETL (Excel → JSON file hand-off), phase 2 direct API link |

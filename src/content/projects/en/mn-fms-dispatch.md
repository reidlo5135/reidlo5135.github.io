---
title: AI Dispatch and Route Optimization, FMS Integration for a Cash and Medicine Transport Fleet (Client K)
summary: Built with partner C - a three-company data link (client K, Mobility Networks, partner C) that feeds K's fleet trip data into C's AI dispatch and route-optimization engine and its FMS.
period: 2025-11 – 2026-01
role: Work — researcher at the Mobility Networks Co., Ltd. R&D lab. Three-company integration design, integration adapter, work with partner C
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

From K's trip data and the efficiency results, C's AI engine optimizes the routes and its FMS dispatches the vehicles. I built the integration layer that links K's data to C's engine and FMS, together with C.

## Architecture

```mermaid
flowchart LR
    DB[("Client K trip DB<br/>MSSQL")]
    AN["Efficiency analysis<br/>OEE · CTE · FEE"]
    BR["Integration layer<br/>Mobility Networks"]
    OPT["Partner C<br/>AI dispatch · routing"]
    FMS["Partner C<br/>FMS dispatch"]

    DB <--> BR
    AN --> BR
    BR <--> OPT
    OPT --> FMS
```

- **A three-company link: client K, Mobility Networks, partner C.** K's trip data reaches C's engine through the integration layer.
- **The integration layer turns K's trip records into the input of C's engine:** vehicle GPS positions, mission start and end times and similar records.
- **The efficiency results go in too,** as the baseline for dispatch optimization.

[//]: # "TODO: how the link delivers (API, files, schedule), C's input format, how far it was built"

## My role

- The three-company data link: client K, Mobility Networks, partner C
- An integration adapter that turns K's MSSQL trip records into the input of C's AI dispatch and route-optimization engine
- Feeding the OEE, CTE and FEE results in as the baseline for dispatch optimization, and working with C on fitting its FMS dispatch engine

## Tech

| Area | Details |
| --- | --- |
| Data source | MSSQL (client K's trip database) |
| Language | Python |

## Looking back

[//]: # "TODO: what I learned, what I would do differently"

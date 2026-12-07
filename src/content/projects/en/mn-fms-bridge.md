---
title: FMS Integration Bridge for a Cash and Medicine Transport Fleet (Client K)
summary: Partner C's route-optimization AI and FMS dispatch engine could not reach client K's database or servers; this adapter sat between them and passed K's fleet data and efficiency results across.
period: 2025-11 – 2026-01
role: Work — researcher at the Mobility Networks Co., Ltd. R&D lab. Integration boundary, data conversion and relay adapter
kind: work
stack: [MSSQL, Python]
order: 21
links: []
---

The FMS integration bridge for client K's cash and medicine transport fleet, my part as a researcher at the Mobility Networks Co., Ltd. R&D lab. It is a separate project from the [efficiency analysis](/en/projects/mn-transport-analysis/), and followed it.

## What it is for

Three companies shared one project.

| Company | Part |
| --- | --- |
| Client K | Cash and medicine escort transport; wanted to replace an ageing fleet and run it more efficiently |
| Mobility Networks Co., Ltd. | EV distribution; the only company with access to K's database and servers |
| Partner C | FMS and route-optimization AI |

Partner C planned to put its route-optimization engine on top of the efficiency analysis and run FMS dispatch. But only Mobility Networks could reach K's database and servers, so something had to sit in between and pass K's data to C's engine in a form it accepts. I took that adapter, the bridge.

## Architecture

```mermaid
flowchart LR
    DB[("Client K trip DB<br/>MSSQL")]
    AN["Efficiency analysis<br/>OEE · CTE · FEE"]
    BR["Bridge<br/>convert · relay"]
    OPT["Partner C<br/>route optimizer"]
    FMS["Partner C<br/>FMS dispatch"]

    DB --> BR
    AN --> BR
    BR --> OPT
    OPT --> FMS
```

- **Partner C never touches client K's systems.** K's data leaves only through the bridge.
- **The bridge turns K's trip records into the input of C's engine:** vehicle GPS positions, mission start and end times and similar records.
- **The efficiency results go across too,** as the baseline for dispatch optimization.

[//]: # "TODO: how the bridge delivers (API, files, schedule), C's input format, how far it was built"

## My role

- The integration boundary: where K's data may leave, in a three-company setup
- An adapter that turns K's MSSQL trip records into the input of C's routing and dispatch engine
- Handing C the OEE, CTE and FEE results as the baseline for dispatch optimization

## Tech

| Area | Details |
| --- | --- |
| Data source | MSSQL (client K's trip database) |
| Language | Python |

## Looking back

[//]: # "TODO: what I learned, what I would do differently"

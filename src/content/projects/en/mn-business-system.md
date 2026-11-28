---
title: Internal Business System
summary: A React SPA dashboard that brings Jira and internal company data onto one screen, on a NestJS backend. An AI agent built on the OpenAI API produces DES-based KPI, financial and cash-flow analysis automatically.
period: 2025-12 – 2026-01
role: Researcher, Mobility Networks R&D lab — requirements and permission design, backend, frontend, AI agent
kind: work
stack: [Node.js, NestJS, TypeScript, C++, MariaDB, Prisma, React, OpenAI API, Ubuntu 20.04, Git, Jira]
order: 21
links: []
---

An internal business system built at the R&D lab of Mobility Networks Co., Ltd. It gathers Jira and internal company data and shows it in a React SPA dashboard. I built it end to end: the Jira API integration, the database, the business logic and the dashboard.

## What it is for

This system combines Jira and internal data so that work, schedule and organisation metrics can be looked up on one screen.

Analysis and settlement-style calculations used to be done by hand. Here an AI agent computes KPIs, financial accounting and cash flow on a DES basis. The aim is to shorten the time it takes to produce a report and reach a decision.

The business domains it covers are calendar, HR and ERP-style features.

[//]: # "TODO: what DES stands for and what it means in this system; who uses the dashboard"

## Architecture

```mermaid
flowchart LR
    JIRA["Jira"]
    IN["Internal data"]
    subgraph BE["Backend · NestJS"]
        ETL["Ingest · transform"]
        BL["Business logic · permissions"]
        API["API"]
    end
    DB[("MariaDB · Prisma")]
    AG["AI agent"]
    OAI["OpenAI API"]
    FE["React SPA dashboard"]

    JIRA -->|"Jira API"| ETL
    IN --> ETL
    ETL --> DB
    DB <--> BL
    BL --> API
    BL <--> AG
    AG <--> OAI
    API --> FE
```

- **The backend is NestJS.** It ingests and transforms Jira and internal data, holds the business logic and permissions, and serves the API. Part of the backend is also written in C++.
- **Storage is MariaDB,** accessed through Prisma.
- **The frontend is a React SPA** showing status, metrics and workflow.
- **The AI agent uses the OpenAI API** to produce DES-based analysis and calculations.

[//]: # "TODO: which part of the backend is C++; the unit of the permission model (role, department, …)"

## Flow

How an analysis result comes back from the AI agent.

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React dashboard
    participant BE as NestJS backend
    participant DB as MariaDB
    participant AI as AI agent · OpenAI API
    U->>FE: Request analysis
    FE->>BE: API call
    BE->>DB: Query work and finance data
    DB-->>BE: Data
    BE->>AI: DES-based analysis
    AI-->>BE: KPI, finance, cash-flow results
    BE-->>FE: Results
    FE-->>U: Shown on the dashboard
```

[//]: # "TODO: whether the analysis runs on each user request or on a schedule; whether the AI agent runs inside the backend or separately"

## What I did

| Area | Work |
| --- | --- |
| Requirements · design | Jira API integration. Requirements for the calendar, HR and ERP-style features. Policy and permission design |
| Backend | Data ingestion and transformation, business logic, RDBMS integration, API design |
| Frontend | The React dashboard SPA: status, metrics and workflow views |
| AI agent | OpenAI API integration, turning DES-based KPI, financial-accounting and cash-flow analysis into a feature |

[//]: # "TODO: which parts were mine alone and which were shared with the team"

## Results

- A dashboard that puts work, schedule and organisation metrics from Jira and internal data on one screen.
- Manual analysis and settlement-style calculations automated with the AI agent, shortening the lead time to a report and to a decision.
- Standardised data models and interfaces, so new domains can be added by reusing the same structure.

[//]: # "TODO: concrete figures such as time saved or reports automated; a dashboard screenshot"

## Stack

| Area | Technology |
| --- | --- |
| Backend | Node.js, NestJS, TypeScript, C++ |
| Database | MariaDB, Prisma |
| Frontend | React |
| AI | OpenAI API |
| Infra · tools | Ubuntu 20.04, Git, Jira |

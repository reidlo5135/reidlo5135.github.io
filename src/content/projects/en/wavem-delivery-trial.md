---
title: Semiconductor-Focused Autonomous Delivery Vehicle Trial for client K
summary: Connected a ROS 2 GPS outdoor autonomous vehicle to an external TCP/IP control server, building the pipeline that carries a job from dispatch through execution to the completion report.
period: 2024-01 – 2024-12
role: Assistant Manager, Development Team at WaveM Co., Ltd. — ROS 2 control server and scheduler, external TCP/IP server and mobile app integration, job handling and visualisation tools
kind: work
stack: [C++17, Python 3.10.12, ROS 2 Humble, MQTT, TCP/IP, React, Docker, Ubuntu 22.04, Git]
order: 32
links: []
---

The control side of client K's field trial of semiconductor-focused autonomous delivery vehicles. I worked on it at WaveM as an assistant manager in the development team, from 2024-01 to 2024-12. The vehicle is a ROS 2 based GPS outdoor autonomous vehicle.

<figure>
<video src="/projects/wavem/kec.webm" poster="/projects/wavem/kec.webp" width="1152" height="720" controls muted loop playsinline autoplay preload="metadata"></video>
<figcaption>Autonomous delivery vehicle — on-site driving trial at a semiconductor facility.</figcaption>
</figure>

## What it is for

Outside the vehicle sits an external control server that speaks TCP/IP. It dispatches jobs; the vehicle has to carry them out and report back when they are done. I built the control pipeline between the two.

A control command arriving over TCP/IP becomes a job (Task) inside ROS 2. An integrated controller manages the order in which jobs run and how their states change, and sends drive commands to the vehicle. When a job finishes, the result is reported back to the control server.

For indoor testing, MQTT stands in for the external control server and reproduces the same job flow. For that I defined a separate MQTT control interface and message format.

## Architecture

```mermaid
flowchart LR
    EXT["External control server<br/>TCP/IP"]
    MQ["Indoor test control<br/>MQTT"]
    APP["Mobile app"]
    subgraph ROS["ROS 2 Humble"]
        CTRL["Integrated controller<br/>jobs · state transitions"]
        DRV["Vehicle driving"]
    end
    WEB["Control web app<br/>React"]
    EXT <-->|"dispatch · completion report"| CTRL
    MQ <-.->|"same job flow"| CTRL
    APP <-.->|"integration"| ROS
    CTRL -->|"drive command"| DRV
    DRV -->|"state"| CTRL
    ROS -.->|"GPS position · job progress"| WEB
```

- **Command translation.** TCP/IP control commands are turned into ROS 2 jobs.
- **Integrated controller.** Receiving jobs, controlling how they run and reporting completion all happen in one place.
- **Two ways in.** Outdoors it is the TCP/IP control server; for indoor tests it is MQTT. The job flow is the same.
- **Control web app.** Built in-house with React. It shows the vehicle's GPS position and job progress live, so an operator can see the state at a glance.
- **Docker.** The whole system is designed to run together under Docker.

[//]: # "TODO: what the mobile app exchanges; where the web app gets position and job state from"

## Flow

The path one job takes from dispatch to completion report.

```mermaid
sequenceDiagram
    participant S as External control server
    participant C as Integrated controller
    participant V as Vehicle driving
    S->>C: Dispatch job (TCP/IP)
    C->>C: Convert to ROS 2 job
    C->>V: Drive command
    V-->>C: Done
    C->>S: Completion report (TCP/IP)
```

Command handling, message delivery and result reporting each have their own exception handling and logging.

[//]: # "TODO: the job states and their transition rules; an example control message"

## What I did

- Developed the ROS 2 control server and scheduler.
- Built the integration with a third party's external TCP/IP server and with the mobile app.
- Built the job handling and visualisation tools.

## Results

- Designed and implemented how job commands pass between the TCP/IP external control system and ROS 2.
- Built the integrated controller that receives job commands, controls their execution and reports completion inside ROS 2.
- Defined the MQTT control interface and message format for the indoor test environment.
- Built a React control web app that shows the vehicle's position and job progress in real time.
- Designed the whole system to run together under Docker, making testing and operation more efficient.
- Set up exception handling and logging across command handling, message delivery and result reporting.

[//]: # "TODO: what the vehicle actually did in the trial; problems met in operation and how they were solved"

## Technology

| Area | Details |
| --- | --- |
| Languages | C++17, Python 3.10.12 |
| ROS | ROS 2 Humble Hawksbill |
| OS | Ubuntu 22.04 |
| Communication | TCP/IP (external control server), MQTT (indoor testing) |
| Control web | React |
| Deployment | Docker |
| Version control | Git |

## Looking back

[//]: # "TODO: what I learned, what I would do differently"

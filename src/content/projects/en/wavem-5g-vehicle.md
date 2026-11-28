---
title: 5G Unmanned Vehicle Control and Video Collection System for Client H
summary: An unmanned vehicle system that carries an external control server's MQTT commands into ROS 2 vehicle control and reports execution status back. Every runtime node was packed into a single launch package for running on the real vehicle.
period: 2024-07 – 2024-08
role: Assistant Manager, Development Team at WaveM Co., Ltd. — control-server interface, autonomous driving control, system launch management
kind: work
stack: [C++17, Python 3.10.12, ROS 2 Humble Hawksbill, MQTT, Ubuntu 22.04, Git]
order: 31
links: []
---

A system that lets an external control server drive client H's unmanned vehicle. I worked on it in the development team at WaveM Co., Ltd. The control server speaks MQTT; the vehicle runs on ROS 2. I built the bridge between them, the control node that drives the vehicle, and the launch-management side that starts and watches the nodes together.

The system's name includes video collection. This page covers only my part: the control-server interface, autonomous driving control and launch management.

[//]: # "TODO: whether to describe the video collection part here, and if so, how the system gathers video and how much of it I worked on"

## What it is for

The control server tells the vehicle to start, stop, pause or resume driving. The vehicle carries out the command and reports its status back. The two sides use different transports: MQTT on the control side, ROS 2 on the vehicle.

The system runs on a real vehicle. So the nodes and processes start together from one launch package, and status checks, restarts and shutdowns during operation are issued from one place.

## Architecture

```mermaid
flowchart LR
    ctl["External control server"]
    subgraph launchBox["Single launch package (launch container)"]
        bridge["ROS 2–MQTT bridge node"]
        drive["Autonomous driving control node<br/>speed · steering · stop"]
        mgr["Management node<br/>monitoring · control"]
    end
    proc["System processes"]
    car["Vehicle"]

    ctl -->|"MQTT commands"| bridge
    bridge -->|"MQTT status"| ctl
    bridge -->|"drive commands"| drive
    drive -->|"status"| bridge
    drive --> car
    mgr -.->|"health"| bridge
    mgr -.->|"health"| drive
    mgr -.->|"health"| proc
```

| Component | What it does |
| --- | --- |
| ROS 2–MQTT bridge node | Receives and handles the control server's commands in real time, passes them to the vehicle control node, and reports execution status back over MQTT |
| Autonomous driving control node | A ROS 2 node that controls the vehicle's speed, heading and stop conditions in fine detail |
| Management node | Monitors and controls several ROS 2 nodes and system processes from one place |
| Single launch package | Holds every ROS 2 runtime node. Status checks, restarts and shutdowns are issued from the integrated launch node |

[//]: # "TODO: whether the 'vehicle control node' that receives commands and the 'autonomous driving control node' are the same node, and whether the management node and the integrated launch node are the same. If not, split them in the diagram"

## Command path

One control command, from the server to the vehicle and back as status.

```mermaid
sequenceDiagram
    participant C as Control server
    participant B as Bridge node
    participant D as Driving control node
    C->>B: Drive command (MQTT)
    Note over C,B: start · stop · pause · resume
    B->>D: Forward command (ROS 2)
    D->>D: Control speed, steering, stop
    D-->>B: Execution status
    B-->>C: Report status (MQTT)
```

## My part

I developed the control-server interface, the autonomous driving control and the system launch management.

- **Control-server interface.** I built the bridging node between ROS 2 and MQTT. It receives the external control server's commands in real time, forwards start, stop, pause and resume to the vehicle control node, and reports execution status back to the control system over MQTT.
- **Autonomous driving control.** I set up a ROS 2 autonomous driving control node that controls the vehicle's speed, heading and stop conditions in fine detail.
- **Launch management.** I wrote a management node that monitors several ROS 2 nodes and system processes together. I packed every ROS 2 runtime node into one launch package (launch container), and designed it so that the main commands — status check, restart, shutdown — are issued from the integrated launch node.

[//]: # "TODO: who else on the team did what, and which of the bridge, control and management nodes were written in C++ and which in Python"

## Outcome

- Commands from the control server reach vehicle control in real time, and execution status flows back to the control system.
- Node and process health can be checked in one place during operation, which makes failures easier to handle.
- With every runtime node in one launch package, deploying and managing the system on the real vehicle became simpler.
- Status checks, restarts and shutdowns come from one place, so maintenance and on-site response got faster.

[//]: # "TODO: results from vehicle tests or demos, if any, and anything that can be stated in numbers"

## Technology

| Area | Details |
| --- | --- |
| Languages | C++17, Python 3.10.12 |
| Robot middleware | ROS 2 Humble Hawksbill |
| Control link | MQTT |
| OS | Ubuntu 22.04 |
| Version control | Git |

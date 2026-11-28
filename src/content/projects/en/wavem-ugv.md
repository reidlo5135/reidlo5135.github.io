---
title: Unmanned Ground Vehicle for client H
summary: The ROS 2 Foxy side of an unmanned ground vehicle (UGV) for client H — the control-station interface and autonomous-driving control. Vehicle data goes up to an Android tablet over MQTT, and the tablet's commands come back over MQTT as ROS 2 commands, so control runs both ways.
period: 2023-05 – 2024-12
role: Work — Assistant Manager, development team at WaveM · MQTT control interface, GPS → SLAM conversion and driving-control nodes
kind: work
stack: [C++14, Python 3.10.12, ROS 2 Foxy, MQTT, Ubuntu 20.04, Git]
order: 33
links: []
---

On an unmanned ground vehicle (UGV) project for client H, I was responsible for the control-station interface and autonomous-driving control on the vehicle's ROS 2 side, working as an Assistant Manager on the development team at WaveM. I connected the vehicle to an Android tablet control station over MQTT, aligned GPS positions with the SLAM map, and built the autonomous-driving flow from setting a goal to reporting how it ended.

[//]: # "To fill: a photo of the vehicle or a capture of the control screen (only what can be published)"

## What it is for

The vehicle runs on ROS 2 Foxy. The control station is an Android tablet outside the vehicle. The two never talk ROS 2 directly; MQTT sits between them.

Traffic goes both ways.

| Direction | What travels |
| --- | --- |
| Vehicle → station | Sensor data, position data, driving status, completion or abort results |
| Station → vehicle | Task commands, manual control input |

The vehicle moves in SLAM map coordinates, while positions from the outside world arrive as GPS latitude and longitude. Bringing the two into one frame was part of the job.

[//]: # "To fill: what the vehicle does and where it operates (as far as can be published)"

## Components

```mermaid
flowchart LR
    TAB["Android tablet<br/>control station"]
    subgraph UGV["Vehicle · ROS 2 Foxy"]
        SEN["Sensor and<br/>position data"]
        BR["ROS 2–MQTT<br/>bridge node"]
        NAV["Driving<br/>control node"]
        CONV["GPS → SLAM<br/>alignment node"]
        DRV["Vehicle drive"]
    end
    GNSS["GNSS receiver"]
    SEN -->|"ROS 2 topics"| BR
    BR -->|"MQTT"| TAB
    TAB -->|"MQTT<br/>task · manual control"| BR
    BR -->|"goal"| NAV
    BR -->|"manual commands"| DRV
    NAV -->|"status · done · aborted"| BR
    GNSS -->|"/ublox/fix"| CONV
    CONV -.->|"/gps_to_slam"| NAV
```

- **The bridge node is the boundary.** The station only speaks MQTT; every translation between ROS 2 and MQTT messages happens in this node.
- **The alignment node turns GPS into SLAM coordinates,** so a position from outside and the frame the autonomous driving uses point at the same place.
- **The driving control node owns one goal from start to finish.** It accepts the goal, reports driving status, and announces the end as either completed or aborted.

[//]: # "To fill: MQTT topic names and message format, where the broker runs"

## Flow

What happens between the station sending a task and the vehicle finishing it:

```mermaid
sequenceDiagram
    participant T as Tablet station
    participant B as Bridge node
    participant N as Driving control node
    T->>B: Task command (MQTT)
    B->>N: Set goal (ROS 2)
    loop While driving
        N-->>B: Status feedback
        B-->>T: Status (MQTT)
    end
    alt Arrived
        N-->>B: Completed
    else Aborted or error
        N-->>B: Abort result
    end
    B-->>T: Result report (MQTT)
```

A result is not only sent on success. When a run is aborted or hits an error, the station hears about that too; the exception handling and status replies were tightened around this flow.

## My part

### MQTT control interface for ROS 2

- Designed and built a ROS 2 based MQTT bridge node.
- Relayed sensor and position data to the tablet station over MQTT.
- Built the reverse path: task commands and manual control from outside arrive over MQTT and are turned into ROS 2 commands. That made control between the station and the vehicle two-way.

### Aligning GPS with SLAM

- Built a node that maps GPS (global) coordinates onto SLAM (local) coordinates.
- Added reference-point setup, relative error correction and time-series synchronisation to improve position accuracy.

The converter on this vehicle is the `UGV/Foxy/Dev` branch of the `gps_slam_conversion` repository. It takes `/ublox/fix` and publishes `/gps_to_slam`, takes `/robot_pose` and publishes `/slam_to_gps`, and offers a `/gps_slam_converter/conversion` service for converting many points at once. The branch holds one site configuration, `ugv_seongnam_params.yaml`, with its launch file; I committed it on 2024-05-27, at `setup.py` version 0.2.1. The conversion algorithm and calibration are written up on the page of the other project the converter was first built for, [ros-gps-slam-conversion](/projects/ros-gps-slam-conversion/) (in Korean).

### Driving control node

- Put goal setting, status feedback and completion or abort reporting into one control flow.
- Made exception handling and status replies dependable.

### Launch files and parameters

- Automated the launch files and set up a way to manage parameter sets.
- Made development, testing and on-vehicle operation start up the same way.

## Outcome

- Control ran both ways, station to vehicle and vehicle to station, over MQTT.
- GPS positions from outside and the SLAM coordinates used for driving came to refer to the same space.
- Consistent configuration across development, testing and on-vehicle operation made deployment and maintenance easier.

[//]: # "To fill: results that can be published (field tests or demos, any numbers on the accuracy gain)"

## Technology

| Item | Details |
| --- | --- |
| ROS | ROS 2 Foxy |
| OS | Ubuntu 20.04 |
| Languages | C++14, Python 3.10.12 |
| Messaging | MQTT (vehicle ↔ Android tablet station) |
| Position input | GNSS `/ublox/fix`, SLAM `/robot_pose` |
| Version control | Git |

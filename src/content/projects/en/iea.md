---
title: Integrated Engineering Application
summary: A robot engineering tool for ROS 2 and Nav2 that splits the work of bringing up one robot into stages — modelling, parameters, map and world, tasks, simulation, hardware — confirms a version at each stage and bundles them into releases.
period: 2026 –
role: Planning, design and implementation
kind: work
stack: [React 19, TypeScript, Three.js, React Router, Radix UI, NestJS, TypeORM, PostgreSQL, OpenAPI, ROS 2 Jazzy, Nav2, C++17, Node-API, Gazebo, URDF · Xacro, WebSocket, Vite, Vitest, Docker, GitLab CI]
order: 2
draft: true # IEA is in development; IEA_VISIBLE in profile.ts hides the rest (jmkang 11-30)
links: []
---

[//]: # "채울 것: start and end months (only '2026 –' for now)"

<figure>
<video src="/projects/iea/tour.webm" poster="/home/iea-board.webp" width="1440" height="900" controls muted loop playsinline autoplay preload="metadata"></video>
<figcaption>The stages in turn — project board → parameters → map and world → tasks → starting the simulation robot. Recorded on sample data.</figcaption>
</figure>

<figure>
<img src="/home/iea-board.webp" alt="Project board" width="2160" height="1350" loading="lazy">
<figcaption>Project board — one artifact per stage. The target robot is tug-amr-14 and the latest release is v2. The hardware stage is locked.</figcaption>
</figure>

IEA (Integrated Engineering Application) is my current work at MX On Co., Ltd. It is a tool for everything a robot needs before it can move — the robot model, ROS 2 parameters, the map and 3D world, routes and tasks. Each is built stage by stage inside one project, confirmed as a version, checked in simulation, and only then handed to hardware.

There is no written description of it. This page covers only what five screenshots show. The project in them is called `demo-depal`.

## What it is for

Putting one robot on site takes several kinds of output: what the robot looks like and how it drives, the parameters of every node, a map and the world on it, routes, and the tasks to do along them. IEA treats each of these as an **artifact** of one project.

- Every artifact has one **working copy**; confirming it adds a **version** (v1, v2, …).
- A **release** picks one confirmed version of each artifact and bundles them with a target robot.
- The **hardware** stage opens only after simulation has passed. The board says so: "after simulation passes".

## How it is put together

### Stages

```mermaid
flowchart LR
    model["Modelling"] --> param["Parameters"] --> mapw["Map · world"] --> task["Tasks"] --> sim["Simulation"]
    sim -->|"once passed"| hw["Hardware"]
    hw --> rel["Release"]
    model -.->|"confirmed version"| rel
    param -.-> rel
    mapw -.-> rel
    task -.-> rel
```

| Stage | Artifact | What the screenshots show |
| --- | --- | --- |
| Modelling | Robot model | Differential drive, wheel radius and separation, footprint, front_lidar and imu positions |
| Parameters | Robot configuration | ROS 2 node parameters, edited in layers |
| Map · world | Map, world, routes | The map (PGM + YAML), a 3D world of walls and objects, routes made of nodes and edges |
| Tasks | Task bundle | Task definitions, and the tasks attached to each route node |
| Simulation | — | Run the current versions in simulation and watch the telemetry |
| Hardware | — | Locked until simulation has passed |

The tree on the left can be viewed **by stage** or **by release**. The right column lists what the latest release contains, with **Create release** and **Open simulation** buttons. A command search sits at the top.

### Parameters as layers

<figure>
<img src="/home/iea-parameters.webp" alt="Parameter layers" width="2160" height="1350" loading="lazy">
<figcaption>Parameters — nodes placed in five layers, with the topic flow drawn as a diagram. It is being compared with release v3.</figcaption>
</figure>

ROS 2 parameters are grouped by node, and nodes into five layers.

| Layer | Nodes |
| --- | --- |
| L1 Drive & bring-up | Hardware interface (`gz_ros2_control` in simulation), `controller_manager`, `mobile_base_controller`, `joint_state_broadcaster` |
| L2 Sensors | `front_lidar_filter`, `imu_filter_madgwick` |
| L3 Localisation & map | `ekf_filter_node`, `slam_toolbox` |
| L4 Navigation (Nav2) | `controller_server`, `planner_server`, `behavior_server`, `bt_navigator`, `velocity_smoother`, `local_costmap`, `global_costmap` |
| L5 Arm | Empty for the robot in the screenshot |

The diagram draws the topics that run between the layers.

```mermaid
flowchart LR
    subgraph L1["L1 Drive"]
        hwif["Hardware interface"]
        drive["Drive controller"]
    end
    subgraph L2["L2 Sensors"]
        imu["imu"]
        lidar["front_lidar"]
    end
    subgraph L3["L3 Localisation · map"]
        ekf["EKF"]
        slam["SLAM"]
    end
    subgraph L4["L4 Nav2"]
        nav2["7 Nav2 nodes"]
    end

    hwif --> drive
    drive -->|"/mobile_base_controller/odom"| ekf
    imu -->|"/imu/data"| ekf
    lidar -->|"/scan"| slam
    lidar --> nav2
    ekf -->|"/odometry/filtered"| nav2
    slam -->|"/map"| nav2
```

- **Compare with a release.** Nodes that differ from the chosen release are marked "changed", with a count.
- **Warnings.** Layers, nodes and links carry warning badges; the totals of warnings and of "cannot check" items collect at the bottom.
- **Four views.** Diagram, form, table and YAML.
- **Model values are not edited here.** The robot model's drive type and dimensions sit locked along the bottom, with a link back to modelling.

### Map and world

<figure>
<img src="/home/iea-world.webp" alt="Map and world editor" width="2160" height="1350" loading="lazy">
<figcaption>Map and world — 2D map editing on the left, the same place as a 3D world on the right. The properties panel can replace the default map with your own SLAM map.</figcaption>
</figure>

A map is two files, `map.pgm` and `map.yaml`, and carries versions. The world is split into walls, objects and virtual elements, each element with a height range. The 2D view has tools such as draw, erase, rectangle, fill and select, with a 3D preview alongside. Map, world and routes are tabs on the same screen.

The properties panel shows resolution, size, source and origin. In the screenshot the source is the default world, with **Replace with my SLAM map** and **Revert to original**.

### Tasks

<figure>
<img src="/home/iea-tasks.webp" alt="Route nodes and tasks" width="2160" height="1350" loading="lazy">
<figcaption>Tasks — two tasks attached to node n04 of route loop-a. Raise lift stops for 30 seconds; beacon on happens while passing.</figcaption>
</figure>

A task bundle has two parts: **task definitions** and **placement**. Definitions are things like turning on the beacon, raising or lowering the lift, opening a door, and waiting to charge. Placement means picking a node of a route on the 2D map and attaching tasks to it.

Clicking a node shows its pose (x, y, heading), the edges before and after it, and its task list. Tasks can be reordered, and each says whether the robot stops for it or does it while passing. Routes carry versions too; route loop-a v3 in the screenshot shows a lock.

### Simulation

<figure>
<img src="/home/iea-simulation.webp" alt="Simulation" width="2160" height="1350" loading="lazy">
<figcaption>Simulation — the 2D map and the 3D world side by side, six telemetry charts below.</figcaption>
</figure>

On the left are the versions in use (model, parameters, map, world) and the number of trials. The middle holds the 2D map with its route, the right the 3D world; the split can be 2D, 2D · 3D or 3D. The 3D legend lists walls, shelves, boxes, virtual elements, floor patches and the start.

The six charts below cover the last 60 seconds.

| Chart | Unit | Lines |
| --- | --- | --- |
| Linear velocity | m/s | estimate, ground truth |
| Angular velocity | rad/s | estimate, ground truth |
| Path deviation | m | — |
| Localisation error | m · ° | distance, heading |
| Real-time factor | × | — |
| Distance remaining | m | — |

The velocity charts draw the robot's estimate next to the simulator's ground truth.

## My part

[//]: # "채울 것: what I was responsible for (how much of planning, design and implementation; team or solo) and the actual tech stack. The role and stack (ROS 2, Nav2) in the frontmatter are placeholders"

## Outcome

[//]: # "채울 것: how far it has been built, whether it has been used on real robots or sites"

## Technology

Only what the screenshots show.

| Area | What |
| --- | --- |
| Robot side | ROS 2, Nav2 |
| Drive | ros2_control (`controller_manager`, `mobile_base_controller`, `joint_state_broadcaster`); `gz_ros2_control` in simulation |
| Sensor processing | `front_lidar_filter`, `imu_filter_madgwick` |
| Localisation & map | `ekf_filter_node`, `slam_toolbox` |
| Map format | PGM + YAML |
| Screens | 2D map editing, 3D world preview, telemetry charts |

[//]: # "채울 것: GUI, server and simulator technology"

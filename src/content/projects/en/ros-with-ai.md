---
title: ros-with-ai
summary: A ROS 2 Jazzy sidecar that uses the scan, the map and TF to judge whether the robot's estimated pose is still right, and saves the seconds before and after a navigation abort. It only watches; Nav2 is unchanged and the robot gets no commands from it. In Gazebo simulation it detected a 1 m pose error in all 20 trials.
period: 2026-04 (0.1.x) · 2026-12 (0.2.0)
role: Personal research · design, implementation and testing
kind: personal
stack: [ROS 2 Jazzy, Python, rclpy, navigation2, Gazebo, NumPy, scikit-learn, pytest, rosbag2 (mcap)]
order: 3
category: ros-package
core: [ROS 2 Jazzy, Python]
cover: /projects/rwa/trust-thumb.png
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ros-with-ai
tagline: Can the robot trust its pose estimate? A checker and a navigation black box
contribution: Solo planning and design
kpis:
  - value: "20/20"
    label: 1 m pose errors detected
    note: Gazebo · 19 within 2 s, slowest 2.02 s
  - value: "0"
    label: False alarms in normal driving
    note: Gazebo · final code, 30 min, 406 m
  - value: "4/4"
    label: Provoked aborts given the right cause
    note: One run per case
  - value: "99.2–100%"
    label: Pose errors detected on synthetic worlds
    note: Off by 0.3–4 m or 8–45°
hero:
  kind: image
  src: /projects/rwa/trust-maps.png
  alt: "The same LiDAR scan placed at the estimated pose and at the true pose: 40% of the beams meet a wall at the estimated pose, 100% at the true pose"
  caption: "A moment in a 30-minute simulated drive when AMCL drifted by about 0.35 m on its own. With the scan placed at the estimated pose (left), only 40% of the beams meet a wall; orange beams miss it. With the same scan at the true pose (right), 100% do. Recorded in Gazebo simulation; the labels in the picture are in Korean."
repo:
  href: https://github.com/reidlo5135/ros-with-ai
  label: GitHub
---

A ROS 2 Jazzy sidecar that judges whether the robot can trust the pose it currently believes it has. Two Python nodes run next to Nav2 and watch the scan, the map and TF. They report when the estimated pose is off, and save the time before and after a navigation abort together with a likely cause. This page describes version 0.2.0. Every figure was measured in Gazebo simulation or on synthetic worlds; it has not been run on a real robot. The repository is public under Apache-2.0.

## 01 What it is for

- **Problem** When navigation aborts, Nav2 returns an error code, but the code does not say whether the robot knew where it was at that moment. The same codes, 105 (no progress) and 208 (no path), appear both when the pose is right and when it is wrong.
- **Goal** Let a separate node judge whether the pose can be trusted, and keep a record from before and after each abort with its cause, so that cases the error code cannot separate can be told apart.
- **Constraint** Nav2 and AMCL stay unmodified, and the nodes subscribe only to topics already in use. They send no commands to the robot, and the judgement uses only values that a real robot can also provide. The simulator's true pose is used for scoring only.

### Pose errors the error code does not show

Four kinds of navigation abort were provoked in Gazebo. They produced only two error codes, but the cause differs depending on whether the estimated pose was right.

| Nav2 error code | Provoked abort | Estimated pose | Recorded cause |
| --- | --- | --- | --- |
| 105 no progress | The motors do not respond to commands | Right | `stuck` |
| 105 no progress | Caught on a low bump, the wheels spin in place | Wrong | `lost` |
| 208 no path | The goal is outside the walls | Right | `no_path` |
| 208 no path | The estimated pose jumps into a wall | Wrong | `lost` |

## 02 Design

### Architecture at a glance

```mermaid
flowchart LR
    topics["/scan · /map · TF<br/>Nav2 · AMCL topics"]
    trust["rwa_localization_trust<br/>ok · lost · changed · unknown"]
    nav["Nav2<br/>action status · error code"]
    box["rwa_blackbox<br/>13-topic ring buffer"]
    file["Event record<br/>mcap + event.json"]

    topics --> trust
    trust --> box
    topics --> box
    nav --> box
    box --> file
```

- **Judging and recording are separate.** `rwa_localization_trust` only judges the state of the pose. `rwa_blackbox` only records, triggered by a `lost` report or a Nav2 abort.
- **They only watch.** Neither node sends commands to Nav2. The verdict is published as a topic and nothing more.

### The rule

The node places the scan at the estimated pose and computes the fit: the share of beams that meet a wall in the map. It then searches within 1.5 m and ±15° for a pose that fits better.

| State | Condition |
| --- | --- |
| `lost` | A pose more than 0.25 m or 5° away fits better by more than 10 percentage points, or the current fit is below 20% |
| `changed` | Even the best pose nearby has a fit below 75%. The pose is right, but the surroundings differ from the map |
| `unknown` | The map, the scan or TF is missing, or fewer than 10% of the beams hit anything |
| `ok` | Everything else |

It judges up to twice a second and reports a state only when 3 of the last 4 verdicts agree.

### Decision record

#### A rule at runtime, not a learned model
- **Question** Does judging pose errors at runtime need a learned model?
- **Alternatives** Three methods were compared on synthetic worlds: scan fit, a rule that searches nearby poses, and a learned model that takes the rule's values and the pattern of mismatched beams as input. Three random seeds were used, each with 27 worlds not used for training.
- **Why this** The AUC gap between the search rule and the learned model was small, 0.002 to 0.006. The rule went into the runtime because it leaves the reason for each verdict as numbers; the learned model stayed in offline evaluation.
- **Trade-off** At a fixed threshold the rule's detection rate varied from 85 to 98% between seeds, while the learned model held at 99%. The rule in this table is a simplified version that looks at distance only. The runtime rule, which also uses heading and fit, has not been compared with the model directly.

| Method | AUC | Pose errors detected | False alarm rate |
| --- | --- | --- | --- |
| Scan fit | 0.971–0.977 | 52–59% | 0.8–1.0% |
| Search rule (distance only, 1 m radius) | 0.994–0.997 | 85–98% | 0.9–1.0% |
| Learned model | 0.999–1.000 | 99% | 0.7–1.0% |

#### A purpose-built ring buffer for the time around an abort
- **Question** How should the time before and after an abort be kept?
- **Why this** In Jazzy, a rosbag2 snapshot is limited by size only, not by time. So the black box keeps its own ring buffer of 13 topics and, on an abort or a `lost` report, saves the 30 s before and 5 s after as mcap.
- **Trade-off** The black box uses about 14% of one CPU core (20% with simulation time). It has not been measured on a small board.

## 03 Implementation

| Part | What it does |
| --- | --- |
| `rwa_localization_trust` | `trust_node`, which judges the state from the scan fit and the nearby search, and the synthetic-world experiments |
| `rwa_blackbox` | Ring buffer, saving the time window, and `blackbox_node`, which names the cause |
| `rwa_bringup` | `trust.launch.py`, which starts both nodes |
| `sim_trials` | Scripts that run the Gazebo trials and score them against the true pose |

### A pose error that arose on its own

During a 30-minute drive with the final code, AMCL once drifted by about 0.35 m on its own. `lost` was reported about 2 seconds later, lasted 5.4 seconds, and cleared after the pose recovered.

<figure>
  <img src="/projects/rwa/trust-timeline.png" alt="Pose error before and after the lost report: the error passes 0.3 m, lost is reported about 2 seconds later, lasts 5.4 seconds, then returns to ok" loading="lazy" />
  <figcaption>Pose error in metres, with the lost report at 0 s. Each point is one verdict, the dashed line is the 0.3 m limit used for scoring, and the shaded band is the 5.4 s of lost. Recorded in Gazebo simulation; the labels in the picture are in Korean.</figcaption>
</figure>

### Test results

The Nav2 TurtleBot3 example, with its default parameters, was driven in Gazebo and scored against the simulator's true pose. Synthetic worlds and unit tests are counted separately.

| Test | Result |
| --- | --- |
| Estimated position moved by 1 m · 20 trials | 20/20 detected · 19 within 2 s, slowest 2.02 s |
| Estimated heading turned by 15° · 20 trials | 20/20 detected · all within 2 s |
| Normal driving · 30 min, 406 m | 0 false alarms (the one report was the real error above) |
| Five boxes not on the map · 281 m | 0 false alarms |
| Four provoked aborts | 4/4 given the right cause · one run each |
| 40 synthetic worlds · 4,320 scans | 99.2–100% of errors of 0.3–4 m or 8–45° detected · 0–2.5% false alarms |
| Unit tests (pytest) | `rwa_localization_trust` 20 passed · `rwa_blackbox` 15 passed |

### Scope and limits of the tests

- **Simulation only.** It has not been run on a real robot, so it has not met the reflections, glass, people or rotation distortion that a real LiDAR has to deal with.
- **One result is from earlier code.** The 281 m drive with five boxes was measured before the last code changes. The judging rule is the same before and after them.
- **The four aborts are a second measurement.** The first gave 3/4. The rule that names the cause was then corrected, and the same cases were run again.
- **Some 15° trials were left out.** In 14 runs AMCL corrected the heading by itself before a report came out; they are not counted in the 20.
- **The borderline range was not measured.** The false alarm rate on synthetic worlds was measured with the pose within 0.1 m and 2° of the truth. Errors of 0.1–0.3 m, close to the `lost` limit of 0.25 m, were not measured.
- **`changed` is weak.** On synthetic worlds with half of the objects moved, a single scan noticed it only 17.5% of the time.

The design, the measurement method and the limits are written up in the repository, in Korean: [`docs/localization_trust.md`](https://github.com/reidlo5135/ros-with-ai/blob/jazzy/develop/0.2.0/docs/localization_trust.md).

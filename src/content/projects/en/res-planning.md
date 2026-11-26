---
title: "Robot Engineering Studio · Planning"
summary: "The planning of RES, put together only from what the documents and commits recorded: the problem statements and users on record, when the specifications and design documents were written and how large they are, 22 representative decisions out of 82 with their reasons, the principles that kept recurring, what was left out of scope and the plans that were reversed."
period: 2026-08 – 2026-10
role: Solo — planning and design (specifications, design documents, decision records)
kind: personal
stack: [Screen definitions, Feature specification, REST API specification, ROS interface specification, State and exception specification, Design documents, Decision records]
order: 100
parent: res
tab: Planning
---

This tab is what I decided while building RES, and why, re-read from the specifications and design documents in the repository and from the commit messages. I call it planning, but there was never one plan written from start to finish. After the six specifications written on 08-13, more was decided while building than before it. I give that ratio as it is. Whatever was not written down is marked "not recorded", and every date and time was checked against the commit time.

## Problem

There is no product problem statement for the document set as a whole that says whose problem it solves and which. What exists is each document's purpose line, the "question this screen answers" written per screen, and the problem descriptions left in commit messages. Below are the problem statements recorded that way, in order of time. "Whose problem" is filled in only where a document says so.

| # | Date | Problem as recorded | Whose problem | Source |
|---|---|---|---|---|
| P1 | 08-13 | The 2D Nav2 context, the Gazebo 3D world and operating helper panels on one screen. Goal Pose and Initial Pose are placed on the map. This is a statement of purpose, not of a problem, and an AS-IS reverse-description of the existing code. | AMR operator, integration developer, maintainer | 02 screen definitions (Dashboard) §1, §3 |
| P2 | 08-14 | The three Robot Control buttons were hard-coded as disabled, so there was no way to tell why a start was impossible. | Operator | Commit message |
| P3 | 08-14 | The preflight check showed "unknown" on a safety item as "pass". Showing an unverified safety state as a pass is exactly the failure this UI exists to prevent. | Operator | Commit message; 06 state and exception specification §3.3 |
| P4 | 08-18 | The dashboard's purpose changed from watching one robot to comparing planners and controllers. The existing machine vitals (motor temperature, network, battery, scan rate) cannot tell two controllers apart. | — | Commit message |
| P5 | 08-19 | Every driving-quality metric is measured against the estimated pose, so it inherits the estimation error. In one measured case, with a mean cross-track error of 0.0350 m, the estimated pose was off by 0.0496 m on average. | — | 04 REST API specification §9 |
| P6 | 08-24 | The previous Statistics screen was a viewer that showed the aggregate response all at once. It let you assemble an invalid query, showed every number and the BEST badge, and only then said "not comparable" — and the default settings were already not comparable. | — | 02 screen definitions (Comparison) §2; commit message |
| P7 | 08-24 | The analysis questions were mixed on one screen and confusing from the names onward. They were split by question. History: how did this run go. Statistics: what do many runs say. Comparison: which of two groups is better, and can that be trusted. | Operator | 02 screen definitions (Statistics §1, Comparison §1); commit message |
| P8 | 09-02 | The single-robot Dashboard has to grow into a Robot IDE for many robots. One robot is one project; opening a project gives monitoring, routes, history, statistics, configuration and tuning in one workspace. | Operator, integration developer, tuning engineer | 07 studio screen design README "product layout" |
| P9 | 09-02 | A control room must not hide a stopped (unresponsive) robot. | Control-room operator | README of the management server's first commit |
| P10 | 09-02 | The robot identifier (robot_id) was a free string with no validation, and one robot had already split into two ids. | — | Server design document 2026-09-02 (robot identification and DB design) |
| P11 | 09-07 | Parameter optimization has to run in simulation and be applied to the physical robot, but the only way the registry can tell whether a robot is simulated, and which physical robot it stands for, is prefix parsing. | — | Server design document 2026-09-07 |
| P12 | 09-09 | An optimization run that could not be scored was started. On 09-08 three runs started without an initial pose; every candidate was discarded and the budget was used up in one minute. | — | Commit message |
| P13 | 09-11 | An authoring tool that annotates a SLAM map (PGM + YAML) with elements such as walls and shelves and bakes it into a 3D world (.glb). The same core runs in Node and in the browser, and the same input gives a byte-identical .glb. DESIGN.md states that what is built and why is in a higher-level design document (2026-09-10) outside the repository — it is not in this repository. | — | World builder DESIGN.md §0 |
| P14 | 09-15 | A screen where a person drives by hand over `cmd_vel` (cockpit and joystick). Problem statement not recorded — only the commit that added the screen and a purpose line written afterwards. | — | Commit message; implementation document teleop (written afterwards) |
| P15 | 10-16 | AMCL, EKF and odometry defects leaked into the 3D view, which should show the ground truth, and the robot appeared to jump. | — | Commit message |

[//]: # "Problem numbers P1–P15 are used on this page only. The documents have no P numbering."

## Users

There are no user interviews or research notes in the documents. Only two sources of requirements are mentioned — the "approved functional requirements" of Route Editing and the "guards from the work order" of Statistics — and neither original is in the repository. The table below collects only the places where a document names a user, and what the document says that user needs.

| User | First appears | Need as the documents state it | Source |
|---|---|---|---|
| AMR operator | 08-13 | No need is written per user. | 02 screen definitions (Dashboard) §1 "primary users" |
| integration developer | 08-13 | Same as above. Appears again in the Launcher definition in 07. | 02 screen definitions (Dashboard) §1; 07 studio screen design (Launcher) §1 |
| maintainer | 08-13 | No need written. Does not appear in any later document. | 02 screen definitions (Dashboard) §1 |
| Operator (preflight check) | 08-14 | Must be able to tell "the hardware reports a fault" from "the hardware cannot be seen". | Commit message; 02 screen definitions (Dashboard) §3.1 |
| Operator (analysis) | 08-24 | In the order of a day: look at one run (History) → look at many runs (Statistics) → put the answer into the settings (Config). | Commit message |
| Operator (launcher) | 09-02 | Sees the state of every registered robot at a glance and opens a workspace with one click. During operation, goes straight to the screen without passing through the launcher. | 07 studio screen design (Launcher) §1, (Workspace) FNC-STUDIO-012 |
| Tuning engineer | 09-02 | Reads, edits and applies the live parameters of running nodes (distinct from file-level Config). | 07 studio screen design (Workspace) §1, (Tuning) §1 |
| Control-room operator (many robots) | 09-02 | An unresponsive robot must stay visible as an OFFLINE card. The commit message of 09-07 assumed an operator watching six robots. | README of the management server's first commit; commit message (09-07) |
| (Commissioning — no role name) | 09-04 | The Commissioning Workspace (070) was defined "for commissioning simulation". No document names the user role that uses it. | 08 engineering studio README |
| Manual driver (teleop) | 09-15 | Someone who came to drive gets a usable state the moment they enter, and the armed state is not interfered with. | Commit message (09-15) |

The three names of 08-13 are role names only, with no needs. User needs start being written the next day, with the preflight check.

## Planning deliverables

The canonical set is the six documents written on the morning of 08-13: 01 screen structure, 02 screen definitions, 03 feature specification, 04 REST API specification, 05 ROS interface specification, 06 state and exception specification. The Dashboard was reverse-described from the existing code as AS-IS; Route Editing was written first as TO-BE and implemented the same afternoon (document 11:40, implementation 15:01). Eight kinds of ID trace from a screen to its features, API and ROS, states and exceptions, and these six documents were made the basis for change management and review.

The documents after that are design documents. 07 and 08 came with the move to many robots in early September, the server design documents with standing up the server, and the world builder's DESIGN.md was written before its code. The implementation document set of 10-26 was written afterwards. It describes itself as a record of "how it was built" and says the original for "what is built" is the root documents 01–08.

### Document list and when each was written

The point of this table is whether each was written before the implementation. The starting point was moving 154 files of dashboard code out of an existing repository on 08-10; the reason is not recorded.

| Deliverable | First written | Last changed | Before or after the implementation · notes |
|---|---|---|---|
| Canonical six — 01 screen structure · 02 screen definitions · 03 feature specification · 04 REST API specification · 05 ROS interface specification · 06 state and exception specification | 08-13 11:40 | 08-24 | Dashboard is a reverse-description of the existing code (AS-IS), the Route Editing overlay is TO-BE. Before the Route Editing implementation at 15:01 the same day. Change commits: 08-13 (2) · 08-14 (3) · 08-18 (5) · 08-19 (7) · 08-20 (1) · 08-24 (6). |
| Document principles · ID scheme · tracing rules (document README) | 08-13 | — | Eight kinds of ID (SCR · UI · CTL · FNC · API · ROS · STA · EXC) trace screen → feature → API · ROS → state · exception. Change management and review are based on 01–06. Earlier analysis deliverables kept for reference only. |
| 07 studio screen design — Launcher · Workspace · Tuning + design renders · 10 AS-IS capture PNGs | 09-02 10:28 | — | Launcher implemented 35 minutes before the document (09:53). Workspace implemented 7 minutes after the document (10:35), then TO-BE → AS-IS. Tuning is Proposed. |
| 08 engineering studio — module mapping · 5 workspace definitions · artifact versioning integration · home layout design brief · world editor design handoff | 09-04 10:29 | 10-26 | Module shell code 3 minutes before the document (10:26). Change commits to 07 · 08: 09-02 (4) · 09-04 (8) · 09-11 (1) · 10-26 (1). |
| Server design documents 2026-09-02 — robot identification · DB design, server domain review (management-plane decision); 2026-09-03 discovery decision | 09-02 – 09-03 | — | The discovery decision document is in the same commit as its implementation. |
| Server design document 2026-09-07 — position paper on parameter optimization | 09-07 | — | A position paper answering a request from the NRR side. One day before the GUI screen on the same subject (09-08). Whether this document's decisions were implemented was not checked. |
| Performance · leak · GUI defect inspection report 2026-09-09 | 09-09 | — | Reviewed 277 source files (46,932 lines); checked 8 screens in the production build in both themes and at 375px. 3 performance defects, 8 GUI defects and the order to fix them. Nothing was fixed in this commit (read-only, as a robot was driving). Who asked for it is not recorded. |
| World builder DESIGN.md | 09-11 09:29 | 09-11 10:13 | The main design (09:29) is before the first implementation (09:50); the seam table (10:13) is after it. |
| Version history — SemVer for every package + README milestones | 09-15 16:22 | — | — |
| Implementation document set 01–10 + per-screen documents | 10-26 | — | **Written afterwards.** Describes itself as a "how it was built" document and says the original for "what is built" is the root 01–08. 09 known gaps is the unresolved list. |
| Design for moving the optimization engine into the management server | 10-27 16:55 | 10-29 (marked deprecated) | Design document and first implementation at the same time. Branch not merged, kept as a reference record only. |

### What the canonical set holds, counted

The numbers below come from re-counting the IDs in the documents on 2026-11-26. They are not totals written in the documents.

| Kind | 01–06 | 07 adds | Total | Detail |
|---|---|---|---|---|
| Screen IDs (SCR) | 7 | +3 | 10 | Page 5 + Statistics mode 1 + Modal 1 + Studio 3. History is only in the screen index and the 01 structure, with no definition in 02 (reason not recorded). 6 screen definition documents. |
| UI area IDs (UI) | 50 | +14 | 64 | DASH 12, ROUTE 11, MAPROUTE 9, CFG 8, STATS 10 |
| Control IDs (CTL) | 72 | +13 | 85 | DASH 32, ROUTE 16, MAPROUTE 11, CFG 9, STATS 4 |
| Feature IDs (FNC) | 65 defined | +7 | 72 | DASH 20, ROUTE 20, MAPROUTE 7, CFG 6, STATS 6, CMP 6. FNC-HIST-004 is only referenced in 04 and never defined. |
| Route validation rules (VAL-ROUTE) | 11 | — | 11 | FNC-ROUTE-015 |
| REST API IDs (API) | 21 | — | 21 | NAV 2, GZ 2, RES 1, ROUTE 7, STAT 4, CFG 5. The 5 CFG ones are Proposed and do not exist on the server. The 8 rows of the "declared only" endpoint registry are set apart so they are not used as implementation evidence (04 §9). |
| ROS topics (subscribed by the NRR) | 16 | — | 16 | 0 ROS services or actions called by the front end. ROS-SVC-001–006 of the earlier edition were deleted on 08-18. |
| State IDs (STA) | 45 | +6 | 51 | CONN 5, MAP 5, VIS 6, NAV 5, API 2, QUERY 3, DASH 2, ROUTE 11, CTRL 3, ESTOP 3 |
| Exception IDs (EXC) | 68 | +6 | 74 | COMM 3, CTRL 4, REST 4, STATS 14, SIM 2, HIST 3, MAP 4, 3D 3, ROUTE 14, MAPROUTE 9, CFG 8 |
| Engineering modules | — | 08: 9 | 9 | AS-IS 4 (010 Shell, 020 Project, 060 Operations, 070 Commissioning), Proposed 5 (030 · 040 · 050 · 080 · 090). 6 module definition documents. |

The IDs chain like this. Starting at a screen, they pass through areas, controls and features and reach the server interfaces, the states and the exceptions. Tracing all the way with the same ID is the document principle.

```mermaid
flowchart LR
    SCR["Screen SCR"]
    UI["UI area UI"]
    CTL["Control CTL"]
    FNC["Feature FNC"]
    API["REST API"]
    ROS["ROS topic ROS"]
    STA["State STA"]
    EXC["Exception EXC"]
    SCR --> UI
    SCR --> CTL
    UI --> FNC
    CTL -->|"operates"| FNC
    FNC -->|"calls"| API
    FNC -->|"subscribes"| ROS
    FNC -->|"transitions"| STA
    FNC -->|"fails"| EXC
```

### What the canonical set does not cover

- The last change to 01–06 is 08-24. Route & Task (09-01), the three home columns (09-04), Optimization (09-08), the world editor (09-11) and teleop (09-15–16), which came after it, have no IDs in 01–06. The only evidence is commit messages, the 07 · 08 documents and the implementation documents written afterwards.
- Part of the canonical set lags behind the code. The Map & Route path in the screen index differs from the path in the 01 structure, and the Dashboard definition in 02 (UI-DASH-002 · FNC-DASH-003) still says "7 buttons, no route handler" while the structure says all 5 rail entries are real routes. Reason not recorded.
- The 2 reference images in 01 §7 are supporting material, not implementation evidence, and the document states that one of them is only a UI concept and not AS-IS evidence.

So the range traced by ID ends with August's dashboard, routes, configuration and statistics; from September on, design documents and commit messages took that place. The planned · while-building ratio in the decision record below shows exactly that.

## Decision record

There are two classes. **Planned** means written first as a specification or design document, before the implementation or in the same commit. **While building** means it changed during the build, or the code went in first and the document followed. Times are commit times.

The full record has 82 entries. 14 of them have a class that starts with planned, and one, the multi-robot Robot IDE, splits: Workspace planned, Launcher while building. The rest are while building. Of the 14 planned, 4 date from writing the canonical set on 08-13 – 08-14, and 10 came from 09-02 on, out of the server, the Tuning proposal, artifacts, the home layout, the world builder and the optimization design. Below are 22 representative entries of the 82, in order of time. Only recorded reasons are given; where there is none, it says "not recorded".

| Date | Decision | Reason | Class |
|---|---|---|---|
| 08-13 | Adopt the canonical six plus the eight-kind ID tracing scheme. The Dashboard is reverse-described from the existing code as AS-IS; Route Editing gets a TO-BE specification first and is implemented the same day (document 11:40 → implementation 15:01). | Not recorded. The README states only principles — for AS-IS the source is canonical, for TO-BE the approved functional requirements are, and change management and review are based on 01–06. | planned |
| 08-14 | The emergency stop (e-stop) has three states, ok · fail · unknown, and unknown is not a pass. The demo bypass strip overrides unknown only, never a reported fail. Written first as TO-BE, implemented about 25 minutes later and raised to AS-IS. | The operator has to tell "the hardware reports a fault" from "the hardware cannot be seen". The bypass flag disables the safety gate, so it must not be on in a physical-robot build. | planned |
| 08-18 | Remove rosbridge and depend only on the NRR's single-stream WebSocket. Delete the transport switch setting and the rosbridge address setting. Loss is received as a gap and shown cumulatively. | The ROS side is owned by the NRR, so the dashboard does not speak ROS. A setting with only one legal value is a setting whose other values fail at runtime. Ignoring loss draws broken data as if it were continuous. | while building |
| 08-19 | Of the 9 rail entries, delete the 7 with no screen behind them (Topics, Services, Actions, Logs, Alarms, Map & 3D, Settings); keep only the 4 real pages. | A control that cannot be used is worse than none. | while building |
| 08-20 | Revert the fallback that kept drawing the robot at a guessed pose when TF was lost. | The original premise was a measurement mistake (the stream was fine at 72 Hz), and showing a wrong pose with confidence is worse for the operator. | while building |
| 08-21 | Drop the "Route Editing modal over the Dashboard" planned on 08-13. Rename Map & Route to Route; route editing in one place. | It was a second place for the same job, and the modal did not draw the live SLAM map. The map is the background, not the subject; this screen is where routes are made and picked. | while building (reverses a plan) |
| 08-24 | Statistics takes its display rules (kind, direction, confound, coverage, target, description) from the server's measurement catalogue, and draws no table when it cannot get them. A key missing from the response is a state, not 0. | What the front end knows is how to apply the rules, not what the rules are. 0 is a value; absence is a state. | while building |
| 08-24 | Comparison, split off as a separate screen in the morning, is merged back in the afternoon as a mode of Statistics (Report \| Charts \| Comparison). The old /comparison link redirects with its parameters. The denominator of the verdict % is fixed to the loser's value. | The screen name answers the question (the mode is the question). The Comparison axis is the same fact as the first group_by axis, so it is stored there. Bookmarks cannot know about the restructuring, so they must not be penalised. In an A/B swap test the same result came out as 40% and as 66%. | while building |
| 09-02 | From a single-robot dashboard to a multi-robot Robot IDE. Robot = project; pick one in the launcher and get a workspace. The existing screens are reused as views without changing a line. On switching, the previous robot's sockets and stores are torn down. | Monitoring, routes, history, statistics, configuration and tuning in one workspace. One robot's data must not leak into another robot's screen. | Workspace planned (document 10:28 → implementation 10:35) · Launcher while building (implementation 09:53) |
| 09-02 | Stand up a new management server on NestJS. The server is a management plane — it never writes to a robot, and it answers only the questions one NRR cannot. It does not relay streams; the browser connects to the NRR directly. It does not proxy drive commands (32 of the NRR's 58 routes are left as they are). An unresponsive robot still gets an OFFLINE card. The registry is a file, not a table. | Same language as the GUI, so DTOs can be shared. A relay only adds a hop that can fall behind. A proxy adds one more failure point that looks like the robot's fault, drifts from the NRR which holds the execution state, and adds one more place for robot identification to go wrong. A control room must not hide a stopped robot. Nothing registers at runtime. The remaining open question (drive control) I closed with the judgement that this server exists to manage NRRs, not to drive through them. | planned |
| 09-02 | The robot identifier is declared by the NRR and the server only validates it (never inferred from the address). Server data goes in its own DB; the NRR's DB is read-only. | robot_id was a free string with no validation, and one robot had split into two ids. The supervising side must not die together with the DB it watches. | planned |
| 09-03 | Discovery (mDNS · scan) only proposes candidates; a person promotes them into the fleet. Scans run only when called, with a range from /22 to /30. | Discovery is not authorisation — the simulator on the next desk must not get mixed into the statistics. Periodic network sweeps are the kind of thing a security policy objects to. Measured: 254 hosts in 3.2 seconds. | planned |
| 09-04 | Artifact versioning: artifacts belong to a site, robots appear only on release rows. Content-addressed versions. A release is recorded as PENDING first (write-ahead). An UNKNOWN state. Drift is compared on (plugin_id, fingerprint) pairs. | Per-robot keys let copies drift apart. UNKNOWN is needed to record a call that got no answer. A release missing from the record misdiagnoses drift. Looking at the fingerprint alone misses a planner swap. | planned (only the pair comparison was implemented 6 minutes before the document → while building) |
| 09-04 | The home layout is not drawn straight away: a design brief (4 exploration axes) goes out for external design exploration first, then it is implemented as "three questions, three columns". | The home layout should arrive by design, not by guesswork. The map is a preview; detailed work belongs to the Commissioning workspace. | planned |
| 09-04 | Every server error has one shape and one catalogue, and a `source` field says where to look. | The framework's default error field looked machine-readable but was HTTP wording, and "the robot is silent" and "the DB is down" were both 503, so they could not be told apart. | while building |
| 09-07 | The product shape of parameter optimization is "optimize in simulation, apply to the physical robot". The registry has to know whether a robot is simulated and which physical robot it stands for, and the concurrency limit is one per host. | Right now there is only prefix parsing. One Gazebo set uses all of one host's resources. | planned (position paper only. Whether it was implemented afterwards was not checked) |
| 09-09 | An optimization run that cannot be scored is blocked before it starts. If a role is not answering, the button locks and the remedy (automatic initial pose) sits right next to it. | On 09-08 three runs started without an initial pose; every candidate was discarded and the budget was used up in one minute. | while building |
| 09-11 | The world builder is designed before it is coded. 6 public functions, one dependency (earcut), determinism (same input → same .glb bytes), a seam table. The design handoff was brought into the repository, and the screen was implemented the same day. | Determinism is needed for content addressing to hold. One dependency and a home-made parser, because the core has to ship into the browser as it is. The seam table was added to keep later changes and extensions cheap. DESIGN.md states that it makes concrete a higher-level design (2026-09-10) outside the repository. Why the handoff was brought in is not recorded. | planned (the seam table is 23 minutes after the first implementation) |
| 09-16 | Gears reintroduced as a P · R · N · D automatic. The gear is the gate (P is a closed gate); the ARM toggle, the e-stop button and the command display column are removed; D and R creep at about 2.5 km/h (an absolute speed, not a fraction of top speed). | Replaces the previous day's provisional gearless scheme with my gear design, since the gear system controls it anyway. | while building |
| 10-16 | A simulated robot in the 3D world is drawn at the simulator's ground-truth pose; the 2D map draws the estimated pose. | Localisation defects leaked into the 3D view that should show the ground truth, and the robot appeared to jump. The difference between the two views is the localisation error itself. | while building |
| 10-26 | Reverse the "two separate repositories" of 09-04. Merge the server repository with its history into the GUI repository, and dissolve the server's internal packages (contracts · db · config) into a single app with domain folders. | The server history (68 commits) existed only on one disk, with no remote, and I wanted one repository. The second consumer the shared types package promised never came. What is shared is the API document, not the source. | while building |
| 10-27 → 10-29 | Design for moving the optimization engine into the management server (run · trial · preset · lease, a pull-based worker pool) and the server domain implementation → stopped on 10-29, branch unmerged, kept as a reference record. | — (the reason for stopping lies outside this project and is not given here) | planned (design document and first implementation at the same time) → stopped |

The rest, not in the table, are mostly late-August screen details (the route save contract, Config's change set, route ownership on the 2D canvas, handling a simulator that is off) and the day-by-day changes to teleop in mid-September. Some of those were reversed within the same day (the entry state, the gear selector, the steering-wheel hub badge).

[//]: # "82 and 14 were obtained on 2026-11-26 by counting the rows and the class column of the decision record table directly. Rows with a mixed class were counted by the class written first. Whether to move the full 82-entry table to a separate tab is decided later."

## Principles

Reading the 82 entries in order of time, the same sentences keep coming back in different places. Some are written in the documents as principles; others recur in the same shape across several decisions. Below is what I drew out of that repetition.

- **What is unverified is never promoted to a pass or a value.** unknown ≠ pass, a value with no source is "—", not applicable is "n/a", a missing key ≠ 0, no test ≠ not significant, not significant ≠ no difference. — the three-state e-stop, Mission Progress, localisation n/a, missing keys in Statistics, the Comparison verdict sentence, "not tested" in the report (06 §3.3, §5.2, §5.3; 02 Dashboard §3.1, §3.2; 02 Comparison §4, §6)
- **Rather than show something wrong with confidence, stop visibly.** — the TF-loss fallback reverted (08-20); no error figure drawn when the frames differ (04 §9); 3D is ground truth, 2D is the estimate (10-16)
- **A control that cannot be used is worse than none. No mock-ups without a command behind them.** — rail 9 → 4 (08-19); planned modules get a definition page only (08 README); Tuning stays off the rail until the API arrives (07 Workspace §8); the robot-tracking control removed from Map & Route (08-19)
- **The server's verdict is the truth, and the client is not optimistic.** — Pause · Resume change only once the stream confirms PAUSED; the mission lock is the state the robot confirmed; Tuning Apply takes the server's rejection and the server's value as they are (07 Tuning §5); Statistics rules come from the server catalogue (02 Statistics §5); no auto-close even when a save succeeds (06 §3.1)
- **Nothing changes silently. Refusals and locks show their reason.** — the one-line preflight reason; the teleop lock banner; why acceleration is ignored in N; the selector bounces back with the reason when a gear is refused; a slice that cannot be compared stays, in grey, with its reason (06 EXC-STATS-014; 02 Comparison §2, §7-1)
- **Do not hide options, and do not scold after letting someone choose. A screen opens in a valid state.** — the Statistics default "environment" group; no BEST badge when not comparable; two-axis group_by (02 Comparison §2; 08-24, 08-25)
- **One screen = one question.** — History · Statistics · Comparison split by question; Comparison as a mode (the mode is the question); Home's three questions, three columns; one question per chart (02 Statistics §1, Comparison §1, §3)
- **A screen's opening state matches that screen's job.** — teleop's 3D opens on the chase camera; teleop enters ARMED; Statistics opens on a valid group; operators go to the screen without passing through the launcher (07 Workspace FNC-STUDIO-012)
- **The gear is the gate.** Instead of a separate ARM and e-stop, the gear state opens and closes publishing (P = a closed gate). — teleop P · R · N · D (09-16)
- **A control drawn as a real object moves like one, and gets nothing the real one lacks.** — the steering-wheel hub badge turns with the wheel; the white cross removed from the wheels; the instrument cluster from the driver's seat; the gear skins are the two shapes found in production consoles (09-15 – 09-16)
- **No explanatory status copy in a finished UI.** When a value is missing, use the documented default or stay quiet. — the "waiting for wheel info" text removed from the tachometer, a default wheel radius (09-16)
- **Explanations that have to be read go in an instant popover, not a native title tooltip.** It opens on focus too, and closes on scroll or Esc. — Optimization, Statistics (09-08 – 09-09; 02 Comparison §7-1)
- **The truth lives in one place.** State lives in exactly one of the Query cache, a store or a local set, and state whose source is the URL is not copied into a store; the robot's appearance is one URDF (08-21); addresses are finished by the server (09-02); the robot identifier is declared by the NRR (09-02)
- **Not a line of an existing screen is harmed. Performance work does not change the UX.** — the Studio and Engineering extensions own only routing and wiring and take the existing Pages as views (07 README "product layout", Workspace §1; 08 README); the performance series is one thing at a time, behaviour identical (09-14)
- **The management plane does not drive.** The server never writes to a robot and creates no relay or proxy hop. — management server design (09-02)
- **Discovery is not authorisation.** — candidates proposed → a person promotes them (09-03)
- **Document status is stated honestly.** AS-IS (the source is canonical) · TO-BE (the approved requirements are canonical) · Proposed · TBD. A change spanning several documents goes together under the same ID. A "declared only" registry is not used as implementation evidence, and the stub flag means "round trip unverified". — the canonical six throughout (document README; 04 §9, §10)

## Out of scope · stopped

### Left out of scope at planning time

These are what the specifications and design documents marked TBD, Proposed or disabled. Several were because there was no server contract. An API that did not exist on the server was left as Proposed with its flag off, and no rule was decided in the implementation before it was settled. Only the reasons written in the documents are carried over.

| Item | Reason as recorded | Source |
|---|---|---|
| The Dashboard's Draw · Erase, Smooth · Reverse · Close Loop, Import · Export and the API console Send do nothing. Metric charts empty, robot status mocked, the Project · Robot selectors display only. | Backend and processing contracts not connected (FNC-DASH-018). The other reasons not recorded. | 02 Dashboard §3, §6, §7; 03 FNC-DASH-013–018 |
| Sending Start · Pause · Cancel commands, the e-stop input topic and the robot heartbeat are TBD. With no source to confirm Cancel, CANCELLING goes to IDLE locally. | There is no topic yet that publishes the e-stop. | 03 FNC-DASH-024; 06 §3.2, §3.3, EXC-COMM-003 |
| In Route editing, collision (costmap) validation, the maximum node count, map bounds, loops and speed · direction rules are TBD. Node reordering Proposed, Undo · Redo Optional, direct segment deletion disabled, segment attribute editing TBD. | Direct segment deletion is disabled to keep the adjacent-pair invariant (FNC-ROUTE-011). Backend rules such as collision must not be decided in the implementation before the contract is settled (06 §6). The reasons for the other items not recorded. | 03 Route Editing §1, FNC-ROUTE-015; 02 Route Editing §10 |
| The preset dialog does not expose origin_x · y · yaw, max_velocity or bidirectional. | Picking the origin on the map needs its own UX, so Proposed. | 03 FNC-ROUTE-020 |
| The route description cannot be edited in Map & Route. | The editor model has no field for it and sends an empty string, so leaving it editable would silently discard the input. | 02 Map & Route §6 |
| No per-run time series or trajectories in Statistics (History's job). No case, campaign or experiment units made up on the front end when the server has none. robot is not an aggregation axis. | The question boundary between screens. The server rejects a robot axis with 400. | 02 Statistics §1; 04 §7a API-STAT-004 |
| No bar charts of means. The report is an export, not a page or a tab. | One outlier draws "4 times worse" (mean 0.42, median 0.09). A tab duplicates the filter controls. | 02 Comparison §3, §6 |
| The browser includes no ROS client library and calls no ROS service or action directly. No dedicated ROS interface for saving a route. | QoS, topics and message types live inside the NRR. Routes are saved over REST. | 05 §1, §3, §9 |
| The 5 Config APIs do not exist on the server. The screen uses a fixture, and the flag is not auto-detected. | Turning the flag on before the server is implemented only produces 404s. | 02 Config §1, §11; 04 §11 |
| No robot delete or edit UI in the Launcher (TBD). Until a management server exists, the registry is browser localStorage. REST multiplexing for several robots TBD. | Calling directly from the browser is blocked by CORS, and there was no management server at the time. | 07 Launcher §8; Workspace §6, §8; 07 README "connection layout" |
| The 5 Proposed modules (030 · 040 · 050 · 080 · 090) have an address and a definition page only, no mock controls. Full names of the abbreviations TBD. | The no-mock-up rule. The full names are not in the diagram. | 08 README |
| Tuning stays off the rail until the server parameter API is settled. | Added together with its view when the API arrives. | 07 Workspace §8 |

### Plans that were reversed

Cases where what was decided first went the other way after the implementation. Earlier → later, by commit time.

- Route Editing modal over the Dashboard (08-13 TO-BE) → dropped on 08-21; route editing in the Route screen only.
- Comparison as a separate screen (08-24 11:14) → a mode of Statistics the same day at 14:39–15:03, document at 15:08.
- Flat URLs redirect to the last opened robot (09-02 10:35) → to the real page 17 minutes later.
- Teleop R · N · D dial (09-15 11:10) → gearless (09-15 14:16) → P · R · N · D (09-16 10:04).
- Teleop enters DISARMED (09-15 11:00) → ARMED when there is no mission (09-15 14:01).
- Steering-wheel hub badge fixed in place (09-15 15:02) → turns with the wheel 8 minutes later (15:10).
- GUI and server in two separate repositories (09-04) → merged with history on 10-26.
- Optimization engine moved into the management server (designed 10-27, implemented 10-27 – 10-28) → stopped on 10-29.

### What remains

As written in the implementation documents of 2026-10-26, written afterwards (09 known gaps, 10 platforms).

- The route, history, statistics and optimization query keys carry no robot id, so after switching robots the previous robot's cache can show for up to 30 seconds. High priority.
- The server address is baked into the bundle at build time, so an installer taken to another LAN cannot find the server. A runtime setting is needed.
- There is no CI that checks the GUI, lint fails on 21 existing findings (17 errors, 4 warnings), and platform builds are done by hand.
- One dashboard render test fails with a 5-second timeout only in the full suite (it passes alone). One permanent failure makes it easy to miss a real one.
- Unused code (the API console panel, the long-press confirm hook, unused store and API functions) and dead CSS rules. For the API console, whether to delete or reconnect it has to be decided first.
- iOS has only the generated project; build and run unverified. No signing, distribution channel or auto-update. The set of screens to use on mobile is undecided.
- The route save API and the Config API are a stub and a fixture while their flags are off. The server does not provide Config's settings lease stream, and the lock only greys out the button without preventing writes.
- The canonical 01–06 have not been updated since 08-24. Route & Task, the three home columns, Optimization, the world editor and teleop have no canonical IDs.

Which of the 11 defects in the 09-09 inspection report (secondary text colour below AA contrast, 304px of horizontal scroll at 375px, and so on) were fixed was not checked here.

## Looking back

[//]: # "To fill in: what planning taught me, what I would do differently"

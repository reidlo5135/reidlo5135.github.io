---
title: "ros-gps-slam-conversion · 좌표 변환 알고리즘"
summary: SLAM 지도의 미터 · 픽셀과 경위도를 오가는 식을 코드에 적힌 그대로 옮긴 페이지. 기준점 두 개로 지도의 회전각 · 축척 · 경위도 상자를 잡는 보정, 두 방향의 변환, 지어낸 좌표로 계산한 예를 담았다.
period: 2023-10 ~ 2024-05
role: 설계 · 구현 (변환 알고리즘 전부). 현장 보정과 릴리스 정리는 동료
kind: work
stack: [Python 3.8, ROS 2 Foxy, rclpy, Python math, sensor_msgs/NavSatFix, geometry_msgs/Pose, Great-circle bearing, Spherical law of cosines, Haversine]
order: 802
links:
  - label: GitHub
    href: https://github.com/reidlo5135/gps_slam_conversion
parent: ros-gps-slam-conversion
tab: 좌표 변환 알고리즘
---

이 페이지는 `gps_slam_converter` 노드가 SLAM 지도 좌표와 경위도를 오가는 식을 코드에 적힌 순서대로 옮긴다. 기준은 v1.0.0 으로 동결한 릴리스 코드다. 식은 모두 `position/converter.py` 의 `PositionConverter` 에 있다. 미터와 픽셀을 바꾸는 부분만 `node/converter_node.py` 에 있다. 변환 식은 표준 라이브러리 `math` 하나로 쓴다.

토픽 · 서비스 구성과 노드 구조는 다른 탭에서 다룬다.

## 좌표계 네 개

변환은 좌표계 네 개를 차례로 지난다.

| 좌표계 | 단위 | 원점과 축 | 코드에서 |
| --- | --- | --- | --- |
| SLAM 미터 | m | 지도 프레임. 로봇 포즈가 이 단위로 들어온다 | `geometry_msgs/Pose` |
| SLAM 픽셀 | px | SLAM 이미지의 좌하단 모서리. x 는 아랫변을 따라, y 는 위로. 지도와 함께 θ 만큼 기울어 있다 | `__convert_slam_pos` 의 `x`, `y` |
| 매핑 맵 픽셀 | px | 기운 SLAM 이미지를 감싸는 동 · 북 축 직사각형. 왼쪽 아래가 원점이다 | 코드 주석의 "GPS Mapping 맵" |
| 경위도 | ° | 매핑 맵 상자의 왼쪽 아래 LB 와 오른쪽 위 RT 를 경위도로 안다 | `lon_lat_LB`, `lon_lat_RT` |

지도 원점을 따로 받는 파라미터는 없다. 미터에 ratio 를 곱한 값을 그대로 SLAM 이미지 픽셀로 쓴다. 경위도 점도 같은 `PositionPoint` 에 담는다. `x` 가 경도, `y` 가 위도다.

```mermaid
flowchart LR
  M["SLAM 미터<br/>geometry_msgs/Pose"]
  P["SLAM 픽셀<br/>θ 만큼 기운 축"]
  G["매핑 맵 픽셀<br/>동 · 북 축 상자"]
  L["경위도<br/>sensor_msgs/NavSatFix"]
  M -->|"× ratio"| P
  P -->|"θ 회전, + offset"| G
  G -->|"LB–RT 선형 보간"| L
  L -->|"역보간"| G
  G -->|"− offset, −θ 회전"| P
  P -->|"÷ ratio, 서비스 응답만"| M
```

[//]: # "그림: 동 · 북 축 매핑 맵 상자(LB 왼쪽 아래, RT 오른쪽 위) 안에 θ 만큼 기운 SLAM 직사각형. 아래 꼭짓점 = SLAM 원점 = S, 오른쪽 꼭짓점 = E, 위 꼭짓점 = right_top, 왼쪽 꼭짓점 = left_top. 기준점 P1 · P2, 원점→P1 과 P2→우상단 벡터, 상자 아랫변의 offset sin θ·H. 지어낸 600×400 px, 30° 예로 그린다."

## 입력과 기호

보정에 쓰는 입력은 모두 파라미터다. SLAM 지도 파일은 읽지 않는다. 노드는 시작할 때 파라미터를 한 번 읽고, 보정도 그때 한 번 한다.

| 기호 | 파라미터 | 뜻 |
| --- | --- | --- |
| (x1, y1), (x2, y2) | `std_point_slam_x1` · `y1` · `x2` · `y2` | 기준점 두 개의 SLAM 픽셀 좌표 |
| P1 = (lon1, lat1), P2 = (lon2, lat2) | `std_point_lon1` · `lat1` · `lon2` · `lat2` | 같은 두 점의 경위도 |
| S, E | `start_point_lon` · `lat`, `end_point_lon` · `lat` | SLAM 지도 아랫변의 시작점과 끝점 경위도 |
| W, H | `slam_map_width`, `slam_map_height` | SLAM 이미지 크기, px |
| shift | `slam_map_shift` | x1, x2, W 에서 빼는 픽셀 수 |
| ratio | `slam_map_resolution` | resolution 은 m/px. ratio 는 그 역수로 px/m |

노드는 값을 넘기기 전에 이렇게 다듬는다.

```
x1    = std_point_slam_x1 − slam_map_shift
x2    = std_point_slam_x2 − slam_map_shift
W     = slam_map_width    − slam_map_shift
y1, y2, H 는 그대로
ratio = SLAM_MAP_DISTANCE / slam_map_resolution      # SLAM_MAP_DISTANCE = 1.0, px/m
```

보정이 구하는 값은 θ, xpp, ypp, LB, RT, W_m, H_m, offset 이다. 아래에서 차례로 나온다.

## 보정 순서

보정은 `PositionConverter.initialize` 한 번에 끝난다. 앞 세 단계는 `convert_slam_to_virtual_map_area` 가, 마지막 단계는 `init_area` 가 맡는다.

```mermaid
flowchart TB
  N["ConverterNode<br/>파라미터 읽기, shift 빼기, ratio"] --> I["PositionConverter.initialize"]
  I --> V["convert_slam_to_virtual_map_area"]
  V --> S1["단계 1<br/>θ = angle(S, E)"]
  S1 --> S2["단계 2<br/>축별 m/px, xpp, ypp"]
  S2 --> S3["단계 3<br/>네 모서리 경위도, move 네 번"]
  S3 --> S4["LB, RT"]
  S4 --> IA["init_area"]
  IA --> S5["θ 를 다시 구해 map 에 저장"]
  S5 --> S6["단계 4<br/>매핑 맵 크기 W_m, H_m, offset"]
```

보정이 끝나면 `PositionConverter` 에는 `map.slam_rotation_angle`(θ), `map.mapping_map_width`(W_m), `map.mapping_map_height`(H_m), `area_offset`, `lon_lat_LB`, `lon_lat_RT` 가 남는다. 변환은 이 값만 읽는다.

## 단계 1 · 지도 회전각 θ

S 와 E 는 SLAM 지도 아랫변 위의 두 점이다. 둘을 잇는 방향이 곧 SLAM x 축의 방향이다.

방향은 `__get_angle(lon1, lat1, lon2, lat2)` 가 구한다.

```
φ1 = lat1·π/180,   φ2 = lat2·π/180
λ1 = lon1·π/180,   λ2 = lon2·π/180
y       = sin(λ2 − λ1)·cos φ2
x       = cos φ1·sin φ2 − sin φ1·cos φ2·cos(λ2 − λ1)
bearing = atan2(y, x)          # 북쪽 기준, 시계 방향
angle   = π/2 − bearing        # 동쪽 기준, 반시계 방향

θ = angle(S, E)
```

앞 네 줄은 대권의 초기 방위각 공식이다. 방위각은 북쪽에서 시계 방향으로 잰다. 마지막 줄이 이것을 동쪽에서 반시계 방향으로 재는 수학 각으로 바꾼다. 아래 식은 모두 이 수학 각을 쓴다.

`init_area` 는 θ 가 0 보다 작으면 크기와 상자를 정하지 않고 돌아간다. `__convert_slam_pos` 는 θ 가 0 이하이면 변환하지 않고 `None` 을 돌려준다. 이 페이지의 설명과 계산 예는 0° < θ < 90° 인 경우다.

## 단계 2 · 기준점 두 개로 축별 축척

기준점은 SLAM 픽셀 좌표와 경위도를 둘 다 아는 점이다. 두 점 사이 실제 거리를 SLAM 축 방향 성분으로 나누고, 그 성분을 픽셀 차로 나누면 축마다 m/px 가 나온다.

```
d = 1000 · 6371 · acos( sin φ1·sin φ2 + cos φ1·cos φ2·cos(λ1 − λ2) )    # m, 구면 코사인 법칙

slam_std_angle = angle(P1, P2) − θ        # P1→P2 방향을 SLAM 축 기준으로
x_gps  = d·cos(slam_std_angle)            # m, SLAM x 축 성분
y_gps  = d·sin(slam_std_angle)            # m, SLAM y 축 성분
x_slam = abs(x2 − x1)                     # px
y_slam = abs(y2 − y1)                     # px

if y_gps == 0 or y_slam == 0:             # y 쪽 성분이 없으면
    y_gps  = x_gps                        # x 쪽 값으로 대신한다
    y_slam = x_slam

xpp = x_gps / x_slam                      # m/px, x 축
ypp = y_gps / y_slam                      # m/px, y 축
```

설정한 `slam_map_resolution` 은 이 단계에서 쓰지 않는다. 축척은 측량한 두 점에서 축마다 다시 구한다. resolution 은 노드가 미터와 픽셀을 바꿀 때만 쓴다.

기준점이 두 개가 된 것은 Python 으로 옮긴 다음 날(2023-12-05)이다. 그 전 C++ 판은 기준점 하나와 미리 정한 m/px 값(0.05)으로 상자를 만들었다.

```mermaid
flowchart TB
  S["S = start_point<br/>lon, lat"] --> TH["θ = angle(S, E)"]
  E["E = end_point<br/>lon, lat"] --> TH
  P1["P1 = 기준점 1<br/>lon1, lat1"] --> A12["angle(P1, P2)"]
  P2["P2 = 기준점 2<br/>lon2, lat2"] --> A12
  A12 --> SA["slam_std_angle<br/>= angle(P1, P2) − θ"]
  TH --> SA
  P1 --> D["d<br/>구면 코사인 법칙 거리, m"]
  P2 --> D
  D --> GC["x_gps = d·cos(slam_std_angle)<br/>y_gps = d·sin(slam_std_angle)"]
  SA --> GC
  PX["기준점 픽셀<br/>x1, y1, x2, y2"] --> PS["x_slam = abs(x2 − x1)<br/>y_slam = abs(y2 − y1)"]
  GC --> PP["xpp = x_gps / x_slam<br/>ypp = y_gps / y_slam"]
  PS --> PP
```

## 단계 3 · 기운 지도의 네 모서리와 경위도 상자

SLAM 이미지의 네 모서리를 경위도로 찾는다. 기준점에서 모서리까지의 거리와 방향을 SLAM 축 기준으로 구한다. 그 방향에 θ 를 더하면 실제 방향이 되고, 그만큼 경위도를 옮긴다.

코드 주석은 네 모서리를 매핑 맵 상자와 만나는 교점으로 부른다. 좌하단은 하단 교점, 우상단은 상단 교점, 우하단은 우측 교점, 좌상단은 좌측 교점이다.

```
rt_point_angle  = atan2((H − y2)·ypp, (W − x2)·xpp)          # P2 → 우상단, SLAM 축 기준
rt_dist         = sqrt(((H − y2)·ypp)² + ((W − x2)·xpp)²)    # m
lb_point_angle  = atan2(y1·ypp, x1·xpp)                      # 원점 → P1, SLAM 축 기준
lb_dist         = sqrt((y1·ypp)² + (x1·xpp)²)                # m
height_distance = H·ypp                                      # m, 지도 높이

right_top    = move(P2,          rt_dist,         θ + rt_point_angle)
left_bottom  = move(P1,          lb_dist,         θ + lb_point_angle + π)   # P1 에서 원점 쪽으로
right_bottom = move(right_top,   height_distance, θ + 3π/2)                 # SLAM −y 방향
left_top     = move(left_bottom, height_distance, θ + π/2)                  # SLAM +y 방향

LB = (left_top.lon,     left_bottom.lat)
RT = (right_bottom.lon, right_top.lat)
```

LB 는 상자의 왼쪽 아래다. 가장 서쪽인 좌측 교점의 경도와 가장 남쪽인 하단 교점의 위도를 묶는다. RT 는 오른쪽 위다. 가장 동쪽인 우측 교점의 경도와 가장 북쪽인 상단 교점의 위도를 묶는다.

```mermaid
flowchart TB
  P2["P2"] -->|"rt_dist, θ + rt_point_angle"| RTP["right_top<br/>상단 교점"]
  P1["P1"] -->|"lb_dist, θ + lb_point_angle + π"| LBP["left_bottom<br/>하단 교점 = SLAM 원점"]
  RTP -->|"height_distance, θ + 3π/2"| RBP["right_bottom<br/>우측 교점"]
  LBP -->|"height_distance, θ + π/2"| LTP["left_top<br/>좌측 교점"]
  LTP -->|"경도"| BLB["LB<br/>left_top.lon, left_bottom.lat"]
  LBP -->|"위도"| BLB
  RBP -->|"경도"| BRT["RT<br/>right_bottom.lon, right_top.lat"]
  RTP -->|"위도"| BRT
```

### 거리와 방향으로 경위도 옮기기

위의 `move` 는 `__get_moving_lon_lat(lon, lat, distance, radian)` 이다. 그 자리의 1° 길이를 haversine 으로 재고, 거리를 경도 · 위도 성분으로 나눈 뒤, 각이 속한 사분면으로 부호를 정한다.

```
m_per_deg_lat = haversine((int(lat), lon), (int(lat) + 1, lon))    # 위도 1° 의 길이, m
m_per_deg_lon = haversine((lat, int(lon)), (lat, int(lon) + 1))    # 이 위도에서 경도 1° 의 길이, m

lon_move = sqrt(d² − (sin r·d)²) / m_per_deg_lon      # = abs(cos r)·d / m_per_deg_lon
lat_move = sqrt(d² − (cos r·d)²) / m_per_deg_lat      # = abs(sin r)·d / m_per_deg_lat

haversine = 2 · 6371 · asin( sqrt( sin²(Δφ/2) + cos φ1·cos φ2·sin²(Δλ/2) ) ) · 1000    # m
```

부호는 위에서부터 차례로 검사해 정한다.

| 조건 | 경도 | 위도 |
| --- | --- | --- |
| r ≤ π/2 | + lon_move | + lat_move |
| r ≤ π | − lon_move | + lat_move |
| r ≤ 3π/2 | − lon_move | − lat_move |
| 그 밖 | + lon_move | − lat_move |

거리 d 는 구면 코사인 법칙으로, 1° 길이는 haversine 으로 잰다. 둘 다 지구 반지름을 6371 km 로 둔다.

```mermaid
flowchart TB
  IN0["lon, lat, d, r"] --> LEN["그 자리의 1° 위도 길이, 1° 경도 길이<br/>haversine"]
  LEN --> MV["lon_move = abs(cos r)·d / 1° 경도 길이<br/>lat_move = abs(sin r)·d / 1° 위도 길이"]
  MV --> Q1{"r ≤ π/2"}
  Q1 -->|"예"| R1["lon + lon_move<br/>lat + lat_move"]
  Q1 -->|"아니오"| Q2{"r ≤ π"}
  Q2 -->|"예"| R2["lon − lon_move<br/>lat + lat_move"]
  Q2 -->|"아니오"| Q3{"r ≤ 3π/2"}
  Q3 -->|"예"| R3["lon − lon_move<br/>lat − lat_move"]
  Q3 -->|"아니오"| R4["lon + lon_move<br/>lat − lat_move"]
```

## 단계 4 · 매핑 맵 크기와 원점 오프셋

`init_area` 가 θ 로 매핑 맵의 크기와 SLAM 원점의 자리를 정한다.

```
θ = angle(S, E)                          # map.slam_rotation_angle 에 저장
if θ < 0: return

W_m    = round(sin θ·H + cos θ·W)        # map.mapping_map_width, px
H_m    = round(cos θ·H + sin θ·W)        # map.mapping_map_height, px
offset = (round(sin θ·H), 0)             # area_offset, px
lon_lat_LB, lon_lat_RT = LB, RT          # 단계 3 의 결과
```

W_m 과 H_m 은 θ 만큼 기운 W × H 직사각형을 감싸는 동 · 북 축 상자의 크기다. 회전은 길이를 바꾸지 않으므로 매핑 맵의 1 px 은 SLAM 의 1 px 과 같다.

좌측 교점은 원점에서 SLAM +y 방향으로 H 만큼 간 곳이다. 그래서 원점보다 sin θ·H 만큼 서쪽에 있다. 원점은 매핑 맵 아랫변 위, 왼쪽 끝에서 sin θ·H 떨어진 `(offset_x, 0)` 에 놓인다.

```mermaid
flowchart LR
  T["θ = angle(S, E)<br/>map.slam_rotation_angle"] --> C{"θ 가 음수인가"}
  C -->|"예"| R["여기서 돌아간다"]
  C -->|"아니오"| SZ["W_m = round(sin θ·H + cos θ·W)<br/>H_m = round(cos θ·H + sin θ·W)"]
  SZ --> OF["area_offset<br/>= (round(sin θ·H), 0)"]
  OF --> BX["lon_lat_LB, lon_lat_RT 저장"]
```

## 정방향 · SLAM → 경위도

`/robot_pose` 와 서비스 target `"GPS"` 가 이 방향이다.

```
# 1. 미터 → 픽셀 (노드)
/robot_pose      : px = int(x · ratio),  py = int(y · ratio)
서비스 target GPS : px = x · ratio,       py = y · ratio        # 자르지 않는다

# 2. SLAM 픽셀 → 매핑 맵 픽셀 (__convert_slam_pos, WorkType.SLAM)
a   = atan2(py, px)
len = sqrt(px² + py²)
m_x = cos(θ + a)·len + offset_x
m_y = sin(θ + a)·len

# 3. 매핑 맵 → 경위도 (convert_slam_to_gps)
lon = LB.lon + (RT.lon − LB.lon)·(m_x / W_m)
lat = LB.lat + (RT.lat − LB.lat)·(m_y / H_m)
```

2번은 점을 극좌표로 바꾸고 각에 θ 를 더하는 회전이다. 회전한 뒤 offset 만큼 옮기면 매핑 맵 좌표가 된다. 3번은 상자 안의 비율을 경위도 차에 곱하는 선형 보간이다. 좁은 범위에서 경위도를 평면 좌표처럼 다룬다.

```mermaid
flowchart LR
  IN0["/robot_pose<br/>x, y 미터"] -->|"int(v·ratio)"| PX["SLAM 픽셀<br/>px, py"]
  PX --> POL["a = atan2(py, px)<br/>len = sqrt(px² + py²)"]
  POL --> ROT["m_x = cos(θ + a)·len + offset_x<br/>m_y = sin(θ + a)·len"]
  ROT --> LIN["lon = LB.lon + (RT.lon − LB.lon)·m_x / W_m<br/>lat = LB.lat + (RT.lat − LB.lat)·m_y / H_m"]
  LIN --> OUT["/slam_to_gps<br/>NavSatFix"]
```

## 역방향 · 경위도 → SLAM

`/ublox/fix` 와 서비스 target `"SLAM"` 이 이 방향이다. 정방향을 거꾸로 밟는다. 보간을 풀고, offset 을 빼고, 각에서 θ 를 빼서 되돌린다.

```
# 1. 경위도 → 매핑 맵 (convert_gps_to_slam)
m_x = ((lon − LB.lon) / (RT.lon − LB.lon))·W_m
m_y = ((lat − LB.lat) / (RT.lat − LB.lat))·H_m

# 2. 매핑 맵 → SLAM 픽셀 (__convert_slam_pos, WorkType.GPS)
x_std = int(m_x) − offset_x
y_std = int(m_y)
b     = atan2(y_std, x_std)
len   = round(sqrt(x_std² + y_std²))
s_x   = cos(b − θ)·len
s_y   = sin(b − θ)·len

# 3. 출력 (노드)
/gps_to_slam       : round(s · 100) / 100        # 픽셀 값, 소수 둘째 자리
서비스 target SLAM  : s / ratio                   # 미터
```

매핑 맵 좌표는 정수로 자른 뒤 넘긴다. 거리 len 은 반올림한다.

```mermaid
flowchart LR
  IN0["/ublox/fix<br/>lon, lat"] --> LIN["m_x = (lon − LB.lon) / (RT.lon − LB.lon)·W_m<br/>m_y = (lat − LB.lat) / (RT.lat − LB.lat)·H_m"]
  LIN -->|"int"| SH["x_std = m_x − offset_x<br/>y_std = m_y"]
  SH --> POL["b = atan2(y_std, x_std)<br/>len = round(sqrt(x_std² + y_std²))"]
  POL --> ROT["s_x = cos(b − θ)·len<br/>s_y = sin(b − θ)·len"]
  ROT -->|"round(v·100)/100"| T1["/gps_to_slam<br/>Pose, 픽셀"]
  ROT -->|"v / ratio"| S1["서비스 응답, target SLAM<br/>Pose, 미터"]
```

### 들어오는 곳마다 단위

| 들어오는 곳 | 입력 | 노드가 하는 일 | 나가는 곳 |
| --- | --- | --- | --- |
| `/robot_pose` | `Pose`, m | `int(v · ratio)` 로 픽셀 | `/slam_to_gps` `NavSatFix`, ° |
| 서비스, target `"GPS"` | `Pose` 목록, m | `v · ratio` 로 픽셀 | 응답 `NavSatFix` 목록, ° |
| `/ublox/fix` | `NavSatFix`, ° | 결과를 `round(v · 100) / 100` | `/gps_to_slam` `Pose`, px |
| 서비스, target `"SLAM"` | `NavSatFix` 목록, ° | 결과를 `v / ratio` | 응답 `Pose` 목록, m |

## 계산 예

아래 좌표는 설명을 위해 지어낸 값이다. 경도 100°, 위도 10° 근처의 둥근 수로 잡았고, 실제 장소와 관계없다. 지도는 600 × 400 px, 0.1 m/px 이다. SLAM x 축이 동쪽에서 반시계로 30° 돌아 있도록 S, E, P1, P2 를 맞췄다.

계산은 이 페이지의 식을 따로 옮겨 적은 스크립트로 했다. 저장소 코드를 돌린 결과가 아니다.

### 입력

```
S  = (100.000000000, 10.000000000)      E = (100.000474510, 10.000269796)
P1 = (100.000042557, 10.000107273)  ↔  픽셀 (100, 80)
P2 = (100.000258446, 10.000458481)  ↔  픽셀 (500, 300)
W = 600, H = 400, shift = 0, resolution = 0.1  →  ratio = 10
```

### 보정

```
단계 1   θ = 0.523599 rad (30.0000°)

단계 2   slam_std_angle = 0.502843 rad
         d              = 45.650751 m
         x_gps, y_gps   = 39.999924 m, 21.999935 m
         x_slam, y_slam = 400 px, 220 px
         xpp, ypp       = 0.100000 m/px, 0.100000 m/px

단계 3   rt_point_angle  = 0.785398 rad,  rt_dist = 14.142101 m
         lb_point_angle  = 0.674740 rad,  lb_dist = 12.806219 m
         height_distance = 39.999882 m
```

위도 10° 부근에서 haversine 으로 잰 1° 길이는 위도 111,194.93 m, 경도 109,505.58 m 다.

| 모서리 | 출발점 | 거리 | 방향 r | 부호 | 결과 (lon, lat) |
| --- | --- | --- | --- | --- | --- |
| `right_top` | P2 | 14.142101 m | 1.308997 rad (75°) | + lon, + lat | (100.000291871, 10.000581330) |
| `left_bottom` | P1 | 12.806219 m | 4.339932 rad (248.66°) | − lon, − lat | (100.000000000, 10.000000000) |
| `right_bottom` | `right_top` | 39.999882 m | 5.235988 rad (300°) | + lon, − lat | (100.000474510, 10.000269797) |
| `left_top` | `left_bottom` | 39.999882 m | 2.094395 rad (120°) | − lon, + lat | (99.999817361, 10.000311534) |

좌하단은 S 와 같은 자리로 돌아온다. 우하단은 E 와 마지막 자리만 1 다르다.

```
LB = (99.999817361, 10.000000000)
RT = (100.000474510, 10.000581330)

단계 4   W_m    = round(sin 30°·400 + cos 30°·600) = round(719.615) = 720 px
         H_m    = round(cos 30°·400 + sin 30°·600) = round(646.410) = 646 px
         offset = (round(sin 30°·400), 0)          = (200, 0)
```

### 정방향: 포즈 (25.0 m, 12.0 m)

```
px, py   = int(25.0·10), int(12.0·10)                    = 250, 120
a        = atan2(120, 250)                               = 0.447520 rad
len      = sqrt(250² + 120²)                             = 277.3085
θ + a                                                    = 0.971119 rad
m_x, m_y = cos(0.971119)·277.3085 + 200, sin(0.971119)·277.3085
         = 356.5063, 228.9231
lon      = 99.999817361 + 0.000657149 · 356.5063 / 720  = 100.000142747
lat      = 10.000000000 + 0.000581330 · 228.9231 / 646  = 10.000206006
```

### 역방향: 위에서 나온 경위도 (100.000142747, 10.000206006)

```
m_x, m_y     = 356.5063, 228.9231   →  int  →  356, 228
x_std, y_std = 356 − 200, 228                               = 156, 228
b            = atan2(228, 156)                              = 0.970746 rad
len          = round(sqrt(156² + 228²)) = round(276.2607)   = 276
b − θ                                                       = 0.447147 rad
s_x, s_y     = cos(0.447147)·276, sin(0.447147)·276         = 248.8649, 119.3410

/gps_to_slam       →  (248.86, 119.34) px
서비스 target SLAM  →  (24.8865, 11.9341) m
```

처음 픽셀 (250, 120) 과 견주면 x 는 1.14 px, y 는 0.66 px 작다. 0.1 m/px 지도에서 0.114 m, 0.066 m 다. 이 차이는 매핑 맵 좌표를 정수로 자르는 곳과 len 을 반올림하는 곳에서 생긴다. 이 예에서는 미터 → 픽셀 단계가 나누어떨어져서 그 단계의 잘림은 없다.

[//]: # "채울 것: 현장 시험에서 잰 변환 오차가 있으면 한 줄 (저장소에는 기록이 없다)"

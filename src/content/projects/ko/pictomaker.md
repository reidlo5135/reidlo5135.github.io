---
title: 픽토메이커 (picTOMaker)
summary: 카메라로 몸 동작을 찍어 픽토그램을 만들고 공유하는 웹 서비스. 2022 한이음 ICT 멘토링 3인 팀 프로젝트로, Spring Boot 백엔드를 혼자 맡고 React 화면 일부를 함께 만들었다. 한이음 공모전 입선작.
period: 2022-03 ~ 2022-11
role: 백엔드 전담 · 프론트엔드 일부 (3인 팀)
kind: personal
stack: [Java 11, Spring Boot 2.6, Spring Security, JWT, OAuth2, Spring Data JPA, MySQL, AWS EC2, AWS S3, AWS RDS, AWS Route 53, Swagger, Gradle, React 18, MediaPipe]
order: 12
category: application
core: [Java 11, Spring Boot 2.6, MySQL, AWS EC2, React 18]
links:
  - label: GitHub
    href: https://github.com/reidlo5135/ICT2022-picTOMaker-v1.0.0
tagline: 몸 동작으로 픽토그램을 만드는 웹 서비스의 Spring Boot 백엔드
contribution: 3인 팀 — 백엔드 단독, 프론트엔드 JS 약 55%
kpis:
  - value: "2,803줄"
    label: 백엔드 Java
    note: 64개 파일 · 전부 직접 작성(git blame)
  - value: "15개"
    label: REST API
    note: 회원 4 · 관리자 5 · 업로드 2 · 문의 1 · 소셜 로그인 3
  - value: "3곳"
    label: 소셜 로그인
    note: Google · Kakao · Naver
  - value: "229개"
    label: 내 커밋
    note: 중복 제거 300개 중 76%
hero:
  kind: diagram
repo:
  href: https://github.com/reidlo5135/ICT2022-picTOMaker-v1.0.0
  label: GitHub
---

카메라 앞에서 취한 자세를 픽토그램으로 바꿔 저장하고 공유하는 웹 서비스다. 2022년 한이음 ICT 멘토링 프로젝트(과제번호 22_HF168)로, 멘토 한 명과 멘티 세 명이 2022-03부터 2022-11까지 만들었다. 한이음 공모전에서 입선했다.

나는 백엔드를 혼자 맡았다. Spring Boot 서버, 인증, 데이터베이스, 파일 업로드, AWS 인프라가 내 몫이었다. 프론트엔드(React)에서는 로그인·회원가입·소셜 로그인·마이페이지 화면을 만들었다. 포즈 인식 스튜디오(MediaPipe)와 화면 스타일은 팀원들이 주로 맡았다.

## 01 기획 의도

- **문제** 픽토그램은 그림을 그릴 줄 알아야 만들 수 있다. 사람의 동작을 그대로 따라 그린 픽토그램이라면, 그림 대신 몸으로 만들 수 있다.
- **목표** 카메라로 사람의 자세를 인식해 픽토그램 그래픽으로 바꾸고, 편집·저장·공유까지 한 서비스에서 한다. 소셜 계정으로 바로 쓸 수 있게 한다.
- **제약** 학생 3인 팀, 9개월. 실제 서비스처럼 AWS에 올려 운영해 보는 것까지가 목표였다.

## 02 설계 의도

### 한눈에 보는 구조

```mermaid
flowchart LR
    user["사용자<br/>브라우저"]
    subgraph app["Spring Boot 앱 하나 · jar"]
        web["React 빌드<br/>static/"]
        sec["Spring Security<br/>JWT 필터"]
        api["REST API 15개<br/>/v1 · /oauth2"]
        jpa["Spring Data JPA<br/>엔티티 5개"]
    end
    social["Google · Kakao · Naver<br/>OAuth2"]
    rds["AWS RDS<br/>MySQL"]
    s3["AWS S3<br/>픽토그램 이미지"]

    user -->|"화면"| web
    user -->|"Bearer 토큰"| sec
    sec --> api
    api --> jpa
    jpa --> rds
    api -->|"putObject"| s3
    api <-->|"토큰 · 프로필"| social
```

- **앱 하나로 배포.** Gradle 빌드가 React를 먼저 빌드해 Spring Boot의 `static/`에 넣는다(`buildReact` → `copyWebApp` → `processResources`). 화면과 API가 jar 하나로 나간다.
- **세션 없는 인증.** 세션을 만들지 않고(`STATELESS`), 요청마다 JWT 필터가 토큰을 읽는다. `/v1/admin/**`은 `ADMIN` 역할만 들어간다.
- **같은 모양의 응답.** 모든 응답을 `CommonResult`·`SingleResult`·`ListResult`로 감싸고, 예외는 `@RestControllerAdvice` 한 곳에서 같은 형식으로 바꾼다.

### 결정 기록

#### Access·Refresh 토큰 분리
- **결정 질문** 로그인 상태를 세션으로 둘지, 토큰으로 둘지?
- **선택 근거** 화면과 API를 나눠 생각했기 때문에 서버가 상태를 들고 있지 않는 쪽을 골랐다. Access 토큰(1시간)과 Refresh 토큰(14일)을 함께 발급하고, `POST /v1/user/reissue`로 Access 토큰을 다시 받는다. 토큰은 jjwt 0.11.2, HS256으로 서명했다.
- **감수한 트레이드오프** Refresh 토큰은 DB에 저장하지만, 재발급할 때 보낸 토큰이 저장된 것과 같은지는 비교하지 않았다. 회전(rotation)이나 탈취 감지는 없다.

#### OAuth2 공급자별 직접 연동
- **결정 질문** Google·Kakao·Naver 로그인을 어떻게 붙일지?
- **선택 근거** 세 곳의 응답 모양이 달라서, 공급자마다 프로필 DTO를 두고 `RestTemplate`으로 토큰과 프로필을 직접 받아 하나의 사용자 모델로 맞췄다(`OAuthRequestFactory`, `OAuth2ProviderService`).
- **감수한 트레이드오프** 공급자가 하나 늘 때마다 요청 생성과 DTO를 직접 더해야 한다.

#### 오류 메시지는 설정 파일에
- **결정 질문** 예외마다 다른 코드와 메시지를 어디에 둘지?
- **선택 근거** 직접 만든 예외 8종과 처리기 9개를 `ExceptionAdvice` 한 곳에 모으고, 코드와 메시지는 `exception_ko.yml`·`exception_en.yml`에서 읽게 했다. 화면은 언어만 바꾸면 같은 오류를 그 언어로 받는다.

## 03 구현 과정

### 기술 스택

| 분야 | 내용 |
| --- | --- |
| Backend | Java 11, Spring Boot 2.6.4, Gradle 7.4.1, Lombok, Spring Security, JWT(jjwt 0.11.2), OAuth2(Google·Kakao·Naver), Swagger(springfox 3.0.0, OpenAPI 3.0) |
| Frontend | React 18, MediaPipe Pose |
| Database | Spring Data JPA(엔티티 5개, JPA Auditing), MySQL(AWS RDS) |
| Infra | AWS EC2, RDS, S3(spring-cloud-starter-aws 2.2.6), Route 53 |

### API

| 묶음 | 수 | 하는 일 |
| --- | --- | --- |
| `/v1/user` | 4 | 가입, 로그인, 프로필, 토큰 재발급 |
| `/v1/admin` | 5 | 회원 조회·수정·삭제(`ADMIN` 전용) |
| `/v1/upload` | 2 | 픽토그램 이미지 S3 업로드·조회 |
| `/v1/qna` | 1 | 문의 등록 |
| `/oauth2` | 3 | 소셜 토큰·프로필 받기, 토큰 무효화 |

컨트롤러 패키지 전체를 Swagger가 읽어 API 문서를 만든다.

### AWS

- **RDS** — MySQL을 RDS에 두고 JPA로 붙였다(2022-05-06).
- **S3** — 픽토그램 이미지를 S3에 올리고 URL을 돌려준다. 자격 증명은 EC2 인스턴스 프로파일에서 받도록 설정했다(2022-05-31).
- **EC2 · Route 53** — 앱을 EC2에 올리고 Route 53으로 도메인을 연결했다. 배포 스크립트와 DNS 설정은 저장소에 남아 있지 않다.

### 테스트

`@SpringBootTest` 컨텍스트 로드 확인과 토큰 저장소 `@DataJpaTest` 두 개뿐이다.

### 마일스톤

| 시기 | 내용 |
| --- | --- |
| 2022-03 | 저장소 시작, Spring Security·JWT 초기 구성 |
| 2022-04 ~ 05 | 회원·소셜 로그인 API, RDS 연결, S3 업로드, 화면 연결. 커밋이 가장 많았던 두 달 |
| 2022-06 | 관리자 API, 예외 처리 정리, 테스트. 백엔드 마지막 커밋 06-16 |

### 규모

main 브랜치 기준이다.

- **커밋** 945개(병합 432개 포함). 같은 커밋이 두 번씩 들어간 이력을 걷어 내면 300개, 그중 내 커밋이 229개(76%)다.
- **백엔드** Java 64개 파일 2,803줄. 설정 YAML 178줄, 테스트 70줄, `build.gradle` 107줄과 함께 모두 내가 썼다.
- **프론트엔드** JS 2,745줄 중 약 55%(공백만 바꾼 줄 제외). CSS는 주로 팀원이 썼다.

## 내 역할

백엔드는 처음부터 끝까지 혼자 했다. 서버 구조, 인증, DB, 파일 업로드, AWS, 빌드, 테스트가 모두 내 커밋이다. 팀의 PR도 대부분 내가 병합했다. 프론트엔드에서는 로그인·회원가입·소셜 로그인·마이페이지를 만들고, 포즈 인식 스튜디오 일부를 함께 고쳤다.

응답 형식과 예외 처리 구조는 당시 널리 쓰이던 Spring REST 예제의 구성을 따라 적용했다. 처음 해 보는 서버라서, 직접 설계했다기보다 검증된 모양을 가져와 끝까지 동작하게 만든 프로젝트다.

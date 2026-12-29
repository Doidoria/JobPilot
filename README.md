# JobPilot

채용공고를 붙여넣으면 AI가 구조화해 저장하고, 공고가 쌓일수록 **무엇을 공부해야 하는지 숫자로 보여주는** 개인용 취업 트래커.

**배포:** https://jobpilot-app-two.vercel.app (Google 로그인)

| 대시보드 | 공고 상세 (매칭률·기술 묶음) |
| --- | --- |
| ![대시보드](docs/screenshots/dashboard.png) | ![공고 상세](docs/screenshots/detail.png) |
| **학습 우선순위** | **지원 현황 칸반** |
| ![학습 우선순위](docs/screenshots/priority.png) | ![지원 현황 칸반](docs/screenshots/board.png) |

> 스크린샷의 회사와 공고는 모두 가상 데이터입니다.

## 왜 만들었나

공고 하나를 분석하는 건 ChatGPT로도 됩니다. 하지만 **공고 수십 개에서 어떤 기술이 자주 요구되는지, 내 기술로 평균 몇 % 맞는지, 무엇을 배우면 매칭률이 가장 많이 오르는지**는 데이터가 쌓이는 앱이어야 알 수 있습니다. 실제 취업 준비에 직접 쓰려고 만들었습니다.

**실제로 쓴 결과 (2026-12-29 기준):** 개발자 공고 20개를 등록했습니다. 가장 많이 요구된 기술은 Java와 React(각 8개), 그다음이 AWS·Git·SQL·Spring Boot(각 7개)였습니다. 제 평균 매칭률은 57%입니다(기술이 적히지 않은 공고 2개 제외).

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 공고 등록 | 텍스트 붙여넣기 또는 캡처 이미지(최대 6장) → AI가 회사·직무·경력·마감일·필수/우대 기술을 추출 → 확인 폼에서 수정 후 저장. AI 실패·한도 초과 시 직접 입력 |
| 포지션 선택 | 한 공고에 신입·경력처럼 포지션이 여러 개면 골라서 저장(AI 호출은 한 번) |
| 기술 묶음 | "PHP 또는 Node.js", "이 중 2개 이상" 같은 조건을 묶음으로 저장해 매칭률에 반영 |
| 공고 정보 | 근무지·근무 형태·고용 조건·전형 절차·제출 서류, 기술이 아닌 자격요건과 우대사항 |
| 목록 검색·필터 | 회사명·포지션 검색, 상태·지역·근무 형태·마감·신입 가능 필터, 매칭률순 등 정렬. 조건은 URL에 남음 |
| 크롬 확장 | 채용공고 페이지에서 버튼을 누르면 본문이 등록 화면에 채워짐([설치 방법](#크롬-확장-프로그램)) |
| 매칭률 | 내 보유 기술(레벨 3단계)과 공고 기술을 비교해 점수화(필수 3점·우대 1점, 레벨별 인정 비율). 맞는/부족 기술 표시. Spring Boot를 알면 Spring도 인정하는 식의 상위 기술 인정 |
| 대시보드 | 상태별 개수, 기술 요구 빈도 Top 10, 부족 기술 Top 5, 평균 매칭률, 마감 임박, 다가오는 면접 |
| 학습 우선순위 | 없는 기술을 중급으로 익히면 평균 매칭률이 몇 %p 오르는지 계산해 순위 표시 |
| 지원 현황 칸반 | 6단계 상태 보드, 드래그 앤 드롭(터치·키보드는 선택 메뉴) |
| 공고 비교 | 2~3개 공고의 조건·매칭률·기술을 표로 비교 |
| 메모·면접 일정 | 공고별 메모, 면접 D-day |
| 예상 면접 질문 | 공고 내용 기반 AI 질문 5개 생성·저장 |
| 기술 정리 | 자동 추가된 "기타" 기술에 분류 지정, 별칭 인식(React.js·리액트 → React) |

## 기술 스택

| 영역 | 사용 | 선택 이유 |
| --- | --- | --- |
| 프레임워크 | Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS 4, Pretendard(자체 호스팅) | 서버 컴포넌트에서 DB 직접 조회, 별도 API 서버 없이 배포 |
| DB | PostgreSQL (Neon) + Drizzle ORM | 핵심이 집계(GROUP BY)와 공고↔기술 다대다 관계 → 관계형이 적합. Drizzle은 SQL에 가까워 쿼리를 설명하기 쉬움 |
| 인증 | Auth.js v5, Google 로그인, DB 세션 | 세션 만료·폐기를 DB에서 관리 |
| AI | OpenAI Responses API + Structured Outputs + zod 재검증 | 출력 형식을 스키마로 강제하고 서버에서 한 번 더 검증 |
| 테스트 | Vitest(단위 149개), Playwright + Chrome E2E(가짜 OpenAI 서버) | |
| 배포 | Vercel + Neon | 서버 관리 없이 운영 |

## 설계 포인트

**AI는 변환만, 계산은 코드로**
AI는 비정형 공고 → 정형 데이터 변환과 면접 질문 생성에만 씁니다. 매칭률·집계·학습 우선순위는 순수 함수와 SQL로 계산해 결과가 항상 같고, 비용이 들지 않고, 테스트할 수 있습니다. 점수 로직은 `calcMatch` 한 곳에만 있어 상세와 대시보드의 숫자가 일치합니다.

**AI 결과를 믿지 않는 흐름**
Structured Outputs → zod 재검증 → 형식 오류면 1회 재시도 → 그래도 실패하면 빈 폼(직접 입력). 사용자가 확인 폼에서 수정한 값을 서버가 다시 검증하고, 기술명을 정규화한 뒤 트랜잭션으로 저장합니다. 같은 원문은 해시로 걸러 AI를 다시 호출하지 않습니다.

**원문에 없는 값은 코드로 거르기**
프롬프트에 규칙을 적어도 모델은 가끔 어깁니다. "채용 시 마감" 공고에 날짜를 지어낸 적이 있어, 마감일과 수습 기간은 원문에 근거가 있는지 코드로 확인하고 없으면 버립니다. 근무지는 "시·도 시·군·구" 형식으로 정리합니다.

**권한과 경쟁 상태**
- 모든 조회·수정·삭제는 `WHERE id AND user_id` 한 문장으로 소유를 확인합니다. 확인과 실행 사이의 틈이 없고, 남의 공고는 없는 공고와 같은 404로 응답합니다.
- 일일 AI 한도·요청 속도 제한은 `INSERT ... ON CONFLICT DO UPDATE ... WHERE count < 한도` 한 문장으로 원자적으로 처리합니다. 서버리스는 인스턴스마다 메모리가 따로라 DB 기반으로 구현했습니다.
- 공고 개수 한도(300개)는 사용자 행을 `FOR UPDATE`로 잠가 동시 저장에도 지켜집니다.

**비용·보안**
- OpenAI 키와 DB 접속 정보는 서버 환경변수에만 있고, `server-only`로 클라이언트 번들 유입을 빌드 단계에서 막습니다.
- 공고 원문은 구분자로 감싼 데이터로만 전달하고 출력은 스키마로 강제합니다(프롬프트 주입 방어).
- SDK 자동 재시도를 끄고, OpenAI 오류를 한도·인증·장애로 나눠 안내합니다.
- 보안 응답 헤더(HSTS, X-Frame-Options, nosniff, 부분 CSP 등)를 적용했습니다.

**플랫폼 제약 대응**
- Vercel 요청 본문 한도(4.5MB) → 이미지를 브라우저에서 축소·압축·분할한 뒤 업로드합니다.
- 서버리스 DB 연결 → 인스턴스당 연결 1개 + Neon 풀러를 쓰고, 마이그레이션은 직접 연결로 실행합니다. 함수 리전을 DB와 같은 싱가포르로 맞췄습니다.

## 실제 공고로 써 보며 고친 것

등록한 결과를 공고 원문과 하나씩 대조해 문제를 찾고 고쳤습니다.

| 발견한 문제 | 해결 |
| --- | --- |
| "A 또는 B"를 둘 다 필수로 저장해 매칭률이 실제보다 낮음 | 기술 묶음 도입. 단독 기술을 "1개 중 1개" 묶음으로 보고 계산식을 하나로 유지 |
| 회사명이 없는 공고는 분석 결과 전체가 버려짐 | AI 단계에서는 고칠 수 있는 값을 살려 확인 폼으로 넘기고, 필수 검사는 저장할 때 실행 |
| 회사의 기술 스택 소개 23개가 모두 필수 기술로 저장됨 | 자격요건에 나온 기술만 필수, 소개에만 나온 기술은 우대로 분류 |
| 같은 공고를 다시 캡처하면 중복 검사를 통과함 | 포지션과 회사명(또는 마감일)이 같은 공고가 있으면 저장 전에 경고 |
| 공고의 "Spring"과 내 기술 "Spring Boot"를 다른 기술로 계산 | 매칭 계산에서만 쓰는 한 방향 대응표 추가. 내 기술 목록은 바꾸지 않음 |

## 데이터 모델

```
users ─┬─< postings ─┬─< posting_skills >─ skills ─< skill_aliases
       │             └─< interview_questions
       ├─< user_skills >─ skills
       ├─< ai_usage          (일일 AI 사용량)
       └─< rate_limits       (요청 속도 제한)
```

- `skills`는 모든 사용자가 공유하는 기술 사전(시드 92개, 별칭 202개)입니다.
- `postings`는 `UNIQUE(user_id, raw_hash)`로 같은 공고의 중복 등록을 막습니다.
- `posting_skills`의 `group_no`, `group_min`으로 "이 중 N개" 묶음을 표현합니다. 단독 기술은 둘 다 `null`입니다.

## 로컬 실행

필요한 것: Node.js, Docker, Google OAuth 클라이언트, OpenAI API 키

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run db:up                # Docker Postgres 16
npm run db:migrate           # 테이블 생성
npm run db:seed              # 기술 사전 (여러 번 실행해도 안전)
npm run dev                  # http://localhost:3000
```

Google OAuth 클라이언트(웹 애플리케이션)에는 다음을 등록합니다.
- 승인된 JavaScript 원본: `http://localhost:3000`
- 승인된 리디렉션 URI: `http://localhost:3000/api/auth/callback/google`

## 배포 (Vercel + Neon)

1. Neon 프로젝트를 만들고 접속 문자열을 `.env.neon`에 저장합니다(`DATABASE_URL` = 풀러 주소, `DATABASE_URL_UNPOOLED` = 직접 주소).
2. `npm run db:migrate:neon` → `npm run db:seed:neon`
3. Vercel에 환경변수 `DATABASE_URL`(풀러), `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `OPENAI_API_KEY`를 등록하고 배포합니다. 함수 리전은 Neon과 같은 리전으로 맞춥니다.
4. Google OAuth 클라이언트에 배포 도메인의 원본과 `/api/auth/callback/google` 리디렉션 URI를 추가합니다.

## 크롬 확장 프로그램

보고 있는 채용공고 1개의 본문을 JobPilot 등록 화면에 채웁니다. 분석과 저장은 직접 누릅니다.

**설치 (개발자 모드)**

```bash
cd extension
npm install
npm run build        # extension/dist 생성 (배포 사이트로 연결)
```

1. Chrome에서 `chrome://extensions`를 열고 오른쪽 위 **개발자 모드**를 켭니다.
2. **압축해제된 확장 프로그램을 로드합니다**를 눌러 `extension/dist` 폴더를 고릅니다.
3. 코드를 바꿨으면 다시 빌드하고 확장 카드의 새로고침 버튼을 누른 뒤, 열려 있던 JobPilot 탭도 새로고침합니다.

로컬 서버(`http://localhost:3000`)로 연결하려면 `npm run build:local`로 빌드합니다.

**사용**: 공고 페이지에서 확장 버튼을 누릅니다. 본문을 드래그해 두면 그 부분만 가져옵니다. 이미지로 된 공고는 캡처해서 "이미지 업로드"로 등록합니다.

**크롤링 대신 이 방식을 쓴 이유**

- 서버가 채용 사이트에 접속하지 않습니다. 사용자가 이미 열어 둔 공고 1개만, 버튼을 누른 순간에 읽습니다. 목록 순회와 자동 수집은 만들지 않습니다.
- 크롤러는 차단 대응, 로그인 처리, 서버 비용이 필요합니다. 확장은 사용자가 보는 화면을 그대로 읽어 추가 비용이 없습니다.
- 사이트 구조가 바뀌어 자동 추출이 실패해도 드래그한 글로 계속 쓸 수 있습니다.
- 채용 사이트 약관은 정보의 복제·재배포를 제한합니다. 개인 구직 기록용으로만 쓰고, 가져온 원문을 공개하거나 공유하지 않습니다.

**동작과 보안**

```
버튼 클릭 → 본문 추출 → service worker가 storage.session에 탭별로 임시 저장 → /postings/new 열기
등록 폼 "준비됨" → content script가 본문 전달 → 폼이 검증 후 채움 → "받음" → 임시 본문 삭제
```

- 권한은 `activeTab`, `scripting`, `storage`뿐입니다. 채용 사이트에 대한 상시 접근 권한이 없고, 상시 실행되는 스크립트는 JobPilot 도메인에만 있습니다.
- 토큰·API 키·쿠키를 다루지 않습니다. 로그인과 저장은 기존 웹 세션과 Server Action이 처리합니다.
- 폼은 `event.origin`, `event.source`, 형식, 길이를 확인하고 본문을 텍스트로만 다룹니다. 이미 입력한 내용이 있으면 바꾸기 전에 묻습니다.
- 임시 본문은 메모리에만 있고, 전달하거나 탭을 닫으면 지웁니다. 30분이 지난 본문은 전달하지 않습니다.

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` / `test` | ESLint / tsc / Vitest |
| `npm run db:up` / `db:down` | 로컬 Postgres 컨테이너 |
| `npm run db:generate` | 스키마 변경 → 마이그레이션 SQL 생성 |
| `npm run db:migrate` / `db:seed` | 로컬 DB 마이그레이션 / 기술 사전 시드 |
| `npm run db:migrate:neon` / `db:seed:neon` | 배포 DB(`.env.neon`) 마이그레이션 / 시드 |
| `npm run db:studio` | Drizzle Studio |

## 폴더 구조

```
src/
  app/
    (app)/        # 로그인 후 화면 (대시보드·공고·칸반·내 기술), 공통 레이아웃
    actions/      # Server Actions (세션·소유 확인, 속도 제한)
  server/         # DB 조회·저장, AI 호출 (server-only)
    ai/           # 공고 분석·면접 질문, 오류 분류, 사용량 한도
  lib/            # 순수 함수 (매칭률·학습 우선순위·비교·날짜) + 단위 테스트
  components/     # 공통 UI
  db/             # Drizzle 스키마·클라이언트·시드
drizzle/          # 마이그레이션 SQL
docs/screenshots/ # README 이미지 (가상 데이터)
extension/        # 크롬 확장 (Manifest V3, 별도 package.json)
```

## 범위 밖으로 둔 것

- 채용 사이트 URL 자동 수집: 약관·차단·유지보수 비용 때문에 사용자 입력(텍스트·이미지)을 선택
- 알림(이메일·푸시), 자기소개서 생성, 사용자별 기술 분류

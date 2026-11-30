# JobPilot

채용공고를 붙여넣으면 AI가 구조화해 저장하고, 공고가 쌓일수록 **무엇을 공부해야 하는지 숫자로 보여주는** 개인용 취업 트래커.

## 스택

- Next.js (App Router) + TypeScript + Tailwind CSS
- PostgreSQL (로컬: Docker, 배포: Neon) + Drizzle ORM / drizzle-kit
- Auth.js (Google 로그인), OpenAI (서버 전용) — 진행 예정

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # DATABASE_URL 확인
npm run db:up                # Docker Postgres 16 실행
npm run db:check             # DB 접속 확인
npm run dev
```

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | ESLint / tsc |
| `npm run db:up` / `db:down` | 로컬 Postgres 컨테이너 시작/종료 |
| `npm run db:check` | DB 접속 확인 |
| `npm run db:generate` | 스키마 변경 → SQL 마이그레이션 생성 (`drizzle/`) |
| `npm run db:migrate` | 마이그레이션 적용 |
| `npm run db:studio` | Drizzle Studio |

## 구조

```
src/
  app/          # 라우트 (App Router)
  db/
    index.ts    # Drizzle 클라이언트 (server-only)
    schema.ts   # 테이블 정의
  lib/
    env.ts      # 서버 환경변수 검증 (zod, server-only)
drizzle/        # 생성된 마이그레이션
```

## 보안 원칙

- DB 접속 정보·API 키는 서버 환경변수만 사용 (`NEXT_PUBLIC_` 금지). `server-only`로 클라이언트 번들 유입을 빌드 단계에서 차단.
- 모든 API·Server Action에서 세션 확인 + `user_id` 소유 검증.

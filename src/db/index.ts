import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

type Db = PostgresJsDatabase<typeof schema>;

// 개발 모드 HMR 시 커넥션이 계속 늘어나지 않도록 전역에 캐시
const globalForDb = globalThis as unknown as {
  pgClient?: Sql;
};

const client: Sql =
  globalForDb.pgClient ??
  postgres(env.DATABASE_URL, {
    // 서버리스(Vercel)에서는 인스턴스당 커넥션을 작게 유지
    max: env.NODE_ENV === "production" ? 1 : 5,
    // Neon pooler(PgBouncer transaction mode)는 prepared statement 미지원
    prepare: false,
  });

if (env.NODE_ENV !== "production") {
  globalForDb.pgClient = client;
}

export const db: Db = drizzle(client, { schema });

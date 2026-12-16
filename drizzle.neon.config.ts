import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// 배포 DB(Neon)용: npm run db:migrate:neon
// .env.neon 파일만 읽는다(로컬 .env.local과 섞이지 않게)
config({ path: ".env.neon", quiet: true });

// 마이그레이션은 풀러(-pooler)가 아닌 직접 연결을 권장 → UNPOOLED가 있으면 우선 사용
const databaseUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(".env.neon에 DATABASE_URL(또는 DATABASE_URL_UNPOOLED)이 없습니다.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: databaseUrl },
  strict: true,
  verbose: true,
});

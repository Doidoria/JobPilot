// DB 접속 확인용: npm run db:check
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL이 없습니다. .env.example을 .env.local로 복사하세요.");
  process.exit(1);
}

const sql = postgres(url, { max: 1, prepare: false, connect_timeout: 10 });
try {
  const [row] = await sql`select current_database() as db, version() as version`;
  console.log(`OK: ${row.db} / ${String(row.version).split(",")[0]}`);
} catch (err) {
  console.error("DB 접속 실패:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await sql.end();
}

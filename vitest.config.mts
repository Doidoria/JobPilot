import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next.js 번들러 전용 가드 — 단위 테스트에서는 빈 모듈로 대체
      "server-only": fileURLToPath(new URL("./src/test/server-only.ts", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts", "extension/src/**/*.test.ts"],
    environment: "node",
    // lib/env.ts가 import 시점에 검증하므로 테스트용 더미 값을 둔다 (실제 비밀 아님)
    env: {
      DATABASE_URL: "postgres://test:test@localhost:5432/test",
      AUTH_SECRET: "test-secret-test-secret-test-secret-1234",
      AUTH_GOOGLE_ID: "test.apps.googleusercontent.com",
      AUTH_GOOGLE_SECRET: "test",
      OPENAI_API_KEY: "sk-test",
    },
  },
});

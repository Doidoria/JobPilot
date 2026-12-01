import type { NextConfig } from "next";

// 보안 응답 헤더. CSP는 인라인 스크립트가 필요한 Next 기본 동작을 깨지 않는 범위(프레임·base·object)만 제한한다.
// (script-src까지 막으려면 nonce 기반 CSP가 필요해 동적 렌더링이 강제된다.)
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  /* config options here */
  cacheComponents: true,
  experimental: {
    serverActions: {
      // 공고 이미지 업로드용 (기본 1MB). 브라우저에서 4MB 이하로 압축해 보내고,
      // Vercel 함수 요청 본문 한도(4.5MB)를 넘지 않게 맞춘다.
      bodySizeLimit: "4.5mb",
    },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

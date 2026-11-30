import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

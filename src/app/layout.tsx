import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
// 한글 웹폰트 Pretendard(OFL) — dynamic subset: 유니코드 범위별로 잘린 woff2 92개 중 화면에 나온 글자의 조각만 내려받는다.
// npm 패키지에서 가져오므로 외부 CDN 없이 우리 도메인에서 제공된다(빌드 시 정적 파일로 복사).
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "JobPilot",
  description: "채용공고 분석 트래커",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

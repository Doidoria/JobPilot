import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// --local: http://localhost:3000에서 확인할 때만 사용
const appOrigin = process.argv.includes("--local") ? "http://localhost:3000" : "https://jobpilot-app-two.vercel.app";
const root = fileURLToPath(new URL(".", import.meta.url));
const dist = `${root}dist/`;

const manifest = {
  manifest_version: 3,
  name: "JobPilot 공고 가져오기",
  version: "0.1.0",
  description: "지금 보고 있는 채용공고 1개의 본문을 JobPilot 등록 화면에 채웁니다.",
  minimum_chrome_version: "123",
  permissions: ["activeTab", "scripting", "storage"],
  action: { default_title: "JobPilot으로 보내기", default_popup: "popup.html" },
  background: { service_worker: "background.js" },
  // document_start: 등록 폼의 "준비됨" 신호보다 먼저 떠 있어야 한다.
  // 전체 경로: 앱 안에서 메뉴로 이동하면 content script가 다시 실행되지 않는다. 신호가 올 때만 동작한다.
  content_scripts: [
    // 매치 패턴에는 포트를 쓸 수 없다. 출처는 background에서 다시 확인한다.
    { matches: [`${appOrigin.replace(/:\d+$/, "")}/*`], js: ["bridge.js"], run_at: "document_start" },
  ],
};

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const shared = {
  bundle: true,
  format: "iife",
  target: "chrome123",
  charset: "utf8",
  outdir: dist,
  define: { APP_ORIGIN: JSON.stringify(appOrigin) },
  logLevel: "warning",
};
await build({ ...shared, entryPoints: ["popup", "background", "bridge"].map((n) => `${root}src/${n}.ts`) });
// executeScript는 파일의 마지막 식을 결과로 돌려준다 → 추출 함수를 마지막에 호출
await build({
  ...shared,
  entryPoints: [`${root}src/extract.ts`],
  globalName: "jobpilotExtract",
  footer: { js: "jobpilotExtract.extractPosting();" },
});
await cp(`${root}popup.html`, `${dist}popup.html`);
await writeFile(`${dist}manifest.json`, JSON.stringify(manifest, null, 2));
console.log(`extension/dist 생성 완료 (${appOrigin})`);

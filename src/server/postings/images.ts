import "server-only";
import { createHash } from "node:crypto";
import { IMAGE_MAX_COUNT, IMAGE_TOTAL_MAX_BYTES } from "@/lib/postings/schema";

export type PostingImage = { mime: "image/png" | "image/jpeg" | "image/webp"; bytes: Buffer };

export type ParseImagesResult = { ok: true; images: PostingImage[] } | { ok: false; error: string };

/** 클라이언트가 보낸 Content-Type은 믿지 않고 파일 시그니처(매직 바이트)로 형식을 판별 */
function detectMime(b: Buffer): PostingImage["mime"] | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function parseImages(formData: FormData): Promise<ParseImagesResult> {
  const files = formData.getAll("images").filter((v): v is File => v instanceof File && v.size > 0);
  if (files.length === 0) return { ok: false, error: "공고 이미지를 1장 이상 올려 주세요." };
  if (files.length > IMAGE_MAX_COUNT) return { ok: false, error: `이미지는 ${IMAGE_MAX_COUNT}장까지 올릴 수 있어요.` };

  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > IMAGE_TOTAL_MAX_BYTES) {
    return { ok: false, error: "이미지 용량이 너무 커요. 장수를 줄여 주세요. (전체 4MB 이하)" };
  }

  const images: PostingImage[] = [];
  for (const file of files) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = detectMime(bytes);
    if (!mime) return { ok: false, error: "PNG, JPEG, WEBP 이미지만 올릴 수 있어요." };
    images.push({ mime, bytes });
  }
  return { ok: true, images };
}

/** 이미지 순서까지 포함한 해시. 텍스트 해시와 섞이지 않도록 접두사를 붙인다. */
export function hashImages(images: PostingImage[]): string {
  const outer = createHash("sha256");
  for (const img of images) outer.update(createHash("sha256").update(img.bytes).digest());
  return `img:${outer.digest("hex")}`;
}

export function toDataUrl(img: PostingImage): string {
  return `data:${img.mime};base64,${img.bytes.toString("base64")}`;
}

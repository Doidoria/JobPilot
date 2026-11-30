import { IMAGE_MAX_COUNT, IMAGE_MAX_WIDTH, IMAGE_SLICE_HEIGHT, IMAGE_TOTAL_MAX_BYTES } from "./schema";

// 브라우저 전용: 업로드 전에 이미지를 줄이고(JPEG) 너무 긴 이미지는 잘라서
// Vercel 요청 본문 한도(4.5MB)와 모델의 이미지당 패치 한도를 넘지 않게 한다.

export type PreparedImage = { file: File; width: number; height: number };

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("이미지 변환 실패"))), "image/jpeg", quality);
  });
}

async function renderSlices(source: Blob, quality: number): Promise<PreparedImage[]> {
  const bitmap = await createImageBitmap(source);
  try {
    const scale = Math.min(1, IMAGE_MAX_WIDTH / bitmap.width);
    const outW = Math.max(1, Math.round(bitmap.width * scale));
    const outH = Math.max(1, Math.round(bitmap.height * scale));
    const slices = Math.ceil(outH / IMAGE_SLICE_HEIGHT);
    const result: PreparedImage[] = [];

    for (let i = 0; i < slices; i++) {
      const top = i * IMAGE_SLICE_HEIGHT;
      const h = Math.min(IMAGE_SLICE_HEIGHT, outH - top);
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("이 브라우저에서는 이미지를 처리할 수 없어요.");
      ctx.fillStyle = "#ffffff"; // 투명 PNG → 흰 배경
      ctx.fillRect(0, 0, outW, h);
      ctx.drawImage(bitmap, 0, top / scale, bitmap.width, h / scale, 0, 0, outW, h);
      const blob = await canvasToJpeg(canvas, quality);
      result.push({ file: new File([blob], `posting-${i + 1}.jpg`, { type: "image/jpeg" }), width: outW, height: h });
    }
    return result;
  } finally {
    bitmap.close();
  }
}

export type PrepareResult = { ok: true; images: PreparedImage[] } | { ok: false; error: string };

/** 원본 이미지들 → 업로드용 JPEG 목록. 용량이 넘치면 품질을 낮춰 한 번 더 시도한다. */
export async function prepareImages(sources: Blob[]): Promise<PrepareResult> {
  for (const quality of [0.85, 0.7]) {
    const images: PreparedImage[] = [];
    for (const src of sources) images.push(...(await renderSlices(src, quality)));

    if (images.length > IMAGE_MAX_COUNT) {
      return { ok: false, error: `이미지가 너무 많거나 길어요. (잘린 조각 포함 ${IMAGE_MAX_COUNT}장까지)` };
    }
    const total = images.reduce((sum, i) => sum + i.file.size, 0);
    if (total <= IMAGE_TOTAL_MAX_BYTES) return { ok: true, images };
  }
  return { ok: false, error: "이미지 용량이 너무 커요. 장수를 줄여 주세요." };
}

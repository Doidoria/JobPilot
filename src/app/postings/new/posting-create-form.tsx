"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  analyzePostingAction,
  savePostingAction,
  type AnalyzeState,
  type DraftSource,
  type InputMode,
  type SaveState,
} from "@/app/actions/postings";
import { prepareImages } from "@/lib/postings/prepare-images";
import {
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPES,
  IMAGE_ACCEPT,
  RAW_TEXT_MAX,
  type FieldErrors,
  type PostingDraft,
} from "@/lib/postings/schema";

const MANUAL_MESSAGES: Record<Extract<AnalyzeState, { status: "manual" }>["reason"], string> = {
  QUOTA: "AI 사용 한도에 도달했어요. 아래에 직접 입력해 주세요.",
  AUTH: "AI 설정(API 키)에 문제가 있어요. 아래에 직접 입력해 주세요.",
  UNAVAILABLE: "AI 분석에 실패했어요. 잠시 후 다시 시도하거나 아래에 직접 입력해 주세요.",
  INVALID_OUTPUT: "AI가 공고를 제대로 읽지 못했어요. 아래에 직접 입력해 주세요.",
};

const EMPTY_DRAFT: PostingDraft = {
  company: "",
  title: "",
  employmentType: null,
  careerMin: null,
  careerMax: null,
  deadline: null,
  summary: null,
  requiredSkills: [],
  preferredSkills: [],
};

const ACCEPTED_TYPES = IMAGE_ACCEPT.split(",");
const SOURCE_IMAGE_LIMIT = 6;
const SOURCE_IMAGE_MAX_BYTES = 20 * 1024 * 1024;

const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:focus:border-neutral-200";
const buttonClass =
  "rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200";

type SourceImage = { id: string; file: File; url: string };

export function PostingCreateForm() {
  const [analyzeState, analyzeAction, analyzing] = useActionState<AnalyzeState, FormData>(
    analyzePostingAction,
    { status: "idle" },
  );
  const [mode, setMode] = useState<InputMode>("text");
  const [rawText, setRawText] = useState("");
  const [images, setImages] = useState<SourceImage[]>([]);
  const [clientError, setClientError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [runId, setRunId] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 언마운트 시 미리보기 URL 정리
  const imagesRef = useRef<SourceImage[]>([]);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(() => () => imagesRef.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  function addImages(files: File[]) {
    const valid = files.filter((f) => ACCEPTED_TYPES.includes(f.type));
    if (valid.length === 0) return;
    if (valid.some((f) => f.size > SOURCE_IMAGE_MAX_BYTES)) {
      setClientError("20MB보다 큰 이미지는 올릴 수 없어요.");
      return;
    }
    const room = SOURCE_IMAGE_LIMIT - images.length;
    if (room <= 0) {
      setClientError(`이미지는 ${SOURCE_IMAGE_LIMIT}장까지 올릴 수 있어요.`);
      return;
    }
    setClientError(valid.length > room ? `이미지는 ${SOURCE_IMAGE_LIMIT}장까지 올릴 수 있어요.` : null);
    setMode("image");
    const added = valid.slice(0, room).map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }));
    setImages((prev) => [...prev, ...added]);
  }

  function removeImage(id: string) {
    const target = images.find((i) => i.id === id);
    if (target) URL.revokeObjectURL(target.url);
    setImages((prev) => prev.filter((i) => i.id !== id));
  }

  function moveImage(id: string, dir: -1 | 1) {
    setImages((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      const to = idx + dir;
      if (idx < 0 || to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[to]] = [next[to], next[idx]];
      return next;
    });
  }

  // 캡처(Win+Shift+S) 후 Ctrl+V로 바로 붙여넣기
  function onPaste(e: ReactClipboardEvent<HTMLDivElement>) {
    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
    if (files.length > 0) {
      e.preventDefault();
      addImages(files);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    addImages(Array.from(e.dataTransfer.files));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setClientError(null);
    const fd = new FormData();
    fd.set("mode", mode);

    if (mode === "text") {
      fd.set("rawText", rawText);
    } else {
      if (images.length === 0) {
        setClientError("공고 이미지를 1장 이상 올려 주세요.");
        return;
      }
      setPreparing(true);
      try {
        const prepared = await prepareImages(images.map((i) => i.file));
        if (!prepared.ok) {
          setClientError(prepared.error);
          return;
        }
        prepared.images.forEach((img) => fd.append("images", img.file));
      } catch {
        setClientError("이미지를 처리하지 못했어요. 다른 이미지로 시도해 주세요.");
        return;
      } finally {
        setPreparing(false);
      }
    }

    setRunId((n) => n + 1);
    startTransition(() => analyzeAction(fd));
  }

  const busy = analyzing || preparing;
  const result = analyzeState.status === "draft" || analyzeState.status === "manual" ? analyzeState : null;

  return (
    <div className="flex flex-col gap-8" onPaste={onPaste}>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <div role="tablist" className="flex gap-1 rounded-lg bg-neutral-100 p-1 text-sm dark:bg-neutral-900">
          {(["text", "image"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`flex-1 rounded-md px-3 py-1.5 ${mode === m ? "bg-white font-medium shadow-sm dark:bg-neutral-800" : "text-neutral-500"}`}
            >
              {m === "text" ? "텍스트 붙여넣기" : `이미지 업로드${images.length ? ` (${images.length})` : ""}`}
            </button>
          ))}
        </div>

        {mode === "text" ? (
          <>
            <textarea
              aria-label="채용공고 원문"
              rows={12}
              maxLength={RAW_TEXT_MAX}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="채용 사이트의 공고 내용을 그대로 붙여넣으세요. (회사명, 자격요건, 우대사항 포함)"
              className={`${inputClass} font-mono`}
            />
            <p className="text-xs text-neutral-500">
              {rawText.length.toLocaleString()} / {RAW_TEXT_MAX.toLocaleString()}자 · 공고 캡처 이미지는 이 화면에서 Ctrl+V로 바로 붙여넣을 수 있어요.
            </p>
          </>
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            className="flex flex-col gap-3 rounded-lg border border-dashed border-neutral-300 p-4 dark:border-neutral-700"
          >
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              공고 캡처를 <b>Ctrl+V</b>로 붙여넣거나, 끌어다 놓거나,{" "}
              <button type="button" className="underline" onClick={() => fileInputRef.current?.click()}>
                파일을 선택
              </button>
              하세요. 여러 장이면 공고 순서대로 놓아 주세요. (최대 {SOURCE_IMAGE_LIMIT}장, PNG·JPEG·WEBP)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              multiple
              hidden
              onChange={(e) => {
                addImages(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            {images.length > 0 && (
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {images.map((img, idx) => (
                  <li key={img.id} className="flex flex-col gap-1 text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 로컬 blob 미리보기 */}
                    <img
                      src={img.url}
                      alt={`공고 이미지 ${idx + 1}`}
                      className="h-28 w-full rounded border object-cover object-top dark:border-neutral-700"
                    />
                    <div className="flex justify-between">
                      <span>{idx + 1}</span>
                      <span className="flex gap-1">
                        <button type="button" onClick={() => moveImage(img.id, -1)} disabled={idx === 0} aria-label="앞으로" className="disabled:opacity-30">
                          ←
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(img.id, 1)}
                          disabled={idx === images.length - 1}
                          aria-label="뒤로"
                          className="disabled:opacity-30"
                        >
                          →
                        </button>
                        <button type="button" onClick={() => removeImage(img.id)} aria-label="삭제" className="text-red-600">
                          ✕
                        </button>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          {clientError && <p className="mr-auto text-sm text-red-600">{clientError}</p>}
          {analyzeState.status === "invalid" && !clientError && (
            <p className="mr-auto text-sm text-red-600">{analyzeState.error}</p>
          )}
          <button type="submit" disabled={busy} className={buttonClass}>
            {preparing ? "이미지 준비 중…" : analyzing ? "분석 중…" : "AI로 분석"}
          </button>
        </div>

        {analyzeState.status === "duplicate" && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            이미 등록한 공고예요. 같은 공고는 다시 분석하지 않아요.{" "}
            <Link href="/dashboard" className="underline">
              대시보드로 이동
            </Link>
          </p>
        )}
      </form>

      {result && (
        <ConfirmForm
          key={runId}
          source={result.source}
          initial={result.status === "draft" ? result.draft : EMPTY_DRAFT}
          notice={
            result.status === "manual"
              ? MANUAL_MESSAGES[result.reason]
              : "AI가 정리한 내용이에요. 틀린 부분을 고친 뒤 저장하세요."
          }
          tone={result.status === "manual" ? "warn" : "info"}
        />
      )}
    </div>
  );
}

function ConfirmForm({
  source,
  initial,
  notice,
  tone,
}: {
  source: DraftSource;
  initial: PostingDraft;
  notice: string;
  tone: "info" | "warn";
}) {
  const [saveState, saveAction, saving] = useActionState<SaveState, FormData>(savePostingAction, {
    status: "idle",
  });
  const errors: FieldErrors = saveState.status === "error" ? saveState.errors : {};

  if (saveState.status === "saved") {
    return (
      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-sm dark:border-emerald-800 dark:bg-emerald-950">
        <p className="font-medium">공고를 저장했어요.</p>
        <div className="mt-3 flex gap-3">
          <Link href="/dashboard" className="underline">
            대시보드로 이동
          </Link>
          <button type="button" className="underline" onClick={() => window.location.reload()}>
            다른 공고 등록
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={saveAction} className="flex flex-col gap-4 rounded-xl border border-neutral-200 p-6 dark:border-neutral-800">
      <p className={`text-sm ${tone === "warn" ? "text-amber-700 dark:text-amber-400" : "text-neutral-600 dark:text-neutral-400"}`}>
        {notice}
      </p>
      {source.sourceToken && <input type="hidden" name="sourceToken" value={source.sourceToken} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="회사명" error={errors.company}>
          <input name="company" defaultValue={initial.company} className={inputClass} required maxLength={100} />
        </Field>
        <Field label="포지션" error={errors.title}>
          <input name="title" defaultValue={initial.title} className={inputClass} required maxLength={200} />
        </Field>
        <Field label="고용형태" error={errors.employmentType}>
          <select name="employmentType" defaultValue={initial.employmentType ?? ""} className={inputClass}>
            <option value="">미기재</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {EMPLOYMENT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="마감일 (비우면 상시)" error={errors.deadline}>
          <input type="date" name="deadline" defaultValue={initial.deadline ?? ""} className={inputClass} />
        </Field>
        <Field label="최소 경력(년, 신입 0)" error={errors.careerMin}>
          <input type="number" name="careerMin" min={0} max={30} defaultValue={initial.careerMin ?? ""} className={inputClass} />
        </Field>
        <Field label="최대 경력(년, 비우면 무관)" error={errors.careerMax}>
          <input type="number" name="careerMax" min={0} max={30} defaultValue={initial.careerMax ?? ""} className={inputClass} />
        </Field>
      </div>

      <Field label="필수 기술 (쉼표로 구분)" error={errors.requiredSkills}>
        <input name="requiredSkills" defaultValue={initial.requiredSkills.join(", ")} className={inputClass} />
      </Field>
      <Field label="우대 기술 (쉼표로 구분)" error={errors.preferredSkills}>
        <input name="preferredSkills" defaultValue={initial.preferredSkills.join(", ")} className={inputClass} />
      </Field>
      <Field label="요약" error={errors.summary}>
        <textarea name="summary" rows={3} maxLength={1000} defaultValue={initial.summary ?? ""} className={inputClass} />
      </Field>

      {source.mode === "image" ? (
        // 이미지 입력: AI가 읽은 원문을 보여주고 고칠 수 있게 한다 (AI 실패 시 직접 입력)
        <Field label="공고 원문 (AI가 이미지에서 읽은 내용 · 수정 가능)" error={errors.rawText}>
          <textarea
            name="rawText"
            rows={8}
            maxLength={RAW_TEXT_MAX}
            defaultValue={source.rawText}
            placeholder="이미지 속 공고 내용을 입력해 주세요. (Win+Shift+S → 텍스트 작업으로 복사할 수 있어요)"
            className={`${inputClass} font-mono`}
            required
          />
        </Field>
      ) : (
        <input type="hidden" name="rawText" value={source.rawText} />
      )}

      {saveState.status === "error" && <p className="text-sm text-red-600">{saveState.message}</p>}
      {saveState.status === "duplicate" && (
        <p className="text-sm text-amber-700 dark:text-amber-400">이미 등록한 공고예요.</p>
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={buttonClass}>
          {saving ? "저장 중…" : "저장"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

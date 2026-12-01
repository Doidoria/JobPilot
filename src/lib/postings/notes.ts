import { z } from "zod";

export const MEMO_MAX = 2000;

const isRealDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

/** 빈 문자열은 null(삭제). 메모는 앞뒤 공백 제거, 날짜는 실제 존재하는 YYYY-MM-DD */
export const notesSchema = z.object({
  memo: z
    .string()
    .transform((v) => v.replace(/\r\n?/g, "\n")) // 브라우저 폼 전송은 줄바꿈을 CRLF로 바꾼다
    .pipe(z.string().trim()
    .max(MEMO_MAX, `메모는 ${MEMO_MAX}자 이하로 입력해 주세요.`))
    .transform((v) => (v === "" ? null : v)),
  interviewOn: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && isRealDate(v)), "올바른 날짜를 입력해 주세요.")
    .transform((v) => (v === "" ? null : v)),
});

export type PostingNotes = z.infer<typeof notesSchema>;

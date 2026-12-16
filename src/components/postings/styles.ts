// 서버·클라이언트 컴포넌트가 함께 쓰는 Tailwind 클래스 ("use client" 파일에 두면 서버에서 문자열이 아니게 되므로 분리)
// 모바일: 터치 영역 44px, iOS 확대 방지를 위해 입력은 16px
export const inputClass =
  "w-full min-h-11 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:min-h-10 sm:text-sm dark:border-neutral-700 dark:bg-neutral-950";
export const buttonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 sm:min-h-10";
export const subButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50 sm:min-h-10 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800";
export const dangerButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 sm:min-h-10 dark:border-red-900/60 dark:bg-neutral-900 dark:text-red-400 dark:hover:bg-red-950/40";
/** 목록 행 안의 작은 select (레벨·상태). 모바일은 터치 영역 44px */
export const compactSelectClass =
  "min-h-11 rounded-md border border-neutral-300 bg-white px-2 text-base disabled:opacity-50 sm:min-h-8 sm:text-xs dark:border-neutral-700 dark:bg-neutral-950";
export const cardClass =
  "rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900";
/** 카드 안의 소제목 */
export const cardTitleClass = "text-sm font-semibold";
/** 진행 막대 바탕 */
export const barTrackClass = "overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800";

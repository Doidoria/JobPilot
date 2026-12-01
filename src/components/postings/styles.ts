// 서버·클라이언트 컴포넌트가 함께 쓰는 Tailwind 클래스 ("use client" 파일에 두면 서버에서 문자열이 아니게 되므로 분리)
// 모바일: 터치 영역 44px, iOS 확대 방지를 위해 입력은 16px
export const inputClass =
  "w-full min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:min-h-10 sm:text-sm dark:border-neutral-700";
export const buttonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 sm:min-h-10";
export const subButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50 sm:min-h-10 dark:border-neutral-700 dark:hover:bg-neutral-800";
export const cardClass = "rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/40";

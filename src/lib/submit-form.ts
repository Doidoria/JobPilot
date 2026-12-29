import { startTransition, type FormEvent } from "react";

/**
 * 오류가 나도 입력하던 내용이 남는 폼 제출 핸들러.
 * React 19는 `<form action>`이 끝나면(오류를 반환해도) 비제어 입력칸을 처음 값으로 초기화한다.
 * 직접 제출하면 초기화되지 않는다. `action`도 함께 두면 JS가 없을 때는 기존 방식으로 동작한다.
 */
export function submitKeepingInput(action: (formData: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => action(formData));
  };
}

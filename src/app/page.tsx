export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 px-6 py-24">
      <h1 className="text-4xl font-bold tracking-tight">JobPilot</h1>
      <p className="text-lg text-neutral-600 dark:text-neutral-400">
        채용공고를 붙여넣으면 AI가 구조화해 저장하고, 공고가 쌓일수록 무엇을 공부해야
        하는지 숫자로 보여주는 개인용 취업 트래커.
      </p>
    </main>
  );
}

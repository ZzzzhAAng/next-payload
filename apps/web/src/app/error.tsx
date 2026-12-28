'use client'

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <section className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">暂时无法加载页面</h1>
      <button className="mt-4 underline" type="button" onClick={retry}>
        重新加载
      </button>
    </section>
  )
}

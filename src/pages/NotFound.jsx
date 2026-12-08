export default function NotFound() {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#0A0A0B] px-6 text-[#F5F5F7]">
      <section className="w-full max-w-md">
        <p className="font-mono text-xs tracking-[0.16em] text-[#77777D]">404</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          Page not found.
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#8E8E93]">
          The page you're looking for doesn't exist.
        </p>
        <a
          href="/"
          className="mt-7 inline-flex items-center gap-2 text-sm text-[#F5F5F7] transition-colors hover:text-white/60"
        >
          <i className="bi bi-arrow-left" aria-hidden="true" />
          Back to portfolio
        </a>
      </section>
    </main>
  );
}

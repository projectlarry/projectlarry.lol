export default function NotFound() {
  return (
    <main className="min-h-[100dvh] bg-[#0A0A0B] p-6 text-sm text-[#F5F5F7]">
      <p>404</p>
      <p className="mt-2">Page not found.</p>
      <a href="/" className="mt-4 inline-block text-[#8E8E93] hover:text-[#F5F5F7]">
        Back to portfolio
      </a>
    </main>
  );
}

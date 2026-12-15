"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-[#F5F7FF] font-sans text-[#1E293B] antialiased">
        <div className="flex min-h-dvh items-center justify-center p-6">
          <div className="w-full max-w-md rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-card">
            <h2 className="text-xl font-bold tracking-tight text-[#11183F]">Application error</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{error.message || "Please reload the page."}</p>
            <button
              onClick={reset}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-[10px] bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] px-5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

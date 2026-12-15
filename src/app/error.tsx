"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#F5F7FF] p-6">
      <div className="w-full max-w-md rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-card">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-[#DC2626]">
          <span className="text-lg font-bold">!</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-[#11183F]">Something went wrong</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{error.message || "An unexpected error occurred."}</p>
        {error.digest && <p className="mt-2 text-xs font-mono text-[#94A3B8]">Error ID: {error.digest}</p>}
        <button
          onClick={reset}
          className="mt-6 inline-flex h-10 items-center justify-center rounded-[10px] bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] px-5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

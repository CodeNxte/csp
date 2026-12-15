import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#F5F7FF] p-6">
      <div className="w-full max-w-md rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-card">
        <span className="inline-flex items-center rounded-full bg-[#EEF4FF] border border-[#C7D9FF] px-3 py-1 text-xs font-bold text-[#2563EB] mb-4">
          404 · Route Not Found
        </span>
        <h2 className="text-xl font-bold tracking-tight text-[#11183F]">Page not found</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">The page you are looking for does not exist or may have moved.</p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-[10px] bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] px-5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

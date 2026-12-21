export default function StudioLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-5 animate-pulse"
      role="status"
      aria-label="Loading AI Interview Studio"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-3.5 w-52 rounded-full bg-indigo-100/70" />
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-indigo-200/70" />
            <div className="h-7 w-64 rounded-xl bg-indigo-100/80" />
          </div>
          <div className="h-4 w-96 max-w-full rounded-full bg-indigo-100/50" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-32 rounded-full bg-white/80 border border-indigo-100" />
          <div className="h-9 w-40 rounded-full bg-indigo-200/80" />
        </div>
      </div>

      {/* Segmented tabs skeleton */}
      <div className="inline-flex gap-2 rounded-full border border-indigo-100/80 bg-white/85 p-1.5 backdrop-blur-md">
        <div className="h-8 w-28 rounded-full bg-indigo-200/80" />
        <div className="h-8 w-32 rounded-full bg-indigo-50" />
        <div className="h-8 w-32 rounded-full bg-indigo-50" />
        <div className="h-8 w-28 rounded-full bg-indigo-50" />
      </div>

      {/* 4-Column KPI strip skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-28 rounded-2xl border border-white/90 bg-white/85 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
        <div className="h-28 rounded-2xl bg-gradient-to-br from-[#2563EB]/80 via-[#6D28D9]/80 to-[#C026D3]/80 p-5" />
        <div className="h-28 rounded-2xl border border-white/90 bg-white/85 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
        <div className="h-28 rounded-2xl border border-white/90 bg-white/85 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
      </div>

      {/* Hero Split skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 h-64 rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-6" />
        <div className="lg:col-span-5 h-64 rounded-[20px] border border-white/90 bg-white/85 p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
      </div>

      {/* 4-Card track grid skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-44 rounded-2xl border border-white/90 bg-white/85 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]"
          />
        ))}
      </div>
    </div>
  );
}

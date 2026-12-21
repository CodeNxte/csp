export default function AptitudeLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-4 animate-pulse"
      role="status"
      aria-label="Loading Aptitude Practice"
    >
      {/* Breadcrumb & Header skeleton */}
      <div className="space-y-2.5">
        <div className="h-3.5 w-48 rounded-full bg-indigo-100/70" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-9 w-64 rounded-2xl bg-white/80 border border-indigo-100/80" />
            <div className="h-4 w-88 rounded-full bg-indigo-100/60" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-32 rounded-full bg-white/85 border border-indigo-100" />
            <div className="h-9 w-36 rounded-full bg-indigo-200/80" />
          </div>
        </div>
      </div>

      {/* Segmented Tabs skeleton */}
      <div className="inline-flex gap-2 rounded-full bg-white/75 border border-indigo-100/80 p-1.5">
        <div className="h-8 w-28 rounded-full bg-indigo-200/80" />
        <div className="h-8 w-28 rounded-full bg-indigo-50" />
        <div className="h-8 w-24 rounded-full bg-indigo-50" />
        <div className="h-8 w-28 rounded-full bg-indigo-50" />
      </div>

      {/* 4 KPI Scorecards skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-28 rounded-2xl bg-gradient-to-br from-indigo-500/70 to-purple-500/70 p-5" />
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-indigo-100/80 bg-white/85 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-2.5"
          >
            <div className="h-4 w-24 rounded-full bg-indigo-100/70" />
            <div className="h-7 w-16 rounded-xl bg-indigo-100" />
          </div>
        ))}
      </div>

      {/* Spotlight banner skeleton */}
      <div className="h-20 rounded-[20px] border border-indigo-100/80 bg-gradient-to-r from-indigo-50/90 via-purple-50/75 to-white/90" />

      {/* Main analytics card skeleton */}
      <div className="h-72 rounded-[20px] border border-indigo-100/80 bg-white/85 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
        <div className="h-6 w-48 rounded-xl bg-indigo-100/70" />
        <div className="h-4 w-80 rounded-full bg-indigo-50" />
        <div className="h-44 w-full rounded-2xl bg-indigo-50/60" />
      </div>
    </div>
  );
}

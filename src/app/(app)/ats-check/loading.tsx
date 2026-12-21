export default function AtsCheckLoading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-4 animate-pulse" role="status" aria-label="Loading ATS Analyzer">
      {/* Breadcrumb & Header skeleton */}
      <div className="space-y-2.5">
        <div className="h-3.5 w-52 rounded-full bg-indigo-100/70" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-9 w-64 rounded-2xl bg-white/85 border border-indigo-100/80" />
            <div className="h-4 w-96 max-w-full rounded-full bg-indigo-100/60" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-28 rounded-full bg-white/85 border border-indigo-100" />
            <div className="h-9 w-40 rounded-full bg-indigo-200/80" />
          </div>
        </div>
      </div>

      {/* Tabs skeleton */}
      <div className="inline-flex gap-2 p-1.5 rounded-full bg-white/80 border border-indigo-100/80 shadow-xs">
        <div className="h-8 w-36 rounded-full bg-indigo-200/80" />
        <div className="h-8 w-40 rounded-full bg-indigo-50" />
        <div className="h-8 w-32 rounded-full bg-indigo-50" />
      </div>

      {/* Main card grid skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-80 rounded-[20px] border border-indigo-100/80 bg-white/85 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
          <div className="h-5 w-48 rounded-xl bg-indigo-100/70" />
          <div className="h-52 rounded-2xl border-2 border-dashed border-indigo-200/80 bg-indigo-50/40" />
        </div>
        <div className="h-80 rounded-[20px] border border-indigo-100/80 bg-white/85 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-4">
          <div className="h-5 w-40 rounded-xl bg-indigo-100/70" />
          <div className="h-28 rounded-2xl bg-indigo-50/60" />
          <div className="h-11 rounded-full bg-indigo-200/80 mt-6" />
        </div>
      </div>
    </div>
  );
}

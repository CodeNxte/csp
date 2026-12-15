export default function ExplorersLoading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-4 animate-pulse" role="status" aria-label="Loading Role Matching">
      {/* Header skeleton */}
      <div className="space-y-2.5">
        <div className="h-3.5 w-48 rounded-full bg-indigo-100/70" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-9 w-64 rounded-2xl bg-white/85 border border-indigo-100/80" />
            <div className="h-4 w-96 max-w-full rounded-full bg-indigo-100/60" />
          </div>
          <div className="h-9 w-40 rounded-full bg-indigo-200/80" />
        </div>
      </div>

      {/* Filter Tabs + Search Bar skeleton */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-white/85 backdrop-blur-md p-5 space-y-4 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="inline-flex gap-2 rounded-full bg-indigo-50/75 p-1.5">
          <div className="h-7 w-28 rounded-full bg-indigo-200/80" />
          <div className="h-7 w-32 rounded-full bg-white/80" />
          <div className="h-7 w-24 rounded-full bg-white/80" />
        </div>
        <div className="h-10 w-full rounded-full bg-indigo-50/60 border border-indigo-100" />
      </div>

      {/* Cards Grid skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-64 rounded-2xl border border-indigo-100/80 bg-white/85 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="h-6 w-36 rounded-lg bg-indigo-100/70" />
                <div className="h-5 w-20 rounded-full bg-indigo-200/70" />
              </div>
              <div className="h-4 w-full rounded bg-indigo-50" />
              <div className="h-4 w-4/5 rounded bg-indigo-50" />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <div className="h-6 w-16 rounded-full bg-indigo-50" />
              <div className="h-6 w-20 rounded-full bg-indigo-50" />
              <div className="h-6 w-14 rounded-full bg-indigo-50" />
            </div>
            <div className="h-9 w-full rounded-full bg-indigo-100/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

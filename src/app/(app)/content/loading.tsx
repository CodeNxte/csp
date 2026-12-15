export default function ContentLoading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-4 animate-pulse" role="status" aria-label="Loading Content Studio">
      {/* Header skeleton */}
      <div className="space-y-2.5">
        <div className="h-3.5 w-48 rounded-full bg-indigo-100/70" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-9 w-60 rounded-2xl bg-white/85 border border-indigo-100/80" />
            <div className="h-4 w-96 max-w-full rounded-full bg-indigo-100/60" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-28 rounded-full bg-white/85 border border-indigo-100" />
            <div className="h-9 w-28 rounded-full bg-indigo-200/80" />
          </div>
        </div>
      </div>

      {/* Main Two-Column Studio Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Config Panel Skeleton */}
        <div className="lg:col-span-5 rounded-[20px] border border-indigo-100/80 bg-white/85 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-6">
          <div className="space-y-3">
            <div className="h-5 w-40 rounded-lg bg-indigo-100/70" />
            <div className="grid grid-cols-2 gap-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-11 rounded-2xl bg-indigo-50/70" />
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-indigo-100/70">
            <div className="h-5 w-36 rounded-lg bg-indigo-100/70" />
            <div className="grid grid-cols-3 gap-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 rounded-2xl bg-indigo-50/70" />
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-indigo-100/70">
            <div className="h-5 w-32 rounded-lg bg-indigo-100/70" />
            <div className="h-28 rounded-2xl bg-indigo-50/50" />
          </div>

          <div className="h-11 w-full rounded-full bg-indigo-200/80" />
        </div>

        {/* Right Output Workspace Skeleton */}
        <div className="lg:col-span-7 rounded-[20px] border border-indigo-100/80 bg-white/85 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] min-h-[640px] flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-indigo-100/70">
            <div className="h-6 w-44 rounded-lg bg-indigo-100/70" />
            <div className="flex gap-2">
              <div className="h-7 w-20 rounded-full bg-indigo-50" />
              <div className="h-7 w-20 rounded-full bg-indigo-50" />
            </div>
          </div>
          <div className="flex-1 rounded-2xl bg-indigo-50/40 border-2 border-dashed border-indigo-200/80 p-8 flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-indigo-200/70" />
            <div className="h-5 w-52 rounded-lg bg-indigo-100/80" />
            <div className="h-4 w-72 rounded-full bg-indigo-100/50" />
          </div>
          <div className="pt-3 border-t border-indigo-100/70 flex justify-between">
            <div className="h-4 w-40 rounded-full bg-indigo-50" />
            <div className="h-4 w-28 rounded-full bg-emerald-100/70" />
          </div>
        </div>
      </div>
    </div>
  );
}

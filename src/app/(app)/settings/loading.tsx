export default function SettingsLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-5 animate-pulse"
      role="status"
      aria-label="Loading Settings"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-3.5 w-36 rounded-full bg-indigo-100/70" />
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-indigo-200/70" />
            <div className="h-7 w-56 rounded-xl bg-indigo-100/80" />
          </div>
          <div className="h-4 w-80 max-w-full rounded-full bg-indigo-100/50" />
        </div>
        <div className="h-8 w-32 rounded-full bg-indigo-50 border border-indigo-100" />
      </div>

      {/* Settings Pill Tab Bar skeleton */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar rounded-full border border-indigo-100/80 bg-white/85 p-1.5 backdrop-blur-md">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-9 w-28 rounded-full bg-indigo-50 shrink-0" />
        ))}
      </div>

      {/* Main Tab Content Card skeleton */}
      <div className="rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md p-6 sm:p-8 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-6">
        <div className="flex items-center gap-3.5 border-b border-indigo-100/70 pb-5">
          <div className="h-11 w-11 rounded-full bg-indigo-200/70" />
          <div className="space-y-1.5">
            <div className="h-5 w-44 rounded-lg bg-indigo-100/80" />
            <div className="h-3.5 w-64 rounded-full bg-indigo-50" />
          </div>
        </div>

        <div className="space-y-5 max-w-2xl">
          <div className="space-y-2">
            <div className="h-4 w-28 rounded bg-indigo-100/70" />
            <div className="h-11 w-full rounded-xl bg-indigo-50/70" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-24 rounded bg-indigo-100/70" />
            <div className="h-11 w-full rounded-xl bg-indigo-50/70" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-indigo-100/70" />
            <div className="h-24 w-full rounded-xl bg-indigo-50/70" />
          </div>
          <div className="h-10 w-36 rounded-full bg-indigo-200/80" />
        </div>
      </div>
    </div>
  );
}

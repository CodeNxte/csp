export default function NotificationsLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-5 animate-pulse"
      role="status"
      aria-label="Loading Notifications"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-3.5 w-36 rounded-full bg-indigo-100/70" />
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-indigo-200/70" />
            <div className="h-7 w-52 rounded-xl bg-indigo-100/80" />
          </div>
          <div className="h-4 w-72 max-w-full rounded-full bg-indigo-100/50" />
        </div>
        <div className="h-8 w-32 rounded-full bg-indigo-50 border border-indigo-100" />
      </div>

      {/* Search & Actions Bar skeleton */}
      <div className="rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md p-4 sm:p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="h-10 w-full lg:max-w-xl rounded-full bg-indigo-50" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-28 rounded-full bg-white border border-indigo-100" />
            <div className="h-9 w-24 rounded-full bg-rose-50" />
          </div>
        </div>
      </div>

      {/* Category Tabs skeleton */}
      <div className="inline-flex gap-2 overflow-x-auto no-scrollbar rounded-full border border-indigo-100/80 bg-white/85 p-1.5 backdrop-blur-md">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-8 w-24 rounded-full bg-indigo-50 shrink-0" />
        ))}
      </div>

      {/* Notification items list skeleton */}
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="flex items-start gap-4 rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md p-4 sm:p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]"
          >
            <div className="h-10 w-10 rounded-full bg-indigo-100/70 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="h-4 w-40 rounded-lg bg-indigo-100/80" />
                <div className="h-3 w-16 rounded-full bg-indigo-50" />
              </div>
              <div className="h-3.5 w-3/4 rounded-full bg-indigo-50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

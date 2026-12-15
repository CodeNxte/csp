export default function DailyChallengeLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-5 animate-pulse"
      role="status"
      aria-label="Loading Daily Challenge"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-3.5 w-44 rounded-full bg-indigo-100/70" />
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-indigo-200/70" />
            <div className="h-7 w-56 rounded-xl bg-indigo-100/80" />
          </div>
          <div className="h-4 w-96 max-w-full rounded-full bg-indigo-100/50" />
        </div>
        <div className="h-8 w-32 rounded-full bg-indigo-50 border border-indigo-100" />
      </div>

      {/* Segmented tabs skeleton */}
      <div className="inline-flex gap-2 rounded-full border border-indigo-100/80 bg-white/85 p-1.5 backdrop-blur-md">
        <div className="h-8 w-36 rounded-full bg-indigo-200/80" />
        <div className="h-8 w-36 rounded-full bg-indigo-50" />
      </div>

      {/* Main card skeleton */}
      <div className="rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md p-8 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-6 max-w-4xl mx-auto">
        <div className="flex justify-between items-center border-b border-indigo-100/70 pb-4">
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-full bg-indigo-100/70" />
            <div className="h-6 w-28 rounded-full bg-indigo-50" />
          </div>
          <div className="h-6 w-20 rounded-full bg-indigo-50" />
        </div>
        <div className="space-y-3">
          <div className="h-7 w-80 rounded-xl bg-indigo-100/80" />
          <div className="h-4 w-full rounded-full bg-indigo-50" />
          <div className="h-4 w-2/3 rounded-full bg-indigo-50" />
        </div>
        <div className="h-32 rounded-2xl bg-indigo-50/50 border border-indigo-100/70" />
        <div className="h-12 w-full rounded-full bg-indigo-200/70" />
      </div>
    </div>
  );
}

export default function MentorLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-5 px-4 sm:px-5 lg:px-6 py-5 animate-pulse"
      role="status"
      aria-label="Loading AI Mentor"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-3.5 w-44 rounded-full bg-indigo-100/70" />
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-indigo-200/70" />
            <div className="h-7 w-60 rounded-xl bg-indigo-100/80" />
          </div>
          <div className="h-4 w-96 max-w-full rounded-full bg-indigo-100/50" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-32 rounded-full bg-indigo-50 border border-indigo-100" />
          <div className="h-9 w-28 rounded-full bg-white/85 border border-indigo-100" />
        </div>
      </div>

      {/* 2-Column Chat Bento skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <div className="h-48 rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 p-5" />
          <div className="h-56 rounded-[20px] border border-white/90 bg-white/85 p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
        </div>
        <div className="lg:col-span-8 h-[560px] rounded-[20px] border border-white/90 bg-white/85 p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="h-10 w-10 rounded-full bg-indigo-200/80 shrink-0" />
              <div className="h-20 w-3/4 rounded-2xl bg-indigo-50/70" />
            </div>
            <div className="flex gap-3 justify-end">
              <div className="h-14 w-1/2 rounded-2xl bg-indigo-200/70" />
            </div>
          </div>
          <div className="h-12 w-full rounded-full bg-indigo-50 border border-indigo-100" />
        </div>
      </div>
    </div>
  );
}

export default function LeaderboardLoading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-4 px-4 sm:px-5 lg:px-6 py-4 animate-pulse" role="status" aria-label="Loading Leaderboard">
      {/* Header skeleton */}
      <div className="space-y-2 pb-1">
        <div className="h-3.5 w-44 rounded bg-[#E2E8F0]" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-7 w-44 rounded-lg bg-[#E2E8F0]" />
            <div className="h-3.5 w-80 max-w-full rounded bg-[#E2E8F0]/70" />
          </div>
          <div className="h-9 w-32 rounded-full bg-[#E2E8F0]" />
        </div>
      </div>

      {/* Global Cohort Rankings skeleton */}
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-5 space-y-3.5">
        <div className="h-5 w-48 rounded bg-[#E2E8F0]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-[16px] border border-[#E2E8F0] bg-[#FAFBFF]" />
          ))}
          <div className="h-24 rounded-[16px] bg-[#C7D9FF]" />
        </div>
      </div>

      {/* Top Performers 3 horizontal cards skeleton */}
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-5 w-44 rounded bg-[#E2E8F0]" />
          <div className="h-8 w-36 rounded-full bg-[#E2E8F0]" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <div className="h-24 rounded-[16px] border border-[#E2E8F0] bg-[#FAFBFF]" />
          <div className="h-24 rounded-[16px] border border-[#DDD0FF] bg-[#F5F0FF]" />
          <div className="h-24 rounded-[16px] border border-[#E2E8F0] bg-[#FAFBFF]" />
        </div>
      </div>

      {/* Global Rankings Table skeleton */}
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-5 space-y-3">
        <div className="flex justify-between items-center pb-2 border-b border-[#E2E8F0]">
          <div className="h-5 w-44 rounded bg-[#E2E8F0]" />
          <div className="h-8 w-44 rounded-lg bg-[#E2E8F0]" />
        </div>
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-10 rounded-lg bg-[#F8FAFF]" />
        ))}
      </div>
    </div>
  );
}

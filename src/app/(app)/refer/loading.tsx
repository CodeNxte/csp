export default function ReferLoading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-4 px-4 sm:px-5 lg:px-6 py-4 animate-pulse" role="status" aria-label="Loading Referrals">
      {/* Header skeleton */}
      <div className="space-y-2 pb-1">
        <div className="h-3.5 w-44 rounded bg-[#E2E8F0]" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-7 w-48 rounded-lg bg-[#E2E8F0]" />
            <div className="h-3.5 w-80 max-w-full rounded bg-[#E2E8F0]/70" />
          </div>
          <div className="h-9 w-44 rounded-full bg-[#C7D9FF]" />
        </div>
      </div>

      {/* Hero invite box skeleton */}
      <div className="h-52 rounded-[20px] border border-[#C7D9FF] bg-[#EFF6FF]" />

      {/* 4-Card KPI strip skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
        <div className="md:col-span-3 h-28 rounded-[16px] bg-[#C7D9FF]" />
        <div className="md:col-span-2 h-28 rounded-[16px] border border-[#E2E8F0] bg-white" />
        <div className="md:col-span-3 h-28 rounded-[16px] border border-[#DDD0FF] bg-[#F5F0FF]" />
        <div className="md:col-span-4 h-28 rounded-[16px] border border-[#E2E8F0] bg-white" />
      </div>

      {/* Milestones skeleton */}
      <div className="h-48 rounded-[20px] border border-[#E2E8F0] bg-white" />

      {/* Bottom 2-column skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 h-32 rounded-[20px] border border-[#DDD0FF] bg-[#F3EFFF]" />
        <div className="lg:col-span-7 h-32 rounded-[20px] border border-[#E2E8F0] bg-white" />
      </div>
    </div>
  );
}

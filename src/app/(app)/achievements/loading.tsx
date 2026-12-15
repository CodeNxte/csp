export default function AchievementsLoading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-4 px-4 sm:px-5 lg:px-6 py-4 animate-pulse" role="status" aria-label="Loading Achievements">
      {/* Header skeleton */}
      <div className="space-y-2 pb-1">
        <div className="h-3.5 w-52 rounded bg-[#E2E8F0]" />
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-lg bg-[#E2E8F0]" />
          <div className="h-3.5 w-80 max-w-full rounded bg-[#E2E8F0]/70" />
        </div>
      </div>

      {/* 4 KPI strip skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="h-24 rounded-[18px] border border-[#C7D9FF] bg-[#F3EFFF]" />
        <div className="h-24 rounded-[18px] border border-[#C7D9FF] bg-[#EFF6FF]" />
        <div className="h-24 rounded-[18px] border border-[#DDD0FF] bg-[#F5F0FF]" />
        <div className="h-24 rounded-[18px] border border-[#BBF7D0] bg-[#ECFDF5]" />
      </div>

      {/* Split 4/8 XP + Analytics Tier Progression skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 h-64 rounded-[20px] border border-[#C7D9FF] bg-[#EFF6FF]" />
        <div className="lg:col-span-8 h-64 rounded-[20px] border border-[#E2E8F0] bg-white" />
      </div>

      {/* Showcase strip skeleton */}
      <div className="h-44 rounded-[20px] border border-[#E2E8F0] bg-white" />
    </div>
  );
}

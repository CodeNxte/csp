export default function CareerScoreLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-4 px-4 sm:px-5 lg:px-6 py-4 animate-pulse"
      role="status"
      aria-label="Loading Career Score"
    >
      {/* Breadcrumb + Header skeleton */}
      <div className="space-y-2 pb-1">
        <div className="h-3.5 w-48 rounded bg-[#E2E8F0]" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-7 w-44 rounded-lg bg-[#E2E8F0]" />
            <div className="h-3.5 w-72 rounded bg-[#E2E8F0]/70" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-28 rounded-full bg-[#E2E8F0]" />
            <div className="h-9 w-32 rounded-full bg-[#C7D9FF]" />
          </div>
        </div>
      </div>

      {/* 2-Card Hero Row skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 h-44 rounded-[20px] border border-[#C7D9FF] bg-[#EFF6FF]" />
        <div className="lg:col-span-6 h-44 rounded-[20px] border border-[#E2E8F0] bg-white" />
      </div>

      {/* Highlight Action Strip skeleton */}
      <div className="h-16 rounded-[18px] border border-[#DDD0FF] bg-[#F3EFFF]" />

      {/* 4-Pillar 4-Column grid skeleton */}
      <div className="space-y-3 pt-1">
        <div className="h-5 w-56 rounded bg-[#E2E8F0]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-44 rounded-[18px] border border-[#E2E8F0] bg-white" />
          <div className="h-44 rounded-[18px] border border-[#E2E8F0] bg-white" />
          <div className="h-44 rounded-[18px] border border-[#E2E8F0] bg-white" />
          <div className="h-44 rounded-[18px] border border-[#E2E8F0] bg-white" />
        </div>
      </div>

      {/* Bottom 2-Col skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="h-36 rounded-[18px] border border-[#E2E8F0] bg-white" />
        <div className="h-36 rounded-[18px] border border-[#E2E8F0] bg-white" />
      </div>
    </div>
  );
}

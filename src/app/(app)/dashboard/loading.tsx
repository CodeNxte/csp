import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5" role="status" aria-label="Loading Dashboard">
      {/* Top 4 Quick Nav Pill Buttons Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <LoadingSkeleton className="h-[56px] rounded-2xl" />
        <LoadingSkeleton className="h-[56px] rounded-2xl" />
        <LoadingSkeleton className="h-[56px] rounded-2xl" />
        <LoadingSkeleton className="h-[56px] rounded-2xl" />
      </div>

      {/* Hero Banner (8 cols) + Career Score Ring Card (4 cols) Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <LoadingSkeleton className="lg:col-span-8 h-[250px] rounded-[22px]" />
        <LoadingSkeleton className="lg:col-span-4 h-[250px] rounded-[22px]" />
      </div>

      {/* Middle Row: Learning Progress (5 cols) + Your Stats (4 cols) + Upgrade Card (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <LoadingSkeleton className="lg:col-span-5 h-[210px] rounded-[20px]" />
        <LoadingSkeleton className="lg:col-span-4 h-[210px] rounded-[20px]" />
        <LoadingSkeleton className="lg:col-span-3 h-[210px] rounded-[20px]" />
      </div>

      {/* Bottom Row: Recommended (4 cols) + Recent Activities (4 cols) + Achievements (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <LoadingSkeleton className="lg:col-span-4 h-[196px] rounded-[20px]" />
        <LoadingSkeleton className="lg:col-span-4 h-[196px] rounded-[20px]" />
        <LoadingSkeleton className="lg:col-span-4 h-[196px] rounded-[20px]" />
      </div>
    </div>
  );
}

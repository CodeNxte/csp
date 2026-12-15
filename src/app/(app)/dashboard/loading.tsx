export default function DashboardLoading() {
  return (
    <div className="w-full animate-pulse" role="status" aria-label="Loading Dashboard">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 px-4 py-4 sm:px-5 lg:px-6">
        {/* Top 4 Quick Nav Pill Buttons Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="h-[54px] rounded-2xl bg-gradient-to-r from-[#2563EB]/30 via-[#6366F1]/30 to-[#A855F7]/30" />
          <div className="h-[54px] rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="h-[54px] rounded-2xl border border-purple-100 bg-purple-50/80 backdrop-blur-md" />
          <div className="h-[54px] rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md" />
        </div>

        {/* Hero Banner (8 cols) + Career Score Ring Card (4 cols) Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 h-[246px] rounded-[22px] border border-white/90 bg-gradient-to-br from-[#EFF4FF]/90 via-[#F3EFFF]/90 to-[#EDE9FE]/90 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[246px] rounded-[22px] border border-white/90 bg-white/85 backdrop-blur-md" />
        </div>

        {/* Middle Row: Learning Progress (5 cols) + Your Stats (4 cols) + Upgrade Card (3 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 h-[200px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[200px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-3 h-[200px] rounded-[20px] bg-gradient-to-br from-[#2563EB]/30 via-[#6D28D9]/30 to-[#A855F7]/30" />
        </div>

        {/* Bottom Row: Recommended (4 cols) + Recent Activities (4 cols) + Achievements (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 h-[190px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[190px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
          <div className="lg:col-span-4 h-[190px] rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md" />
        </div>
      </div>
    </div>
  );
}

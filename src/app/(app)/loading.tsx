/**
 * Non-blocking localized loading shell for the authenticated workspace group.
 *
 * Replaces the old full-screen screen-takeover spinner with an elegant,
 * non-disruptive skeleton structure and subtle top progress pulse.
 * Preserves route streaming without jarring transition flashes.
 */
export default function Loading() {
  return (
    <div className="w-full flex-1 p-4 sm:p-6 lg:p-8 animate-pulse space-y-6" role="status" aria-label="Loading content">
      {/* Top subtle progress bar */}
      <div className="h-1.5 w-full bg-indigo-100/80 overflow-hidden rounded-full">
        <div className="h-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] animate-pulse w-2/5 rounded-full" />
      </div>

      {/* Header skeleton with localized spinner */}
      <div className="flex items-center justify-between pt-1">
        <div className="space-y-2">
          <div className="h-7 w-52 bg-white/85 border border-indigo-100/80 rounded-full" />
          <div className="h-4 w-80 max-w-full bg-indigo-50/90 rounded-full" />
        </div>
        <div className="flex items-center gap-2 text-xs text-[#64748B] font-medium rounded-full bg-white/85 border border-indigo-100/80 px-3 py-1.5">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-100 border-t-[#2563EB]" />
          <span>Loading…</span>
        </div>
      </div>

      {/* Metric / Action Cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-24 bg-white/85 backdrop-blur-md border border-white/90 rounded-2xl shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
        <div className="h-24 bg-white/85 backdrop-blur-md border border-white/90 rounded-2xl shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
        <div className="h-24 bg-white/85 backdrop-blur-md border border-white/90 rounded-2xl shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
        <div className="h-24 bg-white/85 backdrop-blur-md border border-white/90 rounded-2xl shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
      </div>

      {/* Main Content card skeleton */}
      <div className="h-72 bg-white/85 backdrop-blur-md border border-white/90 rounded-[20px] shadow-[0_8px_30px_rgba(99,102,241,0.06)]" />
    </div>
  );
}
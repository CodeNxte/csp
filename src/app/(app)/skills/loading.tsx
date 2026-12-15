export default function SkillsLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-4 px-4 sm:px-5 lg:px-6 py-4 animate-pulse"
      role="status"
      aria-label="Loading Skill Engine"
    >
      <div className="space-y-2 pb-1">
        <div className="h-3.5 w-48 rounded bg-indigo-100/70" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-7 w-44 rounded-lg bg-indigo-100/80" />
            <div className="h-3.5 w-80 max-w-full rounded bg-indigo-100/60" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-32 rounded-full bg-white/85 border border-indigo-100" />
            <div className="h-9 w-36 rounded-full bg-indigo-200/70" />
          </div>
        </div>
      </div>

      <div className="h-10 w-96 max-w-full rounded-full bg-white/85 border border-indigo-100" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="h-24 rounded-2xl border border-indigo-100/80 bg-white/85" />
        <div className="h-24 rounded-2xl border border-indigo-100/80 bg-white/85" />
        <div className="h-24 rounded-2xl border border-indigo-100/80 bg-white/85" />
        <div className="h-24 rounded-2xl bg-gradient-to-br from-[#2563EB]/25 via-[#6D28D9]/25 to-[#C026D3]/25" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="h-72 rounded-[20px] border border-indigo-100/80 bg-white/85" />
        <div className="h-72 rounded-[20px] border border-indigo-100/80 bg-white/85" />
      </div>
    </div>
  );
}

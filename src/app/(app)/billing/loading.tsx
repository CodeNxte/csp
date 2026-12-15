export default function BillingLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1400px] space-y-6 px-4 sm:px-5 lg:px-6 py-6 animate-pulse"
      role="status"
      aria-label="Loading Billing"
    >
      <div className="text-center space-y-2">
        <div className="mx-auto h-8 w-64 rounded-xl bg-indigo-100/80" />
        <div className="mx-auto h-4 w-96 max-w-full rounded-full bg-indigo-50" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="rounded-[20px] border border-white/90 bg-white/85 backdrop-blur-md p-7 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-5 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="h-6 w-28 rounded-full bg-indigo-100/80" />
              <div className="h-10 w-36 rounded-xl bg-indigo-100/70" />
              <div className="h-4 w-full rounded-full bg-indigo-50" />
              <div className="space-y-2 pt-2">
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="h-4 w-3/4 rounded-full bg-indigo-50/70" />
                ))}
              </div>
            </div>
            <div className="h-11 w-full rounded-full bg-indigo-200/80 mt-6" />
          </div>
        ))}
      </div>
    </div>
  );
}

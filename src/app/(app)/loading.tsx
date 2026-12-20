import { PageSkeleton } from "@/components/ui/LoadingSkeleton";

export default function WorkspaceLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5" role="status" aria-label="Loading workspace">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAF3FF]">
        <div className="h-full w-2/5 rounded-full bg-brand-gradient animate-pulse" />
      </div>
      <PageSkeleton />
    </div>
  );
}
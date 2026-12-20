import { PageSkeleton } from "@/components/ui/LoadingSkeleton";

export default function RouteLoading() {
  return (
    <div role="status" aria-label="Loading achievements">
      <PageSkeleton />
    </div>
  );
}

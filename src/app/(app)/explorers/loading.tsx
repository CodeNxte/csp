import { PageSkeleton } from "@/components/ui/LoadingSkeleton";

export default function RouteLoading() {
  return (
    <div role="status" aria-label="Loading explorers">
      <PageSkeleton />
    </div>
  );
}

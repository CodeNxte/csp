import { PageSkeleton } from "@/components/ui/LoadingSkeleton";

export default function RouteLoading() {
  return (
    <div role="status" aria-label="Loading mentor">
      <PageSkeleton />
    </div>
  );
}

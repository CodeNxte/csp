import { PageSkeleton } from "@/components/ui/LoadingSkeleton";

export default function RouteLoading() {
  return (
    <div role="status" aria-label="Loading leaderboard">
      <PageSkeleton />
    </div>
  );
}

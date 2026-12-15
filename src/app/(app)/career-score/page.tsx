import CareerScorePage from "@/features/workspace/CareerScorePage";

/**
 * Top-level Career Score route (`/career-score`).
 * Rendered inside the protected `(app)` group so it shares the AppShell
 * (Sidebar + Topbar) and auth gate with the other workspace pages.
 */
export default function Page() {
  return <CareerScorePage />;
}

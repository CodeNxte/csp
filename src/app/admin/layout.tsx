import { AdminGate } from "@/components/admin-gate";

/** Standalone admin layout (Server Component); the gate runs on the client. */
export default function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  return <AdminGate>{children}</AdminGate>;
}

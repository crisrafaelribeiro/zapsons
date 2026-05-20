import { createFileRoute } from "@tanstack/react-router";
import { AdminGate } from "@/components/AdminGate";
import { AdminShell } from "@/components/AdminShell";

export const Route = createFileRoute("/_authenticated/admin")({
  component: () => (
    <AdminGate>
      <AdminShell />
    </AdminGate>
  ),
});

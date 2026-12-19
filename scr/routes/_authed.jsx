import { Outlet, createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AppShell from "@/components/layout/AppShell";
import { seedOBeccoMenu } from "@/lib/seedOBeccoMenu";
import { seedBeverageCosts } from "@/lib/seedBeverageCosts";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const queryClient = useQueryClient();

  useEffect(() => {
    seedBeverageCosts()
      .then(({ updated, created }) => {
        if (updated > 0 || created > 0) queryClient.invalidateQueries({ queryKey: ["products"] });
      })
      .catch((error) => console.error("Falha ao cadastrar custos das bebidas:", error));

    seedOBeccoMenu()
      .then(({ created }) => {
        if (created > 0) queryClient.invalidateQueries({ queryKey: ["products"] });
      })
      .catch((error) => console.error("Falha ao cadastrar o cardápio do O Beco:", error));
  }, [queryClient]);

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
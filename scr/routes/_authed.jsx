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
    let cancelled = false;

    async function syncCatalogs() {
      try {
        // Serializa as gravações: ambas atualizam o mesmo JSON no Blob.
        // Executá-las em paralelo podia fazer uma sobrescrever a outra.
        await seedBeverageCosts();
        const menuResult = await seedOBeccoMenu();

        if (!cancelled) {
          await queryClient.invalidateQueries({ queryKey: ["products"] });
          console.info("Catálogo sincronizado com sucesso.", menuResult);
        }
      } catch (error) {
        console.error("Falha ao sincronizar os cadastros do sistema:", error);
      }
    }

    syncCatalogs();
    return () => {
      cancelled = true;
    };
  }, [queryClient]);

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
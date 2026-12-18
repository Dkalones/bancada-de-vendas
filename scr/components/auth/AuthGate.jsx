import { redirect } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { authQuery } from "@/lib/AuthContext";

/**
 * Trava de login do layout `src/routes/_authed.jsx`: sem sessão local, manda para /login.
 */
export async function requireSignedIn({ context, location }) {
  const { user } = await context.queryClient.fetchQuery({ ...authQuery, staleTime: 0 });
  if (user) return { user };
  throw redirect({ to: "/login", search: { returnTo: location.href }, reloadDocument: true });
}

export function AuthGateError({ error }) {
  return <DefaultCatchBoundary error={error} />;
}

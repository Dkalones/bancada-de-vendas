import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo } from "react";

import { endLocalSession, getLocalSession } from "@/lib/localAuth";

/**
 * O visitante, resolvido uma vez por carregamento de página e guardado no QueryClient
 * do router. O login agora é local (usuário e senha, ver src/lib/localAuth.js).
 * Resolve para `{ user, error }`: sem sessão, `{ user: null, error: null }`.
 */
export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => ({ user: getLocalSession(), error: null }),
  staleTime: Infinity,
  retry: false,
});

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);

  const value = useMemo(
    () => ({
      user: data?.user ?? null,
      isAuthenticated: !!data?.user,
      isLoadingAuth: isPending,
      authError: data?.error ?? (error ? { type: "unknown", message: error.message ?? "Failed to load session" } : null),
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      logout: () => {
        endLocalSession();
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
        window.location.href = "/login";
      },
      navigateToLogin: () => {
        window.location.href = "/login";
      },
    }),
    [data, error, isPending, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

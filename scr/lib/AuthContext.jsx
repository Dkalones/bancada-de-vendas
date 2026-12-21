import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo } from "react";
import { currentUserFn, logoutFn } from "@/api/auth";

export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: () => currentUserFn(),
  staleTime: 0,
  retry: false,
});

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);
  const value = useMemo(() => ({
    user: data ?? null,
    isAuthenticated: !!data,
    isLoadingAuth: isPending,
    authError: error ? { type: "unknown", message: error.message ?? "Falha ao verificar sessão." } : null,
    refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
    logout: async () => {
      await logoutFn();
      queryClient.setQueryData(authQuery.queryKey, null);
      queryClient.clear();
      window.location.href = "/login";
    },
    navigateToLogin: () => { window.location.href = "/login"; },
  }), [data, error, isPending, queryClient]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

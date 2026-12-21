import { createServerFn, createMiddleware } from "@tanstack/react-start";

export const authMiddleware = createMiddleware().server(async ({ next }) => {
  const { readSession } = await import("@/api/session.server");
  const session = readSession();
  if (!session) throw new Error("Sessão expirada. Entre novamente.");
  return next({ context: { session } });
});

export const loginFn = createServerFn({ method: "POST" })
  .validator((input) => input)
  .handler(async ({ data }) => {
    const { env } = await import("cloudflare:workers");
    const { verifyLogin, createSession } = await import("@/api/session.server");
    if (!verifyLogin(data?.username, data?.password)) {
      return { success: false, message: "Usuário ou senha incorretos." };
    }
    createSession(env.BANCADA_LOGIN_USER);
    return { success: true, user: { id: "admin", username: env.BANCADA_LOGIN_USER, full_name: env.BANCADA_LOGIN_NAME || "Administrador", role: "admin" } };
  });

export const currentUserFn = createServerFn({ method: "GET" }).handler(async () => {
  const { readSession } = await import("@/api/session.server");
  return readSession();
});

export const logoutFn = createServerFn({ method: "POST" }).handler(async () => {
  const { clearSession } = await import("@/api/session.server");
  clearSession();
  return { success: true };
});

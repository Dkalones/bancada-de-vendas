import { createServerFn, createMiddleware } from "@tanstack/react-start";
import { env } from "cloudflare:workers";
import { readSession, verifyLogin, createSession, clearSession } from "@/api/session.server";

export const authMiddleware = createMiddleware().server(async ({ next }) => {
  const session = readSession();
  if (!session) throw new Error("Sessão expirada. Entre novamente.");
  return next({ context: { session } });
});

export const loginFn = createServerFn({ method: "POST" })
  .validator((input) => input)
  .handler(async ({ data }) => {
    if (!verifyLogin(data?.username, data?.password)) {
      return { success: false, message: "Usuário ou senha incorretos." };
    }
    createSession(env.BANCADA_LOGIN_USER);
    return { success: true, user: { id: "admin", username: env.BANCADA_LOGIN_USER, full_name: env.BANCADA_LOGIN_NAME || "Administrador", role: "admin" } };
  });

export const currentUserFn = createServerFn({ method: "GET" }).handler(async () => readSession());

export const logoutFn = createServerFn({ method: "POST" }).handler(async () => {
  clearSession();
  return { success: true };
});

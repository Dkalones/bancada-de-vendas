import { createHmac, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

const COOKIE = "__Host-bancada-session";
const SESSION_SECONDS = 60 * 60 * 12;

function secret() {
  const value = process.env.BANCADA_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("BANCADA_SESSION_SECRET precisa ter pelo menos 32 caracteres.");
  return value;
}

function sign(value) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function verifyLogin(username, password) {
  const expectedUser = process.env.BANCADA_LOGIN_USER;
  const expectedPassword = process.env.BANCADA_LOGIN_PASSWORD;
  if (!expectedUser || !expectedPassword) throw new Error("Credenciais do login não configuradas na Vercel.");
  return safeEqual(String(username || "").trim().toLowerCase(), expectedUser.toLowerCase())
    && safeEqual(String(password || ""), expectedPassword);
}

export function createSession(username) {
  const payload = Buffer.from(JSON.stringify({
    sub: username,
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
  })).toString("base64url");
  const token = payload + "." + sign(payload);
  setCookie(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export function clearSession() {
  deleteCookie(COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export function readSession() {
  const token = getCookie(COOKIE);
  if (!token || typeof token !== "string") return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  if (!safeEqual(sign(payload), signature)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data?.sub || !Number.isFinite(data.exp) || data.exp <= Math.floor(Date.now() / 1000)) return null;
    if (data.sub !== process.env.BANCADA_LOGIN_USER) return null;
    return { id: "admin", username: data.sub, full_name: "Vaniele", role: "admin" };
  } catch {
    return null;
  }
}

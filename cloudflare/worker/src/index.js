const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, no-cache, must-revalidate",
  "x-content-type-options": "nosniff",
};
const COOKIE = "bancada_session";
const SESSION_SECONDS = 60 * 60 * 12;
const COLLECTIONS = new Set(["Product", "StockItem", "StockMovement", "Table", "Order", "Customer", "CashSession", "User"]);
const encoder = new TextEncoder();

function response(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...extraHeaders } });
}
function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function decodeBase64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
function constantTimeEqual(a, b) {
  const left = encoder.encode(String(a));
  const right = encoder.encode(String(b));
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i += 1) mismatch |= left[i] ^ right[i];
  return mismatch === 0;
}
function cookieValue(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return null;
}
function cookieHeader(token, maxAge = SESSION_SECONDS) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}
async function createSession(username, secret) {
  const payload = base64url(encoder.encode(JSON.stringify({ sub: username, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })));
  return `${payload}.${await sign(payload, secret)}`;
}
async function readSession(request, env) {
  const token = cookieValue(request, COOKIE);
  if (!token || !env.BANCADA_SESSION_SECRET || env.BANCADA_SESSION_SECRET.length < 32) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  if (!constantTimeEqual(await sign(payload, env.BANCADA_SESSION_SECRET), signature)) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(decodeBase64url(payload)));
    if (data.sub !== env.BANCADA_LOGIN_USER || !Number.isFinite(data.exp) || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return { id: "admin", username: data.sub, full_name: env.BANCADA_LOGIN_NAME || "Administrador", role: "admin" };
  } catch {
    return null;
  }
}
function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}
function validCollection(value) {
  return typeof value === "string" && COLLECTIONS.has(value);
}
function validRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) && typeof value.id === "string" && value.id.length > 0;
}
function matches(record, criteria = {}) {
  return Object.entries(criteria).every(([key, expected]) => {
    const actual = record[key];
    if (expected && typeof expected === "object" && !Array.isArray(expected)) {
      if ("$in" in expected && !expected.$in.includes(actual)) return false;
      if ("$gte" in expected && !(actual >= expected.$gte)) return false;
      if ("$gt" in expected && !(actual > expected.$gt)) return false;
      if ("$lte" in expected && !(actual <= expected.$lte)) return false;
      if ("$lt" in expected && !(actual < expected.$lt)) return false;
      if ("$ne" in expected && actual === expected.$ne) return false;
      return true;
    }
    return actual === expected;
  });
}
function sortRecords(records, sort) {
  if (!sort) return records;
  const descending = String(sort).startsWith("-");
  const key = descending ? String(sort).slice(1) : String(sort);
  return records.sort((a, b) => {
    const left = a[key], right = b[key];
    if (left == null && right == null) return 0;
    if (left == null) return 1;
    if (right == null) return -1;
    const result = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right), "pt-BR", { numeric: true, sensitivity: "base" });
    return descending ? -result : result;
  });
}
async function readCollection(env, collection) {
  const result = await env.DB.prepare("SELECT data FROM records WHERE collection = ? ORDER BY created_at ASC").bind(collection).all();
  return (result.results || []).map((row) => JSON.parse(row.data));
}
function normalizeRecord(record, now) {
  return { ...record, created_at: record.created_at || now, updated_at: now };
}
function upsertStatement(env, collection, record, now) {
  const normalized = normalizeRecord(record, now);
  return env.DB.prepare(
    "INSERT INTO records (collection, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  ).bind(collection, normalized.id, JSON.stringify(normalized), normalized.created_at, now);
}
async function handleAuth(request, env, path) {
  if (path === "/api/auth/login" && request.method === "POST") {
    if (!sameOrigin(request)) return response({ error: "Origem não permitida." }, 403);
    const body = await request.json();
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");
    if (!env.BANCADA_LOGIN_USER || !env.BANCADA_LOGIN_PASSWORD || !env.BANCADA_SESSION_SECRET || env.BANCADA_SESSION_SECRET.length < 32) {
      return response({ error: "Login não configurado no Worker. Configure os secrets de acesso." }, 503);
    }
    const valid = constantTimeEqual(username.toLowerCase(), env.BANCADA_LOGIN_USER.toLowerCase()) && constantTimeEqual(password, env.BANCADA_LOGIN_PASSWORD);
    if (!valid) return response({ success: false, message: "Usuário ou senha incorretos." }, 401);
    const token = await createSession(env.BANCADA_LOGIN_USER, env.BANCADA_SESSION_SECRET);
    return response({ success: true, user: { id: "admin", username: env.BANCADA_LOGIN_USER, full_name: env.BANCADA_LOGIN_NAME || "Administrador", role: "admin" } }, 200, { "set-cookie": cookieHeader(token) });
  }
  if (path === "/api/auth/me" && request.method === "GET") {
    const user = await readSession(request, env);
    return user ? response(user) : response(null, 200);
  }
  if (path === "/api/auth/logout" && request.method === "POST") {
    if (!sameOrigin(request)) return response({ error: "Origem não permitida." }, 403);
    return response({ success: true }, 200, { "set-cookie": cookieHeader("", 0) });
  }
  return null;
}
async function handleCollection(request, env, url, parts) {
  if (parts[0] !== "v1" || parts[1] !== "collections" || !validCollection(parts[2])) return response({ error: "Rota ou coleção inválida." }, 404);
  const collection = parts[2];
  const id = parts[3];
  const action = parts[4];

  if (request.method === "GET" && !id) {
    let records = await readCollection(env, collection);
    const filter = url.searchParams.get("filter");
    if (filter) records = records.filter((item) => matches(item, JSON.parse(filter)));
    records = sortRecords(records, url.searchParams.get("sort"));
    const limit = Number(url.searchParams.get("limit"));
    if (Number.isInteger(limit) && limit > 0) records = records.slice(0, limit);
    return response({ records });
  }
  if (request.method === "GET" && id) {
    const row = await env.DB.prepare("SELECT data FROM records WHERE collection = ? AND id = ?").bind(collection, id).first();
    return row ? response({ record: JSON.parse(row.data) }) : response({ record: null }, 404);
  }
  if (request.method === "POST" && action === "batch") {
    if (!sameOrigin(request)) return response({ error: "Origem não permitida." }, 403);
    const input = await request.json();
    const updates = Array.isArray(input?.updates) ? input.updates : [];
    const creates = Array.isArray(input?.creates) ? input.creates : [];
    if (updates.length + creates.length > 80 || !updates.every((item) => item && typeof item.id === "string" && item.changes && typeof item.changes === "object") || !creates.every(validRecord)) {
      return response({ error: "Lote inválido ou acima do limite de 80 alterações." }, 400);
    }
    const now = new Date().toISOString();
    const statements = [];
    for (const item of updates) {
      const existing = await env.DB.prepare("SELECT data FROM records WHERE collection = ? AND id = ?").bind(collection, item.id).first();
      if (!existing) continue;
      const previous = JSON.parse(existing.data);
      statements.push(upsertStatement(env, collection, { ...previous, ...item.changes, id: item.id, created_at: previous.created_at }, now));
    }
    for (const item of creates) statements.push(upsertStatement(env, collection, item, now));
    if (statements.length) await env.DB.batch(statements);
    return response({ success: true, updated: updates.length, created: creates.length });
  }
  if (request.method === "POST" && !id) {
    if (!sameOrigin(request)) return response({ error: "Origem não permitida." }, 403);
    const input = await request.json();
    const items = Array.isArray(input) ? input : [input];
    if (items.length > 80 || !items.every(validRecord)) return response({ error: "Registros inválidos ou lote acima de 80 itens." }, 400);
    const now = new Date().toISOString();
    if (items.length) await env.DB.batch(items.map((item) => upsertStatement(env, collection, item, now)));
    return response({ records: items.map((item) => normalizeRecord(item, now)) }, 201);
  }
  if (request.method === "PUT" && id) {
    if (!sameOrigin(request)) return response({ error: "Origem não permitida." }, 403);
    const input = await request.json();
    if (!input || typeof input !== "object" || Array.isArray(input)) return response({ error: "Corpo inválido." }, 400);
    const current = await env.DB.prepare("SELECT data FROM records WHERE collection = ? AND id = ?").bind(collection, id).first();
    if (!current) return response({ error: "Registro não encontrado." }, 404);
    const previous = JSON.parse(current.data);
    const updated = { ...previous, ...input, id, created_at: previous.created_at, updated_at: new Date().toISOString() };
    await env.DB.prepare("UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?").bind(JSON.stringify(updated), updated.updated_at, collection, id).run();
    return response({ record: updated });
  }
  if (request.method === "DELETE" && id) {
    if (!sameOrigin(request)) return response({ error: "Origem não permitida." }, 403);
    const result = await env.DB.prepare("DELETE FROM records WHERE collection = ? AND id = ?").bind(collection, id).run();
    return response({ success: result.meta?.changes > 0 });
  }
  return response({ error: "Método não permitido." }, 405);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204 });
    try {
      if (url.pathname === "/health" && request.method === "GET") {
        const result = await env.DB.prepare("SELECT 1 AS ok").first();
        return response({ ok: result?.ok === 1, database: "Cloudflare D1" });
      }
      const authResponse = await handleAuth(request, env, url.pathname);
      if (authResponse) return authResponse;

      if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/v1/")) {
        const user = await readSession(request, env);
        if (!user) return response({ error: "Sessão expirada. Entre novamente." }, 401);
        if (url.pathname === "/api/database" && request.method === "GET") {
          const data = {};
          for (const collection of COLLECTIONS) data[collection] = await readCollection(env, collection);
          return response(data);
        }
        if (url.pathname === "/api/database" && request.method === "PUT") {
          if (!sameOrigin(request)) return response({ error: "Origem não permitida." }, 403);
          const input = await request.json();
          if (!input || typeof input !== "object" || Array.isArray(input)) return response({ error: "Formato de dados inválido." }, 400);
          const statements = [];
          const now = new Date().toISOString();
          for (const collection of COLLECTIONS) {
            if (!Array.isArray(input[collection])) continue;
            if (input[collection].length > 80) return response({ error: "Importação limitada a 80 registros por coleção. Use a API de lotes." }, 413);
            const records = input[collection];
            if (!records.every(validRecord)) return response({ error: "Registro inválido na coleção " + collection }, 400);
            statements.push(env.DB.prepare("DELETE FROM records WHERE collection = ?").bind(collection));
            statements.push(...records.map((record) => upsertStatement(env, collection, record, now)));
          }
          for (let i = 0; i < statements.length; i += 80) await env.DB.batch(statements.slice(i, i + 80));
          return response({ success: true, updatedAt: now });
        }
        const parts = url.pathname.split("/").filter(Boolean);
        if (parts[0] === "v1") return await handleCollection(request, env, url, parts);
      }
      if (env.ASSETS) {
        const assetResponse = await env.ASSETS.fetch(request);
        if (assetResponse.status !== 404) return assetResponse;
        const fallback = new Request(new URL("/index.html", request.url), request);
        return env.ASSETS.fetch(fallback);
      }
      return response({ error: "Rota não encontrada." }, 404);
    } catch (error) {
      return response({ error: "Falha ao processar a solicitação.", detail: env.ENVIRONMENT === "development" ? String(error?.stack || error) : undefined }, 500);
    }
  },
};

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const COLLECTIONS = new Set(["Product", "StockItem", "StockMovement", "Table", "Order", "Customer", "CashSession", "User"]);

function response(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function authorized(request, env) {
  const expected = env.BANCADA_API_SECRET;
  const supplied = request.headers.get("authorization") || "";
  if (!expected || !supplied.startsWith("Bearer ")) return false;
  const actual = supplied.slice(7);
  if (actual.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < actual.length; i += 1) mismatch |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return mismatch === 0;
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
    const result = typeof left === "number" && typeof right === "number"
      ? left - right
      : String(left).localeCompare(String(right), "pt-BR", { numeric: true, sensitivity: "base" });
    return descending ? -result : result;
  });
}

async function readCollection(env, collection) {
  const result = await env.DB.prepare(
    "SELECT data FROM records WHERE collection = ? ORDER BY created_at ASC"
  ).bind(collection).all();
  return (result.results || []).map((row) => JSON.parse(row.data));
}

async function writeRecord(env, collection, record) {
  const now = new Date().toISOString();
  const createdAt = record.created_at || now;
  const normalized = { ...record, created_at: createdAt, updated_at: now };
  await env.DB.prepare(
    "INSERT INTO records (collection, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  ).bind(collection, normalized.id, JSON.stringify(normalized), createdAt, now).run();
  return normalized;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204 });
    if (!authorized(request, env)) return response({ error: "Não autorizado." }, 401);

    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean);

    try {
      if (request.method === "GET" && url.pathname === "/health") {
        const result = await env.DB.prepare("SELECT 1 AS ok").first();
        return response({ ok: result?.ok === 1, database: "bancada" });
      }

      if (parts[0] !== "v1" || parts[1] !== "collections" || !validCollection(parts[2])) {
        return response({ error: "Rota ou coleção inválida." }, 404);
      }

      const collection = parts[2];
      const id = parts[3];

      if (request.method === "GET" && !id) {
        let records = await readCollection(env, collection);
        const criteriaParam = url.searchParams.get("filter");
        if (criteriaParam) records = records.filter((item) => matches(item, JSON.parse(criteriaParam)));
        records = sortRecords(records, url.searchParams.get("sort"));
        const limit = Number(url.searchParams.get("limit"));
        if (Number.isInteger(limit) && limit > 0) records = records.slice(0, limit);
        return response({ records });
      }

      if (request.method === "GET" && id) {
        const row = await env.DB.prepare(
          "SELECT data FROM records WHERE collection = ? AND id = ?"
        ).bind(collection, id).first();
        return row ? response({ record: JSON.parse(row.data) }) : response({ record: null }, 404);
      }

      if (request.method === "POST" && !id) {
        const input = await request.json();
        const items = Array.isArray(input) ? input : [input];
        if (!items.every(validRecord)) return response({ error: "Registro inválido: cada item precisa ter id textual." }, 400);
        const now = new Date().toISOString();
        const statements = items.map((item) => {
          const createdAt = item.created_at || now;
          const normalized = { ...item, created_at: createdAt, updated_at: now };
          return env.DB.prepare(
            "INSERT INTO records (collection, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
          ).bind(collection, normalized.id, JSON.stringify(normalized), createdAt, now);
        });
        if (statements.length) await env.DB.batch(statements);
        return response({ records: items.map((item) => ({ ...item, created_at: item.created_at || now, updated_at: now })) }, 201);
      }

      if (request.method === "PUT" && id) {
        const input = await request.json();
        if (!input || typeof input !== "object" || Array.isArray(input)) return response({ error: "Corpo inválido." }, 400);
        const current = await env.DB.prepare(
          "SELECT data FROM records WHERE collection = ? AND id = ?"
        ).bind(collection, id).first();
        if (!current) return response({ error: "Registro não encontrado." }, 404);
        const previous = JSON.parse(current.data);
        const updated = { ...previous, ...input, id, created_at: previous.created_at, updated_at: new Date().toISOString() };
        await env.DB.prepare(
          "UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?"
        ).bind(JSON.stringify(updated), updated.updated_at, collection, id).run();
        return response({ record: updated });
      }

      if (request.method === "DELETE" && id) {
        const result = await env.DB.prepare(
          "DELETE FROM records WHERE collection = ? AND id = ?"
        ).bind(collection, id).run();
        return response({ success: result.meta?.changes > 0 });
      }

      return response({ error: "Método não permitido." }, 405);
    } catch (error) {
      return response({ error: "Falha ao consultar o banco.", detail: env.ENVIRONMENT === "development" ? String(error) : undefined }, 500);
    }
  },
};

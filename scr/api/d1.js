import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/api/auth";

const COLLECTIONS = new Set(["Product", "StockItem", "StockMovement", "Table", "Order", "Customer", "CashSession", "User"]);
function validateCollection(collection) {
  if (!COLLECTIONS.has(collection)) throw new Error("Coleção inválida.");
}
function matches(record, criteria = {}) {
  return Object.entries(criteria || {}).every(([key, expected]) => {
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
async function readCollection(collection, DB) {
  const result = await DB.prepare("SELECT data FROM records WHERE collection = ? ORDER BY created_at ASC").bind(collection).all();
  return (result.results || []).map((row) => JSON.parse(row.data));
}
function normalize(record, now) {
  if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("Registro inválido.");
  const id = String(record.id || "");
  if (!id) throw new Error("Cada registro precisa ter um ID.");
  return { ...record, id, created_at: record.created_at || now, updated_at: now };
}
function upsertStatement(collection, record, now, DB) {
  const item = normalize(record, now);
  return DB.prepare(
    "INSERT INTO records (collection, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  ).bind(collection, item.id, JSON.stringify(item), item.created_at, now);
}

export const d1OperationFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input) => input)
  .handler(async ({ data }) => {
    const { env } = await import("cloudflare:workers");
    const { operation, collection } = data || {};
    validateCollection(collection);
    const now = new Date().toISOString();

    if (operation === "list" || operation === "filter" || operation === "count") {
      let records = await readCollection(collection, env.DB);
      if (operation === "filter" || operation === "count") records = records.filter((item) => matches(item, data.criteria || {}));
      if (operation === "count") return { count: records.length };
      records = sortRecords(records, data.options?.sort || data.options?.order);
      const limit = Number(data.options?.limit);
      if (Number.isInteger(limit) && limit > 0) records = records.slice(0, limit);
      return { records };
    }

    if (operation === "get") {
      const row = await env.DB.prepare("SELECT data FROM records WHERE collection = ? AND id = ?").bind(collection, String(data.id)).first();
      return { record: row ? JSON.parse(row.data) : null };
    }

    if (operation === "create" || operation === "createMany") {
      const inputs = operation === "create" ? [data.record] : data.records;
      if (!Array.isArray(inputs) || inputs.length > 80) throw new Error("Lote inválido: limite de 80 registros.");
      const records = inputs.map((record) => normalize(record, now));
      if (records.length) await env.DB.batch(records.map((record) => upsertStatement(collection, record, now, env.DB)));
      return { records };
    }

    if (operation === "applyBatch") {
      const updates = Array.isArray(data.updates) ? data.updates : [];
      const creates = Array.isArray(data.creates) ? data.creates : [];
      if (updates.length + creates.length > 80) throw new Error("Lote acima do limite de 80 alterações.");
      const statements = [];
      const updated = [];
      for (const change of updates) {
        if (!change || typeof change.id !== "string" || !change.changes || typeof change.changes !== "object") throw new Error("Atualização inválida.");
        const row = await env.DB.prepare("SELECT data FROM records WHERE collection = ? AND id = ?").bind(collection, change.id).first();
        if (!row) continue;
        const previous = JSON.parse(row.data);
        const record = normalize({ ...previous, ...change.changes, id: change.id, created_at: previous.created_at }, now);
        statements.push(upsertStatement(collection, record, now, env.DB));
        updated.push(record);
      }
      const created = creates.map((record) => normalize(record, now));
      statements.push(...created.map((record) => upsertStatement(collection, record, now, env.DB)));
      if (statements.length) await env.DB.batch(statements);
      return { updated, created };
    }

    if (operation === "update") {
      const id = String(data.id);
      const row = await env.DB.prepare("SELECT data FROM records WHERE collection = ? AND id = ?").bind(collection, id).first();
      if (!row) throw new Error("Registro não encontrado.");
      const previous = JSON.parse(row.data);
      const record = normalize({ ...previous, ...(data.changes || {}), id, created_at: previous.created_at }, now);
      await env.DB.prepare("UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?").bind(JSON.stringify(record), now, collection, id).run();
      return { record };
    }

    if (operation === "delete") {
      const result = await env.DB.prepare("DELETE FROM records WHERE collection = ? AND id = ?").bind(collection, String(data.id)).run();
      return { success: result.meta?.changes > 0 };
    }

    throw new Error("Operação D1 não reconhecida.");
  });

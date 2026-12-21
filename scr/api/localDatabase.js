import { d1OperationFn } from "@/api/d1.server";

const STORAGE_PREFIX = "bancada_vendas_v1:";
const MIGRATION_KEY = "bancada_d1_migrated_v1";
const ENTITY_NAMES = ["Product", "StockItem", "StockMovement", "Table", "Order", "Customer", "CashSession", "User"];

function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `reg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
async function operate(operation, collection, payload = {}) {
  return d1OperationFn({ data: { operation, collection, ...payload } });
}
function dispatchChanged(collection) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("bancada:data-changed", { detail: { collection } }));
  }
}

// Migra registros legados do localStorage para o D1 sem apagar a cópia local.
// A operação usa UPSERT por ID, então pode ser repetida sem duplicar registros.
let migrationPromise;
async function migrateLocalDataToD1() {
  if (typeof window === "undefined" || window.localStorage.getItem(MIGRATION_KEY) === "true") return;
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (!key?.startsWith(STORAGE_PREFIX)) continue;
    const collection = key.slice(STORAGE_PREFIX.length);
    if (!ENTITY_NAMES.includes(collection)) continue;
    let records;
    try { records = JSON.parse(window.localStorage.getItem(key) || "null"); } catch { continue; }
    if (!Array.isArray(records) || !records.length) continue;
    for (let offset = 0; offset < records.length; offset += 80) {
      const chunk = records.slice(offset, offset + 80)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({ ...item, id: String(item.id || makeId()) }));
      if (chunk.length) await operate("createMany", collection, { records: chunk });
    }
  }
  window.localStorage.setItem(MIGRATION_KEY, "true");
}
async function ensureMigration() {
  if (!migrationPromise) {
    migrationPromise = migrateLocalDataToD1().catch((error) => {
      migrationPromise = undefined;
      throw error;
    });
  }
  return migrationPromise;
}

let initialStockPromise;
async function ensureInitialStock() {
  if (!initialStockPromise) {
    initialStockPromise = (async () => {
      const result = await operate("list", "StockItem", { options: { limit: 5000 } });
      const names = new Set((result.records || []).map((item) => String(item.name || "").trim().toLocaleLowerCase("pt-BR")));
      const initial = [
        ["Polpa de manga", 7], ["Polpa de acerola", 7],
        ["Polpa de graviola", 7.5], ["Polpa de cajá", 7],
      ];
      const creates = initial.filter(([name]) => !names.has(name.toLocaleLowerCase("pt-BR"))).map(([name, unit_cost]) => ({
        id: `seed-pulp-stock-${name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
        name, category: "Bebidas", unit: "pct", quantity: 0, min_quantity: 0, unit_cost, supplier: "",
      }));
      if (creates.length) {
        await operate("createMany", "StockItem", { records: creates });
        dispatchChanged("StockItem");
      }
    })().catch((error) => {
      initialStockPromise = undefined;
      throw error;
    });
  }
  return initialStockPromise;
}
async function ready(collection) {
  await ensureMigration();
  if (collection === "StockItem") await ensureInitialStock();
}

function createEntity(collection) {
  return {
    async list(options = {}) {
      await ready(collection);
      const result = await operate("list", collection, { options });
      return result.records || [];
    },
    async filter(criteria = {}, options = {}) {
      await ready(collection);
      const result = await operate("filter", collection, { criteria, options });
      return result.records || [];
    },
    async get(id) {
      await ready(collection);
      const result = await operate("get", collection, { id: String(id) });
      return result.record || null;
    },
    async create(data = {}) {
      await ready(collection);
      const now = new Date().toISOString();
      const record = { ...data, id: String(data.id || makeId()), created_at: data.created_at || now, updated_at: now };
      const result = await operate("create", collection, { record });
      dispatchChanged(collection);
      return result.records?.[0] || record;
    },
    async createMany(items = []) {
      await ready(collection);
      if (!Array.isArray(items) || !items.length) return [];
      const now = new Date().toISOString();
      const created = items.map((data = {}) => ({ ...data, id: String(data.id || makeId()), created_at: data.created_at || now, updated_at: now }));
      for (let offset = 0; offset < created.length; offset += 80) {
        await operate("createMany", collection, { records: created.slice(offset, offset + 80) });
      }
      dispatchChanged(collection);
      return created;
    },
    async applyBatch({ updates = [], creates = [] } = {}) {
      await ready(collection);
      if (!Array.isArray(updates) || !Array.isArray(creates)) throw new Error("Lote de alterações inválido.");
      if (!updates.length && !creates.length) return { updated: [], created: [] };
      const now = new Date().toISOString();
      const normalizedCreates = creates.map((data = {}) => ({ ...data, id: String(data.id || makeId()), created_at: data.created_at || now, updated_at: now }));
      const updated = [];
      let updateOffset = 0;
      let createOffset = 0;
      while (updateOffset < updates.length || createOffset < normalizedCreates.length) {
        const updateChunk = updates.slice(updateOffset, updateOffset + 80);
        updateOffset += updateChunk.length;
        const createChunk = normalizedCreates.slice(createOffset, createOffset + (80 - updateChunk.length));
        createOffset += createChunk.length;
        const result = await operate("applyBatch", collection, { updates: updateChunk, creates: createChunk });
        updated.push(...(result.updated || []));
      }
      dispatchChanged(collection);
      return { updated, created: normalizedCreates };
    },
    async updateMany(updates = []) {
      const result = await this.applyBatch({ updates });
      return result.updated;
    },
    async update(id, changes = {}) {
      await ready(collection);
      const result = await operate("update", collection, { id: String(id), changes });
      dispatchChanged(collection);
      return result.record;
    },
    async delete(id) {
      await ready(collection);
      const result = await operate("delete", collection, { id: String(id) });
      if (result.success) dispatchChanged(collection);
      return result;
    },
    async count(criteria = {}) {
      await ready(collection);
      const result = await operate("count", collection, { criteria });
      return result.count || 0;
    },
  };
}

const entities = Object.fromEntries(ENTITY_NAMES.map((name) => [name, createEntity(name)]));

async function uploadFile(input) {
  const file = input?.file || input;
  if (!file || typeof FileReader === "undefined") throw new Error("Envie um arquivo válido pelo navegador.");
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
  return { file_url: dataUrl, name: file.name || "arquivo", size: file.size || 0, type: file.type || "" };
}

export const db = { entities, integrations: { Core: { UploadFile: uploadFile } } };
export default db;

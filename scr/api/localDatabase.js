const STORAGE_PREFIX = "bancada_vendas_v1:";
const memoryStore = new Map();

function storageAvailable() {
  return typeof window !== "undefined" && !!window.localStorage;
}

function readCollection(name) {
  if (!storageAvailable()) return memoryStore.get(name) || [];
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + name);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCollection(name, records) {
  if (!storageAvailable()) {
    memoryStore.set(name, records);
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_PREFIX + name, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent("bancada:data-changed", { detail: { collection: name } }));
  } catch (error) {
    throw new Error("Não foi possível salvar os dados neste dispositivo. Verifique o espaço disponível no navegador.", { cause: error });
  }
}

function valueMatches(actual, expected) {
  if (expected && typeof expected === "object" && !Array.isArray(expected)) {
    if ("$in" in expected) return expected.$in.includes(actual);
    if ("$gte" in expected && !(actual >= expected.$gte)) return false;
    if ("$gt" in expected && !(actual > expected.$gt)) return false;
    if ("$lte" in expected && !(actual <= expected.$lte)) return false;
    if ("$lt" in expected && !(actual < expected.$lt)) return false;
    if ("$ne" in expected && actual === expected.$ne) return false;
    return true;
  }
  return actual === expected;
}

function matches(record, criteria = {}) {
  return Object.entries(criteria || {}).every(([key, expected]) => valueMatches(record[key], expected));
}

function sortRecords(records, sort) {
  if (!sort) return records;
  const descending = String(sort).startsWith("-");
  const key = descending ? String(sort).slice(1) : String(sort);
  return [...records].sort((a, b) => {
    const left = a[key];
    const right = b[key];
    if (left == null && right == null) return 0;
    if (left == null) return 1;
    if (right == null) return -1;
    const result = typeof left === "number" && typeof right === "number"
      ? left - right
      : String(left).localeCompare(String(right), "pt-BR", { numeric: true, sensitivity: "base" });
    return descending ? -result : result;
  });
}

function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `reg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createEntity(name) {
  return {
    async list(options = {}) {
      const records = sortRecords(readCollection(name), options.sort || options.order);
      return records.slice(0, Number(options.limit) > 0 ? Number(options.limit) : records.length);
    },
    async filter(criteria = {}, options = {}) {
      const records = sortRecords(readCollection(name).filter((item) => matches(item, criteria)), options.sort || options.order);
      return records.slice(0, Number(options.limit) > 0 ? Number(options.limit) : records.length);
    },
    async get(id) {
      return readCollection(name).find((item) => item.id === id) || null;
    },
    async create(data = {}) {
      const records = readCollection(name);
      const now = new Date().toISOString();
      const record = { ...data, id: data.id || makeId(), created_at: data.created_at || now, updated_at: now };
      records.push(record);
      writeCollection(name, records);
      return record;
    },
    async update(id, changes = {}) {
      const records = readCollection(name);
      const index = records.findIndex((item) => item.id === id);
      if (index < 0) throw new Error(`Registro não encontrado em ${name}: ${id}`);
      records[index] = { ...records[index], ...changes, id, updated_at: new Date().toISOString() };
      writeCollection(name, records);
      return records[index];
    },
    async delete(id) {
      const records = readCollection(name);
      const next = records.filter((item) => item.id !== id);
      if (next.length === records.length) return { success: false };
      writeCollection(name, next);
      return { success: true };
    },
    async count(criteria = {}) {
      return readCollection(name).filter((item) => matches(item, criteria)).length;
    },
  };
}

const entityNames = ["Product", "StockItem", "Table", "Order", "Customer", "CashSession", "User"];
const entities = Object.fromEntries(entityNames.map((name) => [name, createEntity(name)]));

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

export const db = {
  auth: {
    isAuthenticated: async () => !!(await import("@/lib/localAuth")).getLocalSession(),
    me: async () => (await import("@/lib/localAuth")).getLocalSession(),
  },
  entities,
  integrations: { Core: { UploadFile: uploadFile } },
};

if (typeof globalThis !== "undefined") globalThis.__B44_DB__ = db;

export const base44 = db;
export default db;

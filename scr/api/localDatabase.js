import { loadCloudDatabase, saveCloudDatabase } from "@/api/blobStorage";

const STORAGE_PREFIX = "bancada_vendas_v1:";
const MIGRATION_KEY = "bancada_blob_migrated_v1";
const ENTITY_NAMES = ["Product", "StockItem", "StockMovement", "Table", "Order", "Customer", "CashSession", "User"];
const memoryStore = new Map();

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

// Migra os dados antigos do localStorage para a nuvem sem apagar registros já existentes.
let migrationPromise;
async function migrateLocalDataToCloud() {
  if (typeof window === "undefined" || window.localStorage.getItem(MIGRATION_KEY) === "true") return;
  const localData = {};
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(STORAGE_PREFIX)) continue;
      const collection = key.slice(STORAGE_PREFIX.length);
      try {
        const parsed = JSON.parse(window.localStorage.getItem(key) || "null");
        if (Array.isArray(parsed) && parsed.length) localData[collection] = parsed;
      } catch {
        // Mantém a informação original no navegador; não migra conteúdo inválido.
      }
    }
    const hasLocalRecords = Object.values(localData).some((records) => records.length > 0);
    if (hasLocalRecords) {
      const cloudData = await loadCloudDatabase();
      const merged = { ...cloudData };
      for (const [collection, localRecords] of Object.entries(localData)) {
        const cloudRecords = Array.isArray(cloudData[collection]) ? cloudData[collection] : [];
        const byId = new Map();
        for (const record of cloudRecords) {
          const key = record?.id != null ? String(record.id) : JSON.stringify(record);
          byId.set(key, record);
        }
        // Em caso de mesmo ID, prevalece o registro local mais recente.
        for (const record of localRecords) {
          const key = record?.id != null ? String(record.id) : JSON.stringify(record);
          byId.set(key, record);
        }
        merged[collection] = [...byId.values()];
      }
      await saveCloudDatabase(merged);
    }
    // Só marca como migrado depois de concluir a gravação com sucesso.
    window.localStorage.setItem(MIGRATION_KEY, "true");
  } catch (error) {
    console.error("Falha ao migrar os dados locais para o Vercel Blob:", error);
    throw error;
  }
}

async function ensureMigration() {
  if (!migrationPromise) {
    migrationPromise = migrateLocalDataToCloud().catch((error) => {
      migrationPromise = undefined;
      throw error;
    });
  }
  return migrationPromise;
}

async function readCollection(name) {
  await ensureMigration();
  const database = await loadCloudDatabase();
  return Array.isArray(database[name]) ? database[name] : [];
}

async function writeCollection(name, records) {
  await ensureMigration();
  const database = await loadCloudDatabase();
  await saveCloudDatabase({ ...database, [name]: records });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("bancada:data-changed", { detail: { collection: name } }));
  }
}

function createEntity(name) {
  return {
    async list(options = {}) {
      const records = sortRecords(await readCollection(name), options.sort || options.order);
      return records.slice(0, Number(options.limit) > 0 ? Number(options.limit) : records.length);
    },
    async filter(criteria = {}, options = {}) {
      const records = sortRecords((await readCollection(name)).filter((item) => matches(item, criteria)), options.sort || options.order);
      return records.slice(0, Number(options.limit) > 0 ? Number(options.limit) : records.length);
    },
    async get(id) {
      return (await readCollection(name)).find((item) => item.id === id) || null;
    },
    async create(data = {}) {
      const records = await readCollection(name);
      const now = new Date().toISOString();
      const record = { ...data, id: data.id || makeId(), created_at: data.created_at || now, updated_at: now };
      records.push(record);
      await writeCollection(name, records);
      return record;
    },
    async update(id, changes = {}) {
      const records = await readCollection(name);
      const index = records.findIndex((item) => item.id === id);
      if (index < 0) throw new Error(`Registro não encontrado em ${name}: ${id}`);
      records[index] = { ...records[index], ...changes, id, updated_at: new Date().toISOString() };
      await writeCollection(name, records);
      return records[index];
    },
    async delete(id) {
      const records = await readCollection(name);
      const next = records.filter((item) => item.id !== id);
      if (next.length === records.length) return { success: false };
      await writeCollection(name, next);
      return { success: true };
    },
    async count(criteria = {}) {
      return (await readCollection(name)).filter((item) => matches(item, criteria)).length;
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

export const db = {
  auth: {
    isAuthenticated: async () => !!(await import("@/lib/localAuth")).getLocalSession(),
    me: async () => (await import("@/lib/localAuth")).getLocalSession(),
  },
  entities,
  integrations: { Core: { UploadFile: uploadFile } },
};

export default db;

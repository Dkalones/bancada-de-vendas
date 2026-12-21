import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Uso: node scripts/prepare-d1-import.mjs caminho/para/export-do-banco.json");
  process.exit(1);
}

const raw = await readFile(resolve(inputPath), "utf8");
const database = JSON.parse(raw);
if (!database || typeof database !== "object" || Array.isArray(database)) {
  throw new Error("O arquivo precisa conter um objeto JSON com as coleções do banco.");
}
const allowed = new Set(["Product", "StockItem", "StockMovement", "Table", "Order", "Customer", "CashSession", "User"]);
const sqlString = (value) => "'" + String(value).replace(/'/g, "''") + "'";
const statements = [
  "-- Importação aditiva: não apaga registros existentes.",
  "BEGIN TRANSACTION;",
];
let total = 0;
for (const [collection, records] of Object.entries(database)) {
  if (!allowed.has(collection) || !Array.isArray(records)) continue;
  for (const record of records) {
    if (!record || typeof record !== "object" || Array.isArray(record) || record.id == null) {
      throw new Error("Registro sem ID válido encontrado na coleção " + collection);
    }
    const id = String(record.id);
    const now = new Date().toISOString();
    const createdAt = record.created_at || now;
    const updatedAt = record.updated_at || now;
    const data = JSON.stringify({ ...record, id, created_at: createdAt, updated_at: updatedAt });
    statements.push(
      "INSERT INTO records (collection, id, data, created_at, updated_at) VALUES (" +
      [collection, id, data, createdAt, updatedAt].map(sqlString).join(", ") +
      ") ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at;"
    );
    total += 1;
  }
}
statements.push("COMMIT;");
const outputPath = resolve("cloudflare/d1/import.generated.sql");
await writeFile(outputPath, statements.join("\n") + "\n", "utf8");
console.log(`Arquivo SQL gerado: ${outputPath}`);
console.log(`Registros preparados: ${total}`);
console.log("Revise o arquivo e execute: npx wrangler d1 execute bancada --remote --file=cloudflare/d1/import.generated.sql");

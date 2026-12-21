import { createServerFn } from "@tanstack/react-start";

const BLOB_PATH = "bancada-vendas/database.json";

export const loadCloudDatabase = createServerFn({ method: "GET" }).handler(async () => {
  const { list, get } = await import("@vercel/blob");
  const { blobs } = await list({ prefix: BLOB_PATH, limit: 1 });
  if (!blobs.length) return {};
  const result = await get(blobs[0].url, { access: "private" });
  if (!result || result.status !== 200) throw new Error("Não foi possível carregar os dados do Vercel Blob.");
  const body = await new Response(result.stream).text();
  try {
    return JSON.parse(body);
  } catch {
    throw new Error("O arquivo de dados na nuvem está inválido. Nenhuma informação foi sobrescrita.");
  }
});

export const saveCloudDatabase = createServerFn({ method: "POST" })
  .inputValidator((data) => data)
  .handler(async ({ data }) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Formato de dados inválido.");
    }
    const { put } = await import("@vercel/blob");
    const blob = await put(BLOB_PATH, JSON.stringify(data), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json; charset=utf-8",
    });
    return { success: true, url: blob.url, updatedAt: new Date().toISOString() };
  });

import { createServerFn } from "@tanstack/react-start";

const BLOB_PATH = "bancada-vendas/database.json";

function getBlobCredentials() {
  // No runtime da Vercel, o SDK obtém o OIDC pelo contexto da requisição.
  // Passar process.env.VERCEL_OIDC_TOKEN explicitamente pode bloquear essa
  // resolução automática quando o token chega pelo header x-vercel-oidc-token.
  const storeId = process.env.BLOB_STORE_ID || process.env.BANCADA_STORE_ID;

  if (!storeId) {
    throw new Error(
      "O identificador do Vercel Blob não está disponível. Verifique BLOB_STORE_ID nas configurações do projeto."
    );
  }

  return { storeId };
}

export const loadCloudDatabase = createServerFn({ method: "GET" }).handler(async () => {
  const { list, get } = await import("@vercel/blob");
  const credentials = getBlobCredentials();
  const { blobs } = await list({
    prefix: BLOB_PATH,
    limit: 1,
    ...credentials,
  });

  if (!blobs.length) return {};

  const result = await get(blobs[0].url, {
    access: "private",
    ...credentials,
  });

  if (!result || result.status !== 200) {
    throw new Error("Não foi possível carregar os dados do Vercel Blob.");
  }

  const body = await new Response(result.stream).text();
  try {
    return JSON.parse(body);
  } catch {
    throw new Error("O arquivo de dados na nuvem está inválido. Nenhuma informação foi sobrescrita.");
  }
});

export const saveCloudDatabase = createServerFn({ method: "POST" })
  .validator((data) => data)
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
      ...getBlobCredentials(),
    });

    return { success: true, url: blob.url, updatedAt: new Date().toISOString() };
  });

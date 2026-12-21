import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/api/auth";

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

export const loadCloudDatabase = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(async () => {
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

  if (!result || result.statusCode !== 200 || !result.stream) {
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
  .middleware([authMiddleware])
  .validator((input) => input)
  .handler(async (input) => {
    // TanStack Start pode entregar o payload embrulhado em { data }.
    // Aceita também o objeto raiz diretamente para evitar rejeição por
    // diferenças de serialização entre versões do client/server.
    const payload =
      input && typeof input === "object" && "data" in input
        ? input.data
        : input;

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      const received = input == null ? String(input) : Array.isArray(input) ? "array" : typeof input;
      throw new Error(`Formato de dados inválido (recebido: ${received}).`);
    }

    const { put } = await import("@vercel/blob");
    const blob = await put(BLOB_PATH, JSON.stringify(payload), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json; charset=utf-8",
      ...getBlobCredentials(),
    });

    return { success: true, url: blob.url, updatedAt: new Date().toISOString() };
  });

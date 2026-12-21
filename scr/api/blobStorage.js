async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "Não foi possível acessar o banco de dados.");
  return data;
}

// Compatibilidade para rotinas que ainda utilizam o formato agrupado.
// O adaptador principal opera diretamente nas coleções do D1.
export async function loadCloudDatabase() {
  return request("/api/database", { method: "GET" });
}
export async function saveCloudDatabase(input) {
  const payload = input && typeof input === "object" && "data" in input ? input.data : input;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Formato de dados inválido.");
  return request("/api/database", { method: "PUT", body: JSON.stringify(payload) });
}

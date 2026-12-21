async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.message || data?.error || "Falha na autenticação.");
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function loginFn({ data } = {}) {
  try {
    const result = await request("/api/auth/login", { method: "POST", body: JSON.stringify(data || {}) });
    return result;
  } catch (error) {
    if (error.status === 401) return { success: false, message: "Usuário ou senha incorretos." };
    return { success: false, message: error.message || "Não foi possível entrar." };
  }
}

export async function currentUserFn() {
  return request("/api/auth/me", { method: "GET" });
}

export async function logoutFn() {
  return request("/api/auth/logout", { method: "POST", body: "{}" });
}

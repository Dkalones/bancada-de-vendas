// Login local por usuário e senha (sem e-mail, sem Google, sem código).
// Atenção: estas credenciais ficam no código do navegador — servem como uma
// trava simples de acesso, não como segurança forte.
const SESSION_KEY = "balcao_session";

const VALID_USERNAME = "vaniele";
const VALID_PASSWORD = "obeco";

const SESSION_USER = {
  id: "local-vaniele",
  username: "vaniele",
  full_name: "Vaniele",
  role: "admin",
};

export function checkCredentials(username, password) {
  return (username || "").trim().toLowerCase() === VALID_USERNAME && password === VALID_PASSWORD;
}

export function startLocalSession() {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ username: SESSION_USER.username }));
  } catch {
    /* armazenamento indisponível */
  }
}

export function endLocalSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* armazenamento indisponível */
  }
}

export function getLocalSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw)?.username === VALID_USERNAME ? SESSION_USER : null;
  } catch {
    return null;
  }
}

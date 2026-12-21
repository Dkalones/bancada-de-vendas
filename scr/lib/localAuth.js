// Autenticação migrada para funções server-side e cookie HttpOnly.
// Não manter credenciais ou sessões de autenticação no navegador.
export function checkCredentials() { return false; }
export function startLocalSession() {}
export function endLocalSession() {}
export function getLocalSession() { return null; }

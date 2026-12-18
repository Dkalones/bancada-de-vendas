const TZ = "America/Fortaleza";

export function brl(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value) || 0);
}

export function qty(value) {
  const n = Number(value) || 0;
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: Number.isInteger(n) ? 0 : 3,
  }).format(n);
}

export function pct(value) {
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(Number(value) || 0)}%`;
}

export function longDate(date = new Date()) {
  const text = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: TZ,
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function shortDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: TZ,
  }).format(new Date(value));
}

export function timeOf(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(value));
}

export function dateTime(value) {
  if (!value) return "—";
  return `${shortDate(value)} · ${timeOf(value)}`;
}

export function initials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function firstName(name = "") {
  return String(name).trim().split(/\s+/)[0] || "";
}

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}
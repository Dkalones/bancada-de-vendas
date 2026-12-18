export const STOCK_CATEGORIES = [
  "Carnes",
  "Hortifruti",
  "Secos e Grãos",
  "Laticínios",
  "Bebidas",
  "Descartáveis",
  "Limpeza",
  "Outros",
];

export const STOCK_UNITS = ["un", "kg", "g", "L", "ml", "cx", "pct"];

export function isLowStock(item) {
  const min = Number(item.min_quantity) || 0;
  if (min <= 0) return false;
  return (Number(item.quantity) || 0) <= min;
}

export function stockValue(items) {
  return items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_cost) || 0),
    0,
  );
}

export function lowStockCount(items) {
  return items.filter(isLowStock).length;
}
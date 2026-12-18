import { round2 } from "@/lib/format";

const TZ = "America/Fortaleza";

function ymd(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

// 00:00 (Fortaleza, UTC-3) do dia informado, em ISO.
export function startOfDayIso(daysAgo = 0) {
  const base = new Date(`${ymd()}T12:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() - daysAgo);
  return `${base.toISOString().slice(0, 10)}T03:00:00.000Z`;
}

export function dayKey(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: TZ,
  }).format(new Date(value));
}

export function orderRevenue(order) {
  if (typeof order.total === "number" && order.total > 0) return order.total;
  return (order.items || []).reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0),
    0,
  );
}

export function orderCost(order) {
  return round2(
    (order.items || []).reduce(
      (sum, item) => sum + (Number(item.cost) || 0) * (Number(item.qty) || 0),
      0,
    ),
  );
}

export function summarize(orders) {
  const revenue = round2(orders.reduce((sum, order) => sum + orderRevenue(order), 0));
  const cost = round2(orders.reduce((sum, order) => sum + orderCost(order), 0));
  const profit = round2(revenue - cost);
  const units = orders.reduce(
    (sum, order) => sum + (order.items || []).reduce((acc, item) => acc + (Number(item.qty) || 0), 0),
    0,
  );
  return {
    orders: orders.length,
    revenue,
    cost,
    profit,
    margin: revenue ? (profit / revenue) * 100 : 0,
    units,
    ticket: orders.length ? round2(revenue / orders.length) : 0,
    missingCost: orders.some((order) =>
      (order.items || []).some((item) => !(Number(item.cost) > 0)),
    ),
  };
}

export function daySeries(orders, days) {
  const map = new Map();
  for (let index = days; index >= 0; index -= 1) {
    map.set(dayKey(startOfDayIso(index)), { revenue: 0, profit: 0 });
  }
  orders.forEach((order) => {
    const row = map.get(dayKey(order.closed_at));
    if (!row) return;
    row.revenue += orderRevenue(order);
    row.profit += orderRevenue(order) - orderCost(order);
  });
  return Array.from(map, ([day, values]) => ({
    day,
    revenue: round2(values.revenue),
    profit: round2(values.profit),
  }));
}

export function byPayment(orders, revenue) {
  const map = new Map();
  orders.forEach((order) => {
    const key = order.payment_method || "outro";
    map.set(key, (map.get(key) || 0) + orderRevenue(order));
  });
  return Array.from(map, ([key, value]) => ({
    key,
    value: round2(value),
    share: revenue ? (value / revenue) * 100 : 0,
  })).sort((a, b) => b.value - a.value);
}

export function topItems(orders, limit = 8) {
  const map = new Map();
  orders.forEach((order) =>
    (order.items || []).forEach((item) => {
      const current = map.get(item.name) || { qty: 0, revenue: 0, profit: 0 };
      const qty = Number(item.qty) || 0;
      map.set(item.name, {
        qty: current.qty + qty,
        revenue: current.revenue + qty * (Number(item.price) || 0),
        profit: current.profit + qty * ((Number(item.price) || 0) - (Number(item.cost) || 0)),
      });
    }),
  );
  return Array.from(map, ([name, data]) => ({
    name,
    qty: data.qty,
    revenue: round2(data.revenue),
    profit: round2(data.profit),
  }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export function byCategory(orders) {
  const map = new Map();
  orders.forEach((order) =>
    (order.items || []).forEach((item) => {
      const key = item.category || "Outros";
      const current = map.get(key) || { qty: 0, revenue: 0 };
      map.set(key, {
        qty: current.qty + (Number(item.qty) || 0),
        revenue: current.revenue + (Number(item.qty) || 0) * (Number(item.price) || 0),
      });
    }),
  );
  return Array.from(map, ([label, data]) => ({ label, ...data, revenue: round2(data.revenue) })).sort(
    (a, b) => b.revenue - a.revenue,
  );
}
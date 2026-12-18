const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { queryOptions } from "@tanstack/react-query";

export const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async () => asArray(await db.entities.Product.list({ sort: "name", limit: 500 })),
});

export const stockQuery = queryOptions({
  queryKey: ["stock"],
  queryFn: async () => asArray(await db.entities.StockItem.list({ sort: "name", limit: 500 })),
});

export const tablesQuery = queryOptions({
  queryKey: ["tables"],
  queryFn: async () => asArray(await db.entities.Table.list({ sort: "label", limit: 200 })),
});

export const openOrdersQuery = queryOptions({
  queryKey: ["orders", "abertas"],
  queryFn: async () =>
    asArray(
      await db.entities.Order.filter(
        { status: "aberta" },
        { sort: "-opened_at", limit: 200 },
      ),
    ),
  refetchInterval: 20000,
});

export const kitchenOrdersQuery = queryOptions({
  queryKey: ["orders", "cozinha"],
  queryFn: async () =>
    asArray(
      await db.entities.Order.filter(
        { status: "aberta", kitchen_status: { $in: ["enviado", "preparando", "pronto"] } },
        { sort: "kitchen_sent_at", limit: 100 },
      ),
    ),
  refetchInterval: 10000,
});

export const customersQuery = queryOptions({
  queryKey: ["customers"],
  queryFn: async () => asArray(await db.entities.Customer.list({ sort: "name", limit: 500 })),
});

export const currentCashQuery = queryOptions({
  queryKey: ["cash", "aberto"],
  queryFn: async () => {
    const list = asArray(
      await db.entities.CashSession.filter(
        { status: "aberto" },
        { sort: "-opened_at", limit: 1 },
      ),
    );
    return list[0] ?? null;
  },
});

export const closedOrdersQuery = (fromIso) =>
  queryOptions({
    queryKey: ["orders", "fechadas", fromIso ?? "todas"],
    queryFn: async () =>
      asArray(
        await db.entities.Order.filter(
          fromIso ? { status: "fechada", closed_at: { $gte: fromIso } } : { status: "fechada" },
          { sort: "-closed_at", limit: 500 },
        ),
      ),
  });
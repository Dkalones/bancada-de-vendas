import { queryOptions } from "@tanstack/react-query";
import { db } from "@/api/localDatabase";
import { seedOBeccoMenu } from "@/lib/seedOBeccoMenu";
import { seedBeverageCosts } from "@/lib/seedBeverageCosts";

export const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// O catálogo precisa estar gravado antes de qualquer tela ler os produtos.
// A sincronização fica compartilhada entre PDV e Produtos e só libera a consulta
// depois que os dois cadastros terminarem.
let catalogSyncPromise;
async function ensureCatalogSynced() {
  if (!catalogSyncPromise) {
    catalogSyncPromise = (async () => {
      await seedBeverageCosts();
      await seedOBeccoMenu();
    })().catch((error) => {
      catalogSyncPromise = undefined;
      throw error;
    });
  }
  return catalogSyncPromise;
}

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async () => {
    await ensureCatalogSynced();
    return asArray(await db.entities.Product.list({ sort: "name", limit: 5000 }));
  },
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
    asArray(await db.entities.Order.filter({ status: "aberta" }, { sort: "-opened_at", limit: 200 })),
  refetchInterval: 20000,
});

export const kitchenOrdersQuery = queryOptions({
  queryKey: ["orders", "cozinha"],
  queryFn: async () =>
    asArray(await db.entities.Order.filter(
      { status: "aberta", kitchen_status: { $in: ["enviado", "preparando", "pronto"] } },
      { sort: "kitchen_sent_at", limit: 100 },
    )),
  refetchInterval: 10000,
});

export const customersQuery = queryOptions({
  queryKey: ["customers"],
  queryFn: async () => asArray(await db.entities.Customer.list({ sort: "name", limit: 500 })),
});

export const currentCashQuery = queryOptions({
  queryKey: ["cash", "aberto"],
  queryFn: async () => {
    const list = asArray(await db.entities.CashSession.filter(
      { status: "aberto" },
      { sort: "-opened_at", limit: 1 },
    ));
    return list[0] ?? null;
  },
});

export const closedOrdersQuery = (fromIso) =>
  queryOptions({
    queryKey: ["orders", "fechadas", fromIso ?? "todas"],
    queryFn: async () => asArray(await db.entities.Order.filter(
      fromIso ? { status: "fechada", closed_at: { $gte: fromIso } } : { status: "fechada" },
      { sort: "-closed_at", limit: 500 },
    )),
  });

import { db } from "@/api/localDatabase";

/**
 * Consumes recipe ingredients once per closed order.
 * Recipe quantities are expressed in the stock item's own unit.
 */
export async function deductStockForOrder(orderId, soldItems) {
  const order = await db.entities.Order.get(orderId);
  if (!order) throw new Error("Comanda não encontrada.");
  if (order.stock_deducted_at) return { deducted: false, alreadyProcessed: true };

  const products = await db.entities.Product.list({ limit: 1000 });
  const stock = await db.entities.StockItem.list({ limit: 1000 });
  const productById = new Map(products.map((item) => [item.id, item]));
  const stockById = new Map(stock.map((item) => [item.id, item]));
  const totals = new Map();

  for (const sold of soldItems || []) {
    const product = productById.get(sold.product_id);
    for (const ingredient of product?.recipe || []) {
      const amount = Number(ingredient.quantity) * Number(sold.qty || 0);
      if (!ingredient.stock_item_id || !Number.isFinite(amount) || amount <= 0) continue;
      totals.set(ingredient.stock_item_id, (totals.get(ingredient.stock_item_id) || 0) + amount);
    }
  }

  const deductions = [...totals.entries()].map(([id, amount]) => {
    const item = stockById.get(id);
    if (!item) throw new Error("Um insumo da ficha técnica não existe mais. Revise as fichas técnicas.");
    const current = Number(item.quantity) || 0;
    if (current < amount) {
      throw new Error(`Estoque insuficiente de ${item.name}: disponível ${current} ${item.unit}, necessário ${amount} ${item.unit}.`);
    }
    return { item, amount, next: current - amount };
  });

  // Validate all ingredients before changing any balance.
  for (const { item, amount, next } of deductions) {
    await db.entities.StockItem.update(item.id, {
      quantity: Number(next.toFixed(4)),
      movements: [
        ...(item.movements || []),
        { type: "saida", source: "venda", order_id: orderId, quantity: amount,
          note: `Baixa automática da comanda ${order.number || orderId}`, at: new Date().toISOString() },
      ],
    });
    await db.entities.StockMovement.create({
      stock_item_id: item.id, stock_item_name: item.name, type: "saida",
      source: "venda", order_id: orderId, quantity: amount, unit: item.unit,
      balance_after: Number(next.toFixed(4)), created_at: new Date().toISOString(),
    });
  }

  await db.entities.Order.update(orderId, {
    stock_deducted_at: new Date().toISOString(),
    stock_deduction_items: deductions.map(({ item, amount }) => ({
      stock_item_id: item.id, name: item.name, quantity: amount, unit: item.unit,
    })),
  });
  return { deducted: deductions.length > 0, count: deductions.length };
}

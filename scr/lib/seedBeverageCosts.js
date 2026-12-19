import { db } from "@/api/localDatabase";

const BEVERAGES = [
  { name: "Coca-Cola lata zero", cost: 3.5, aliases: ["coca lata zero", "coca-cola zero lata", "coca zero"] },
  { name: "Água mineral sem gás", cost: 1, aliases: ["água mineral s/gás", "água sem gás", "água mineral sem gas"] },
  { name: "Sprite lata", cost: 3.16, aliases: ["sprite"] },
  { name: "Heineken", cost: 6.37 },
  { name: "Água mineral com gás", cost: 1.5, aliases: ["água com gás", "água mineral c/gás"] },
  { name: "Stella Pure Gold", cost: 6.58, aliases: ["stella puro gold", "stella pure gold"] },
  { name: "H2OH! Limoneto", cost: 4.25, aliases: ["h2o limoneto", "h2oh limoneto"] },
  { name: "Schweppes lata", cost: 3.66, aliases: ["schweppes"] },
  { name: "Stella Artois", cost: 6.5, aliases: ["stella"] },
  { name: "Coca-Cola lata", cost: 3.5, aliases: ["coca lata", "coca-cola lata"] },
  { name: "Água tônica", cost: 3.5, aliases: ["tônica", "tonica"] },
  { name: "Guaraná Antarctica Zero lata", cost: 3, aliases: ["guaraná zero lata", "guarana zero", "guaraná zero"] },
  { name: "Guaraná Antarctica lata", cost: 3, aliases: ["guaraná lata", "guarana normal", "guaraná normal"] },
  { name: "Fanta Uva lata", cost: 3.2, aliases: ["fanta uva"] },
  { name: "Fanta Laranja lata", cost: 3.2, aliases: ["fanta laranja"] },
];

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Atualiza custos de bebidas sem sobrescrever preços de venda.
 * Produtos ausentes são cadastrados inativos para evitar venda sem preço definido.
 */
export async function seedBeverageCosts() {
  const products = await db.entities.Product.list({ limit: 5000 });
  const known = new Set(products.map((product) => normalize(product.name)));
  let updated = 0;
  let created = 0;

  for (const beverage of BEVERAGES) {
    const acceptedNames = [beverage.name, ...(beverage.aliases || [])].map(normalize);
    const matches = products.filter((product) => acceptedNames.includes(normalize(product.name)));

    if (matches.length) {
      for (const product of matches) {
        if (Number(product.cost) !== beverage.cost) {
          await db.entities.Product.update(product.id, { cost: beverage.cost });
          updated += 1;
        }
      }
      continue;
    }

    const name = beverage.name;
    if (known.has(normalize(name))) continue;
    await db.entities.Product.create({
      name,
      category: "Bebidas",
      price: 0,
      cost: beverage.cost,
      sku: "",
      description: "Custo unitário de compra cadastrado. Informe o preço de venda antes de ativar no PDV.",
      active: false,
      track_stock: false,
      stock: 0,
      min_stock: 0,
      source_menu: "custos-bebidas-2026-12",
    });
    known.add(normalize(name));
    created += 1;
  }

  return { updated, created, total: BEVERAGES.length };
}

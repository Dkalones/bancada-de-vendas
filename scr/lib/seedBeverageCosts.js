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
  { name: "Red Bull", cost: 8.25, aliases: ["redbull", "red bull lata"] },
  { name: "Corona Zero", cost: 7.5, aliases: ["corona zero"] },
  { name: "Corona", cost: 7.5, aliases: ["cerveja corona"] },
  { name: "Budweiser", cost: 5.5, aliases: ["budueiser", "bud"] },
];

const PULPS = [
  { name: "Polpa de manga (pacote)", cost: 7 },
  { name: "Polpa de acerola (pacote)", cost: 7 },
  { name: "Polpa de graviola (pacote)", cost: 7.5 },
  { name: "Polpa de cajá (pacote)", cost: 7 },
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
  const updates = [];
  const toCreate = [];

  for (const beverage of BEVERAGES) {
    const acceptedNames = [beverage.name, ...(beverage.aliases || [])].map(normalize);
    const matches = products.filter((product) => acceptedNames.includes(normalize(product.name)));

    if (matches.length) {
      for (const product of matches) {
        const changes = {};
        if (Number(product.cost) !== beverage.cost) changes.cost = beverage.cost;
        // Reativa no PDV os produtos que já possuem preço de venda definido.
        // Itens de custo sem preço de venda continuam inativos.
        if (product.active !== true && Number(product.price) > 0) changes.active = true;
        if (Object.keys(changes).length) {
          updates.push({ id: product.id, changes });
        }
      }
      continue;
    }

    const name = beverage.name;
    if (known.has(normalize(name))) continue;
    toCreate.push({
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
  }

  // Polpas são insumos comprados por pacote/sachê; ficam inativas no PDV.
  for (const pulp of PULPS) {
    const acceptedNames = [pulp.name, pulp.name.replace(" (pacote)", "")].map(normalize);
    const matches = products.filter((product) => acceptedNames.includes(normalize(product.name)));

    if (matches.length) {
      for (const product of matches) {
        const changes = {};
        if (Number(product.cost) !== pulp.cost) changes.cost = pulp.cost;
        changes.description = "Custo por pacote/sachê. Rendimento: 1 sachê por copo ou 2 sachês por jarra de 750 ml.";
        // Polpas são insumos, não produtos vendidos diretamente no PDV.
        if (Object.keys(changes).length) {
          updates.push({ id: product.id, changes });
        }
      }
      continue;
    }

    if (known.has(normalize(pulp.name))) continue;
    toCreate.push({
      name: pulp.name,
      category: "Bebidas",
      price: 0,
      cost: pulp.cost,
      sku: "",
      description: "Insumo: custo por pacote/sachê. Rendimento: 1 sachê por copo ou 2 sachês por jarra de 750 ml.",
      active: false,
      track_stock: false,
      stock: 0,
      min_stock: 0,
      source_menu: "custos-polpas-2026-12",
    });
    known.add(normalize(pulp.name));
  }

  // Custos e inclusões são persistidos juntos; price (venda) permanece intacto.
  const { updated, created } = await db.entities.Product.applyBatch({
    updates,
    creates: toCreate,
  });
  return { updated: updated.length, created: created.length, total: BEVERAGES.length + PULPS.length };
}

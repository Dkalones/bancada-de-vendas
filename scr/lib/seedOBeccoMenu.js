import { db } from "@/api/localDatabase";

// Cardápio transcrito do PDF "O Beco — Bistrô e Eventos" enviado em 18/12/2026.
// Valores em reais. O cadastro é aditivo: preserva produtos já existentes e não duplica nomes.
const MENU = [
  // Entradas
  ["Dadinho de tapioca com camarão","Entradas",47.90],
  ["Dadinho de tapioca com carne de sol na nata","Entradas",42.90],
  ["Iscas de tilápia crocante com maionese de ervas","Entradas",39.90],
  ["Bruscheta de tomate com pesto no pão artesanal de macaxeira","Entradas",29.90],
  ["Carpaccio de carne com torradas","Entradas",49.90],
  ["Filé gorgonzola ou na mostarda com torradas","Entradas",45.90],
  ["Camarão ao molho gorgonzola com torradas","Entradas",52.90],
  ["Burrata com presunto cru e tomates confit","Entradas",74.90,"Acompanha torradas."],
  ["Pastel de camarão (6 unidades)","Entradas",32.90],
  ["Pastel de carne de sol (6 unidades)","Entradas",27.90],
  ["Mix de pastéis (6 unidades)","Entradas",29.90,"Carne de sol e camarão."],
  ["Porção de fritas","Entradas",15.90],
  ["Bolinho de bacalhau (4 unidades)","Entradas",24.90],
  ["Bolinho de costela com queijo (6 unidades)","Entradas",29.90],
  ["Carré de cordeiro com molho reduzido de vinho e laranja","Entradas",62.90],
  ["Camarão dourado do sertão","Entradas",52.90,"6 camarões grandes em crosta crocante, sobre creme aveludado de coalho e noz-moscada, finalizado com redução de maracujá."],
  // Kids
  ["Filé com fritas e arroz","Kids",34.90],
  ["Frango empanado com fettuccine e fritas","Kids",29.90],
  ["Filé com fettuccine e fritas","Kids",34.90],
  // Pratos principais — carnes
  ["Rocambole de carne com mix de queijos","Carnes",42.90,"Acompanha fettuccine ao molho de tomate rústico."],
  ["Nhoque com ragu de linguiça toscana","Carnes",36.90],
  ["Filé ao molho escuro com crocante de bacon, risoto de funghi","Carnes",59.80],
  ["Risoto de rabada","Carnes",48.90],
  ["Filé mostarda com risoto de parmesão trufado","Carnes",59.90],
  ["Fettuccine carbonara","Carnes",38.90],
  ["Fettuccine bolonhesa","Carnes",38.90],
  ["Maminha na cerveja preta com risoto de banana e chips de macaxeira","Carnes",59.90],
  ["Filé gorgonzola com ravioli de mix de queijos com limão siciliano","Carnes",64.90],
  ["Ravioli de carne com musseline de jerimum e raspas de queijo coalho","Carnes",49.90],
  ["Risoto de carne de sol com jerimum e cubos de coalho crocante","Carnes",49.90],
  ["Ossobuco ao vinho e ervas com risoto de açafrão e gruyère","Carnes",62.90],
  // Do mar
  ["Salmão ao molho de ervas e alcaparras com risoto de limão siciliano","Do Mar",82.90],
  ["Tilápia ao molho de maracujá com purê de jerimum trufado e arroz 7 grãos","Do Mar",64.90],
  ["Nhoque com camarão ao molho pesto ou tomate","Do Mar",62.90],
  ["Risoto de moqueca de camarão","Do Mar",64.80],
  ["Camarão no abacaxi acompanhado de um risoto especial","Do Mar",74.90,"Risoto com sabor marcante."],
  ["Fettuccine de camarão ao molho de tomate rústico","Do Mar",62.90],
  ["Fettuccine Al Mare","Do Mar",78.90,"Polvo, camarão, lula e mexilhões."],
  ["Ravioli de camarão com molho rústico de tomate e raspas de limão siciliano","Do Mar",49.90],
  ["Nhoque de batata recheado com mix de queijo e raspas de limão, com camarão ao molho rústico","Do Mar",66.90],
  ["Risoto de jerimum com camarão e cubos de queijo coalho","Do Mar",64.90],
  ["Ravioli de creme de queijo e limão siciliano com camarão ao molho de tomate artesanal","Do Mar",72.90],
  // Especiais
  ["Carré de cordeiro ao molho vinho e redução de laranja","Especiais",74.90,"Servido com risoto de manjericão e lascas de alho confit."],
  ["Filé de avestruz ao vinho do Porto","Especiais",84.90,"Redução de gengibre e laranja, acompanhado de risoto de shitake."],
  ["Confit de guiné com risoto de maracujá","Especiais",74.90],
  ["Risoto de guiné com leve toque de maracujá","Especiais",59.90],
  ["Magret de pato em tiras","Especiais",68.90,"Molho de laranja e risoto trufado de parmesão."],
  ["Risoto de pato com redução de laranja","Especiais",59.90],
  ["Lagosta ao molho bisque","Especiais",99.90,"150 g de lagosta sobre musseline de mandioquinha, finalizada com farofa cítrica de panko."],
  // Vegetarianos
  ["Risoto ao funghi","Vegetarianos",39.80],
  ["Fettuccine ou nhoque ao molho de tomate cereja e manjericão","Vegetarianos",35.90],
  ["Risoto de abobrinha com tomate seco","Vegetarianos",39.90],
  ["Ravioli de pera, gorgonzola e nozes com molho pesto","Vegetarianos",42.90],
  // Sobremesas
  ["Panacota de cappuccino italiano","Sobremesas",29.90,"Com calda de caramelo e raspas de biscoito Biscoff."],
  ["Panacota com calda de morango artesanal","Sobremesas",29.90,"Com crocante de biscoito artesanal."],
  ["Torta de limão","Sobremesas",15.00],
  ["Cheesecake rapadura","Sobremesas",16.00],
  ["Cheesecake de frutas vermelhas","Sobremesas",19.90],
  ["Cheesecake de maracujá com gotas de chocolate","Sobremesas",15.90],
  ["Brownie de chocolate com sorvete de rapadura","Sobremesas",24.90],
  ["Churros (6 mini unidades)","Sobremesas",22.90,"Mini churros super recheados com sorvete de baunilha e calda de doce de leite."],
  ["Sorvetes artesanais","Sobremesas",17.90,"Sabores: rapadura com flor de sal, capim santo, queijo com goiabada, maracujá com gotas de chocolate, café e manjericão com parmesão."],
  // Cafés e licores
  ["Café expresso São Braz","Cafés e Licores",6.00,"Allegro, Velvet, Orgânico ou Descafeinado."],
  ["Amarula (dose)","Cafés e Licores",22.00],
  ["Cointreau (dose)","Cafés e Licores",20.00],
  ["Licor 43 (dose)","Cafés e Licores",28.00],
  ["Limoncello (dose)","Cafés e Licores",22.00],
  // Bebidas
  ["Água mineral com ou sem gás","Bebidas",5.00],
  ["Água de coco (jarra)","Bebidas",15.00],
  ["Água de coco (copo)","Bebidas",8.00],
  ["Refrigerante lata","Bebidas",7.00,"Guaraná, Guaraná Zero, Coca-Cola, Coca-Cola Zero, Fanta Laranja ou Fanta Uva."],
  ["KS Coca-Cola","Bebidas",8.00],
  ["KS Coca-Cola Zero","Bebidas",8.00],
  ["Schweppes","Bebidas",8.00],
  ["Água tônica","Bebidas",8.00],
  ["Red Bull","Bebidas",16.00],
  ["Suco natural (copo)","Bebidas",10.00,"Sabores: goiaba, cajá, graviola, abacaxi com hortelã, manga, maracujá, acerola ou limão."],
  ["Suco natural (jarra 750 ml)","Bebidas",18.00],
  ["Suco de laranja e morango (jarra 750 ml)","Bebidas",25.00],
  ["Suco de laranja e morango (copo)","Bebidas",13.00],
  ["Heineken","Bebidas",13.00],
  ["Império","Bebidas",12.00],
  ["Stella","Bebidas",13.00],
  ["Corona","Bebidas",13.00],
  ["Spaten","Bebidas",13.00],
  ["Heineken Zero","Bebidas",13.00],
  ["Corona Zero","Bebidas",15.00],
  ["Spaten Zero","Bebidas",13.00],
  ["Império Zero","Bebidas",13.00],
  // Drinks e doses
  ["Caipiroska Smirnoff","Drinks e Doses",18.00],
  ["Caipiroska Absolut","Drinks e Doses",25.00],
  ["Caipirinha (Matuta)","Drinks e Doses",15.00],
  ["Aperol Split","Drinks e Doses",20.00],
  ["Gin com tônica e especiarias","Drinks e Doses",25.00],
  ["Campari tônica com laranja","Drinks e Doses",20.00],
  ["Gin (dose)","Drinks e Doses",18.00],
  ["Vodka Smirnoff (dose)","Drinks e Doses",13.00],
  ["Rum Montilla (dose)","Drinks e Doses",8.00],
  ["Vodka Absolut (dose)","Drinks e Doses",18.00],
  ["Campari (dose)","Drinks e Doses",15.00],
  ["Cachaça (dose)","Drinks e Doses",8.00],
  ["Ice Triunfo","Drinks e Doses",12.00,"Limão, tangerina e frutas vermelhas."],
  // Cachaças e whisky
  ["Cachaça Serra Limpa (garrafa 250 ml)","Cachaças e Whisky",59.90],
  ["Cachaça Triunfo Premium Castanheira (garrafa 250 ml)","Cachaças e Whisky",54.90],
  ["Cachaça Serra Limpa Cristal (garrafa 250 ml)","Cachaças e Whisky",28.90],
  ["Cachaça Rainha (garrafa 250 ml)","Cachaças e Whisky",29.00],
  ["Cachaça Serra Limpa Bálsamo (garrafa 250 ml)","Cachaças e Whisky",32.90],
  ["Cachaça Serra Limpa Umburana (garrafa 250 ml)","Cachaças e Whisky",32.90],
  ["Triunfo Blend 3 Madeiras","Cachaças e Whisky",300.00],
  ["Triunfo Carvalho Europeu","Cachaças e Whisky",280.00],
  ["Triunfo envelhecida em barris de carvalho Ex-Bourbon","Cachaças e Whisky",300.00],
  ["Triunfo de Areia","Cachaças e Whisky",190.00],
  ["Black White 8 anos (dose)","Cachaças e Whisky",12.00],
  ["Old Par 12 anos (dose)","Cachaças e Whisky",20.00],
  ["Johnnie Walker Red (dose)","Cachaças e Whisky",15.00],
  ["Black White 8 anos (garrafa)","Cachaças e Whisky",94.00],
  ["Old Par 12 anos (garrafa 750 ml)","Cachaças e Whisky",250.00],
  ["Johnnie Walker Red (garrafa 1 litro)","Cachaças e Whisky",180.00],
  // Carta de vinhos — brancos e rosés
  ["Que Beleza (vinho branco)","Vinhos",64.90],
  ["Mar Salgado (vinho branco)","Vinhos",84.90],
  ["Casa Mendes (vinho verde)","Vinhos",99.80],
  ["Faisão (vinho verde)","Vinhos",94.90],
  ["Casal Garcia vinho verde","Vinhos",129.90],
  ["Casal Garcia Sweet","Vinhos",129.90],
  ["Casal Garcia Maracujá","Vinhos",129.90],
  ["Lote Rojo (Torrontés)","Vinhos",69.90],
  ["Foye (Sauvignon Blanc)","Vinhos",79.90],
  ["Alto Los Romeros (Sauvignon Blanc)","Vinhos",69.90],
  ["Baglio Sicano (Vermentino)","Vinhos",72.90],
  ["Casal Garcia Rosé","Vinhos",119.90],
  ["Salton Brut","Vinhos",84.90],
  ["Salton Moscatel","Vinhos",74.90],
  ["Negroamaro Rosato","Vinhos",84.90],
  ["Chandon Garden com Aperol","Vinhos",179.90],
  // Tintos — velho mundo
  ["Lisbonita","Vinhos",89.90],
  ["Alecrim","Vinhos",74.90],
  ["Merino (Alicante Bouschet)","Vinhos",99.80],
  ["Portada 2021","Vinhos",119.90],
  ["Julia Florista","Vinhos",109.90],
  ["O Bois de Pierrus (Côtes du Rhône)","Vinhos",198.90],
  ["Beaujolais","Vinhos",99.80],
  ["Rendez-Vous","Vinhos",179.90],
  ["Freixenet (Chianti)","Vinhos",179.90],
  ["Rocca (Sangiovese/Primitivo)","Vinhos",69.90],
  ["Ninfato (Primitivo)","Vinhos",199.80],
  ["Gian Carlo (Sangiovese)","Vinhos",89.90],
  ["Vagamondo (Primitivo)","Vinhos",149.90],
  ["Oro Pata Negra (Tempranillo)","Vinhos",89.90],
  ["Dom Luciano (Tempranillo)","Vinhos",89.90],
  // Tintos — Chile, Argentina, Uruguai e Brasil
  ["Foye (Cabernet Sauvignon)","Vinhos",69.90],
  ["Santa Carolina (Cabernet Sauvignon)","Vinhos",64.90],
  ["Tantehue (Carmenere)","Vinhos",72.90],
  ["Leyda (Pinot Noir 2023)","Vinhos",149.90],
  ["Diablo (Cabernet Sauvignon)","Vinhos",189.90],
  ["Metropolitano (Red Blend)","Vinhos",89.90],
  ["Dinamo (Cabernet Sauvignon)","Vinhos",59.90],
  ["Grand Hacienda (Cabernet Sauvignon)","Vinhos",59.90],
  ["Santa Helena (Carmenere)","Vinhos",59.90],
  ["Chilano (Carmenere)","Vinhos",62.90],
  ["Casillero del Diablo Reserva (Cabernet Sauvignon)","Vinhos",89.90],
  ["Perez Cruz Gran Reserva (Cabernet Sauvignon)","Vinhos",189.00],
  ["Cosecha (Carmenere)","Vinhos",89.90],
  ["Gran Bodega (Bonarda/Malbec)","Vinhos",59.90],
  ["Álamos (Bonarda)","Vinhos",159.00],
  ["Chac Chac (Malbec)","Vinhos",149.90],
  ["Crios (Malbec)","Vinhos",189.90],
  ["D.V. Catena (Cabernet e Malbec)","Vinhos",298.90],
  ["Dona Paula","Vinhos",159.90],
  ["Punta Negra (Malbec)","Vinhos",99.90],
  ["Alma Negra (Catena e Zapata)","Vinhos",390.00],
  ["Los Teros (Cabernet Sauvignon)","Vinhos",69.80],
  ["Di Mallo Tannat","Vinhos",84.90],
  ["Quinta do Morgado","Vinhos",42.90],
];

function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export async function seedOBeccoMenu() {
  const existing = await db.entities.Product.list({ limit: 5000 });
  const byName = new Map(existing.map((item) => [normalize(item.name), item]));
  const toCreate = [];
  const toUpdate = [];

  for (const [name, category, price, description = ""] of MENU) {
    const key = normalize(name);
    const current = byName.get(key);
    const menuFields = {
      name, category, price, description, active: true,
      source_menu: "o-beco-bistro-2026-12",
    };

    if (current) {
      // O PDF enviado é a referência oficial: corrige preço, categoria e
      // reativa os itens existentes sem alterar custo, estoque ou SKU.
      const needsUpdate =
        Number(current.price) !== price ||
        current.category !== category ||
        current.active !== true ||
        (current.description || "") !== description ||
        current.name !== name;
      if (needsUpdate) toUpdate.push({ id: current.id, changes: menuFields });
      continue;
    }

    toCreate.push({
      ...menuFields,
      cost: 0, sku: "", track_stock: false, stock: 0, min_stock: 0,
    });
  }

  // Uma única gravação no Blob para todo o cardápio, em vez de duas gravações
  // completas do banco (uma para atualizações e outra para inclusões).
  const { updated, created } = await db.entities.Product.applyBatch({
    updates: toUpdate,
    creates: toCreate,
  });
  return { created: created.length, updated: updated.length, total: MENU.length };
}

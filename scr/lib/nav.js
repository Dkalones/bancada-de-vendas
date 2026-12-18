import {
  Armchair,
  Boxes,
  ChartColumn,
  ChefHat,
  LayoutGrid,
  Package,
  ReceiptText,
  ScanBarcode,
  Users,
  Wallet,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    label: "Operação",
    items: [
      {
        to: "/",
        label: "Início",
        description: "Visão geral do dia",
        icon: LayoutGrid,
        exact: true,
      },
      {
        to: "/pdv",
        label: "PDV",
        description: "Registrar venda no balcão",
        icon: ScanBarcode,
      },
      {
        to: "/mesas",
        label: "Mesas",
        description: "Mapa do salão",
        icon: Armchair,
      },
      {
        to: "/cozinha",
        label: "Cozinha",
        description: "Pedidos em preparo",
        icon: ChefHat,
      },
      {
        to: "/caixa",
        label: "Caixa",
        description: "Abertura, sangria e fechamento",
        icon: Wallet,
      },
    ],
  },
  {
    label: "Gestão",
    items: [
      {
        to: "/vendas",
        label: "Vendas",
        description: "Histórico e comprovantes",
        icon: ReceiptText,
      },
      {
        to: "/produtos",
        label: "Produtos",
        description: "Catálogo, preços e estoque",
        icon: Package,
      },
      {
        to: "/estoque",
        label: "Estoque",
        description: "Insumos e mínimos",
        icon: Boxes,
      },
      {
        to: "/clientes",
        label: "Clientes",
        description: "Cadastro e histórico",
        icon: Users,
      },
      {
        to: "/relatorios",
        label: "Relatórios",
        description: "Faturamento e mais vendidos",
        icon: ChartColumn,
      },
    ],
  },
];

export const MODULES = NAV_GROUPS.flatMap((group) => group.items).filter(
  (item) => item.to !== "/",
);
import { db } from "@/api/localDatabase";

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";

import { productsQuery } from "@/lib/queries";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import ProductDialog from "@/components/products/ProductDialog";
import { Input } from "@/components/ui/input";
import { brl, qty } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/produtos")({
  component: ProdutosPage,
});

import { PRODUCT_CATEGORIES } from "@/lib/categories";
const CATEGORIES = ["Todos", ...PRODUCT_CATEGORIES];

function ProdutosPage() {
  const queryClient = useQueryClient();
  const { data: products = [], isLoading: productsLoading, isError: productsError, error: productsErrorDetail, refetch: retryProducts } = useQuery(productsQuery);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const filtered = products
    .filter((product) => category === "Todos" || product.category === category)
    .filter((product) =>
      !query.trim()
        ? true
        : `${product.name} ${product.sku || ""}`.toLowerCase().includes(query.trim().toLowerCase()),
    );

  const activeCount = products.filter((product) => product.active !== false).length;

  async function remove(product) {
    if (!window.confirm(`Remover "${product.name}" do cardápio?`)) return;
    try {
      await db.entities.Product.delete(product.id);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Item removido");
    } catch {
      toast.error("Não foi possível remover o item");
    }
  }

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Gestão"
        title="Produtos"
        description="Cardápio, preços e estoque do que você vende."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-[13px] font-semibold text-accent-foreground transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            Novo item
          </button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar no cardápio…"
            className="h-10 rounded-xl bg-card pl-10 text-[13px]"
          />
        </div>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                category === item
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <span className="ml-auto hidden text-[11.5px] text-muted-foreground sm:block">
          {activeCount} de {products.length} itens ativos
        </span>
      </div>

      {productsLoading ? (
        <div className="surface rounded-2xl p-8 text-center text-sm text-muted-foreground">Carregando catálogo do armazenamento…</div>
      ) : productsError ? (
        <div className="surface rounded-2xl border border-destructive/30 p-6">
          <p className="font-semibold text-destructive">Não foi possível carregar o cardápio</p>
          <p className="mt-2 break-words text-sm text-muted-foreground">{productsErrorDetail?.message || "Falha ao consultar o banco de dados na nuvem."}</p>
          <button type="button" onClick={() => retryProducts()} className="mt-4 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">Tentar novamente</button>
        </div>
      ) : !filtered.length ? (
        <EmptyState
          icon={Package}
          title="Nenhum item encontrado"
          description="Ajuste a busca ou cadastre um novo item do cardápio."
        />
      ) : (
        <div className="surface divide-y divide-border/70 overflow-hidden">
          {filtered.map((product) => (
            <div key={product.id} className="flex items-center gap-3 px-4 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-[9.5px] font-bold uppercase text-primary">
                {product.category?.slice(0, 3)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-foreground">{product.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {product.category}
                  {product.sku ? ` · ${product.sku}` : ""}
                  {product.track_stock
                    ? ` · estoque ${qty(product.stock)}${
                        Number(product.min_stock) > 0
                          ? ` (mín ${qty(product.min_stock)})`
                          : ""
                      }`
                    : ""}
                </p>
              </div>
              <div className="hidden text-right sm:block">
                <p className="num text-[13px] text-foreground">{brl(product.price)}</p>
                <p
                  className={`text-[10.5px] ${
                    Number(product.cost) > 0 ? "text-muted-foreground" : "font-semibold text-foreground/50"
                  }`}
                >
                  {Number(product.cost) > 0 ? `custo ${brl(product.cost)}` : "sem custo"}
                </p>
              </div>
              {product.track_stock &&
                Number(product.min_stock) > 0 &&
                Number(product.stock) <= Number(product.min_stock) && (
                  <span className="hidden rounded-full bg-destructive/10 px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-destructive md:inline">
                    Repor
                  </span>
                )}
              <span
                className={`hidden rounded-full px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] md:inline ${
                  product.active === false
                    ? "bg-secondary text-muted-foreground"
                    : "bg-accent/12 text-accent"
                }`}
              >
                {product.active === false ? "Inativo" : "Ativo"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditing(product);
                  setDialogOpen(true);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                aria-label="Editar"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => remove(product)}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                aria-label="Remover"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <ProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editing}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["products"] })}
      />
    </div>
  );
}
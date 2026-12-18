const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, PackagePlus, Pencil, Plus, Search, Trash2, TriangleAlert } from "lucide-react";

import { stockQuery } from "@/lib/queries";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import EmptyState from "@/components/EmptyState";
import StockDialog from "@/components/stock/StockDialog";
import AdjustStockDialog from "@/components/stock/AdjustStockDialog";
import { Input } from "@/components/ui/input";
import { brl, qty } from "@/lib/format";
import { isLowStock, lowStockCount, stockValue } from "@/lib/stock";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/estoque")({
  component: EstoquePage,
});

function EstoquePage() {
  const queryClient = useQueryClient();
  const { data: items = [] } = useQuery(stockQuery);
  const [query, setQuery] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [adjusting, setAdjusting] = useState(null);

  const low = lowStockCount(items);

  const filtered = items
    .filter((item) => (onlyLow ? isLowStock(item) : true))
    .filter((item) =>
      !query.trim()
        ? true
        : `${item.name} ${item.category || ""} ${item.supplier || ""}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
    );

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["stock"] });
  }

  async function remove(item) {
    if (!window.confirm(`Remover "${item.name}" do estoque?`)) return;
    try {
      await db.entities.StockItem.delete(item.id);
      refresh();
      toast.success("Insumo removido");
    } catch {
      toast.error("Não foi possível remover o insumo");
    }
  }

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Gestão"
        title="Estoque"
        description="Insumos, quantidades mínimas e alertas de reposição."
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
            Novo insumo
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Insumos" value={items.length} hint="cadastrados" icon={Boxes} />
        <StatCard
          label="Abaixo do mínimo"
          value={low}
          hint={low ? "reponha o quanto antes" : "tudo em ordem"}
          icon={TriangleAlert}
          tone={low ? "amber" : "teal"}
        />
        <StatCard
          label="Valor em estoque"
          value={brl(stockValue(items))}
          hint="quantidade × custo"
          icon={PackagePlus}
          tone="blue"
        />
      </div>

      <div className="mb-5 mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar insumo…"
            className="h-10 rounded-xl bg-card pl-10 text-[13px]"
          />
        </div>
        <div className="flex gap-1.5">
          {[
            { id: false, label: "Todos" },
            { id: true, label: `Abaixo do mínimo (${low})` },
          ].map((option) => (
            <button
              key={String(option.id)}
              type="button"
              onClick={() => setOnlyLow(option.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                onlyLow === option.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!filtered.length ? (
        <EmptyState
          icon={Boxes}
          title={onlyLow ? "Nada abaixo do mínimo" : "Nenhum insumo cadastrado"}
          description={
            onlyLow
              ? "Todos os insumos estão acima da quantidade mínima."
              : "Cadastre a costela, o queijo, a farinha e tudo que precisa ter sempre em casa."
          }
        />
      ) : (
        <div className="surface divide-y divide-border/70 overflow-hidden">
          {filtered.map((item) => {
            const lowItem = isLowStock(item);
            return (
              <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[9.5px] font-bold uppercase ${
                    lowItem ? "bg-destructive/10 text-destructive" : "bg-secondary text-primary"
                  }`}
                >
                  {item.category?.slice(0, 3)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">{item.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.category} · mín. {qty(item.min_quantity)} {item.unit}
                    {item.supplier ? ` · ${item.supplier}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`num text-[13px] ${
                      lowItem ? "text-destructive" : "text-foreground"
                    }`}
                  >
                    {qty(item.quantity)} {item.unit}
                  </p>
                  {lowItem && (
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-destructive">
                      repor
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setAdjusting(item)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                  aria-label="Movimentar estoque"
                >
                  <PackagePlus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(item);
                    setDialogOpen(true);
                  }}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                  aria-label="Editar"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(item)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Remover"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <StockDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        onSaved={refresh}
      />
      <AdjustStockDialog
        open={!!adjusting}
        onOpenChange={(value) => !value && setAdjusting(null)}
        item={adjusting}
        onSaved={refresh}
      />
    </div>
  );
}
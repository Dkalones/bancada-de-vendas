import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Armchair, Clock, Plus, Users } from "lucide-react";
import { openOrdersQuery, tablesQuery } from "@/lib/queries";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import TableDialog from "@/components/tables/TableDialog";
import { brl, timeOf } from "@/lib/format";

export const Route = createFileRoute("/_authed/mesas")({
  component: MesasPage,
});

const ZONES = ["Salão", "Varanda", "Área externa"];

function orderTotal(order) {
  if (typeof order.total === "number" && order.total > 0) return order.total;
  return (order.items || []).reduce((sum, item) => sum + item.price * item.qty, 0);
}

function MesasPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: tables = [] } = useQuery(tablesQuery);
  const { data: openOrders = [] } = useQuery(openOrdersQuery);
  const [dialogOpen, setDialogOpen] = useState(false);

  const activeTables = tables.filter((table) => table.active !== false);
  const openValue = openOrders.reduce((sum, order) => sum + orderTotal(order), 0);
  const busyCount = activeTables.filter((table) =>
    openOrders.some((order) => order.table_id === table.id),
  ).length;

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Salão"
        title="Mesas"
        description="Toque em uma mesa para abrir ou retomar a comanda."
        actions={
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-[13px] font-semibold text-accent-foreground transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            Nova mesa
          </button>
        }
      />

      <div className="mb-8 grid grid-cols-3 gap-3">
        {[
          { label: "Livres", value: activeTables.length - busyCount },
          { label: "Ocupadas", value: busyCount },
          { label: "Em aberto", value: brl(openValue) },
        ].map((item) => (
          <div key={item.label} className="surface px-4 py-3">
            <p className="ledger-head">{item.label}</p>
            <p className="num mt-2 text-[20px] leading-none text-foreground">{item.value}</p>
          </div>
        ))}
      </div>

      {!activeTables.length && (
        <EmptyState
          icon={Armchair}
          title="Nenhuma mesa cadastrada"
          description="Cadastre as mesas do salão para começar a abrir comandas."
        />
      )}

      <div className="space-y-9">
        {ZONES.map((zone) => {
          const zoneTables = activeTables.filter((table) => (table.zone || "Salão") === zone);
          if (!zoneTables.length) return null;
          return (
            <section key={zone}>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-display text-[15px] font-semibold tracking-tight">{zone}</h2>
                <span className="text-[11px] text-muted-foreground">{zoneTables.length} mesas</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {zoneTables.map((table) => {
                  const order = openOrders.find((item) => item.table_id === table.id);
                  return (
                    <button
                      key={table.id}
                      type="button"
                      onClick={() => navigate({ to: "/pdv", search: { mesa: table.label } })}
                      className={`surface surface-hover flex flex-col gap-3 p-4 text-left ${
                        order ? "border-accent/40" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-[14px] font-semibold text-foreground">
                            {table.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {table.seats} lugares
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                            order
                              ? "bg-accent/15 text-accent"
                              : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {order ? "Ocupada" : "Livre"}
                        </span>
                      </div>

                      {order ? (
                        <div className="flex items-end justify-between">
                          <div className="space-y-1 text-[10.5px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {timeOf(order.opened_at)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {order.guests || 1}
                            </span>
                          </div>
                          <span className="num text-[15px] text-foreground">
                            {brl(orderTotal(order))}
                          </span>
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground">Abrir comanda</p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <TableDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["tables"] })}
      />
    </div>
  );
}
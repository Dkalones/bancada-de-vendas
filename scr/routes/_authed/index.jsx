import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Armchair, Banknote, Coins, Plus, TrendingUp } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import ModuleCard from "@/components/ModuleCard";
import { MODULES } from "@/lib/nav";
import {
  closedOrdersQuery,
  currentCashQuery,
  openOrdersQuery,
  stockQuery,
  tablesQuery,
} from "@/lib/queries";
import { brl, firstName, longDate, pct, timeOf } from "@/lib/format";
import { startOfDayIso, summarize } from "@/lib/reporting";
import { lowStockCount } from "@/lib/stock";
import LowStockBanner from "@/components/stock/LowStockBanner";

export const Route = createFileRoute("/_authed/")({
  component: HomePage,
});

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function orderTotal(order) {
  if (typeof order.total === "number" && order.total > 0) return order.total;
  return (order.items || []).reduce((sum, item) => sum + item.price * item.qty, 0);
}

function HomePage() {
  const { user } = Route.useRouteContext();
  const { data: closed = [] } = useQuery(closedOrdersQuery(startOfDayIso(0)));
  const { data: openOrders = [] } = useQuery(openOrdersQuery);
  const { data: tables = [] } = useQuery(tablesQuery);
  const { data: cash = null } = useQuery(currentCashQuery);
  const { data: stock = [] } = useQuery(stockQuery);

  const today = summarize(closed);
  const guests = openOrders.reduce((sum, order) => sum + (Number(order.guests) || 0), 0);
  const busy = tables.filter((table) =>
    openOrders.some((order) => order.table_id === table.id),
  ).length;

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Início"
        title={`${greeting()}, ${firstName(user?.full_name) || "chef"}`}
        description={`${longDate()} · o salão agora`}
        actions={
          <>
            <Link
              to="/mesas"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition hover:border-foreground/20"
            >
              <Armchair className="h-4 w-4" />
              Mesas
            </Link>
            <Link
              to="/pdv"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-[13px] font-semibold text-accent-foreground shadow-[0_12px_24px_-14px_rgba(24,188,156,0.9)] transition hover:brightness-105"
            >
              <Plus className="h-4 w-4" />
              Nova comanda
            </Link>
          </>
        }
      />

      <LowStockBanner count={lowStockCount(stock)} />

      <p className="ledger-head mb-3">Hoje</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Vendas"
          value={brl(today.revenue)}
          hint={`${today.orders} ${today.orders === 1 ? "comanda" : "comandas"} · ticket ${brl(today.ticket)}`}
          icon={Coins}
        />
        <StatCard
          label="Lucro do dia"
          value={brl(today.profit)}
          hint={today.missingCost ? "cadastre o custo dos itens" : `margem de ${pct(today.margin)}`}
          icon={TrendingUp}
          tone="teal"
        />
        <StatCard
          label="Mesas ocupadas"
          value={`${busy}/${tables.length}`}
          hint={`${guests} pessoas no salão`}
          icon={Armchair}
          tone="navy"
        />
        <StatCard
          label="Caixa"
          value={cash ? "Aberto" : "Fechado"}
          hint={cash ? `desde ${timeOf(cash.opened_at)} · ${cash.operator_name || "operador"}` : "abra o caixa para vender"}
          icon={Banknote}
          tone={cash ? "teal" : "amber"}
        />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-[17px] font-semibold tracking-tight">Módulos</h2>
            <span className="text-[11.5px] text-muted-foreground">organização do sistema</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {MODULES.map((item) => (
              <ModuleCard key={item.to} {...item} />
            ))}
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-[17px] font-semibold tracking-tight">
              Comandas abertas
            </h2>
            <Link to="/mesas" className="text-[11.5px] font-semibold text-accent hover:underline">
              ver salão
            </Link>
          </div>

          <div className="surface divide-y divide-border/80 overflow-hidden">
            {openOrders.slice(0, 6).map((order) => (
              <Link
                key={order.id}
                to="/pdv"
                search={{ mesa: order.table_label || undefined }}
                className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-secondary/60"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary font-display text-[11px] font-semibold text-primary">
                  {order.table_label ? order.table_label.replace(/\D/g, "") || "M" : "B"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    {order.table_label || "Balcão"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {order.guests || 1} {(order.guests || 1) === 1 ? "pessoa" : "pessoas"} · desde{" "}
                    {timeOf(order.opened_at)}
                  </p>
                </div>
                <span className="num text-[13px] text-foreground">{brl(orderTotal(order))}</span>
              </Link>
            ))}
            {!openOrders.length && (
              <p className="px-4 py-10 text-center text-[12.5px] leading-relaxed text-muted-foreground">
                Nenhuma comanda aberta agora. Toque em “Nova comanda” para começar.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
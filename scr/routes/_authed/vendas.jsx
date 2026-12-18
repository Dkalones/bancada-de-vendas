import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ReceiptText } from "lucide-react";
import { closedOrdersQuery } from "@/lib/queries";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import ReceiptDialog from "@/components/pdv/ReceiptDialog";
import { brl, dateTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/vendas")({
  component: VendasPage,
});

const PAYMENTS = {
  dinheiro: "Dinheiro",
  credito: "Crédito",
  debito: "Débito",
  pix: "Pix",
  outro: "Outro",
};

const PERIODS = [
  { id: 0, label: "Hoje" },
  { id: 6, label: "7 dias" },
  { id: 29, label: "30 dias" },
  { id: null, label: "Tudo" },
];

function startOf(daysAgo) {
  if (daysAgo === null) return null;
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
}

function VendasPage() {
  const [days, setDays] = useState(0);
  const [selected, setSelected] = useState(null);
  const { data: orders = [] } = useQuery(closedOrdersQuery(startOf(days)));

  const total = orders.reduce((sum, order) => sum + (Number(order.total) || 0), 0);
  const ticket = orders.length ? total / orders.length : 0;

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Gestão"
        title="Vendas"
        description="Todas as comandas fechadas, com comprovante."
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl bg-secondary p-1">
          {PERIODS.map((period) => (
            <button
              key={String(period.id)}
              type="button"
              onClick={() => setDays(period.id)}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                days === period.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {period.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-5 text-[11.5px] text-muted-foreground">
          <span>
            <span className="num mr-1 text-[13px] text-foreground">{orders.length}</span>
            comandas
          </span>
          <span>
            ticket <span className="num ml-1 text-[13px] text-foreground">{brl(ticket)}</span>
          </span>
          <span>
            total <span className="num ml-1 text-[13px] text-accent">{brl(total)}</span>
          </span>
        </div>
      </div>

      {!orders.length ? (
        <EmptyState
          icon={ReceiptText}
          title="Nenhuma venda no período"
          description="Feche uma comanda no PDV para ela aparecer aqui."
        />
      ) : (
        <div className="surface divide-y divide-border/70 overflow-hidden">
          <div className="hidden grid-cols-[90px_1fr_120px_110px_110px] gap-3 px-4 py-2.5 md:grid">
            <span className="ledger-head">Comanda</span>
            <span className="ledger-head">Cliente / mesa</span>
            <span className="ledger-head">Pagamento</span>
            <span className="ledger-head text-right">Itens</span>
            <span className="ledger-head text-right">Total</span>
          </div>
          {orders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => setSelected(order)}
              className="grid w-full grid-cols-2 items-center gap-3 px-4 py-3 text-left transition hover:bg-secondary/50 md:grid-cols-[90px_1fr_120px_110px_110px]"
            >
              <span className="num text-[12.5px] text-foreground">{order.number || "—"}</span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold text-foreground">
                  {order.customer_name || order.table_label || "Balcão"}
                </span>
                <span className="block text-[10.5px] text-muted-foreground">
                  {dateTime(order.closed_at)}
                </span>
              </span>
              <span className="text-[11.5px] text-muted-foreground">
                {PAYMENTS[order.payment_method] || "—"}
              </span>
              <span className="hidden text-right text-[11.5px] text-muted-foreground md:block">
                {(order.items || []).reduce((sum, item) => sum + item.qty, 0)}
              </span>
              <span className="num text-right text-[13px] text-foreground">{brl(order.total)}</span>
            </button>
          ))}
        </div>
      )}

      <ReceiptDialog
        open={!!selected}
        onOpenChange={() => setSelected(null)}
        order={selected}
      />
    </div>
  );
}
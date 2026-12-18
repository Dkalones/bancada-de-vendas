const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChefHat, Clock } from "lucide-react";

import { kitchenOrdersQuery } from "@/lib/queries";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/cozinha")({
  component: CozinhaPage,
});

const STEPS = {
  enviado: { label: "Aguardando", tone: "bg-[#F39C12]/14 text-[#b9770e]", next: "preparando", action: "Iniciar preparo" },
  preparando: { label: "Em preparo", tone: "bg-[#3498DB]/14 text-[#2b7fba]", next: "pronto", action: "Marcar pronto" },
  pronto: { label: "Pronto", tone: "bg-accent/14 text-accent", next: "nenhum", action: "Entregue" },
};

function elapsed(from, now) {
  if (!from) return "—";
  const minutes = Math.max(0, Math.round((now - new Date(from).getTime()) / 60000));
  if (minutes < 1) return "agora";
  return `${minutes} min`;
}

function CozinhaPage() {
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading } = useQuery(kitchenOrdersQuery);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  async function advance(order, status) {
    try {
      await db.entities.Order.update(order.id, { kitchen_status: status });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    } catch {
      toast.error("Não foi possível atualizar o pedido");
    }
  }

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Operação"
        title="Cozinha"
        description="Pedidos enviados pelo salão, na ordem em que chegaram."
      />

      {isLoading && <p className="text-[12.5px] text-muted-foreground">Carregando pedidos…</p>}

      {!isLoading && !orders.length && (
        <EmptyState
          icon={ChefHat}
          title="Nenhum pedido na cozinha"
          description="Quando o salão enviar uma comanda, ela aparece aqui automaticamente."
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {orders.map((order) => {
          const step = STEPS[order.kitchen_status] || STEPS.enviado;
          return (
            <div key={order.id} className="surface flex flex-col overflow-hidden">
              <div className="flex items-start justify-between gap-2 border-b border-border/70 px-4 py-3">
                <div>
                  <p className="font-display text-[14px] font-semibold text-foreground">
                    {order.table_label || order.number}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Comanda {order.number} · {order.operator_name || "salão"}
                  </p>
                </div>
                <span className={`rounded-full px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] ${step.tone}`}>
                  {step.label}
                </span>
              </div>

              <div className="flex-1 space-y-1.5 px-4 py-3">
                {(order.items || []).map((item, index) => (
                  <div key={index} className="flex items-start gap-2 text-[12.5px]">
                    <span className="num w-6 shrink-0 text-accent">{item.qty}×</span>
                    <span className="text-foreground">{item.name}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/70 px-4 py-3">
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {elapsed(order.kitchen_sent_at, now)}
                </span>
                <Button
                  type="button"
                  onClick={() => advance(order, step.next)}
                  className="h-8 rounded-lg bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground"
                >
                  {step.action}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
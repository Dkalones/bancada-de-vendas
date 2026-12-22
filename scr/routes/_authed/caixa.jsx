import { db } from "@/api/localDatabase";

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, CircleMinus, CirclePlus, Lock, Wallet } from "lucide-react";

import { asArray, currentCashQuery } from "@/lib/queries";
import { brl, dateTime, round2 } from "@/lib/format";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import MovementDialog from "@/components/cash/MovementDialog";
import CloseCashDialog from "@/components/cash/CloseCashDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/caixa")({
  component: CaixaPage,
});

function CaixaPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: cash = null } = useQuery(currentCashQuery);
  const { data: sessions = [] } = useQuery({
    queryKey: ["cash", "historico"],
    queryFn: async () =>
      asArray(await db.entities.CashSession.list({ sort: "-opened_at", limit: 30 })),
  });
  const { data: sessionOrders = [] } = useQuery({
    queryKey: ["orders", "sessao", cash?.id],
    enabled: !!cash?.id,
    queryFn: async () =>
      asArray(
        await db.entities.Order.filter(
          { status: "fechada", cash_session_id: cash.id },
          { sort: "-closed_at", limit: 300 },
        ),
      ),
  });

  const [opening, setOpening] = useState("");
  const [movementOpen, setMovementOpen] = useState(false);
  const [movementType, setMovementType] = useState("sangria");
  const [closeOpen, setCloseOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    const movements = cash?.movements || [];
    const suprimentos = movements
      .filter((item) => item.type === "suprimento")
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const sangrias = movements
      .filter((item) => item.type === "sangria")
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const cashSales = sessionOrders
      .filter((order) => order.payment_method === "dinheiro")
      .reduce(
        (sum, order) => sum + (Number(order.paid_amount) || 0) - (Number(order.change_amount) || 0),
        0,
      );
    const otherSales = sessionOrders
      .filter((order) => order.payment_method !== "dinheiro")
      .reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const byMethod = sessionOrders.reduce((acc, order) => {\n      const method = order.payment_method || "outro";\n      const amount = method === "dinheiro" ? Math.max(0, (Number(order.paid_amount) || 0) - (Number(order.change_amount) || 0)) : (Number(order.total) || 0);\n      acc[method] = (acc[method] || 0) + amount;\n      return acc;\n    }, {});\n    const expected = round2((cash?.opening_amount || 0) + cashSales + suprimentos - sangrias);
    return {
      suprimentos,
      sangrias,
      cashSales: round2(cashSales),
      otherSales: round2(otherSales),
      expected,
      total: round2(cashSales + otherSales),\n      byMethod,
    };
  }, [cash, sessionOrders]);

  function startMovement(type) { setMovementType(type); setMovementOpen(true); }

  async function openSession() {
    setBusy(true);
    try {
      await db.entities.CashSession.create({
        status: "aberto",
        opened_at: new Date().toISOString(),
        opening_amount: Number(opening) || 0,
        operator_name: user?.full_name || "",
        movements: [],
      });
      queryClient.invalidateQueries({ queryKey: ["cash"] });
      setOpening("");
      toast.success("Caixa aberto");
    } catch {
      toast.error("Não foi possível abrir o caixa");
    } finally {
      setBusy(false);
    }
  }

  async function addMovement(data) {
    try {
      const movements = [
        ...(cash.movements || []),
        { ...data, at: new Date().toISOString() },
      ];
      await db.entities.CashSession.update(cash.id, { movements });
      queryClient.invalidateQueries({ queryKey: ["cash"] });
      setMovementOpen(false);
      toast.success("Movimento registrado");
    } catch {
      toast.error("Não foi possível registrar o movimento");
    }
  }

  async function closeSession(counted) {
    setBusy(true);
    try {
      await db.entities.CashSession.update(cash.id, {
        status: "fechado",
        closed_at: new Date().toISOString(),
        closing_amount: counted,
        expected_amount: totals.expected,
        difference: round2(counted - totals.expected),
      });
      queryClient.invalidateQueries({ queryKey: ["cash"] });
      setCloseOpen(false);
      toast.success("Caixa fechado");
    } catch {
      toast.error("Não foi possível fechar o caixa");
    } finally {
      setBusy(false);
    }
  }

  if (!cash) {
    return (
      <div className="rise">
        <PageHeader
          eyebrow="Operação"
          title="Caixa"
          description="Abra o caixa para começar a receber pagamentos."
        />

        <div className="surface max-w-md p-6">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-primary">
            <Lock className="h-[18px] w-[18px]" />
          </span>
          <h2 className="mt-4 font-display text-[16px] font-semibold text-foreground">
            Caixa fechado
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
            Informe o fundo de troco que está na gaveta.
          </p>
          <div className="mt-5">
            <label className="field-label">Valor inicial</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={opening}
              onChange={(event) => setOpening(event.target.value)}
              placeholder="0,00"
              className="num h-11 rounded-xl text-[15px]"
            />
          </div>
          <Button
            onClick={openSession}
            disabled={busy}
            className="mt-3 h-11 w-full rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
          >
            Abrir caixa
          </Button>
        </div>

        {!!sessions.length && <SessionsHistory sessions={sessions.filter((item) => item.status === "fechado")} />}
      </div>
    );
  }

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Operação"
        title="Caixa"
        description={`Aberto em ${dateTime(cash.opened_at)} por ${cash.operator_name || "operador"}.`}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => startMovement("sangria")}
              className="h-10 rounded-xl text-[12.5px] font-semibold"
            >
              <CircleMinus className="h-4 w-4" />
              Sangria
            </Button>
            <Button
              variant="outline"
              onClick={() => startMovement("suprimento")}
              className="h-10 rounded-xl text-[12.5px] font-semibold"
            >
              <CirclePlus className="h-4 w-4" />
              Suprimento
            </Button>
            <Button
              onClick={() => setCloseOpen(true)}
              className="h-10 rounded-xl bg-primary text-[12.5px] font-semibold text-primary-foreground"
            >
              <Lock className="h-4 w-4" />
              Fechar caixa
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Abertura" value={brl(cash.opening_amount)} hint="fundo de troco" icon={Wallet} tone="navy" />
        <StatCard label="Dinheiro em caixa" value={brl(totals.expected)} hint="esperado na gaveta" icon={Wallet} />
        <StatCard label="Vendido na sessão" value={brl(totals.total)} hint={`${sessionOrders.length} comandas`} icon={ArrowUpRight} tone="blue" />
        <StatCard label="Sangrias" value={brl(totals.sangrias)} hint={`suprimentos ${brl(totals.suprimentos)}`} icon={ArrowDownRight} tone="amber" />
      </div>

      <section className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">Resumo por forma de pagamento</h2>
          <span className="text-[11px] text-muted-foreground">Vendas desta sessão</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {[
            ["Dinheiro", totals.byMethod.dinheiro || 0],
            ["Pix", totals.byMethod.pix || 0],
            ["Crédito", totals.byMethod.credito || 0],
            ["Débito", totals.byMethod.debito || 0],
            ["Outros", totals.byMethod.outro || 0],
          ].map(([label, value]) => (
            <div key={label} className="surface p-4">
              <p className="text-[11px] text-muted-foreground">{label}</p>
              <p className="num mt-2 text-[17px] font-semibold text-foreground">{brl(value)}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-[15px] font-semibold tracking-tight">Movimentos</h2>
          <div className="surface divide-y divide-border/70 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 text-[12px]">
              <span className="text-muted-foreground">Abertura</span>
              <span className="num text-foreground">{brl(cash.opening_amount)}</span>
            </div>
            {(cash.movements || []).map((item, index) => (
              <div key={index} className="flex items-center justify-between px-4 py-3 text-[12px]">
                <span className="text-muted-foreground">
                  {item.type === "sangria" ? "Sangria" : "Suprimento"}
                  {item.note ? ` · ${item.note}` : ""}
                </span>
                <span className={`num ${item.type === "sangria" ? "text-destructive" : "text-accent"}`}>
                  {item.type === "sangria" ? "-" : "+"}
                  {brl(item.amount)}
                </span>
              </div>
            ))}
            {!(cash.movements || []).length && (
              <p className="px-4 py-6 text-center text-[12px] text-muted-foreground">
                Nenhuma sangria ou suprimento registrado.
              </p>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-3 font-display text-[15px] font-semibold tracking-tight">
            Vendas desta sessão
          </h2>
          <div className="surface divide-y divide-border/70 overflow-hidden">
            {sessionOrders.slice(0, 8).map((order) => (
              <div key={order.id} className="flex items-center justify-between px-4 py-3 text-[12px]">
                <span className="text-muted-foreground">
                  {order.number} · {order.table_label || "Balcão"}
                </span>
                <span className="num text-foreground">{brl(order.total)}</span>
              </div>
            ))}
            {!sessionOrders.length && (
              <p className="px-4 py-6 text-center text-[12px] text-muted-foreground">
                Nenhuma venda registrada nesta sessão ainda.
              </p>
            )}
          </div>
        </section>
      </div>

      <SessionsHistory sessions={sessions.filter((item) => item.status === "fechado")} />

      <MovementDialog open={movementOpen} onOpenChange={setMovementOpen} onConfirm={addMovement} initialType={movementType} />
      <CloseCashDialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        expected={totals.expected}
        onConfirm={closeSession}
      />
    </div>
  );
}

function SessionsHistory({ sessions }) {
  if (!sessions.length) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-3 font-display text-[15px] font-semibold tracking-tight">Caixas anteriores</h2>
      <div className="surface divide-y divide-border/70 overflow-hidden">
        {sessions.map((session) => (
          <div key={session.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[12px]">
            <span className="text-muted-foreground">
              {dateTime(session.opened_at)} → {dateTime(session.closed_at)}
            </span>
            <span className="flex items-center gap-4">
              <span className="num text-foreground">{brl(session.closing_amount)}</span>
              <span
                className={`num ${
                  Number(session.difference) === 0 ? "text-muted-foreground" : "text-destructive"
                }`}
              >
                {Number(session.difference) > 0 ? "+" : ""}
                {brl(session.difference)}
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
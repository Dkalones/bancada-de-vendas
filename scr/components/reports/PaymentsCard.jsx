import { brl, pct } from "@/lib/format";
import { PAYMENT_LABELS } from "@/lib/reporting";

export default function PaymentsCard({ payments }) {
  return <section>
    <h2 className="mb-3 font-display text-[15px] font-semibold tracking-tight">Formas de pagamento</h2>
    <div className="surface divide-y divide-border/70 overflow-hidden">
      {payments.map((item) => <div key={item.key} className="px-4 py-3">
        <div className="flex items-center justify-between text-[12.5px]"><span className="font-medium text-foreground">{PAYMENT_LABELS[item.key] || "Outro"}</span><span className="num text-foreground">{brl(item.value)}</span></div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-accent" style={{ width: Math.min(100, item.share) + "%" }} /></div>
        <p className="mt-1 text-[10.5px] text-muted-foreground">{pct(item.share)} · {item.count} {item.count === 1 ? "comanda" : "comandas"}</p>
      </div>)}
      {!payments.length && <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">Nenhuma venda no período.</p>}
    </div>
  </section>;
}
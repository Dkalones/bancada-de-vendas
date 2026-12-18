import { brl, pct } from "@/lib/format";

const PAYMENTS = {
  dinheiro: "Dinheiro",
  credito: "Crédito",
  debito: "Débito",
  pix: "Pix",
  outro: "Outro",
};

export default function SalesBreakdown({ payments, categories }) {
  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-3 font-display text-[15px] font-semibold tracking-tight">
          Formas de pagamento
        </h2>
        <div className="surface divide-y divide-border/70 overflow-hidden">
          {payments.map((item) => (
            <div key={item.key} className="px-4 py-3">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-foreground">
                  {PAYMENTS[item.key] || "Outro"}
                </span>
                <span className="num text-foreground">{brl(item.value)}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${Math.min(100, item.share)}%` }}
                />
              </div>
              <p className="mt-1 text-[10.5px] text-muted-foreground">{pct(item.share)}</p>
            </div>
          ))}
          {!payments.length && (
            <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">
              Nenhuma venda no período.
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-[15px] font-semibold tracking-tight">
          Vendas por categoria
        </h2>
        <div className="surface divide-y divide-border/70 overflow-hidden">
          {categories.slice(0, 8).map((item) => (
            <div key={item.label} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-foreground">
                {item.label}
              </span>
              <span className="text-[11px] text-muted-foreground">{item.qty} un</span>
              <span className="num w-20 text-right text-[12.5px] text-foreground">
                {brl(item.revenue)}
              </span>
            </div>
          ))}
          {!categories.length && (
            <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">
              Nenhuma venda no período.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
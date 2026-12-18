import EmptyState from "@/components/EmptyState";
import { brl } from "@/lib/format";

export default function TopProducts({ items }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-[15px] font-semibold tracking-tight">
        Mais vendidos e lucro
      </h2>
      {!items.length ? (
        <EmptyState
          title="Sem dados no período"
          description="Feche comandas para ver os itens que mais saem."
        />
      ) : (
        <div className="surface overflow-hidden">
          <div className="grid grid-cols-[1fr_44px_88px_88px] gap-2 border-b border-border/70 px-4 py-2.5">
            <span className="ledger-head">Item</span>
            <span className="ledger-head text-right">Qtd</span>
            <span className="ledger-head text-right">Vendas</span>
            <span className="ledger-head text-right">Lucro</span>
          </div>
          <div className="divide-y divide-border/70">
            {items.map((item, index) => (
              <div
                key={item.name}
                className="grid grid-cols-[1fr_44px_88px_88px] items-center gap-2 px-4 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="num w-4 shrink-0 text-[10.5px] text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="truncate text-[12.5px] font-medium text-foreground">
                    {item.name}
                  </span>
                </div>
                <span className="text-right text-[11px] text-muted-foreground">{item.qty}×</span>
                <span className="num text-right text-[12px] text-foreground">
                  {brl(item.revenue)}
                </span>
                <span
                  className={`num text-right text-[12px] ${
                    item.profit > 0 ? "text-accent" : "text-muted-foreground"
                  }`}
                >
                  {brl(item.profit)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
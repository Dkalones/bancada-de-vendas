export default function PeriodHighlights({ items }) {
  return <section className="surface mt-6 p-4">
    <p className="eyebrow mb-3">Situação atual</p>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => <div key={item.label} className="min-w-0 border-l-2 border-accent/40 pl-3">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{item.label}</p>
        <p className="mt-1 truncate font-display text-[15px] font-semibold text-foreground">{item.value}</p>
        <p className="truncate text-[11px] text-muted-foreground">{item.hint}</p>
      </div>)}
    </div>
  </section>;
}
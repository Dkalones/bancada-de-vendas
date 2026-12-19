import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
const COLORS = ["#18bc9c", "#3498db", "#182735", "#f0a500", "#e2574c", "#8e6cd8", "#9aa9b2"];
export default function ShareDonut({ title, hint, data, centerValue, centerLabel, valueFormat, emptyText }) {
  return <section className="surface p-5">
    <div className="mb-4 flex items-baseline justify-between gap-3"><h2 className="font-display text-[15px] font-semibold tracking-tight">{title}</h2>{hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}</div>
    {!data.length ? <p className="py-12 text-center text-[12px] text-muted-foreground">{emptyText || "Nenhuma venda no período."}</p> : (
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-[186px] w-[186px] shrink-0"><ResponsiveContainer width="100%" height="100%"><PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={56} outerRadius={88} paddingAngle={2} stroke="none">{data.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}</Pie>
          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e4eaed", fontSize: 12, fontFamily: "Manrope, sans-serif" }} formatter={(value, name) => [valueFormat ? valueFormat(value) : value, name]} />
        </PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><p className="num text-[15px] leading-none text-foreground">{centerValue}</p><p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{centerLabel}</p></div></div></div>
        <ul className="min-w-0 flex-1 space-y-2">{data.map((item, index) => <li key={item.name} className="flex items-center gap-2.5 text-[12.5px]">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: COLORS[index % COLORS.length] }} /><span className="min-w-0 flex-1 truncate text-foreground">{item.name}</span><span className="num shrink-0 text-foreground">{item.label}</span><span className="w-[98px] shrink-0 text-right text-[10.5px] text-muted-foreground">{item.extra}</span>
        </li>)}</ul>
      </div>
    )}
  </section>;
}
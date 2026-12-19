import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { brl } from "@/lib/format";

export default function HourlyChart({ data }) {
  const active = data.filter((row) => row.orders > 0);
  const peak = active.reduce((max, row) => row.orders > (max?.orders || 0) ? row : max, null);
  return (
    <section className="surface mt-6 p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[15px] font-semibold tracking-tight">Horários de maior movimento</h2>
        <span className="text-[11px] text-muted-foreground">{peak ? "pico às " + peak.hour + " · " + peak.orders + " comandas" : "sem vendas"}</span>
      </div>
      {!active.length ? <p className="py-12 text-center text-[12px] text-muted-foreground">Nenhuma venda no período.</p> : (
        <div className="h-[220px] w-full"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={active} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e4eaed" /><XAxis dataKey="hour" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6b7f8d" }} /><YAxis hide />
            <Tooltip cursor={{ fill: "rgba(24,188,156,0.08)" }} contentStyle={{ borderRadius: 12, border: "1px solid #e4eaed", fontSize: 12, fontFamily: "Manrope, sans-serif" }} formatter={(value, name, item) => [brl(value) + " · " + (item?.payload?.orders || 0) + " comandas", "Faturamento"]} />
            <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={40}>{active.map((row) => <Cell key={row.hour} fill={row.hour === peak.hour ? "#182735" : "#18bc9c"} />)}</Bar>
          </BarChart>
        </ResponsiveContainer></div>
      )}
    </section>
  );
}
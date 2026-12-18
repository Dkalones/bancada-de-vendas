import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { brl } from "@/lib/format";

export default function RevenueProfitChart({ data }) {
  return (
    <section className="surface mt-6 p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-[15px] font-semibold tracking-tight">
          Faturamento e lucro por dia
        </h2>
        <span className="text-[11px] text-muted-foreground">em reais</span>
      </div>
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e4eaed" />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#6b7f8d" }}
            />
            <YAxis hide />
            <Tooltip
              cursor={{ fill: "rgba(24,188,156,0.08)" }}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #e4eaed",
                fontSize: 12,
                fontFamily: "Manrope, sans-serif",
              }}
              formatter={(value, name) => [brl(value), name]}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar
              dataKey="revenue"
              name="Faturamento"
              fill="#18bc9c"
              radius={[6, 6, 0, 0]}
              maxBarSize={44}
            />
            <Line
              dataKey="profit"
              name="Lucro"
              type="monotone"
              stroke="#182735"
              strokeWidth={2}
              dot={{ r: 3, fill: "#182735" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
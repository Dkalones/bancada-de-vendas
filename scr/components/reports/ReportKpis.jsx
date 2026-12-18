import { Coins, Percent, TrendingDown, TrendingUp } from "lucide-react";
import StatCard from "@/components/StatCard";
import { brl, pct } from "@/lib/format";

export default function ReportKpis({ summary }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard
        label="Faturamento"
        value={brl(summary.revenue)}
        hint={`${summary.orders} ${summary.orders === 1 ? "comanda" : "comandas"}`}
        icon={Coins}
      />
      <StatCard
        label="Custo dos itens"
        value={brl(summary.cost)}
        hint={`${summary.units} itens vendidos`}
        icon={TrendingDown}
        tone="amber"
      />
      <StatCard
        label="Lucro"
        value={brl(summary.profit)}
        hint={`margem de ${pct(summary.margin)}`}
        icon={TrendingUp}
        tone="teal"
      />
      <StatCard
        label="Ticket médio"
        value={brl(summary.ticket)}
        hint="por comanda"
        icon={Percent}
        tone="blue"
      />
    </div>
  );
}
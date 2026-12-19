import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, TriangleAlert } from "lucide-react";
import { buildReportPdf } from "@/lib/reportPdf";
import { closedOrdersQuery } from "@/lib/queries";
import PageHeader from "@/components/PageHeader";
import ReportKpis from "@/components/reports/ReportKpis";
import PeriodHighlights from "@/components/reports/PeriodHighlights";
import RevenueProfitChart from "@/components/reports/RevenueProfitChart";
import HourlyChart from "@/components/reports/HourlyChart";
import ShareDonut from "@/components/reports/ShareDonut";
import PaymentsCard from "@/components/reports/PaymentsCard";
import TopProducts from "@/components/reports/TopProducts";
import { byCategory, byHour, byPayment, daySeries, dishShare, periodHighlights, startOfDayIso, summarize, topItems } from "@/lib/reporting";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_authed/relatorios")({ component: RelatoriosPage });

const RANGES = [
  { id: 0, label: "Hoje" },
  { id: 6, label: "7 dias" },
  { id: 29, label: "30 dias" },
  { id: 89, label: "90 dias" },
];

function RelatoriosPage() {
  const [range, setRange] = useState(6);
  const { data: orders = [] } = useQuery(closedOrdersQuery(startOfDayIso(range)));
  const summary = useMemo(() => summarize(orders), [orders]);
  const series = useMemo(() => daySeries(orders, range), [orders, range]);
  const payments = useMemo(() => byPayment(orders, summary.revenue), [orders, summary.revenue]);
  const categories = useMemo(() => byCategory(orders), [orders]);
  const top = useMemo(() => topItems(orders), [orders]);
  const hours = useMemo(() => byHour(orders), [orders]);
  const dishes = useMemo(() => dishShare(orders), [orders]);
  const highlights = useMemo(() => periodHighlights({ series, hours, dishes, payments }), [series, hours, dishes, payments]);
  const dishData = useMemo(() => dishes.map((item) => ({
    name: item.name, value: item.qty, label: item.qty + "×", extra: "lucro " + brl(item.profit),
  })), [dishes]);
  const categoryData = useMemo(() => categories.slice(0, 7).map((item) => ({
    name: item.label, value: item.revenue, label: brl(item.revenue), extra: item.qty + " un",
  })), [categories]);
  const rangeLabel = RANGES.find((item) => item.id === range)?.label || "Período";

  function exportPdf() {
    const generated = new Date().toLocaleString("pt-BR", { timeZone: "America/Fortaleza" });
    buildReportPdf({ subtitle: rangeLabel + " · gerado em " + generated, summary, payments, categories, top, series, hours, highlights });
  }

  return (
    <div className="rise">
      <PageHeader eyebrow="Gestão" title="Relatórios" description="Faturamento, custo, lucro e o que mais deixa margem."
        actions={<div className="flex items-center gap-2">
          <button type="button" onClick={exportPdf} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-foreground px-4 text-[13px] font-semibold text-background shadow-sm transition hover:opacity-90">
            <Download className="h-4 w-4" /> Exportar PDF
          </button>
          <div className="flex rounded-xl bg-secondary p-1">{RANGES.map((item) => <button key={item.id} type="button" onClick={() => setRange(item.id)}
            className={"rounded-lg px-3 py-1.5 text-[12px] font-semibold transition " + (range === item.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{item.label}</button>)}</div>
        </div>}
      />
      <ReportKpis summary={summary} />
      {summary.missingCost && <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-amber-900">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /><p>Alguns itens vendidos não têm custo cadastrado e entram como custo zero, o que infla o lucro. Preencha o custo em <Link to="/produtos" className="font-semibold underline">Produtos</Link>.</p>
      </div>}
      <PeriodHighlights items={highlights} />
      <RevenueProfitChart data={series} />
      <HourlyChart data={hours} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ShareDonut title="Pratos mais vendidos" hint="participação nas vendas" data={dishData} centerValue={summary.units} centerLabel="itens" valueFormat={(value) => value + " un"} />
        <ShareDonut title="Faturamento por categoria" hint="participação na receita" data={categoryData} centerValue={brl(summary.revenue)} centerLabel="faturamento" valueFormat={brl} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2"><PaymentsCard payments={payments} /><TopProducts items={top} /></div>
    </div>
  );
}

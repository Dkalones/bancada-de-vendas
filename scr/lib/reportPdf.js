import { jsPDF } from "jspdf";
import { brl, pct } from "@/lib/format";
import { PAYMENT_LABELS } from "@/lib/reporting";

const NAVY = [24, 39, 53];
const MUTED = [107, 127, 141];
const LINE = [228, 234, 237];
const SOFT = [244, 247, 249];
const AMBER = [185, 119, 14];
const TEAL = [24, 188, 156];

export function buildReportPdf({ subtitle, summary, payments, categories, top, series, hours = [], highlights = [] }) {
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  doc.setProperties({ title: "Relatório de vendas", subject: subtitle, creator: "Bancada de Vendas", author: "Bancada de Vendas" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  let y = 0;

  const guard = (need) => {
    if (y + need > H - 54) {
      doc.addPage();
      doc.setFillColor(...NAVY);
      doc.rect(0, 0, W, 48, "F");
      doc.setFillColor(...TEAL);
      doc.rect(0, 0, 7, 48, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text("BANCADA DE VENDAS  /  RELATÓRIO GERENCIAL", M, 21);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(176, 200, 210);
      doc.text(String(subtitle || "Período selecionado"), M, 35);
      y = 66;
    }
    return y;
  };

  // Cabeçalho
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, W, 116, "F");
  doc.setFillColor(...TEAL);
  doc.rect(0, 0, 7, 116, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(176, 200, 210);
  doc.text("BANCADA DE VENDAS  /  GESTÃO", M, 27);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(23);
  doc.text("Relatório de vendas", M, 58);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(176, 200, 210);
  doc.text(String(subtitle || "Período selecionado"), M, 78);
  doc.setFontSize(8);
  doc.text("DESEMPENHO OPERACIONAL E FINANCEIRO", M, 98);

  y = 146;

  // Indicadores
  const gap = 10;
  const bw = (W - M * 2 - gap * 3) / 4;
  const kpis = [
    ["Faturamento", brl(summary.revenue)],
    ["Custo dos itens", brl(summary.cost)],
    [summary.missingCost ? "Lucro estimado" : "Lucro", brl(summary.profit)],
    ["Margem", pct(summary.margin)],
  ];
  kpis.forEach(([label, value], index) => {
    const x = M + index * (bw + gap);
    doc.setFillColor(...SOFT);
    doc.roundedRect(x, y, bw, 60, 7, 7, "F");
    doc.setFillColor(...(index === 2 ? TEAL : LINE));
    doc.roundedRect(x, y, bw, 3, 1.5, 1.5, "F");
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(String(label).toUpperCase(), x + 10, y + 19);
    doc.setTextColor(...NAVY);
    doc.setFontSize(12);
    doc.text(value, x + 10, y + 43);
  });
  y += 75;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(
    `${summary.orders} comandas · ${summary.units} itens · ticket médio ${brl(summary.ticket)}`,
    M,
    y,
  );
  y += 13;

  if (summary.missingCost) {
    y = guard(42);
    doc.setFillColor(255, 248, 230);
    doc.setDrawColor(236, 194, 105);
    doc.roundedRect(M, y - 9, W - M * 2, 34, 6, 6, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...AMBER);
    doc.text("ATENÇÃO · LUCRO ESTIMADO", M + 11, y + 3);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text("Há itens sem custo cadastrado. Eles entram como custo zero e podem elevar artificialmente o lucro.", M + 11, y + 15);
    y += 34;
  }

  const heading = (text) => {
    y += 8;
    y = guard(34);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...NAVY);
    doc.text(text, M, y);
    y += 7;
    doc.setDrawColor(...LINE);
    doc.line(M, y, W - M, y);
    y += 15;
  };

  const line = (left, right, options = {}) => {
    y = guard(16);
    doc.setFont("helvetica", options.bold ? "bold" : "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...(options.color || NAVY));
    doc.text(left, M, y);
    doc.text(right, W - M, y, { align: "right" });
    y += 15;
  };

  const tri = (left, middle, right) => {
    y = guard(16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    doc.text(left, M, y);
    doc.setTextColor(...MUTED);
    doc.text(middle, W - M - 96, y, { align: "right" });
    doc.setTextColor(...NAVY);
    doc.text(right, W - M, y, { align: "right" });
    y += 15;
  };

  const drawDailyChart = () => {
    const source = (series || []).filter((item) => item.revenue > 0 || item.profit !== 0);
    if (!source.length) return;
    heading("Evolução diária · faturamento e lucro");
    const bucketCount = Math.min(14, source.length);
    const buckets = Array.from({ length: bucketCount }, (_, index) => {
      const start = Math.floor(index * source.length / bucketCount);
      const end = Math.floor((index + 1) * source.length / bucketCount);
      const group = source.slice(start, end);
      return {
        label: group.length > 1 ? group[0].day + "–" + group[group.length - 1].day : group[0].day,
        revenue: group.reduce((sum, item) => sum + item.revenue, 0),
        profit: group.reduce((sum, item) => sum + item.profit, 0),
      };
    });
    const chartHeight = 142;
    y = guard(chartHeight + 20);
    const chartX = M + 34;
    const chartW = W - M * 2 - 42;
    const plotTop = y + 13;
    const baseY = y + 112;
    const plotH = baseY - plotTop;
    const max = Math.max(1, ...buckets.map((item) => Math.max(item.revenue, item.profit, 0)));
    const slot = chartW / buckets.length;
    const barW = Math.max(3, Math.min(13, slot * 0.27));

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    for (let tick = 0; tick <= 4; tick += 1) {
      const value = max * tick / 4;
      const lineY = baseY - plotH * tick / 4;
      doc.setDrawColor(...LINE);
      doc.line(chartX, lineY, chartX + chartW, lineY);
      doc.setTextColor(...MUTED);
      doc.text(brl(value), chartX - 7, lineY + 2, { align: "right" });
    }

    buckets.forEach((item, index) => {
      const center = chartX + slot * (index + 0.5);
      const revenueH = item.revenue / max * plotH;
      const profitH = Math.max(0, item.profit) / max * plotH;
      doc.setFillColor(...TEAL);
      doc.roundedRect(center - barW - 1, baseY - revenueH, barW, Math.max(1, revenueH), 1.5, 1.5, "F");
      doc.setFillColor(...NAVY);
      doc.roundedRect(center + 1, baseY - profitH, barW, Math.max(1, profitH), 1.5, 1.5, "F");
      if (buckets.length <= 7 || index % 2 === 0) {
        doc.setFontSize(6);
        doc.setTextColor(...MUTED);
        doc.text(item.label, center, baseY + 11, { align: "center" });
      }
    });

    const legendY = y + 132;
    doc.setFillColor(...TEAL);
    doc.circle(chartX + 3, legendY - 2, 3, "F");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text("Faturamento", chartX + 11, legendY);
    doc.setFillColor(...NAVY);
    doc.circle(chartX + 88, legendY - 2, 3, "F");
    doc.text(summary.missingCost ? "Lucro estimado" : "Lucro", chartX + 96, legendY);
    y = legendY + 13;
  };

  const drawDistributionChart = (title, entries, labelKey, valueKey) => {
    const rows = (entries || []).filter((item) => Number(item[valueKey]) > 0).slice(0, 7);
    if (!rows.length) return;
    heading(title);
    y = guard(rows.length * 25 + 12);
    const max = Math.max(1, ...rows.map((item) => Number(item[valueKey]) || 0));
    rows.forEach((item) => {
      const rawLabel = labelKey === "key"
        ? (PAYMENT_LABELS[item.key] || "Outro")
        : (item[labelKey] || "Outros");
      const label = String(rawLabel);
      const value = Number(item[valueKey]) || 0;
      const share = labelKey === "key"
        ? Number(item.share) || 0
        : (summary.revenue ? value / summary.revenue * 100 : 0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...NAVY);
      doc.text(label.slice(0, 34), M, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...MUTED);
      doc.text(pct(share), W - M - 58, y, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...NAVY);
      doc.text(brl(value), W - M, y, { align: "right" });
      y += 5;
      doc.setFillColor(...SOFT);
      doc.roundedRect(M, y, W - M * 2, 7, 3.5, 3.5, "F");
      doc.setFillColor(...TEAL);
      doc.roundedRect(M, y, Math.max(2, (W - M * 2) * value / max), 7, 3.5, 3.5, "F");
      y += 18;
    });
  };

  drawDailyChart();
  drawDistributionChart("Composição · formas de pagamento", payments, "key", "value");
  drawDistributionChart("Composição · faturamento por categoria", categories, "label", "revenue");

  if (highlights.length) {
    heading("Situação atual");
    highlights.forEach((item) => {
      y = guard(30);
      doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.setTextColor(...MUTED);
      doc.text(String(item.label).toUpperCase(), M, y);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...NAVY);
      doc.text(String(item.value) + " · " + String(item.hint), M, y + 12);
      y += 26;
    });
  }
  const busyHours = hours.filter((row) => row.orders > 0).sort((a, b) => b.orders - a.orders).slice(0, 8);
  if (busyHours.length) {
    heading("Horários de maior movimento");
    busyHours.forEach((row) => line(row.hour + " · " + row.orders + " comandas", brl(row.revenue)));
  }

  const activeDays = series.filter((day) => day.revenue > 0 || day.profit !== 0);
  if (activeDays.length) {
    heading("Resultado por dia");
    tri("Dia", "Faturamento", "Lucro");
    activeDays.forEach((day) => tri(day.day, brl(day.revenue), brl(day.profit)));
    line(
      "Total do período",
      `${brl(summary.revenue)}  ·  ${brl(summary.profit)}`,
      { bold: true },
    );
  }

  if (payments.length) {
    heading("Formas de pagamento");
    payments.forEach((item) => {
      line((PAYMENT_LABELS[item.key] || "Outro") + " · " + pct(item.share) + " · " + (item.count || 0) + " comandas", brl(item.value));
    });
  }

  if (categories.length) {
    heading("Vendas por categoria");
    categories.forEach((item) => line(`${item.label} · ${item.qty} un`, brl(item.revenue)));
  }

  if (top.length) {
    heading("Mais vendidos e lucro");
    tri("Item", "Vendas", "Lucro");
    top.forEach((item) => tri(`${item.name} · ${item.qty}×`, brl(item.revenue), brl(item.profit)));
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.setDrawColor(...LINE);
    doc.line(M, H - 42, W - M, H - 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text("BANCADA DE VENDAS  ·  RELATÓRIO GERENCIAL", M, H - 27);
    doc.setFont("helvetica", "normal");
    doc.text(`Página ${page} de ${pages}`, W - M, H - 27, { align: "right" });
  }

  doc.save(`relatorio-${new Date().toISOString().slice(0, 10)}.pdf`);
}
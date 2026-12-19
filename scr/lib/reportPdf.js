import { jsPDF } from "jspdf";
import { brl, pct } from "@/lib/format";
import { PAYMENT_LABELS } from "@/lib/reporting";

const NAVY = [24, 39, 53];
const MUTED = [107, 127, 141];
const LINE = [228, 234, 237];
const SOFT = [244, 247, 249];
const AMBER = [185, 119, 14];

export function buildReportPdf({ subtitle, summary, payments, categories, top, series, hours = [], highlights = [] }) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  let y = 0;

  const guard = (need) => {
    if (y + need > H - 54) {
      doc.addPage();
      y = M + 10;
    }
    return y;
  };

  // Cabeçalho
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, W, 104, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Relatório de vendas", M, 48);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(176, 200, 210);
  doc.text(subtitle, M, 66);
  doc.setFontSize(8);
  doc.text("Balcão · ponto de venda", M, 84);

  y = 140;

  // Indicadores
  const gap = 10;
  const bw = (W - M * 2 - gap * 3) / 4;
  const kpis = [
    ["Faturamento", brl(summary.revenue)],
    ["Custo dos itens", brl(summary.cost)],
    ["Lucro", brl(summary.profit)],
    ["Margem", pct(summary.margin)],
  ];
  kpis.forEach(([label, value], index) => {
    const x = M + index * (bw + gap);
    doc.setFillColor(...SOFT);
    doc.roundedRect(x, y, bw, 54, 6, 6, "F");
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(String(label).toUpperCase(), x + 10, y + 19);
    doc.setTextColor(...NAVY);
    doc.setFontSize(12);
    doc.text(value, x + 10, y + 39);
  });
  y += 68;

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
    doc.setTextColor(...AMBER);
    doc.text("Atenção: itens vendidos sem custo cadastrado entram como custo zero.", M, y);
    y += 13;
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
    doc.text(`Página ${page} de ${pages}`, W - M, H - 28, { align: "right" });
  }

  doc.save(`relatorio-${new Date().toISOString().slice(0, 10)}.pdf`);
}
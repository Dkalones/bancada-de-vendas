import { Link } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";

export default function LowStockBanner({ count }) {
  if (!count) return null;
  return (
    <Link
      to="/estoque"
      className="mb-4 flex items-center gap-3 rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-[12.5px] font-semibold text-destructive transition hover:bg-destructive/12"
    >
      <TriangleAlert className="h-4 w-4 shrink-0" />
      <span className="flex-1">
        {count === 1
          ? "1 insumo está no mínimo e precisa repor"
          : `${count} insumos estão no mínimo e precisam repor`}
      </span>
      <span className="text-[11px] font-bold uppercase tracking-[0.08em]">ver estoque</span>
    </Link>
  );
}
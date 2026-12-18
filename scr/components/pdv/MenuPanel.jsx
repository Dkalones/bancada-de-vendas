import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { brl } from "@/lib/format";

import { PRODUCT_CATEGORIES } from "@/lib/categories";
const CATEGORIES = ["Todos", ...PRODUCT_CATEGORIES];

export default function MenuPanel({ products, category, onCategory, query, onQuery, onPick }) {
  return (
    <div className="min-w-0">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Buscar item do cardápio…"
          className="h-11 rounded-xl border-border bg-card pl-10 text-[13px]"
        />
      </div>

      <div className="no-scrollbar -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onCategory(item)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
              category === item
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => onPick(product)}
            className="group flex min-h-[86px] flex-col justify-between rounded-xl border border-border bg-card p-3 text-left transition hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-[0_14px_28px_-22px_rgba(24,39,53,0.7)] active:scale-[0.98]"
          >
            <span className="line-clamp-2 text-[12.5px] font-semibold leading-snug text-foreground">
              {product.name}
            </span>
            <span className="mt-3 flex items-center justify-between">
              <span className="num text-[13px] text-accent">{brl(product.price)}</span>
              <Plus className="h-3.5 w-3.5 text-muted-foreground/40 transition group-hover:text-accent" />
            </span>
          </button>
        ))}
      </div>

      {!products.length && (
        <p className="mt-8 text-center text-[12.5px] text-muted-foreground">
          Nenhum item encontrado para essa busca.
        </p>
      )}
    </div>
  );
}
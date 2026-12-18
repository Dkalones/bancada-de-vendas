import { ChefHat, CreditCard, Minus, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { brl } from "@/lib/format";

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="num text-foreground">{value}</span>
    </div>
  );
}

export default function CartPanel({
  title,
  subtitle,
  items,
  totals,
  serviceOn,
  onService,
  discount,
  onDiscount,
  onQty,
  onRemove,
  onSendKitchen,
  onCheckout,
  busy,
}) {
  return (
    <aside className="surface flex h-fit flex-col overflow-hidden lg:sticky lg:top-6">
      <header className="flex items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
        <div>
          <p className="font-display text-[14px] font-semibold text-foreground">{title}</p>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">{subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          <Users className="h-3 w-3" />
          {items.reduce((sum, item) => sum + item.qty, 0)}
        </span>
      </header>

      <div className="max-h-[42vh] overflow-y-auto px-2 py-2">
        {!items.length && (
          <p className="px-4 py-10 text-center text-[12.5px] leading-relaxed text-muted-foreground">
            Toque nos itens do cardápio para montar a comanda.
          </p>
        )}
        {items.map((item, index) => (
          <div key={`${item.product_id}-${index}`} className="rounded-xl px-3 py-2.5 hover:bg-secondary/60">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12.5px] font-semibold leading-snug text-foreground">{item.name}</p>
              <button
                type="button"
                onClick={() => onRemove(index)}
                className="mt-0.5 text-muted-foreground/60 transition hover:text-destructive"
                aria-label="Remover item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-1 rounded-lg border border-border bg-card">
                <button
                  type="button"
                  onClick={() => onQty(index, -1)}
                  className="grid h-7 w-7 place-items-center text-muted-foreground transition hover:text-foreground"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="num w-6 text-center text-[12px]">{item.qty}</span>
                <button
                  type="button"
                  onClick={() => onQty(index, 1)}
                  className="grid h-7 w-7 place-items-center text-muted-foreground transition hover:text-foreground"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
              <span className="num text-[12.5px] text-foreground">{brl(item.price * item.qty)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t border-border/70 px-5 py-4 text-[12.5px]">
        <Row label="Subtotal" value={brl(totals.subtotal)} />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-muted-foreground">
            <Switch checked={serviceOn} onCheckedChange={onService} className="scale-90" />
            Taxa de serviço 10%
          </label>
          <span className="num text-foreground">{brl(totals.serviceFee)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Desconto</span>
          <Input
            type="number"
            min="0"
            step="0.5"
            value={discount}
            onChange={(event) => onDiscount(event.target.value)}
            className="num h-8 w-24 rounded-lg text-right text-[12.5px]"
          />
        </div>
        <div className="flex items-baseline justify-between border-t border-dashed border-border pt-3">
          <span className="font-display text-[13px] font-semibold text-foreground">Total</span>
          <span className="num text-[23px] leading-none text-foreground">{brl(totals.total)}</span>
        </div>
      </div>

      <div className="grid gap-2 px-5 pb-5">
        <Button
          type="button"
          variant="outline"
          onClick={onSendKitchen}
          disabled={!items.length || busy}
          className="h-10 rounded-xl text-[12.5px] font-semibold"
        >
          <ChefHat className="h-4 w-4" />
          Enviar para cozinha
        </Button>
        <Button
          type="button"
          onClick={onCheckout}
          disabled={!items.length || busy}
          className="h-11 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          <CreditCard className="h-4 w-4" />
          Fechar conta
        </Button>
      </div>
    </aside>
  );
}
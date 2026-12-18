import { Printer, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { brl, dateTime } from "@/lib/format";

const LABELS = {
  dinheiro: "Dinheiro",
  credito: "Cartão de crédito",
  debito: "Cartão de débito",
  pix: "Pix",
  outro: "Outro",
};

export default function ReceiptDialog({ open, onOpenChange, order }) {
  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-[17px]">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-accent/15 text-accent">
              <Check className="h-3.5 w-3.5" />
            </span>
            Venda registrada
          </DialogTitle>
        </DialogHeader>

        <div className="print-area rounded-xl border border-dashed border-border px-4 py-5 font-mono text-[11.5px] text-foreground">
          <p className="text-center font-display text-[13px] font-semibold tracking-tight">Balcão</p>
          <p className="mt-1 text-center text-muted-foreground">
            Comanda {order.number || "—"} · {dateTime(order.closed_at || new Date())}
          </p>
          <p className="mt-1 text-center text-muted-foreground">
            {order.table_label || (order.type === "viagem" ? "Viagem" : "Balcão")}
          </p>

          <div className="my-3 border-t border-dashed border-border" />

          <div className="space-y-1">
            {(order.items || []).map((item, index) => (
              <div key={index} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.qty}× {item.name}
                </span>
                <span>{brl(item.price * item.qty)}</span>
              </div>
            ))}
          </div>

          <div className="my-3 border-t border-dashed border-border" />

          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{brl(order.subtotal)}</span>
            </div>
            {!!order.service_fee && (
              <div className="flex justify-between">
                <span>Serviço 10%</span>
                <span>{brl(order.service_fee)}</span>
              </div>
            )}
            {!!order.discount && (
              <div className="flex justify-between">
                <span>Desconto</span>
                <span>-{brl(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[13px] font-semibold">
              <span>Total</span>
              <span>{brl(order.total)}</span>
            </div>
            <div className="flex justify-between">
              <span>{LABELS[order.payment_method] || "Pagamento"}</span>
              <span>{brl(order.paid_amount || order.total)}</span>
            </div>
            {!!order.change_amount && (
              <div className="flex justify-between">
                <span>Troco</span>
                <span>{brl(order.change_amount)}</span>
              </div>
            )}
          </div>

          <p className="mt-4 text-center text-muted-foreground">Obrigado pela visita!</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => window.print()} className="h-10 rounded-xl">
            <Printer className="h-4 w-4" />
            Imprimir
          </Button>
          <Button
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-xl bg-primary text-primary-foreground"
          >
            Concluir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
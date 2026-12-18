import { useEffect, useState } from "react";
import { Banknote, Coins, CreditCard, QrCode } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brl, round2 } from "@/lib/format";

const METHODS = [
  { id: "dinheiro", label: "Dinheiro", icon: Banknote },
  { id: "credito", label: "Crédito", icon: CreditCard },
  { id: "debito", label: "Débito", icon: CreditCard },
  { id: "pix", label: "Pix", icon: QrCode },
  { id: "outro", label: "Outro", icon: Coins },
];

const QUICK = [50, 100, 150, 200];

export default function CheckoutDialog({ open, onOpenChange, total, onConfirm, busy }) {
  const [method, setMethod] = useState("dinheiro");
  const [paid, setPaid] = useState("");

  useEffect(() => {
    if (open) {
      setMethod("dinheiro");
      setPaid("");
    }
  }, [open]);

  const received = Number(paid) || 0;
  const change = Math.max(0, round2(received - total));
  const missing = method === "dinheiro" ? Math.max(0, round2(total - received)) : 0;
  const canConfirm = !busy && missing === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[18px]">Fechar conta</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            Confira o valor e escolha como o cliente vai pagar.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl bg-secondary px-4 py-3">
          <p className="ledger-head">Total a pagar</p>
          <p className="num mt-1 text-[26px] leading-none text-foreground">{brl(total)}</p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {METHODS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMethod(item.id)}
              className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11.5px] font-semibold transition ${
                method === item.id
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        {method === "dinheiro" && (
          <div className="space-y-3">
            <div>
              <label className="field-label">Valor recebido</label>
              <Input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={paid}
                onChange={(event) => setPaid(event.target.value)}
                placeholder="0,00"
                className="num h-11 rounded-xl text-[15px]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setPaid(String(total))}
                className="rounded-lg bg-secondary px-2.5 py-1.5 text-[11.5px] font-semibold text-foreground"
              >
                Valor exato
              </button>
              {QUICK.filter((value) => value >= total).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPaid(String(value))}
                  className="rounded-lg bg-secondary px-2.5 py-1.5 text-[11.5px] font-semibold text-foreground"
                >
                  {brl(value)}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2.5 text-[12.5px]">
              <span className="text-muted-foreground">
                {missing > 0 ? "Falta receber" : "Troco"}
              </span>
              <span className={`num ${missing > 0 ? "text-destructive" : "text-accent"}`}>
                {brl(missing > 0 ? missing : change)}
              </span>
            </div>
          </div>
        )}

        <Button
          type="button"
          onClick={() =>
            onConfirm({
              method,
              paid: method === "dinheiro" ? received : total,
              change: method === "dinheiro" ? change : 0,
            })
          }
          disabled={!canConfirm}
          className="h-11 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          {busy ? "Registrando…" : "Confirmar pagamento"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
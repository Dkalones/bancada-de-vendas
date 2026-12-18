import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brl, round2 } from "@/lib/format";

export default function CloseCashDialog({ open, onOpenChange, expected, onConfirm }) {
  const [counted, setCounted] = useState("");

  useEffect(() => {
    if (!open) return;
    setCounted("");
  }, [open]);

  const value = Number(counted) || 0;
  const difference = round2(value - expected);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[17px]">Fechar caixa</DialogTitle>
        </DialogHeader>

        <div className="rounded-xl bg-secondary px-4 py-3">
          <p className="ledger-head">Esperado em dinheiro</p>
          <p className="num mt-1 text-[22px] leading-none text-foreground">{brl(expected)}</p>
        </div>

        <div>
          <label className="field-label">Valor contado na gaveta</label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={counted}
            onChange={(event) => setCounted(event.target.value)}
            className="num h-11 rounded-xl text-[15px]"
            placeholder="0,00"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border px-4 py-2.5 text-[12.5px]">
          <span className="text-muted-foreground">Diferença</span>
          <span
            className={`num ${
              difference === 0 ? "text-foreground" : difference > 0 ? "text-accent" : "text-destructive"
            }`}
          >
            {brl(difference)}
          </span>
        </div>

        <Button
          onClick={() => onConfirm(value)}
          disabled={!counted}
          className="h-10 rounded-xl bg-primary text-[13px] font-semibold text-primary-foreground"
        >
          Confirmar fechamento
        </Button>
      </DialogContent>
    </Dialog>
  );
}
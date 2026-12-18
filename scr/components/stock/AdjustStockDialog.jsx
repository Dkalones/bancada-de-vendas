const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { toast } from "sonner";
import { qty } from "@/lib/format";

export default function AdjustStockDialog({ open, onOpenChange, item, onSaved }) {
  const [mode, setMode] = useState("entrada");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode("entrada");
    setAmount("");
    setNote("");
  }, [open, item]);

  const current = Number(item?.quantity) || 0;
  const value = Number(amount) || 0;
  const next = mode === "entrada" ? current + value : Math.max(0, current - value);

  async function save() {
    if (!item?.id || value <= 0) return;
    setBusy(true);
    try {
      await db.entities.StockItem.update(item.id, {
        quantity: next,
        movements: [
          ...(item.movements || []),
          { type: mode, quantity: value, note: note.trim(), at: new Date().toISOString() },
        ],
      });
      toast.success(mode === "entrada" ? "Entrada registrada" : "Saída registrada");
      onSaved?.();
      onOpenChange(false);
    } catch {
      toast.error("Não foi possível atualizar o estoque");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[17px]">
            {item?.name || "Movimentar estoque"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex rounded-xl bg-secondary p-1">
            {[
              { id: "entrada", label: "Entrada" },
              { id: "saida", label: "Saída" },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setMode(option.id)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                  mode === option.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div>
            <label className="field-label">Quantidade ({item?.unit || "un"})</label>
            <Input
              type="number"
              min="0"
              step="0.001"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0"
              className="num h-10 rounded-xl"
            />
          </div>

          <div>
            <label className="field-label">Observação</label>
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Opcional"
              className="h-10 rounded-xl"
            />
          </div>

          <p className="rounded-xl bg-secondary px-3 py-2 text-[11.5px] text-muted-foreground">
            Estoque atual {qty(current)} {item?.unit || "un"} → depois{" "}
            <span className="font-semibold text-foreground">
              {qty(next)} {item?.unit || "un"}
            </span>
          </p>
        </div>

        <Button
          onClick={save}
          disabled={busy || value <= 0}
          className="h-10 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          {busy ? "Salvando…" : "Confirmar"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
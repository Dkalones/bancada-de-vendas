import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function MovementDialog({ open, onOpenChange, onConfirm, initialType = "sangria" }) {
  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setType(initialType);
    setAmount("");
    setNote("");
  }, [open, initialType]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[17px]">{type === "sangria" ? "Registrar sangria" : "Registrar suprimento"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="field-label">Tipo</label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-10 rounded-xl text-[12.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sangria">Sangria (retirada)</SelectItem>
                <SelectItem value="suprimento">Suprimento (entrada)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="field-label">Valor</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="num h-10 rounded-xl"
              placeholder="0,00"
            />
          </div>
          <div>
            <label className="field-label">Observação</label>
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="h-10 rounded-xl"
              placeholder={type === "sangria" ? "Motivo da retirada" : "Motivo da entrada"}
            />
          </div>
        </div>

        <Button
          onClick={() => onConfirm({ type, amount: Number(amount) || 0, note })}
          disabled={!Number.isFinite(Number(amount)) || Number(amount) <= 0}
          className="h-10 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          Confirmar
        </Button>
      </DialogContent>
    </Dialog>
  );
}
const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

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

import { toast } from "sonner";

export default function TableDialog({ open, onOpenChange, table, onSaved }) {
  const [label, setLabel] = useState("");
  const [zone, setZone] = useState("Salão");
  const [seats, setSeats] = useState(4);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLabel(table?.label || "");
    setZone(table?.zone || "Salão");
    setSeats(table?.seats || 4);
  }, [open, table]);

  async function save() {
    if (!label.trim()) return;
    setBusy(true);
    try {
      const payload = { label: label.trim(), zone, seats: Number(seats) || 1, active: true };
      if (table?.id) await db.entities.Table.update(table.id, payload);
      else await db.entities.Table.create(payload);
      toast.success("Mesa salva");
      onSaved?.();
      onOpenChange(false);
    } catch {
      toast.error("Não foi possível salvar a mesa");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[17px]">
            {table?.id ? "Editar mesa" : "Nova mesa"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="field-label">Nome da mesa</label>
            <Input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Mesa 11"
              className="h-10 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Ambiente</label>
              <Select value={zone} onValueChange={setZone}>
                <SelectTrigger className="h-10 rounded-xl text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Salão", "Varanda", "Área externa"].map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="field-label">Lugares</label>
              <Input
                type="number"
                min="1"
                value={seats}
                onChange={(event) => setSeats(event.target.value)}
                className="num h-10 rounded-xl"
              />
            </div>
          </div>
        </div>

        <Button
          onClick={save}
          disabled={busy || !label.trim()}
          className="h-10 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          {busy ? "Salvando…" : "Salvar mesa"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
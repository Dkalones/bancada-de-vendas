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
import { STOCK_CATEGORIES, STOCK_UNITS } from "@/lib/stock";

export default function StockDialog({ open, onOpenChange, item, onSaved }) {
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: item?.name || "",
      category: item?.category || "Carnes",
      unit: item?.unit || "kg",
      quantity: item?.quantity ?? 0,
      min_quantity: item?.min_quantity ?? 0,
      unit_cost: item?.unit_cost ?? "",
      supplier: item?.supplier || "",
    });
  }, [open, item]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.name?.trim()) return;
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        unit: form.unit,
        quantity: Number(form.quantity) || 0,
        min_quantity: Number(form.min_quantity) || 0,
        unit_cost: Number(form.unit_cost) || 0,
        supplier: form.supplier || "",
      };
      if (item?.id) await db.entities.StockItem.update(item.id, payload);
      else await db.entities.StockItem.create(payload);
      toast.success("Insumo salvo");
      onSaved?.();
      onOpenChange(false);
    } catch {
      toast.error("Não foi possível salvar o insumo");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[17px]">
            {item?.id ? "Editar insumo" : "Novo insumo"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="field-label">Nome</label>
            <Input
              value={form.name || ""}
              onChange={(event) => set("name", event.target.value)}
              placeholder="Costela bovina"
              className="h-10 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Categoria</label>
              <Select value={form.category} onValueChange={(value) => set("category", value)}>
                <SelectTrigger className="h-10 rounded-xl text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STOCK_CATEGORIES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="field-label">Unidade</label>
              <Select value={form.unit} onValueChange={(value) => set("unit", value)}>
                <SelectTrigger className="h-10 rounded-xl text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STOCK_UNITS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Quantidade atual</label>
              <Input
                type="number"
                min="0"
                step="0.001"
                value={form.quantity ?? 0}
                onChange={(event) => set("quantity", event.target.value)}
                className="num h-10 rounded-xl"
              />
            </div>
            <div>
              <label className="field-label">Mínimo</label>
              <Input
                type="number"
                min="0"
                step="0.001"
                value={form.min_quantity ?? 0}
                onChange={(event) => set("min_quantity", event.target.value)}
                className="num h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Custo por unidade</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.unit_cost ?? ""}
                onChange={(event) => set("unit_cost", event.target.value)}
                className="num h-10 rounded-xl"
              />
            </div>
            <div>
              <label className="field-label">Fornecedor</label>
              <Input
                value={form.supplier || ""}
                onChange={(event) => set("supplier", event.target.value)}
                placeholder="Opcional"
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <p className="rounded-xl bg-secondary px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            Quando a quantidade chegar ao mínimo, o insumo aparece no alerta de reposição.
          </p>
        </div>

        <Button
          onClick={save}
          disabled={busy || !form.name?.trim()}
          className="h-10 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          {busy ? "Salvando…" : "Salvar insumo"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
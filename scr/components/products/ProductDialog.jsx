const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { toast } from "sonner";

import { PRODUCT_CATEGORIES as CATEGORIES } from "@/lib/categories";

export default function ProductDialog({ open, onOpenChange, product, onSaved }) {
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: product?.name || "",
      category: product?.category || "Pratos",
      price: product?.price ?? "",
      cost: product?.cost ?? "",
      sku: product?.sku || "",
      description: product?.description || "",
      active: product?.active !== false,
      track_stock: !!product?.track_stock,
      stock: product?.stock ?? 0,
      min_stock: product?.min_stock ?? 0,
    });
  }, [open, product]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.name?.trim()) return;
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price) || 0,
        cost: Number(form.cost) || 0,
        sku: form.sku || "",
        description: form.description || "",
        active: !!form.active,
        track_stock: !!form.track_stock,
        stock: Number(form.stock) || 0,
        min_stock: Number(form.min_stock) || 0,
      };
      if (product?.id) await db.entities.Product.update(product.id, payload);
      else await db.entities.Product.create(payload);
      toast.success("Item salvo no cardápio");
      onSaved?.();
      onOpenChange(false);
    } catch {
      toast.error("Não foi possível salvar o item");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[17px]">
            {product?.id ? "Editar item" : "Novo item do cardápio"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="field-label">Nome</label>
            <Input
              value={form.name || ""}
              onChange={(event) => set("name", event.target.value)}
              placeholder="X-Burger artesanal"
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
                  {CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="field-label">Código</label>
              <Input
                value={form.sku || ""}
                onChange={(event) => set("sku", event.target.value)}
                placeholder="Opcional"
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Preço de venda</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.price ?? ""}
                onChange={(event) => set("price", event.target.value)}
                className="num h-10 rounded-xl"
              />
            </div>
            <div>
              <label className="field-label">Custo</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.cost ?? ""}
                onChange={(event) => set("cost", event.target.value)}
                className="num h-10 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Descrição</label>
            <Textarea
              value={form.description || ""}
              onChange={(event) => set("description", event.target.value)}
              rows={2}
              placeholder="Ingredientes, acompanhamentos…"
              className="rounded-xl text-[12.5px]"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
            <span className="text-[12.5px] font-medium text-foreground">Disponível no PDV</span>
            <Switch checked={!!form.active} onCheckedChange={(value) => set("active", value)} />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
            <span className="text-[12.5px] font-medium text-foreground">Controlar estoque</span>
            <Switch
              checked={!!form.track_stock}
              onCheckedChange={(value) => set("track_stock", value)}
            />
          </div>

          {form.track_stock && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">Estoque atual</label>
                <Input
                  type="number"
                  value={form.stock ?? 0}
                  onChange={(event) => set("stock", event.target.value)}
                  className="num h-10 rounded-xl"
                />
              </div>
              <div>
                <label className="field-label">Estoque mínimo</label>
                <Input
                  type="number"
                  value={form.min_stock ?? 0}
                  onChange={(event) => set("min_stock", event.target.value)}
                  className="num h-10 rounded-xl"
                />
              </div>
            </div>
          )}
        </div>

        <Button
          onClick={save}
          disabled={busy || !form.name?.trim()}
          className="h-10 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          {busy ? "Salvando…" : "Salvar item"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
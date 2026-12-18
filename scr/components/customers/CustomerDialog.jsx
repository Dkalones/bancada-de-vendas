const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { toast } from "sonner";

export default function CustomerDialog({ open, onOpenChange, customer, onSaved }) {
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: customer?.name || "",
      phone: customer?.phone || "",
      email: customer?.email || "",
      notes: customer?.notes || "",
    });
  }, [open, customer]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.name?.trim()) return;
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone || "",
        email: form.email || "",
        notes: form.notes || "",
      };
      if (customer?.id) await db.entities.Customer.update(customer.id, payload);
      else await db.entities.Customer.create(payload);
      toast.success("Cliente salvo");
      onSaved?.();
      onOpenChange(false);
    } catch {
      toast.error("Não foi possível salvar o cliente");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[17px]">
            {customer?.id ? "Editar cliente" : "Novo cliente"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="field-label">Nome</label>
            <Input
              value={form.name || ""}
              onChange={(event) => set("name", event.target.value)}
              placeholder="Nome do cliente"
              className="h-10 rounded-xl"
            />
          </div>
          <div>
            <label className="field-label">Telefone</label>
            <Input
              value={form.phone || ""}
              onChange={(event) => set("phone", event.target.value)}
              placeholder="(00) 00000-0000"
              className="h-10 rounded-xl"
            />
          </div>
          <div>
            <label className="field-label">E-mail</label>
            <Input
              value={form.email || ""}
              onChange={(event) => set("email", event.target.value)}
              placeholder="Opcional"
              className="h-10 rounded-xl"
            />
          </div>
          <div>
            <label className="field-label">Observações</label>
            <Textarea
              value={form.notes || ""}
              onChange={(event) => set("notes", event.target.value)}
              rows={2}
              placeholder="Preferências, alergias…"
              className="rounded-xl text-[12.5px]"
            />
          </div>
        </div>

        <Button
          onClick={save}
          disabled={busy || !form.name?.trim()}
          className="h-10 rounded-xl bg-accent text-[13px] font-semibold text-accent-foreground hover:bg-accent/90"
        >
          {busy ? "Salvando…" : "Salvar cliente"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
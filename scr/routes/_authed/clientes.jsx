const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, Trash2, Users } from "lucide-react";

import { customersQuery } from "@/lib/queries";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import CustomerDialog from "@/components/customers/CustomerDialog";
import { Input } from "@/components/ui/input";
import { initials } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/clientes")({
  component: ClientesPage,
});

function ClientesPage() {
  const queryClient = useQueryClient();
  const { data: customers = [] } = useQuery(customersQuery);
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const filtered = customers.filter((customer) =>
    !query.trim()
      ? true
      : `${customer.name} ${customer.phone || ""} ${customer.email || ""}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
  );

  async function remove(customer) {
    if (!window.confirm(`Remover o cliente "${customer.name}"?`)) return;
    try {
      await db.entities.Customer.delete(customer.id);
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Cliente removido");
    } catch {
      toast.error("Não foi possível remover o cliente");
    }
  }

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Gestão"
        title="Clientes"
        description="Cadastro de quem frequenta a casa."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-[13px] font-semibold text-accent-foreground transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            Novo cliente
          </button>
        }
      />

      <div className="relative mb-5 sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar cliente…"
          className="h-10 rounded-xl bg-card pl-10 text-[13px]"
        />
      </div>

      {!filtered.length ? (
        <EmptyState
          icon={Users}
          title="Nenhum cliente cadastrado"
          description="Cadastre clientes para guardar preferências e contatos."
        />
      ) : (
        <div className="surface divide-y divide-border/70 overflow-hidden">
          {filtered.map((customer) => (
            <div key={customer.id} className="flex items-center gap-3 px-4 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/12 font-display text-[11px] font-semibold text-accent">
                {initials(customer.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-foreground">{customer.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[customer.phone, customer.email].filter(Boolean).join(" · ") || "sem contato"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditing(customer);
                  setDialogOpen(true);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                aria-label="Editar"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => remove(customer)}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                aria-label="Remover"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <CustomerDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        customer={editing}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["customers"] })}
      />
    </div>
  );
}
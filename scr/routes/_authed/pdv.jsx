import { db } from "@/api/localDatabase";
import { deductStockForOrder } from "@/lib/stockConsumption";

import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Armchair, Package, Store } from "lucide-react";
import { toast } from "sonner";

import { currentCashQuery, openOrdersQuery, productsQuery, tablesQuery } from "@/lib/queries";
import { round2 } from "@/lib/format";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/PageHeader";
import MenuPanel from "@/components/pdv/MenuPanel";
import CartPanel from "@/components/pdv/CartPanel";
import CheckoutDialog from "@/components/pdv/CheckoutDialog";
import ReceiptDialog from "@/components/pdv/ReceiptDialog";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authed/pdv")({
  validateSearch: (search) => ({
    mesa: typeof search.mesa === "string" && search.mesa ? search.mesa : undefined,
  }),
  component: PdvPage,
});

const TYPES = [
  { id: "mesa", label: "Mesa", icon: Armchair },
  { id: "balcao", label: "Balcão", icon: Store },
  { id: "viagem", label: "Viagem", icon: Package },
];

function PdvPage() {
  const { mesa } = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: products = [], isLoading: productsLoading, isError: productsError, error: productsErrorDetail, refetch: retryProducts } = useQuery(productsQuery);
  const { data: tables = [] } = useQuery(tablesQuery);
  const { data: openOrders = [], isFetched } = useQuery(openOrdersQuery);
  const { data: cash = null } = useQuery(currentCashQuery);

  const [type, setType] = useState("mesa");
  const [tableId, setTableId] = useState("");
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState("");
  const [serviceOn, setServiceOn] = useState(false);
  const [discount, setDiscount] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [juiceProduct, setJuiceProduct] = useState(null);
  const [juiceFlavor, setJuiceFlavor] = useState("Manga");
  const appliedMesa = useRef(null);

  const table = tables.find((item) => item.id === tableId);
  const tableLabel = table?.label || "";

  const totals = useMemo(() => {
    const subtotal = round2(items.reduce((sum, item) => sum + item.price * item.qty, 0));
    const serviceFee = serviceOn ? round2(subtotal * 0.1) : 0;
    const disc = Math.min(Number(discount) || 0, round2(subtotal + serviceFee));
    return { subtotal, serviceFee, discount: disc, total: round2(subtotal + serviceFee - disc) };
  }, [items, serviceOn, discount]);

  function loadTable(nextTable) {
    setType("mesa");
    setTableId(nextTable.id);
    const existing = openOrders.find((item) => item.table_id === nextTable.id);
    if (existing) {
      setOrder({ id: existing.id, number: existing.number });
      setItems(existing.items || []);
      setGuests(existing.guests || 2);
      setNotes(existing.notes || "");
      setServiceOn(Number(existing.service_fee) > 0);
      setDiscount(existing.discount ? String(existing.discount) : "");
    } else {
      setOrder(null);
      setItems([]);
      setGuests(2);
      setNotes("");
      setServiceOn(false);
      setDiscount("");
    }
  }

  useEffect(() => {
    if (!mesa || !tables.length || !isFetched) return;
    if (appliedMesa.current === mesa) return;
    const match = tables.find((item) => item.label.toLowerCase() === mesa.toLowerCase());
    if (!match) return;
    appliedMesa.current = mesa;
    loadTable(match);
  }, [mesa, tables, isFetched, openOrders]);

  function resetComanda() {
    appliedMesa.current = null;
    setOrder(null);
    setItems([]);
    setNotes("");
    setServiceOn(false);
    setDiscount("");
    setTableId("");
    setGuests(2);
    if (mesa) navigate({ to: "/pdv", search: {}, replace: true });
  }

  function addItem(product) {
    if (product.name === "Suco natural (copo)" || product.name === "Suco natural (jarra 750 ml)") {
      setJuiceProduct(product);
      setJuiceFlavor("Manga");
      return;
    }
    addConfiguredItem(product);
  }

  function addConfiguredItem(product, flavor = null) {
    const isJuice = !!flavor;
    const pulpCost = isJuice
      ? ({ Manga: 7, Acerola: 7, Graviola: 7.5, "Cajá": 7 }[flavor] || 0)
      : Number(product.cost) || 0;
    const jar = product.name.includes("jarra");
    const unitCost = isJuice ? pulpCost * (jar ? 2 : 1) : pulpCost;
    const itemName = isJuice ? `${product.name} — ${flavor}` : product.name;
    const variantKey = isJuice ? flavor : "";
    setItems((prev) => {
      const index = prev.findIndex((item) =>
        item.product_id === product.id && (item.juice_flavor || "") === variantKey
      );
      if (index >= 0) {
        const next = [...prev];
        next[index] = { ...next[index], qty: next[index].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: itemName,
          category: product.category,
          price: product.price,
          cost: unitCost,
          juice_flavor: variantKey || undefined,
          qty: 1,
          notes: "",
        },
      ];
    });
  }

  function changeQty(index, delta) {
    setItems((prev) =>
      prev
        .map((item, i) => (i === index ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0),
    );
  }

  function removeItem(index) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function switchType(nextType) {
    setType(nextType);
    if (nextType !== "mesa") {
      setTableId("");
      setOrder(null);
      setItems([]);
      setNotes("");
      setServiceOn(false);
      setDiscount("");
    }
  }

  async function persist(extra = {}) {
    const payload = {
      type,
      table_id: type === "mesa" ? tableId : "",
      table_label: type === "mesa" ? tableLabel : type === "balcao" ? "Balcão" : "Viagem",
      items,
      subtotal: totals.subtotal,
      service_fee: totals.serviceFee,
      discount: totals.discount,
      total: totals.total,
      guests,
      notes,
      ...extra,
    };

    if (order?.id) {
      const updated = await db.entities.Order.update(order.id, payload);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      return updated;
    }

    const count = await db.entities.Order.count();
    const created = await db.entities.Order.create({
      ...payload,
      status: "aberta",
      kitchen_status: "nenhum",
      number: `C-${String((count || 0) + 1).padStart(4, "0")}`,
      opened_at: new Date().toISOString(),
      operator_name: user?.full_name || "",
    });
    setOrder({ id: created.id, number: created.number });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    return created;
  }

  useEffect(() => {
    if (type !== "mesa" || !tableId || order?.id || !items.length) return;
    persist().catch(() => toast.error("Não foi possível salvar a comanda"));
  }, [items.length, type, tableId, order?.id]);

  useEffect(() => {
    if (!order?.id) return;
    const timer = setTimeout(() => {
      db.entities.Order.update(order.id, {
        items,
        subtotal: totals.subtotal,
        service_fee: totals.serviceFee,
        discount: totals.discount,
        total: totals.total,
        guests,
        notes,
      })
        .then(() => queryClient.invalidateQueries({ queryKey: ["orders"] }))
        .catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [items, guests, notes, totals.total, order?.id]);

  async function sendKitchen() {
    setBusy(true);
    try {
      await persist({ kitchen_status: "enviado", kitchen_sent_at: new Date().toISOString() });
      toast.success("Pedido enviado para a cozinha");
    } catch {
      toast.error("Não foi possível enviar para a cozinha");
    } finally {
      setBusy(false);
    }
  }

  async function finish(payment) {
    setBusy(true);
    try {
      const closedAt = new Date().toISOString();
      const saved = await persist({
        status: "fechando",
        closed_at: closedAt,
        payment_method: payment.method,
        paid_amount: payment.paid,
        change_amount: payment.change,
        cash_session_id: cash?.id || "",
      });
      await deductStockForOrder(saved.id, items);
      await db.entities.Order.update(saved.id, { status: "fechada" });
      setCheckoutOpen(false);
      setReceipt({
        ...(saved || {}),
        number: saved?.number || order?.number,
        table_label: type === "mesa" ? tableLabel : type === "balcao" ? "Balcão" : "Viagem",
        items,
        subtotal: totals.subtotal,
        service_fee: totals.serviceFee,
        discount: totals.discount,
        total: totals.total,
        payment_method: payment.method,
        paid_amount: payment.paid,
        change_amount: payment.change,
        closed_at: closedAt,
      });
      resetComanda();
      queryClient.invalidateQueries();
    } catch {
      toast.error("Não foi possível fechar a conta");
    } finally {
      setBusy(false);
    }
  }

  const filtered = products
    .filter((product) => product.active !== false)
    .filter((product) => category === "Todos" || product.category === category)
    .filter((product) =>
      !query.trim() ? true : product.name.toLowerCase().includes(query.trim().toLowerCase()),
    );

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Operação"
        title="PDV"
        description="Monte a comanda, envie para a cozinha e feche a conta."
        actions={
          <Link
            to="/mesas"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition hover:border-foreground/20"
          >
            <Armchair className="h-4 w-4" />
            Ver salão
          </Link>
        }
      />

      <div className="surface mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="flex rounded-xl bg-secondary p-1">
          {TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => switchType(item.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                type === item.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        {type === "mesa" && (
          <Select
            value={tableId}
            onValueChange={(value) => {
              const next = tables.find((item) => item.id === value);
              if (next) loadTable(next);
            }}
          >
            <SelectTrigger className="h-9 w-[200px] rounded-xl text-[12.5px]">
              <SelectValue placeholder="Escolher mesa" />
            </SelectTrigger>
            <SelectContent>
              {tables.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.label}
                  {openOrders.some((order) => order.table_id === item.id) ? " · ocupada" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="flex items-center gap-2">
          <span className="field-label mb-0">Pessoas</span>
          <Input
            type="number"
            min="1"
            value={guests}
            onChange={(event) => setGuests(Number(event.target.value) || 1)}
            className="num h-9 w-16 rounded-xl text-center text-[12.5px]"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="rounded-full bg-secondary px-3 py-1.5 text-[11.5px] font-semibold text-muted-foreground">
            {order?.number ? `Comanda ${order.number}` : "Nova comanda"}
          </span>
          <span
            className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold ${
              cash ? "bg-accent/12 text-accent" : "bg-destructive/10 text-destructive"
            }`}
          >
            {cash ? "Caixa aberto" : "Caixa fechado"}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_368px]">
        {productsLoading ? (
          <div className="surface rounded-2xl p-8 text-center text-sm text-muted-foreground">Carregando cardápio…</div>
        ) : productsError ? (
          <div className="surface rounded-2xl border border-destructive/30 p-6">
            <p className="font-semibold text-destructive">Não foi possível carregar o cardápio</p>
            <p className="mt-2 break-words text-sm text-muted-foreground">{productsErrorDetail?.message || "Falha ao consultar o banco de dados na nuvem."}</p>
            <Button type="button" onClick={() => retryProducts()} className="mt-4 h-10 rounded-xl">Tentar novamente</Button>
          </div>
        ) : (
          <MenuPanel
            products={filtered}
            category={category}
            onCategory={setCategory}
            query={query}
            onQuery={setQuery}
            onPick={addItem}
          />
        )}
        <CartPanel
          title={type === "mesa" ? tableLabel || "Escolha uma mesa" : type === "balcao" ? "Balcão" : "Viagem"}
          subtitle={order?.number ? `Comanda ${order.number}` : "Nova comanda"}
          items={items}
          totals={totals}
          serviceOn={serviceOn}
          onService={setServiceOn}
          discount={discount}
          onDiscount={setDiscount}
          onQty={changeQty}
          onRemove={removeItem}
          onSendKitchen={sendKitchen}
          onCheckout={() => setCheckoutOpen(true)}
          busy={busy}
        />
      </div>

      <Dialog open={!!juiceProduct} onOpenChange={(open) => !open && setJuiceProduct(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Escolher sabor do suco</DialogTitle>
            <DialogDescription>
              Manga, acerola, graviola e cajá têm custo cadastrado. Os demais sabores precisam de custo informado.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {["Goiaba", "Cajá", "Graviola", "Abacaxi com hortelã", "Manga", "Maracujá", "Acerola", "Limão"].map((flavor) => (
              <button
                key={flavor}
                type="button"
                onClick={() => setJuiceFlavor(flavor)}
                className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${juiceFlavor === flavor ? "border-accent bg-accent/10 text-accent" : "border-border bg-card"}`}
              >
                {flavor}
              </button>
            ))}
          </div>
          {juiceProduct && (
            <div className="rounded-xl bg-secondary p-3 text-sm">
              <p className="font-semibold">{juiceProduct.name}</p>
              <p className="mt-1 text-muted-foreground">
                {({ Manga: 7, Acerola: 7, Graviola: 7.5, "Cajá": 7 }[juiceFlavor] != null)
                  ? "Custo estimado: R$ " + ((({ Manga: 7, Acerola: 7, Graviola: 7.5, "Cajá": 7 }[juiceFlavor] || 0) * (juiceProduct.name.includes("jarra") ? 2 : 1)).toFixed(2).replace(".", ",")) + (juiceProduct.name.includes("jarra") ? " · 2 sachês" : " · 1 sachê")
                  : "Custo ainda não cadastrado para este sabor."}
              </p>
            </div>
          )}
          <Button
            type="button"
            onClick={() => {
              if (juiceProduct) addConfiguredItem(juiceProduct, juiceFlavor);
              setJuiceProduct(null);
            }}
            className="h-11 rounded-xl"
          >
            Adicionar à comanda
          </Button>
        </DialogContent>
      </Dialog>

      <CheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        total={totals.total}
        onConfirm={finish}
        busy={busy}
      />
      <ReceiptDialog open={!!receipt} onOpenChange={() => setReceipt(null)} order={receipt} />
    </div>
  );
}
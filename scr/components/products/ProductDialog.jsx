import { db } from "@/api/localDatabase";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { PRODUCT_CATEGORIES as CATEGORIES } from "@/lib/categories";

export default function ProductDialog({ open, onOpenChange, product, onSaved }) {
 const [form,setForm]=useState({}); const [stockItems,setStockItems]=useState([]); const [busy,setBusy]=useState(false);
 useEffect(()=>{if(!open)return;setForm({name:product?.name||"",category:product?.category||"Pratos",price:product?.price??"",cost:product?.cost??"",sku:product?.sku||"",description:product?.description||"",active:product?.active!==false,track_stock:!!product?.track_stock,stock:product?.stock??0,min_stock:product?.min_stock??0,recipe:(product?.recipe||[]).map(x=>({...x}))});db.entities.StockItem.list({sort:"name",limit:1000}).then(setStockItems).catch(()=>setStockItems([]));},[open,product]);
 const set=(k,v)=>setForm(p=>({...p,[k]:v}));
 const row=(i,k,v)=>set("recipe",(form.recipe||[]).map((r,n)=>n===i?{...r,[k]:v}:r));
 async function save(){if(!form.name?.trim())return;setBusy(true);try{const payload={name:form.name.trim(),category:form.category,price:Number(form.price)||0,cost:Number(form.cost)||0,sku:form.sku||"",description:form.description||"",active:!!form.active,track_stock:!!form.track_stock,stock:Number(form.stock)||0,min_stock:Number(form.min_stock)||0,recipe:(form.recipe||[]).filter(r=>r.stock_item_id&&Number(r.quantity)>0).map(r=>({stock_item_id:r.stock_item_id,quantity:Number(r.quantity)}))};if(product?.id)await db.entities.Product.update(product.id,payload);else await db.entities.Product.create(payload);toast.success("Item salvo no cardápio");onSaved?.();onOpenChange(false);}catch{toast.error("Não foi possível salvar o item");}finally{setBusy(false);}}
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-2xl"><DialogHeader><DialogTitle>{product?.id?"Editar item":"Novo item do cardápio"}</DialogTitle></DialogHeader><div className="space-y-3">
 <div><label className="field-label">Nome</label><Input value={form.name||""} onChange={e=>set("name",e.target.value)}/></div>
 <div className="grid grid-cols-2 gap-3"><div><label className="field-label">Categoria</label><Select value={form.category} onValueChange={v=>set("category",v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{CATEGORIES.map(x=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div><div><label className="field-label">Código</label><Input value={form.sku||""} onChange={e=>set("sku",e.target.value)}/></div></div>
 <div className="grid grid-cols-2 gap-3"><div><label className="field-label">Preço</label><Input type="number" step="0.01" value={form.price??""} onChange={e=>set("price",e.target.value)}/></div><div><label className="field-label">Custo</label><Input type="number" step="0.01" value={form.cost??""} onChange={e=>set("cost",e.target.value)}/></div></div>
 <div><label className="field-label">Descrição</label><Textarea rows={2} value={form.description||""} onChange={e=>set("description",e.target.value)}/></div>
 <section className="rounded-xl border p-3 space-y-3"><div><p className="text-sm font-semibold">Ficha técnica / baixa automática</p><p className="text-xs text-muted-foreground">Quantidade usada por unidade vendida. Use a unidade do insumo cadastrado (kg, g, L, ml ou un).</p></div>
 {(form.recipe||[]).map((r,i)=>{const s=stockItems.find(x=>x.id===r.stock_item_id);return <div key={i} className="grid grid-cols-[minmax(0,1fr)_90px_32px] gap-2 items-end"><div><label className="field-label">Insumo</label><Select value={r.stock_item_id||""} onValueChange={v=>row(i,"stock_item_id",v)}><SelectTrigger><SelectValue placeholder="Escolher insumo"/></SelectTrigger><SelectContent>{stockItems.map(x=><SelectItem key={x.id} value={x.id}>{x.name} ({x.unit})</SelectItem>)}</SelectContent></Select></div><div><label className="field-label">Qtd. {s?.unit||""}</label><Input type="number" min="0" step="0.001" value={r.quantity??""} onChange={e=>row(i,"quantity",e.target.value)}/></div><Button type="button" variant="outline" onClick={()=>set("recipe",form.recipe.filter((_,n)=>n!==i))}>×</Button></div>})}
 <Button type="button" variant="outline" size="sm" disabled={!stockItems.length} onClick={()=>set("recipe",[...(form.recipe||[]),{stock_item_id:"",quantity:0}])}>Adicionar insumo</Button>{!stockItems.length&&<p className="text-xs text-muted-foreground">Cadastre os insumos na tela Estoque primeiro.</p>}</section>
 <div className="flex justify-between items-center border rounded-xl p-3"><span className="text-sm">Disponível no PDV</span><Switch checked={!!form.active} onCheckedChange={v=>set("active",v)}/></div>
 <div className="flex justify-between items-center border rounded-xl p-3"><span className="text-sm">Controlar estoque do produto</span><Switch checked={!!form.track_stock} onCheckedChange={v=>set("track_stock",v)}/></div>
 {form.track_stock&&<div className="grid grid-cols-2 gap-3"><div><label className="field-label">Estoque atual</label><Input type="number" value={form.stock??0} onChange={e=>set("stock",e.target.value)}/></div><div><label className="field-label">Estoque mínimo</label><Input type="number" value={form.min_stock??0} onChange={e=>set("min_stock",e.target.value)}/></div></div>}
 </div><Button onClick={save} disabled={busy||!form.name?.trim()}>{busy?"Salvando…":"Salvar item"}</Button></DialogContent></Dialog>;
}

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type InventoryKind = "oil" | "oil_filter" | "air_filter" | "cabin_filter" | "fuel_filter" | "other";

export type InventoryItem = {
  id: string;
  kind: InventoryKind;
  name: string;
  variant: string;
  unit: string;
  quantity: number;
  low_threshold: number;
  notes: string;
  created_at: string;
};

export const inventoryKinds: InventoryKind[] = [
  "oil",
  "oil_filter",
  "air_filter",
  "cabin_filter",
  "fuel_filter",
  "other",
];

export function useInventory() {
  return useQuery({
    queryKey: ["inventory"],
    queryFn: async (): Promise<InventoryItem[]> => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .order("kind", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as InventoryItem[];
    },
  });
}

export function isLowStock(item: Pick<InventoryItem, "quantity" | "low_threshold">) {
  return Number(item.quantity) <= Number(item.low_threshold);
}

const norm = (s: string) => (s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
/** "5W-30" / "5w 30" / "5w30" -> "5w30" */
const normVar = (s: string) => norm(s).replace(/[\s\-_/]/g, "");

function findItem(items: InventoryItem[], kind: InventoryKind, name: string, variant?: string) {
  const n = norm(name);
  if (!n) return null;
  // exact name match first, then partial (either direction) so "Mobil 1 Advanced" still hits "Mobil 1"
  let pool = items.filter((i) => i.kind === kind && norm(i.name) === n);
  if (pool.length === 0) {
    pool = items.filter((i) => {
      const inv = norm(i.name);
      return i.kind === kind && inv.length > 1 && (n.includes(inv) || inv.includes(n));
    });
  }
  if (pool.length === 0) return null;
  const v = normVar(variant ?? "");
  if (v) {
    const exact = pool.find((i) => normVar(i.variant) === v);
    if (exact) return exact;
    const partial = pool.find((i) => normVar(i.variant) && normVar(i.variant).includes(v));
    if (partial) return partial;
  }
  // prefer an item that still has stock
  return pool.find((i) => Number(i.quantity) > 0) ?? pool[0] ?? null;
}


export type ConsumeInput = {
  oil_brand: string;
  oil_viscosity: string;
  oil_quantity: number;
  oil_filter: string;
  air_filter: string;
  cabin_filter: string;
  fuel_filter: string;
};

/** Deducts used oil (litres) and filters (1 each) from stock. Returns items that became low. */
export async function consumeInventory(input: ConsumeInput): Promise<InventoryItem[]> {
  const { data, error } = await supabase.from("inventory_items").select("*");
  if (error || !data) return [];
  const items = data as InventoryItem[];

  const deductions: { item: InventoryItem; amount: number }[] = [];
  const push = (item: InventoryItem | null, amount: number) => {
    if (item && amount > 0) deductions.push({ item, amount });
  };

  push(findItem(items, "oil", input.oil_brand, input.oil_viscosity), input.oil_quantity);
  push(findItem(items, "oil_filter", input.oil_filter), 1);
  push(findItem(items, "air_filter", input.air_filter), 1);
  push(findItem(items, "cabin_filter", input.cabin_filter), 1);
  push(findItem(items, "fuel_filter", input.fuel_filter), 1);

  const low: InventoryItem[] = [];
  for (const { item, amount } of deductions) {
    const next = Math.max(0, Number(item.quantity) - amount);
    const { error: upErr } = await supabase.from("inventory_items").update({ quantity: next }).eq("id", item.id);
    if (upErr) continue;
    const updated = { ...item, quantity: next };
    if (isLowStock(updated)) low.push(updated);
  }
  return low;
}

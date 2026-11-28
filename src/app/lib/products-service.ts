import { supabase } from "@/app/lib/supabase";
import {
  CreateOrderInput,
  SaleType,
  WholesaleProduct,
  WholesaleProductRow,
} from "@/app/types/product";

function mapRowToProduct(row: WholesaleProductRow): WholesaleProduct {
  const gallery = Array.isArray(row.images) ? [...row.images] : [];
  if (row.image && !gallery.includes(row.image)) {
    gallery.unshift(row.image);
  }

  const tiers = Array.isArray(row.price_tiers) ? row.price_tiers : [];
  const fallbackPrice = tiers[0]?.unitPrice ?? 0;

  const saleType: SaleType =
    row.sale_type === "Gros" ||
    row.sale_type === "Détail" ||
    row.sale_type === "Gros & Détail"
      ? row.sale_type
      : "Gros & Détail";

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    saleType,
    sku: row.sku,
    moq: row.moq,
    packSize: row.pack_size,
    wholesaleMinQty: row.wholesale_min_qty ?? row.moq ?? 50,
    wholesalePrice: Number(row.wholesale_price ?? fallbackPrice),
    retailPrice: Number(row.retail_price ?? fallbackPrice),
    sizes: row.sizes ?? [],
    colors: row.colors ?? [],
    priceTiers: tiers,
    images: gallery.filter(Boolean),
    inStock: row.in_stock,
  };
}

export async function getWholesaleProducts(): Promise<WholesaleProduct[]> {
  const { data, error } = await supabase
    .from("wholesale_products")
    .select("*")
    .eq("in_stock", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur chargement produits Supabase :", error.message);
    return [];
  }

  return (data as WholesaleProductRow[]).map(mapRowToProduct);
}

export async function createOrderInSupabase(
  input: CreateOrderInput
): Promise<{ ok: boolean; orderId?: string; error?: string }> {
  const { data, error } = await supabase
    .from("orders")
    .insert({
      product_id: input.productId || null,
      product_name: input.productName,
      sku: input.sku,
      category: input.category,
      sale_mode: input.saleMode,
      selected_sizes: input.selectedSizes,
      selected_color: input.selectedColor,
      quantity: input.quantity,
      unit_price: input.unitPrice,
      total_price: input.totalPrice,
      customer_last_name: input.customerLastName,
      customer_first_name: input.customerFirstName,
      customer_phone: input.customerPhone,
      customer_city: input.customerCity ?? "",
      notes: input.notes ?? "",
      status: "Nouvelle",
    })
    .select("id")
    .single();

  if (error) {
    console.error("Erreur création commande Supabase :", error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true, orderId: data?.id };
}
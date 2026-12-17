import { supabase } from "@/app/lib/supabase";
import {
  CreateOrderInput,
  PriceTier,
  SaleType,
  WholesaleProduct,
  WholesaleProductRow,
} from "@/app/types/product";

export interface CreateProductInput {
  name: string;
  category:
    | "Ensembles"
    | "Les Vestes"
    | "Sweats & Hoodies"
    | "T-Shirts & Polos"
    | "Pantalons & Jeans";
  saleType?: SaleType;
  packSize: number; // Nombre d'articles dans 1 série (ex: 4)
  wholesaleMinQty: number; // Nombre minimum de séries (ex: 1)
  wholesalePrice?: number;
  retailPrice?: number;
  sizes: string[];
  colors: string[];
  priceTiers: PriceTier[];
  images: string[];
  inStock: boolean;
}

export interface UpdateProductInput extends CreateProductInput {
  id: string;
}

function normalizeTiers(rawTiers: unknown): PriceTier[] {
  if (!Array.isArray(rawTiers)) return [];
  return rawTiers
    .map((item) => {
      const tier = item as { minQuantity?: unknown; unitPrice?: unknown };
      return {
        minQuantity: Math.max(1, Number(tier.minQuantity) || 1),
        unitPrice: Math.max(0, Number(tier.unitPrice) || 0),
      };
    })
    .sort((a, b) => a.minQuantity - b.minQuantity);
}

function mapRowToProduct(row: WholesaleProductRow): WholesaleProduct {
  const gallery = Array.isArray(row.images) ? [...row.images] : [];
  const tiers = normalizeTiers(row.price_tiers);
  const fallbackPrice = tiers[0]?.unitPrice ?? 0;

  const packSize = Math.max(1, Number(row.pack_size) || 4);
  const minSeries = Math.max(1, Number(row.wholesale_min_qty) || 1);
  const wholesalePrice = Math.max(
    0,
    Number(row.wholesale_price ?? fallbackPrice)
  );

  const saleType: SaleType = "Gros";

  return {
    id: row.id,
    slug: row.id,
    name: row.name,
    category: row.category,
    saleType,
    sku: "",
    moq: minSeries,
    packSize,
    wholesaleMinQty: minSeries,
    wholesalePrice,
    retailPrice: wholesalePrice,
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    priceTiers: tiers,
    images: gallery.filter(Boolean),
    inStock: Boolean(row.in_stock),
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

  return ((data ?? []) as WholesaleProductRow[]).map(mapRowToProduct);
}

export async function getAllAdminProducts(): Promise<WholesaleProduct[]> {
  const { data, error } = await supabase
    .from("wholesale_products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur chargement produits admin Supabase :", error.message);
    return [];
  }

  return ((data ?? []) as WholesaleProductRow[]).map(mapRowToProduct);
}

export async function createOrderInSupabase(
  input: CreateOrderInput
): Promise<{ ok: boolean; orderId?: string; error?: string }> {
  const { data, error } = await supabase
    .from("orders")
    .insert({
      product_id: input.productId || null,
      product_name: input.productName,
      category: input.category,
      sale_mode: "Gros",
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

export async function uploadProductImage(file: File): Promise<string | null> {
  const ext = file.name.split(".").pop() || "jpg";
  const filePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(filePath, file, { upsert: false });

  if (error) {
    console.error("Erreur upload image :", error.message);
    return null;
  }

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export async function createProductInSupabase(
  input: CreateProductInput
): Promise<{ ok: boolean; error?: string }> {
  const cleanTiers = normalizeTiers(input.priceTiers);
  const packSize = Math.max(1, Number(input.packSize) || 4);
  const minSeries = Math.max(1, Number(input.wholesaleMinQty) || 1);
  const resolvedWholesalePrice = Math.max(
    0,
    Number(input.wholesalePrice ?? cleanTiers[0]?.unitPrice ?? 0)
  );
  const cleanImages = (input.images ?? []).filter(Boolean);

  const { error } = await supabase.from("wholesale_products").insert({
    name: input.name.trim(),
    category: input.category,
    sale_type: "Gros",
    pack_size: packSize,
    wholesale_min_qty: minSeries,
    wholesale_price: resolvedWholesalePrice,
    retail_price: resolvedWholesalePrice,
    sizes: input.sizes,
    colors: input.colors,
    price_tiers: cleanTiers,
    images: cleanImages,
    in_stock: input.inStock,
  });

  if (error) {
    console.error("Erreur ajout produit Supabase :", error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function updateProductInSupabase(
  input: UpdateProductInput
): Promise<{ ok: boolean; error?: string }> {
  const cleanTiers = normalizeTiers(input.priceTiers);
  const packSize = Math.max(1, Number(input.packSize) || 4);
  const minSeries = Math.max(1, Number(input.wholesaleMinQty) || 1);
  const resolvedWholesalePrice = Math.max(
    0,
    Number(input.wholesalePrice ?? cleanTiers[0]?.unitPrice ?? 0)
  );
  const cleanImages = (input.images ?? []).filter(Boolean);

  const payload: Record<string, unknown> = {
    name: input.name.trim(),
    category: input.category,
    sale_type: "Gros",
    pack_size: packSize,
    wholesale_min_qty: minSeries,
    wholesale_price: resolvedWholesalePrice,
    retail_price: resolvedWholesalePrice,
    sizes: input.sizes,
    colors: input.colors,
    price_tiers: cleanTiers,
    in_stock: input.inStock,
  };

  if (cleanImages.length > 0) {
    payload.images = cleanImages;
  }

  const { error } = await supabase
    .from("wholesale_products")
    .update(payload)
    .eq("id", input.id);

  if (error) {
    console.error("Erreur modification produit Supabase :", error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function deleteProductInSupabase(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from("wholesale_products")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Erreur suppression produit Supabase :", error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
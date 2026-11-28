export type ProductCategory =
  | "Tout"
  | "Gros"
  | "Détail"
  | "Ensembles"
  | "Chaussures"
  | "les vestes"
  | "T-Shirts & Polos"
  | "Pantalons & Jeans";

export type SaleType = "Gros" | "Détail" | "Gros & Détail";

export interface PriceTier {
  minQuantity: number;
  unitPrice: number;
}

export interface WholesaleProduct {
  id: string;
  slug: string;
  name: string;
  category: Exclude<ProductCategory, "Tout" | "Gros" | "Détail">;
  saleType: SaleType;
  sku: string;
  moq: number;
  packSize: number;
  wholesaleMinQty: number;
  wholesalePrice: number;
  retailPrice: number;
  sizes: string[];
  colors: string[];
  priceTiers: PriceTier[];
  images: string[];
  inStock: boolean;
}

export interface WholesaleProductRow {
  id: string;
  slug: string;
  name: string;
  category: Exclude<ProductCategory, "Tout" | "Gros" | "Détail">;
  sale_type?: SaleType | null;
  sku: string;
  moq: number;
  pack_size: number;
  wholesale_min_qty?: number | null;
  wholesale_price?: number | null;
  retail_price?: number | null;
  sizes: string[];
  colors: string[];
  price_tiers: PriceTier[];
  image?: string | null;
  images?: string[] | null;
  in_stock: boolean;
}

export interface CreateOrderInput {
  productId?: string;
  productName: string;
  sku: string;
  category: string;
  saleMode: "Gros" | "Détail";
  selectedSizes: string[];
  selectedColor: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  customerLastName: string;
  customerFirstName: string;
  customerPhone: string;
  customerCity?: string;
  notes?: string;
}
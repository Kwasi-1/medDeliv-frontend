export type ProductStatus = "active" | "draft" | "sold_out" | "paused" | "deleted";

export interface Product {
  id?: string;
  name: string;
  sku: string;
  description?: string;
  price: number;
  costPrice?: number;
  quantity: number;
  category: string;
  status: ProductStatus;
  imageUrl?: string;
  images?: string[];
  thumbnail?: string;
  stock_quantity?: number;
  
  // Pharmacy fields
  generic_name?: string;
  brand_name?: string;
  dosage_form?: string;
  strength?: string;
  drug_category?: string;
  nafdac_number?: string;
  manufacturer?: string;
  requires_rx?: boolean;
}

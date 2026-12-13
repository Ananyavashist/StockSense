import rawProducts from "./products.json";
import { DEPARTMENTS, type Department, type Product } from "./types";

type CatalogRecord = {
  id: string;
  name: string;
  brand: string;
  department: Department;
  price: number;
  rating: number;
  reviewCount: number;
  description: string;
  query: string;
  backup: string;
};

const records = (rawProducts as Array<Omit<CatalogRecord, "department"> & { department: string }>).filter(
  (item): item is CatalogRecord => (DEPARTMENTS as readonly string[]).includes(item.department),
);

export const products: Product[] = records.map((item) => ({
  id: item.id,
  name: item.name,
  brand: item.brand,
  department: item.department,
  price: item.price,
  rating: item.rating,
  reviewCount: item.reviewCount,
  description: item.description,
  image: `/products/${item.id}.jpg`,
}));

const byId = new Map(products.map((product) => [product.id, product]));

export function getProduct(id: string) {
  return byId.get(id);
}

export const featuredIds = [
  "clearday-towels-6",
  "pantry-whole-milk",
  "pasture-brown-eggs",
  "harbor-white-bread",
  "sunny-vine-tomatoes",
  "russet-potato-bag",
  "lumen-table-lamp",
  "cozy-bed-pillows",
] as const;

export function featuredProducts() {
  return featuredIds.flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}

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

const v2Images = new Set([
  "pantry-whole-milk",
  "harbor-white-bread",
  "russet-potato-bag",
  "lumen-table-lamp",
]);

const v3Images = new Set([
  "baby-potato-bag",
  "cocoa-chocolate-milk",
  "garden-beefsteak-tomatoes",
  "garden-blood-oranges",
  "gold-organic-eggs",
  "harbor-cara-cara",
  "harbor-extra-firm-tofu",
  "harbor-firm-tofu",
  "harbor-roma-tomatoes",
  "harbor-smoked-tofu",
  "island-silken-tofu",
  "meadow-eggs-18",
  "meadow-two-percent",
  "millhouse-wheat-bread",
  "pantry-large-eggs",
  "pantry-yellow-onions",
  "pasture-brown-eggs",
  "red-potato-bag",
  "river-baguette",
  "stone-sourdough",
  "sunny-cherry-tomatoes",
  "sunny-mandarins",
  "sunny-navel-oranges",
  "sunny-oat-milk",
  "sunny-vine-tomatoes",
  "yukon-gold-potatoes",
]);

function productImage(item: CatalogRecord) {
  if (v2Images.has(item.id)) return `/products/${item.id}-v2.jpg`;
  if (v3Images.has(item.id)) return `/products/${item.id}-v3.jpg`;
  return `/products/${item.id}.jpg`;
}

export const products: Product[] = records.map((item) => ({
  id: item.id,
  name: item.name,
  brand: item.brand,
  department: item.department,
  price: item.price,
  rating: item.rating,
  reviewCount: item.reviewCount,
  description: item.description,
  image: productImage(item),
}));

const byId = new Map(products.map((product) => [product.id, product]));

export function getProduct(id: string) {
  return byId.get(id);
}

export const featuredIds = [
  "sunny-vine-tomatoes",
  "harbor-roma-tomatoes",
  "harbor-white-bread",
  "pantry-whole-milk",
  "pasture-brown-eggs",
  "russet-potato-bag",
  "pantry-yellow-onions",
  "sunny-navel-oranges",
  "island-silken-tofu",
  "clearday-towels-6",
  "lumen-table-lamp",
  "cozy-bed-pillows",
] as const;

export function featuredProducts() {
  return featuredIds.flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}

export function departmentSummaries() {
  return DEPARTMENTS.map((name) => {
    const items = products.filter((product) => product.department === name);
    const from = items.reduce((lowest, product) => Math.min(lowest, product.price), items[0]?.price ?? 0);
    return { name, count: items.length, from };
  });
}

export function popularProducts(limit = 12) {
  return [...products].sort((left, right) => right.reviewCount - left.reviewCount).slice(0, limit);
}

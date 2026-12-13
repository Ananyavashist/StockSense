import { products } from "./catalog";
import { DEPARTMENTS } from "./types";

export function searchProducts(q?: string, department?: string) {
  const query = q?.trim().toLowerCase() ?? "";
  const selected = DEPARTMENTS.find((item) => item === department);

  return products.filter((product) => {
    if (selected && product.department !== selected) return false;
    if (!query) return true;
    const haystack = `${product.name} ${product.brand} ${product.department} ${product.description}`.toLowerCase();
    return haystack.includes(query);
  });
}

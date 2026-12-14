export const DEPARTMENTS = ["Grocery", "Household", "Books", "Tech", "Clothing", "Mobile", "Healthcare"] as const;

export type Department = (typeof DEPARTMENTS)[number];

export type Product = {
  id: string;
  name: string;
  brand: string;
  department: Department;
  price: number;
  rating: number;
  reviewCount: number;
  description: string;
  image: string;
};

export type CartItem = {
  productId: string;
  quantity: number;
};

export type DeliveryDraft = {
  name: string;
  email: string;
  phoneNumber: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
};

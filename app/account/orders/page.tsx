import type { Metadata } from "next";
import { OrderHistory } from "@/components/OrderHistory";

export const metadata: Metadata = { title: "Purchase history" };

export default function OrdersPage() {
  return <OrderHistory />;
}

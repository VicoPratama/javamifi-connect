import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };
export default function CartPage() {
  return <div className="page py-10 lg:py-14"><h1 className="mb-8 text-h-lg font-bold lg:text-display-md">Your cart</h1><CartView /></div>;
}

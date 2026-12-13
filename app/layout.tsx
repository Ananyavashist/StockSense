import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AddedDrawer } from "@/components/AddedDrawer";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import { Header } from "@/components/Header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Walmart | Save Money. Live better.",
    template: "%s | Walmart",
  },
  description: "Search, add to cart, and check out. Payment is held for ParaBank.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white font-sans text-ink">
        <CartProvider>
          <AuthProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-line py-8 text-center text-sm text-muted">
              Demo storefront. Checkout pays through ParaBank.
            </footer>
            <AddedDrawer />
          </AuthProvider>
        </CartProvider>
      </body>
    </html>
  );
}

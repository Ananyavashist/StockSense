import Image from "next/image";
import type { Product } from "@/lib/types";

export function ProductArt({ product, className = "" }: { product: Product; className?: string }) {
  return (
    <div className={`relative aspect-square overflow-hidden bg-[#f6f6f6] ${className}`}>
      <Image src={product.image} alt="" fill sizes="(max-width: 768px) 45vw, 240px" className="object-contain" />
    </div>
  );
}

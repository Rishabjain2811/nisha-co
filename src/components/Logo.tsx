import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 select-none", className)} aria-label="NISHA & CO. home">
      <Image
        src="/nishalogo.png"
        alt=""
        width={40}
        height={40}
        className="h-9 w-9 border-2 border-black object-cover"
      />
      <span className={cn("font-display text-xl md:text-2xl font-extrabold tracking-tight", light ? "text-ivory" : "text-charcoal")}>
        NISHA
      </span>
      <span className={cn("font-display text-xl md:text-2xl font-extrabold tracking-tight", light ? "text-beige" : "text-charcoal")}>&amp;</span>
      <span className={cn("font-display text-xl md:text-2xl font-extrabold tracking-tight", light ? "text-ivory" : "text-charcoal")}>
        CO.
      </span>
    </Link>
  );
}

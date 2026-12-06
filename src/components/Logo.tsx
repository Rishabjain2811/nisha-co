import Link from "next/link";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 select-none", className)} aria-label="NISHA & CO. home">
      <span className={cn("grid h-9 w-9 place-items-center border-2 border-black", light ? "bg-ivory text-charcoal" : "bg-charcoal text-ivory")}>
        <Zap size={19} fill="currentColor" />
      </span>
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

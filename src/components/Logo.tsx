import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-baseline gap-1 select-none", className)} aria-label="NISHA & CO. home">
      <span className={cn("font-display text-xl md:text-2xl font-semibold tracking-[0.18em]", light ? "text-ivory" : "text-charcoal")}>
        NISHA
      </span>
      <span className={cn("font-display text-lg md:text-xl italic", light ? "text-sand" : "text-taupe")}>&amp;</span>
      <span className={cn("font-display text-xl md:text-2xl font-semibold tracking-[0.18em]", light ? "text-ivory" : "text-charcoal")}>
        CO.
      </span>
    </Link>
  );
}

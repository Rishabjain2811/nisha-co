"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Pure-CSS reveal: animates on load without depending on hydration,
 * so content is never left invisible if JS fails.
 */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <div className={cn("animate-fade-up", className)} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

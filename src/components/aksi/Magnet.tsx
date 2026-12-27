"use client";

import { useMagnet } from "@/lib/gsap/interaksi";

export function Magnet({ className, children }: { className?: string; children: React.ReactNode }) {
  const magnet = useMagnet<HTMLDivElement>();
  return (
    <div {...magnet} className={className}>
      {children}
    </div>
  );
}

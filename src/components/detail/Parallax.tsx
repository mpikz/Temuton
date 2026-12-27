"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap/gsap";
import { MEDIA } from "@/lib/gsap/motion";

/** Backdrop bergeser pelan mengikuti scroll; desktop saja. */
export function Parallax({ children, className }: { children: React.ReactNode; className: string }) {
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MEDIA.desktop} and ${MEDIA.gerak}`, () => {
        gsap.to(scope.current!.firstElementChild, {
          yPercent: 15,
          ease: "none",
          scrollTrigger: { trigger: scope.current, start: "top top", end: "bottom top", scrub: true },
        });
      });
    },
    { scope },
  );
  return (
    <div ref={scope} data-tujuan className={`overflow-hidden ${className}`}>
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}

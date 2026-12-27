"use client";

// Satu-satunya tempat plugin GSAP didaftarkan. Impor GSAP selalu dari sini.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, ScrollToPlugin);
gsap.defaults({ ease: "power3.out", duration: 0.5 });

export { Flip, gsap, ScrollTrigger, useGSAP };

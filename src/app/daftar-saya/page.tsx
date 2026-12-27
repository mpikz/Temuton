import type { Metadata } from "next";
import { DaftarSaya } from "@/components/DaftarSaya";

export const metadata: Metadata = { title: "My List" };

export default function Halaman() {
  return <DaftarSaya />;
}

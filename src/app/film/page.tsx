import type { Metadata } from "next";
import { Jelajah } from "@/components/jelajah/Jelajah";

export const metadata: Metadata = { title: "Film" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Halaman({ searchParams }: Props) {
  return <Jelajah judul="Film" jenis="film" kueri={await searchParams} />;
}

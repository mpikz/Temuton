import { HalamanDetail, metaDetail } from "@/components/detail/HalamanDetail";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  return metaDetail("film", (await params).id);
}

export default async function Halaman({ params }: Props) {
  return <HalamanDetail jenis="film" id={(await params).id} />;
}

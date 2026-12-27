import { HalamanDetail, metaDetail } from "@/components/detail/HalamanDetail";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  return metaDetail("serial", (await params).id);
}

export default async function Halaman({ params }: Props) {
  return <HalamanDetail jenis="serial" id={(await params).id} />;
}

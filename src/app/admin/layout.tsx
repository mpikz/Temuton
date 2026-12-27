import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return <div data-polos className="max-w-4xl space-y-6 px-(--tepi) py-6">{children}</div>;
}

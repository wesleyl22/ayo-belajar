import type { Metadata } from "next";
import Shell, { Html } from "@/components/Shell";
import { allCourses, getCourse } from "@/lib/content";
import { bab } from "@/lib/views";

type Q = { params: Promise<{ sem: string; kode: string; bab: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return allCourses().flatMap((c) => c.bab.map((b) => ({ sem: c.sem, kode: c.slug, bab: b.id })));
}
async function get(params: Q["params"]) {
  const p = await params;
  const c = getCourse(p.sem, p.kode);
  return { c, b: c.bab.find((x) => x.id === p.bab)! };
}
export async function generateMetadata({ params }: Q): Promise<Metadata> {
  const { c, b } = await get(params);
  return { title: `Bab ${b.nomor}: ${b.judul} (${c.k.kode})` };
}

export default async function Page({ params }: Q) {
  const { c, b } = await get(params);
  return (
    <Shell c={c} active={b.id}>
      <Html html={bab(c, b)} />
    </Shell>
  );
}

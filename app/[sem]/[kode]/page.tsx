import type { Metadata } from "next";
import GrafEdges from "@/components/GrafEdges";
import Shell, { Html } from "@/components/Shell";
import { graphEdges, peta } from "@/lib/views";
import { courseParams, load, type P } from "./params";

export const dynamicParams = false;
export const generateStaticParams = courseParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await load(params);
  return { title: `${c.k.kode} ${c.k.nama}` };
}

export default async function Page({ params }: P) {
  const c = await load(params);
  return (
    <Shell c={c} active="peta">
      <Html html={peta(c)} />
      <GrafEdges edges={graphEdges(c)} />
    </Shell>
  );
}

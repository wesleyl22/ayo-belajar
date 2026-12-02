import type { Metadata } from "next";
import Shell, { Html } from "@/components/Shell";
import { rencana } from "@/lib/views";
import { courseParams, load, type P } from "../params";

export const dynamicParams = false;
export const generateStaticParams = courseParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await load(params);
  return { title: `Rencana belajar ${c.k.kode}` };
}

export default async function Page({ params }: P) {
  const c = await load(params);
  return (
    <Shell c={c} active="rencana">
      <Html html={rencana(c)} />
    </Shell>
  );
}

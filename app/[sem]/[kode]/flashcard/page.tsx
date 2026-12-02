import type { Metadata } from "next";
import Flashcards from "@/components/Flashcards";
import Shell from "@/components/Shell";
import { flashcards } from "@/lib/views";
import { courseParams, load, type P } from "../params";

export const dynamicParams = false;
export const generateStaticParams = courseParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await load(params);
  return { title: `Flashcard ${c.k.kode}` };
}

export default async function Page({ params }: P) {
  const c = await load(params);
  return (
    <Shell c={c} active="flashcard">
      <Flashcards cards={flashcards(c)} prefix={`ab:${c.sem}:${c.slug}:`} babs={c.bab.map((b) => ({ id: b.id, nomor: b.nomor, judul: b.judul }))} />
    </Shell>
  );
}

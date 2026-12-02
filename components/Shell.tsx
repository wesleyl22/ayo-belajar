import CourseClient from "./CourseClient";
import { ReportLink } from "./HomeClient";
import { filterCss } from "@/lib/render";
import { fbar, nav } from "@/lib/views";
import type { Course } from "@/lib/types";

export const REPO = "wesleyl22/ayo-belajar";

export function Footer() {
  return (
    <footer className="foot">
      <span>Rangkuman tidak resmi, disusun dengan bantuan AI dari materi kuliah. Selalu cocokkan dengan slide dosen.</span>
      <ReportLink repo={REPO} />
    </footer>
  );
}

export default function Shell({ c, active, children }: { c: Course; active: string; children: React.ReactNode }) {
  return (
    <div className="app kr" id="kr" data-f="semua">
      <style dangerouslySetInnerHTML={{ __html: filterCss(c) + ".card .okt{display:none}.card.ok .okt{display:inline}" }} />
      <nav id="nav" aria-label="Navigasi" dangerouslySetInnerHTML={{ __html: nav(c, active) }} />
      <main>
        <div dangerouslySetInnerHTML={{ __html: fbar(c) }} />
        {children}
        <Footer />
      </main>
      <CourseClient prefix={`ab:${c.sem}:${c.slug}:`} babIds={c.bab.map((b) => b.id)} ujianIds={(c.k.ujian || []).map((u) => u.id)} />
    </div>
  );
}

export function Html({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

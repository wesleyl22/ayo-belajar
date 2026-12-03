import { Cari, JenisFilter, UjianTerdekat } from "@/components/HomeClient";
import { Footer } from "@/components/Shell";
import { allCourses, JENIS_LABEL, semesters } from "@/lib/content";
import type { Course } from "@/lib/types";
import { cuplikan, searchIndex } from "@/lib/views";

const nq = (c: Course) => c.paket.reduce((n, p) => n + p.soal.length, 0) + c.bab.reduce((n, b) => n + (b.soal || []).length, 0);

export default function Home() {
  const cs = allCourses();
  const sems = semesters().slice().reverse();
  const exams = cs.flatMap((c) =>
    (c.k.ujian || [])
      .filter((u) => u.tanggal)
      .map((u) => ({ kode: c.k.kode, nama: c.k.nama, ujian: u.nama, tanggal: u.tanggal!, jam: u.jam, href: `${c.base}/` })),
  );
  const jenis = Object.entries(JENIS_LABEL).filter(([id]) => cs.some((c) => c.k.jenis === id));
  const nb = cs.reduce((n, c) => n + c.bab.length, 0);
  const pv = cuplikan(cs);

  return (
    <div className="home">
      <header className="top">
        <a className="logo" href="/">
          Ayo <span>Belajar</span>
        </a>
        <span className="src">
          {cs.length} matkul · {nb} bab
        </span>
      </header>

      <section className="intro">
        <div>
          <h1>Catatan kuliah Informatika ITB yang dijelaskan dari nol</h1>
          <p>Setiap bab dimulai dari intuisi, lalu istilah, rumus beserta arti simbolnya, contoh soal langkah demi langkah, dan latihan berpola ujian lama</p>
        </div>
        {pv ? <a className="pv" href={pv.href} aria-label="Buka bab ini" dangerouslySetInnerHTML={{ __html: pv.html }} /> : null}
      </section>

      <Cari index={searchIndex(cs)} />
      <UjianTerdekat exams={exams} />

      <div className="sec-h">
        <h2>Mata kuliah</h2>
      </div>
      <JenisFilter jenis={jenis} />
      {sems.length ? (
        sems.map((s) => (
          <section className="semgrp" key={s.id}>
            <div className="sec-h">
              <h3 style={{ margin: 0 }}>{s.nama}</h3>
              {s.periode ? <span>{s.periode}</span> : null}
            </div>
            <div className="cards">
              {cs
                .filter((c) => c.sem === s.id)
                .map((c) => (
                  <a className="mk" href={`${c.base}/`} key={c.base} data-jenis={c.k.jenis || ""}>
                    <span className="kd2">
                      {c.k.kode}
                      <span>{c.k.jenis ? JENIS_LABEL[c.k.jenis] : ""}</span>
                    </span>
                    <b>{c.k.nama}</b>
                    <p>{c.k.ringkas.replace(/\*\*|\*|==|`|\$[^$]*\$/g, "")}</p>
                    <span className="meta">
                      <span className="tag">{c.bab.length} bab</span>
                      {nq(c) ? <span className="tag">{nq(c)} soal latihan</span> : null}
                      {c.k.sks ? <span className="tag">{c.k.sks} SKS</span> : null}
                    </span>
                  </a>
                ))}
            </div>
          </section>
        ))
      ) : (
        <div className="empty">Belum ada mata kuliah.</div>
      )}
      <Footer />
    </div>
  );
}

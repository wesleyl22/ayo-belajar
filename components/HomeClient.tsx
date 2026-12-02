"use client";
import { useEffect, useMemo, useState } from "react";

type Exam = { kode: string; nama: string; ujian: string; tanggal: string; jam?: string; href: string };
type Entry = { t: string; s: string; h: string; x: string };

const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const diff = (a: string, b: string) => Math.round((+new Date(b + "T00:00:00") - +new Date(a + "T00:00:00")) / 864e5);

export function UjianTerdekat({ exams }: { exams: Exam[] }) {
  const [td, setTd] = useState<string | null>(null);
  useEffect(() => setTd(today()), []);
  if (!td) return null;
  const up = exams.filter((e) => e.tanggal >= td).sort((a, b) => a.tanggal.localeCompare(b.tanggal)).slice(0, 6);
  if (!up.length) return null;
  return (
    <section>
      <div className="sec-h">
        <h2>Ujian terdekat</h2>
        <span>dihitung dari hari ini</span>
      </div>
      <div className="ujs">
        {up.map((e) => {
          const n = diff(td, e.tanggal);
          const d = new Date(e.tanggal + "T00:00:00");
          return (
            <a className="uj" href={e.href} key={e.kode + e.ujian}>
              <span className="d">
                {n === 0 ? "Hari ini" : n}
                <small>{n === 0 ? "" : "hari lagi"}</small>
              </span>
              <span>
                <b>
                  {e.ujian} {e.kode}
                </b>
                <span>
                  {e.nama} · {d.getDate()} {BLN[d.getMonth()]}
                  {e.jam ? ` · ${e.jam}` : ""}
                </span>
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export function Cari({ index }: { index: Entry[] }) {
  const [q, setQ] = useState("");
  const res = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return index.filter((e) => (e.t + " " + e.x + " " + e.s).toLowerCase().includes(s)).slice(0, 20);
  }, [q, index]);
  return (
    <div>
      <input className="search" type="search" placeholder="Cari bab, topik, atau istilah di semua matkul…" aria-label="Cari" value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim().length >= 2 &&
        (res.length ? (
          <ul className="res">
            {res.map((r, i) => (
              <li key={i}>
                <a href={r.h}>
                  <small>{r.s}</small>
                  {r.t}
                  {r.x ? (
                    <>
                      <br />
                      <em>{r.x}</em>
                    </>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">Tidak ada yang cocok dengan “{q}”.</div>
        ))}
    </div>
  );
}

export function JenisFilter({ jenis }: { jenis: [string, string][] }) {
  const [f, setF] = useState("semua");
  useEffect(() => {
    document.querySelectorAll<HTMLElement>(".mk[data-jenis]").forEach((c) => (c.hidden = f !== "semua" && c.dataset.jenis !== f));
    document.querySelectorAll<HTMLElement>(".semgrp").forEach((g) => (g.hidden = !g.querySelector(".mk:not([hidden])")));
  }, [f]);
  if (jenis.length < 2) return null;
  return (
    <div className="fbar" role="toolbar" aria-label="Filter jenis matkul">
      <span>Jenis</span>
      {[["semua", "Semua"], ...jenis].map(([id, l]) => (
        <button type="button" key={id} className={"chip" + (f === id ? " on" : "")} onClick={() => setF(id)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function ReportLink({ repo }: { repo: string }) {
  const [href, setHref] = useState(`https://github.com/${repo}/issues/new`);
  useEffect(() => {
    const t = encodeURIComponent(`Kesalahan di ${location.pathname}`);
    const b = encodeURIComponent(`Halaman: ${location.href}\n\nBagian yang salah:\n\nSeharusnya:\n`);
    setHref(`https://github.com/${repo}/issues/new?title=${t}&body=${b}`);
  }, [repo]);
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      Laporkan kesalahan
    </a>
  );
}

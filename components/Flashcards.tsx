"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { store } from "./CourseClient";

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

type Card = { id: string; bab: string; nomor: number; u: string[]; jenis: string; depan: string; belakang: string };

export default function Flashcards({ cards, prefix, babs }: { cards: Card[]; prefix: string; babs: { id: string; nomor: number; judul: string }[] }) {
  const S = useMemo(() => store(prefix), [prefix]);
  const [f, setF] = useState("semua");
  const [fb, setFb] = useState("semua");
  const [fj, setFj] = useState("semua");
  const [only, setOnly] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [flip, setFlip] = useState<Record<string, boolean>>({});
  const [, bump] = useState(0);
  const [mounted, setMounted] = useState(false);
  const got = (id: string) => mounted && S.get("fc:" + id, false);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const kr = document.getElementById("kr");
    if (kr?.dataset.f) setF(kr.dataset.f);
    const b = new URLSearchParams(location.search).get("bab");
    if (b && babs.some((x) => x.id === b)) setFb(b);
    const h = (e: Event) => setF((e as CustomEvent).detail);
    window.addEventListener("kr-filter", h);
    return () => window.removeEventListener("kr-filter", h);
  }, [babs]);

  let list = cards.filter(
    (c) =>
      (f === "semua" || c.u.includes(f)) &&
      (fb === "semua" || c.bab === fb) &&
      (fj === "semua" || c.jenis === fj) &&
      (!only || !got(c.id)),
  );
  if (order) {
    const m = new Map(order.map((id, i) => [id, i]));
    list = [...list].sort((a, b) => (m.get(a.id) ?? 1e9) - (m.get(b.id) ?? 1e9));
  }
  const hafal = cards.filter((c) => got(c.id)).length;

  useEffect(() => {
    setIdx(0);
    track.current?.scrollTo({ left: 0 });
  }, [f, fb, fj, only, order]);

  const go = (i: number) => {
    const t = track.current;
    if (!t || !list.length) return;
    const n = Math.max(0, Math.min(list.length - 1, i));
    setIdx(n);
    const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
    t.scrollTo({ left: n * (t.clientWidth + 16), behavior: reduce ? "auto" : "smooth" });
  };
  const mark = (v: boolean) => {
    const c = list[idx];
    if (!c) return;
    S.set("fc:" + c.id, v);
    bump((x) => x + 1);
    if (!only) go(idx + 1);
  };
  const shuffle = () => {
    const ids = cards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setOrder(ids);
  };

  return (
    <div className="wrap">
      <h1>Flashcard</h1>
      <p className="lead">Ketuk kartu untuk membaliknya. Geser atau pakai tombol panah untuk pindah kartu.</p>
      <div className="tags">
        <span className="tag">{cards.length} kartu</span>
        <span className="tag">{hafal} sudah hafal</span>
      </div>
      <div className="qf">
        <select aria-label="Filter bab" value={fb} onChange={(e) => setFb(e.target.value)}>
          <option value="semua">Semua bab</option>
          {babs.map((b) => (
            <option key={b.id} value={b.id}>
              Bab {b.nomor}: {b.judul}
            </option>
          ))}
        </select>
        <select aria-label="Jenis kartu" value={fj} onChange={(e) => setFj(e.target.value)}>
          <option value="semua">Istilah, rumus & konsep</option>
          <option value="istilah">Istilah</option>
          <option value="rumus">Rumus</option>
          <option value="konsep">Konsep</option>
        </select>
        <button type="button" className={"chip" + (only ? " on" : "")} onClick={() => setOnly(!only)}>
          Hanya yang belum hafal
        </button>
        <button type="button" className="chip" onClick={shuffle}>
          Acak
        </button>
      </div>
      {list.length ? (
        <>
          <div
            className="fc-track"
            ref={track}
            tabIndex={0}
            aria-label="Kartu"
            onScroll={(e) => {
              const t = e.currentTarget;
              const i = Math.round(t.scrollLeft / (t.clientWidth + 16));
              if (i !== idx) setIdx(i);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                go(idx + 1);
              }
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                go(idx - 1);
              }
            }}
          >
            {list.map((c) => (
              <div className="fc-sl" key={c.id}>
                <button
                  type="button"
                  className={"fc" + (flip[c.id] ? " flip" : "") + (got(c.id) ? " fc-ok" : "")}
                  aria-pressed={!!flip[c.id]}
                  onClick={() => setFlip((x) => ({ ...x, [c.id]: !x[c.id] }))}
                >
                  <div className="fc-in">
                    <div className="fc-f">
                      <small>
                        Bab {c.nomor} · {c.jenis}
                      </small>
                      <div dangerouslySetInnerHTML={{ __html: c.depan }} />
                    </div>
                    <div className="fc-k">
                      <small>Jawaban</small>
                      <div dangerouslySetInnerHTML={{ __html: c.belakang }} />
                    </div>
                  </div>
                </button>
              </div>
            ))}
          </div>
          <div className="fc-ctl">
            <button type="button" className="btn" aria-label="Kartu sebelumnya" onClick={() => go(idx - 1)}>
              <Arrow d="m12 19-7-7 7-7M19 12H5" />
            </button>
            <span className="ct">
              {Math.min(idx + 1, list.length)} / {list.length}
            </span>
            <button type="button" className="btn" aria-label="Kartu berikutnya" onClick={() => go(idx + 1)}>
              <Arrow d="M5 12h14m-7-7 7 7-7 7" />
            </button>
          </div>
          <div className="fc-ctl" style={{ marginTop: 12 }}>
            <button type="button" className="btn" onClick={() => mark(false)}>
              Belum hafal
            </button>
            <button type="button" className="btn done" onClick={() => mark(true)}>
              Sudah hafal
            </button>
          </div>
        </>
      ) : (
        <div className="empty">Tidak ada kartu untuk filter ini.</div>
      )}
    </div>
  );
}

import { JENIS_LABEL } from "./content";
import { ARROW_L, ARROW_R, eachBlock, esc, icon, levels, LVL, makeRenderer, menit } from "./render";
import type { Bab, Course } from "./types";

const NAVI: Record<string, string> = {
  peta: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8 7l8 1M7.5 8l2 7.5M16.5 10l-5 6"/>',
  latihan: '<path d="M9 4h6l1 2h3v15H5V6h3z"/><path d="M9 12l2 2 4-4"/>',
  flashcard: '<rect x="3" y="6" width="14" height="12" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v10"/>',
  rencana: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cheatsheet: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
  glosarium: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
};
export const NAVL: Record<string, string> = {
  peta: "Peta materi",
  latihan: "Latihan soal",
  flashcard: "Flashcard",
  rencana: "Rencana belajar",
  cheatsheet: "Cheatsheet",
  glosarium: "Glosarium",
};
const du = (u?: string[]) => (u && u.length ? ` data-u="${esc(u.join(" "))}"` : ' data-u=""');
const ujianNama = (c: Course, id: string) => (c.k.ujian || []).find((u) => u.id === id)?.nama || id;
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function fmtD(s: string) {
  const d = new Date(s + "T00:00:00");
  return isNaN(+d) ? { a: esc(s), b: "" } : { a: `${d.getDate()} ${BLN[d.getMonth()]}`, b: HARI[d.getDay()] };
}

export function nav(c: Course, active: string) {
  const href = (v: string) => (v === "peta" ? `${c.base}/` : `${c.base}/${v}/`);
  return `<a class="back" href="/">${icon(ARROW_L, 16)}Semua matkul</a>
<a class="brand" href="${c.base}/"><span>${esc(c.k.kode)}</span><b>${esc(c.k.nama)}</b></a>
<div class="nv-main">${Object.keys(NAVL)
    .map((v) => `<a href="${href(v)}"${v === active ? ' class="on" aria-current="page"' : ""}>${icon(NAVI[v])}<span>${NAVL[v]}</span></a>`)
    .join("")}</div>
<details class="nv-bab" id="nvbab" open><summary><span>Bab</span><span id="prog"></span></summary><ol class="babnav">${c.bab
    .map(
      (b) =>
        `<li class="fd" data-id="${esc(b.id)}"${du(b.ujian)}><a href="${c.base}/${esc(b.id)}/"${b.id === active ? ' class="on" aria-current="page"' : ""}><span class="no">${esc(b.nomor)}</span><span>${esc(b.judul)}</span></a></li>`,
    )
    .join("")}</ol></details>`;
}

export function fbar(c: Course) {
  const u = c.k.ujian || [];
  if (!u.length) return "";
  return `<div class="fbar" role="toolbar" aria-label="Filter materi"><span>Materi untuk</span>${[{ id: "semua", nama: "Semua" }, ...u]
    .map((x) => `<button type="button" class="chip" data-f="${esc(x.id)}">${esc(x.nama)}</button>`)
    .join("")}</div>`;
}

function soalCount(c: Course) {
  return c.paket.reduce((n, p) => n + (p.soal || []).length, 0) + c.bab.reduce((n, b) => n + (b.soal || []).length, 0);
}

export function peta(c: Course) {
  const r = makeRenderer(c);
  const k = c.k;
  const bob = (k.bobot || []).slice().sort((a, b) => (b.frekuensi || 0) - (a.frekuensi || 0));
  const mx = Math.max(1, ...bob.map((x) => +x.frekuensi || 0));
  const nq = soalCount(c);
  return `<div class="wide">
<section class="hero"><div class="eyebrow">${esc(k.kode)}${k.jenis ? " · " + esc(JENIS_LABEL[k.jenis] || k.jenis) : ""}${k.sks ? ` · ${esc(k.sks)} SKS` : ""}</div><h1>${esc(k.nama)}</h1>${k.ringkas ? `<p class="lead">${r.md(k.ringkas)}</p>` : ""}
<div class="tags"><span class="tag">${c.bab.length} bab</span><span class="tag"><span id="pahamN">0</span>/${c.bab.length} sudah dipahami</span>${nq ? `<span class="tag">${nq} soal latihan</span>` : ""}</div></section>
${
  c.bab.length
    ? `<h2>Peta hubungan antarbab</h2><p class="src">Panah berarti "bab ini butuh bab sebelumnya". Klik bab untuk membuka.</p>
<div class="graf" id="graf"><svg aria-hidden="true"></svg>${levels(c)
        .map((row) => `<div class="lv">${row.map((b) => `<a class="nd fd" data-id="${esc(b.id)}"${du(b.ujian)} href="${r.url(b.id)}"><span class="no">${esc(b.nomor)}</span><span>${esc(b.judul)}</span></a>`).join("")}</div>`)
        .join("")}</div>`
    : ""
}
${(k.gambaranBesar || []).length ? `<h2>Gambaran besar</h2><div class="wrap">${r.blocks(k.gambaranBesar)}</div>` : ""}
<h2>Daftar isi</h2>${
    c.bab.length
      ? `<div class="grid">${c.bab
          .map(
            (b) =>
              `<a class="card fd" data-id="${esc(b.id)}"${du(b.ujian)} href="${r.url(b.id)}"><span class="eyebrow">Bab ${esc(b.nomor)}<span class="okt"> · sudah dipahami</span></span><span class="t">${esc(b.judul)}</span>${
                b.satuKalimat ? `<p>${r.md(b.satuKalimat)}</p>` : ""
              }<span class="meta"><span>${(b.ujian || []).map((u) => esc(ujianNama(c, u))).join(", ")}</span><span>±${menit(b)} menit</span></span></a>`,
          )
          .join("")}</div>`
      : `<div class="empty"><b>Belum ada bab.</b></div>`
  }
<h2>Yang paling sering keluar di ujian</h2>${
    bob.length
      ? `<div class="bars">${bob
          .map(
            (x) =>
              `<div class="bar"><div class="l">${(x.bab || []).length ? `<a href="${r.url(x.bab![0])}">${r.md(x.topik)}</a>` : r.md(x.topik)}<small>${(x.bab || [])
                .map((id) => (r.babById(id) ? "Bab " + esc(r.babById(id)!.nomor) : ""))
                .join(", ")}</small></div><div class="n">${esc(x.frekuensi)} soal</div><div class="tr"><div class="fl" style="width:${Math.round((100 * (+x.frekuensi || 0)) / mx)}%"></div></div>${
                x.catatan ? `<div class="c">${r.md(x.catatan)}</div>` : ""
              }</div>`,
          )
          .join("")}</div>${k.bobotSumber ? `<p class="src">Dihitung dari: ${r.md(k.bobotSumber)}</p>` : ""}`
      : `<div class="empty"><b>Belum ada analisis soal lama</b> untuk matkul ini.</div>`
  }
${
  (k.polaSoal || []).length
    ? `<h2>Pola soal ujian</h2><div class="pola">${k
        .polaSoal!.map(
          (p) =>
            `<div class="card"><span class="eyebrow">${esc(ujianNama(c, p.ujian))}</span>${p.format ? `<span class="fmt">${r.md(p.format)}</span>` : ""}${p.ringkas ? `<p>${r.md(p.ringkas)}</p>` : ""}${
              (p.tipe || []).length ? `<ul>${p.tipe!.map((t) => `<li><b>${r.md(t.nama)}</b>${t.porsi != null ? ` · ${esc(t.porsi)}` : ""}${t.contoh ? ` — ${r.md(t.contoh)}` : ""}</li>`).join("")}</ul>` : ""
            }${(p.ciri || []).length ? `<ul>${p.ciri!.map((x) => `<li>${r.md(x)}</li>`).join("")}</ul>` : ""}</div>`,
        )
        .join("")}</div>`
    : ""
}
</div>`;
}

export function graphEdges(c: Course): [string, string][] {
  const ids = new Set(c.bab.map((b) => b.id));
  return c.bab.flatMap((b) => (b.prasyarat || []).filter((p) => ids.has(p)).map((p) => [p, b.id] as [string, string]));
}

export function bab(c: Course, b: Bab) {
  const r = makeRenderer(c);
  const i = c.bab.indexOf(b);
  const prev = c.bab[i - 1];
  const next = c.bab[i + 1];
  const qs = b.soal || [];
  return `<article class="wrap">
<div class="eyebrow">Bab ${esc(b.nomor)}${(b.ujian || []).length ? " · materi " + b.ujian!.map((u) => esc(ujianNama(c, u))).join(", ") : ""} · ±${menit(b)} menit</div>
<h1>${esc(b.judul)}</h1>
${(b.prasyarat || []).length ? `<div class="prs">Perlu paham dulu: ${b.prasyarat!.map((id) => `<a class="tag" href="${r.url(id)}">${esc(r.babLabel(id))}</a>`).join("")}</div>` : ""}
${b.satuKalimat ? `<p class="satu"><small>Bab ini dalam satu kalimat</small>${r.md(b.satuKalimat)}</p>` : ""}
${b.jembatan ? `<div class="jb"><div class="jb-l">${prev ? "Dari Bab " + esc(prev.nomor) : "Titik mulai"}</div><div class="jb-b">${r.mob(b.jembatan)}</div></div>` : ""}
${(b.bagian || []).length > 1 ? `<div class="toc">${b.bagian.map((s, j) => `<button type="button" data-sec="s${j}">${r.md(s.judul)}</button>`).join("")}</div>` : ""}
${(b.bagian || []).map((s, j) => `<section class="sec" id="s${j}"><h2>${r.md(s.judul)}</h2>${r.blocks(s.blok)}</section>`).join("")}
${(b.ringkasan || []).length ? `<div class="rk"><h3>Ringkasan bab ${esc(b.nomor)}</h3><ul>${b.ringkasan.map((x) => `<li>${r.md(x)}</li>`).join("")}</ul></div>` : ""}
${qs.length ? `<h2>Latihan cepat bab ini</h2>${qs.map((q, j) => r.soalCard({ ...q, bab: b.id }, j + 1, [])).join("")}` : ""}
<div class="babend"><button type="button" class="btn" data-paham="${esc(b.id)}">Tandai sudah dipahami</button>
${(b.flashcard || []).length ? `<a class="btn" href="${c.base}/flashcard/?bab=${esc(b.id)}">${b.flashcard!.length} flashcard bab ini</a>` : ""}</div>
<div class="babend">${prev ? `<a class="btn" href="${r.url(prev.id)}">${icon(ARROW_L, 16)}Bab ${esc(prev.nomor)}</a>` : "<span></span>"}${
    next
      ? `<a class="btn pri" href="${r.url(next.id)}">Bab ${esc(next.nomor)}: ${esc(next.judul)}${icon(ARROW_R, 16)}</a>`
      : `<a class="btn pri" href="${c.base}/latihan/">Latihan soal${icon(ARROW_R, 16)}</a>`
  }</div>
</article>`;
}

export function latihan(c: Course) {
  const r = makeRenderer(c);
  const n = soalCount(c);
  if (!n) return `<div class="wrap"><h1>Latihan soal</h1><div class="empty"><b>Belum ada soal</b> untuk matkul ini.</div></div>`;
  let h = `<div class="wrap"><h1>Latihan soal</h1><p class="lead">Coba kerjakan dulu, lalu buka petunjuk, jawaban, dan pembahasan secara berurutan. Tandai hasilmu supaya kelihatan bagian mana yang perlu diulang.</p>
<div class="tags"><span class="tag">${n} soal</span><span class="tag"><span id="bisaN">0</span> sudah bisa</span></div>
<div class="qf"><select id="qbab" aria-label="Filter bab"><option value="semua">Semua bab</option>${c.bab
    .map((b) => `<option value="${esc(b.id)}">Bab ${esc(b.nomor)}: ${esc(b.judul)}</option>`)
    .join("")}</select>
<select id="qlvl" aria-label="Filter tingkat"><option value="semua">Semua tingkat</option>${[1, 2, 3].map((l) => `<option value="${l}">${LVL[l]}</option>`).join("")}</select></div>`;
  for (const p of c.paket) {
    if (!(p.soal || []).length) continue;
    h += `<div class="qg fx"${p.ujian ? ` data-u="${esc(p.ujian)}"` : ""}><section class="pk"><div class="eyebrow">${p.ujian ? esc(ujianNama(c, p.ujian)) : "Paket"}${p.durasi ? " · " + esc(p.durasi) : ""}</div><h2>${esc(
      p.judul || "Paket latihan",
    )}</h2>${p.pengantar ? r.mob(p.pengantar) : ""}${p.sumberPola ? `<p class="src">Pola diambil dari: ${r.md(p.sumberPola)}</p>` : ""}</section>${p.soal
      .map((q, j) => r.soalCard(q, j + 1, p.ujian ? [p.ujian] : []))
      .join("")}</div>`;
  }
  const withQ = c.bab.filter((b) => (b.soal || []).length);
  if (withQ.length) {
    h += `<section class="pk"><h2>Latihan per bab</h2><p class="src">Soal singkat untuk mengecek pemahaman tiap bab.</p></section>`;
    let k = 0;
    for (const b of withQ)
      h += `<div class="qg fx"${du(b.ujian)}><h3>Bab ${esc(b.nomor)}: ${esc(b.judul)}</h3>${b.soal!.map((q) => r.soalCard({ ...q, bab: b.id }, ++k, b.ujian || [])).join("")}</div>`;
  }
  return h + `<div class="empty" id="qempty" hidden>Tidak ada soal untuk filter ini.</div></div>`;
}

export function flashcards(c: Course) {
  const r = makeRenderer(c);
  return c.bab.flatMap((b) =>
    (b.flashcard || []).map((f, i) => ({
      id: f.id || `${b.id}-${i}`,
      bab: b.id,
      nomor: b.nomor,
      u: b.ujian || [],
      jenis: f.jenis || "istilah",
      depan: r.md(f.depan),
      belakang: r.md(f.belakang),
    })),
  );
}

export function rencana(c: Course) {
  const r = makeRenderer(c);
  const p = c.rencana;
  if (!p) return `<div class="wrap"><h1>Rencana belajar</h1><div class="empty"><b>Belum ada rencana belajar</b> untuk matkul ini.</div></div>`;
  const u = (c.k.ujian || []).find((x) => x.id === p.ujian);
  const tgl = p.tanggalUjian || u?.tanggal;
  return `<div class="wrap"><h1>${esc(p.judul || "Rencana belajar")}</h1>
${
  tgl
    ? `<div class="cd"><span class="big" data-count="${esc(tgl)}">–</span><span><span data-countlbl>hari lagi menuju</span> <b>${esc(u?.nama || p.ujian || "ujian")}</b><br><span class="sm">${fmtD(tgl).b}, ${fmtD(tgl).a}${
        u?.jam ? " · " + esc(u.jam) : ""
      }</span></span></div>`
    : ""
}
${p.strategi ? r.mob(p.strategi) : ""}
<ol class="days">${(p.hari || [])
    .map((d) => {
      const f = fmtD(d.tanggal);
      return `<li class="day" data-date="${esc(d.tanggal)}"><div class="dt">${f.a}<span>${f.b}${d.durasi ? " · " + esc(d.durasi) : ""}</span></div><div><div class="tags">${d.jenis ? `<span class="jn jn-${esc(d.jenis)}">${esc(d.jenis)}</span>` : ""}${(d.fokus || [])
        .map((id) => `<a class="tag" href="${r.url(id)}">${esc(r.babLabel(id))}</a>`)
        .join("")}</div><ul>${(d.tugas || [])
        .map((t, i) => `<li><label><input type="checkbox" data-rc="rc:${esc(d.tanggal)}:${i}"><span>${r.md(t)}</span></label></li>`)
        .join("")}</ul></div></li>`;
    })
    .join("")}</ol>
<p class="src">Contoh rencana. Sesuaikan dengan jadwalmu sendiri dan centang tugas yang sudah selesai.</p></div>`;
}

export function cheatsheet(c: Course) {
  const r = makeRenderer(c);
  const b = c.k.cheatsheet || [];
  if (!b.length) return `<div class="wrap"><h1>Cheatsheet</h1><div class="empty"><b>Belum ada cheatsheet</b> untuk matkul ini.</div></div>`;
  return `<div class="wrap"><h1>Cheatsheet</h1><p class="lead">Rumus dan aturan pemilihan yang paling sering dipakai, di satu halaman.</p>${r.blocks(b)}</div>`;
}

export function glosarium(c: Course) {
  const r = makeRenderer(c);
  const rows: { term: string; en?: string; arti: string; b: Bab }[] = [];
  for (const b of c.bab) for (const s of b.bagian || []) eachBlock(s.blok, (x) => x.t === "istilah" && (x.items || []).forEach((i: any) => rows.push({ ...i, b })));
  rows.sort((a, b) => String(a.term).localeCompare(String(b.term), "id"));
  return `<div class="wrap"><h1>Glosarium</h1><p class="lead">Semua istilah teknis dari seluruh bab di satu tempat.</p>
<input class="search" id="gq" type="search" placeholder="Cari istilah…" aria-label="Cari istilah">
<div class="ist gl"><dl>${rows
    .map(
      (i) =>
        `<div class="ist-i fx"${du(i.b.ujian)} data-s="${esc([i.term, i.en, i.arti].join(" ").toLowerCase())}"><dt>${r.md(i.term)}${i.en ? ` <span class="en">(${r.md(i.en)})</span>` : ""}<br><a href="${r.url(i.b.id)}">Bab ${esc(i.b.nomor)}</a></dt><dd>${r.md(i.arti)}</dd></div>`,
    )
    .join("")}</dl></div><div class="empty" id="gempty" hidden>Tidak ada istilah yang cocok.</div></div>`;
}

export function searchIndex(cs: Course[]) {
  const out: { t: string; s: string; h: string; x: string }[] = [];
  for (const c of cs) {
    const r = makeRenderer(c);
    out.push({ t: c.k.nama, s: c.k.kode, h: `${c.base}/`, x: c.k.ringkas || "" });
    for (const b of c.bab) {
      out.push({ t: `Bab ${b.nomor}: ${b.judul}`, s: c.k.kode, h: r.url(b.id), x: b.satuKalimat || "" });
      for (const s of b.bagian || []) {
        out.push({ t: s.judul, s: `${c.k.kode} · Bab ${b.nomor}`, h: r.url(b.id), x: "" });
        eachBlock(s.blok, (x) => x.t === "istilah" && (x.items || []).forEach((i: any) => out.push({ t: i.term, s: `${c.k.kode} · Bab ${b.nomor} · istilah`, h: r.url(b.id), x: i.arti })));
      }
    }
  }
  const plain = (s: string) => s.replace(/\$[^$]*\$/g, "").replace(/[*=`[\]]/g, "").slice(0, 160);
  return out.map((o) => ({ ...o, t: plain(o.t), x: plain(o.x) }));
}

export function cuplikan(cs: Course[]) {
  for (const c of [...cs].reverse()) {
    const r = makeRenderer(c);
    for (const b of c.bab) {
      let inti: any = null;
      let rumus: any = null;
      for (const s of b.bagian || [])
        eachBlock(s.blok, (x) => {
          if (x.t === "inti" && !inti) inti = x;
          if (x.t === "rumus" && !rumus && String(x.tex || "").length < 90) rumus = x;
        });
      if (inti && rumus)
        return {
          href: r.url(b.id),
          html: `<span class="eyebrow"><span>${esc(c.k.kode)} · Bab ${esc(b.nomor)}</span><span>±${menit(b)} menit</span></span><h3>${esc(b.judul)}</h3>${r.blocks([inti, { ...rumus, kapan: undefined, catatan: undefined, simbol: (rumus.simbol || []).slice(0, 3) }])}`,
        };
    }
  }
  const c = cs[cs.length - 1];
  if (!c || !c.bab.length) return null;
  const b = c.bab[0];
  const r = makeRenderer(c);
  return { href: r.url(b.id), html: `<span class="eyebrow"><span>${esc(c.k.kode)} · Bab ${esc(b.nomor)}</span></span><h3>${esc(b.judul)}</h3><p class="lead">${r.md(b.satuKalimat)}</p>` };
}

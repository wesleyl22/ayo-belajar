import katex from "katex";
import type { Bab, Block, Course, Soal } from "./types";

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const ICO: Record<string, string> = {
  definisi: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/><path d="M8 7h6"/>',
  intuisi: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  jebakan: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  "sering-keluar": '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  penting: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  analogi: '<path d="M4 7h11l-3-3M20 17H9l3 3"/>',
  catatan: '<path d="M14 3l7 7-4 1-4 4-1 5-7-7 5-1 4-4z"/><path d="M3 21l5-5"/>',
};
const LBL: Record<string, string> = {
  definisi: "Definisi",
  intuisi: "Intuisinya",
  jebakan: "Jebakan umum",
  "sering-keluar": "Sering keluar di ujian",
  penting: "Penting",
  analogi: "Analogi",
  catatan: "Catatan",
};
export const LVL: Record<string, string> = { 1: "Dasar", 2: "Menengah", 3: "Setara ujian" };
const TIPE: Record<string, string> = {
  pg: "Pilihan ganda", uraian: "Uraian", isian: "Isian singkat", hitungan: "Hitungan", kode: "Menulis kode",
  bukti: "Pembuktian", "benar-salah": "Benar/salah", tracing: "Tracing",
};
export function pgKunci(q: Soal): number {
  const p = q.pilihan || [];
  if (typeof q.kunci === "number") return q.kunci;
  if (typeof q.jawaban !== "string") return -1;
  const j = q.jawaban.trim();
  const i = p.findIndex((x) => x.trim() === j);
  if (i >= 0) return i;
  const m = /^([A-H])[.)]\s*(.*)$/.exec(j);
  if (m) {
    const i2 = p.findIndex((x) => x.trim() === m[2].trim());
    return i2 >= 0 ? i2 : "ABCDEFGH".indexOf(m[1]) < p.length ? "ABCDEFGH".indexOf(m[1]) : -1;
  }
  return -1;
}

export function bsKunci(j: unknown): { yaTidak: boolean; item: [string, boolean][] } | null {
  if (typeof j !== "string") return null;
  const t = j.trim().toLowerCase();
  if (t === "benar" || t === "salah") return { yaTidak: false, item: [["", t === "benar"]] };
  const item: [string, boolean][] = [];
  let yaTidak = false;
  for (const m of j.matchAll(/\b([A-H])\s+(benar|salah|ya|tidak)\b/gi)) {
    const v = m[2].toLowerCase();
    if (v === "ya" || v === "tidak") yaTidak = true;
    item.push([m[1], v === "benar" || v === "ya"]);
  }
  return item.length ? { yaTidak, item } : null;
}

export const ARROW_L = '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>';
export const ARROW_R = '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>';
export const CHECK = '<path d="M20 6 9 17l-5-5"/>';
export const icon = (p: string, w = 18) =>
  `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

export function math(tex: string, display: boolean) {
  const html = katex.renderToString(String(tex), { displayMode: display, throwOnError: false, strict: false });
  return display ? `<span class="mb">${html}</span>` : html;
}

let dg = 0;
function svgSafe(src: string) {
  if (!src || !/^\s*<svg[\s>]/.test(src)) return '<p class="err">Diagram tidak valid.</p>';
  const pre = `d${++dg}-`;
  let s = String(src)
    .replace(/<(script|style|foreignObject|iframe|image|a)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|foreignObject|iframe|image|a)\b[^>]*\/?>/gi, "")
    .replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\s(?:xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "")
    .replace(/javascript:/gi, "");
  s = s
    .replace(/\sid\s*=\s*"([^"]+)"/g, (_, i) => ` id="${pre}${i}"`)
    .replace(/url\(\s*['"]?#([^)'"\s]+)['"]?\s*\)/g, (_, i) => `url(#${pre}${i})`)
    .replace(/(\s(?:xlink:)?href\s*=\s*")#([^"]+)"/g, (_, a, i) => `${a}#${pre}${i}"`);
  const open = s.match(/^\s*<svg\b[^>]*>/)![0];
  let tag = open.replace(/\s(width|height)\s*=\s*"[^"]*"/g, "");
  const title = s.match(/<title>([\s\S]*?)<\/title>/);
  if (!/\srole=/.test(tag)) tag = tag.replace(/<svg/, '<svg role="img"');
  if (title && !/aria-label=/.test(tag)) tag = tag.replace(/<svg/, `<svg aria-label="${title[1].replace(/"/g, "&quot;")}"`);
  return s.replace(open, tag);
}

export function makeRenderer(c: Course) {
  const babById = (id: string) => c.bab.find((b) => b.id === id);
  const babLabel = (id: string) => {
    const b = babById(id);
    return b ? `Bab ${b.nomor}: ${b.judul}` : id;
  };
  const url = (id: string) => `${c.base}/${id}/`;

  function md(s: unknown): string {
    if (s == null) return "";
    const keep: string[] = [];
    const K = (h: string) => "\u0000" + (keep.push(h) - 1) + "\u0000";
    let t = String(s);
    t = t.replace(/\\\$/g, () => K("$"));
    t = t.replace(/`([^`\n]+)`/g, (_, x) => K("<code>" + esc(x) + "</code>"));
    t = t.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => K(math(m.trim(), true)));
    t = t.replace(/\$([^$\n]+?)\$/g, (_, m) => K(math(m, false)));
    t = esc(t);
    t = t.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_, id, l) => `<a href="${url(id)}" class="xref">${l || esc(babLabel(id))}</a>`);
    t = t
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/==(?=\S)([^=\n]*?\S)==/g, "<mark>$1</mark>")
      .replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1<em>$2</em>");
    t = t.replace(/\n/g, "<br>");
    return t.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
  }
  const mob = (v: unknown) => (Array.isArray(v) ? blocks(v) : v == null || v === "" ? "" : `<p>${md(v)}</p>`);

  const B: Record<string, (b: Block) => string> = {
    p: (b) => `<p>${md(b.x)}</p>`,
    h: (b) => `<h3>${md(b.x)}</h3>`,
    list: (b) => {
      const g = b.urut ? "ol" : "ul";
      return `<${g} class="ls">${(b.items || []).map((i: string) => `<li>${md(i)}</li>`).join("")}</${g}>`;
    },
    box: (b) => {
      const j = LBL[b.jenis] ? b.jenis : "catatan";
      return `<aside class="bx bx-${j}"><div class="bx-h">${icon(ICO[j])}<span>${b.judul ? md(b.judul) : LBL[j]}</span></div><div class="bx-b">${b.blok ? blocks(b.blok) : `<p>${md(b.x)}</p>`}</div></aside>`;
    },
    inti: (b) => `<p class="inti"><span>${md(b.x)}</span></p>`,
    rumus: (b) =>
      `<div class="rm"><div class="rm-h"><span class="rm-tag">Rumus</span>${b.nama ? `<b>${md(b.nama)}</b>` : ""}</div><div class="rm-f">${math(b.tex || "", true)}</div>${
        (b.simbol || []).length ? `<dl class="rm-s">${b.simbol.map((s: string[]) => `<dt>${math(s[0], false)}</dt><dd>${md(s[1])}</dd>`).join("")}</dl>` : ""
      }${b.kapan ? `<p class="rm-k"><span>Kapan dipakai</span>${md(b.kapan)}</p>` : ""}${b.catatan ? `<p class="rm-n">${md(b.catatan)}</p>` : ""}</div>`,
    istilah: (b) =>
      `<div class="ist"><div class="ist-h">${b.judul ? md(b.judul) : "Istilah penting"}</div><dl>${(b.items || [])
        .map((i: any) => `<div class="ist-i"><dt>${md(i.term)}${i.en ? ` <span class="en">(${md(i.en)})</span>` : ""}</dt><dd>${md(i.arti)}</dd></div>`)
        .join("")}</dl></div>`,
    diagram: (b) => `<figure class="dg">${svgSafe(b.svg)}${b.caption ? `<figcaption>${md(b.caption)}</figcaption>` : ""}</figure>`,
    contoh: (b) =>
      `<div class="cs"><div class="cs-h">Contoh soal${b.judul ? ": " + md(b.judul) : ""}</div><div class="cs-q">${mob(b.soal)}</div>${
        (b.langkah || []).length
          ? `<ol class="cs-l">${b.langkah
              .map((l: any) => `<li>${typeof l === "string" ? md(l) : (l.judul ? `<b>${md(l.judul)}</b><br>` : "") + (Array.isArray(l.x) ? blocks(l.x) : md(l.x))}</li>`)
              .join("")}</ol>`
          : ""
      }${b.jawaban ? `<div class="cs-a"><span>Jawaban</span>${md(b.jawaban)}</div>` : ""}</div>`,
    tabel: (b) =>
      `<figure class="tb"><div class="scroll"><table><thead><tr>${(b.kepala || []).map((h: string) => `<th>${md(h)}</th>`).join("")}</tr></thead><tbody>${(b.baris || [])
        .map((r: string[]) => `<tr>${r.map((x) => `<td>${md(x)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>${b.caption ? `<figcaption>${md(b.caption)}</figcaption>` : ""}</figure>`,
    kode: (b) =>
      `<div class="kd"><div class="kd-h"><span>${esc(b.bahasa || "kode")}</span><button type="button" class="cp">Salin</button></div><pre><code>${esc(b.x)}</code></pre></div>${b.caption ? `<p class="src">${md(b.caption)}</p>` : ""}`,
    banding: (b) => {
      const side = (s: any) =>
        `<div class="bd-c"><h4>${md(s && s.judul)}</h4>${s && s.blok ? blocks(s.blok) : `<ul>${((s && s.poin) || []).map((p: string) => `<li>${md(p)}</li>`).join("")}</ul>`}</div>`;
      return `<div class="bd">${side(b.kiri)}<div class="bd-vs">vs</div>${side(b.kanan)}</div>`;
    },
    langkah: (b) => `<ol class="lk">${(b.items || []).map((i: any) => `<li><b>${md(i.judul)}</b>${i.x ? `<div>${md(i.x)}</div>` : ""}</li>`).join("")}</ol>`,
  };

  function blocks(a: Block[] | undefined): string {
    return (a || []).map((b) => (b && B[b.t] ? B[b.t](b) : `<p class="err">Blok tidak dikenal: ${esc(b && b.t)}</p>`)).join("");
  }

  const det = (cls: string, lbl: string, html: string) =>
    html ? `<details class="d-${cls}"><summary>${lbl}</summary><div class="in">${html}</div></details>` : "";

  function soalCard(q: Soal, n: number, ujian: string[]) {
    const bab = q.bab ? babById(q.bab) : undefined;
    const pg = q.pilihan || [];
    const k = pgKunci(q);
    const bs = q.tipe === "benar-salah" ? bsKunci(q.jawaban) : null;
    const cek = q.cek && q.cek.length ? q.cek : null;
    const mode = pg.length && k >= 0 ? "pg" : bs ? "bs" : cek ? "isi" : "esai";
    let jawab = "";
    if (mode === "pg") {
      jawab = `<ol class="pg pg-i" data-k="${k}">${pg
        .map((p, i) => `<li><button type="button" class="opt" data-o="${i}"><span class="opt-l">${"ABCDEFGH"[i]}</span><span>${md(p)}</span></button></li>`)
        .join("")}</ol>`;
    } else {
      if (pg.length) jawab += `<ol class="pg" type="A">${pg.map((p) => `<li>${md(p)}</li>`).join("")}</ol>`;
      if (mode === "bs") {
        const [a, b] = bs!.yaTidak ? ["Ya", "Tidak"] : ["Benar", "Salah"];
        jawab += `<div class="bs">${bs!.item
          .map(
            ([l, v]) =>
              `<div class="bs-r" data-k="${v ? 1 : 0}">${l ? `<span class="opt-l">${l}</span>` : ""}<button type="button" class="bs-b" data-b="1">${a}</button><button type="button" class="bs-b" data-b="0">${b}</button></div>`,
          )
          .join("")}</div>`;
      } else if (mode === "isi") {
        jawab += `<div class="ci">${cek!
          .map(
            (c) =>
              `<label class="ci-r"><span>${md(c.label)}</span><span class="ci-f"><input type="text" autocomplete="off" spellcheck="false"${c.nilai != null ? ` inputmode="decimal" data-n="${c.nilai}" data-tol="${c.tol ?? 0}"` : ` data-t="${esc(JSON.stringify(c.teks || []))}"`}>${c.satuan ? `<span class="ci-s">${esc(c.satuan)}</span>` : ""}</span></label>`,
          )
          .join("")}</div>`;
      } else {
        jawab += `<textarea class="es" rows="4" placeholder="Tulis jawabanmu di sini (boleh dikosongkan)" aria-label="Jawabanmu"></textarea>`;
      }
      jawab += `<div class="ck-r"><button type="button" class="ck">${mode === "esai" ? "Buka kunci jawaban" : "Periksa"}</button></div>`;
    }
    return `<article class="sq fx" data-sq="${esc(q.id)}" data-m="${mode}"${ujian.length ? ` data-u="${esc(ujian.join(" "))}"` : ""} data-bab="${esc(q.bab || "")}" data-lvl="${esc(q.level)}"><header class="sq-h"><span class="sq-n">${String(n).padStart(2, "0")}</span>${
      q.level ? `<span class="tag lvl-${+q.level}">${LVL[q.level] || esc(q.level)}</span>` : ""
    }${q.tipe ? `<span class="tag">${esc(TIPE[q.tipe] || q.tipe)}</span>` : ""}${bab ? `<a class="tag" href="${url(bab.id)}">Bab ${esc(bab.nomor)}</a>` : ""}${
      q.poin ? `<span class="tag">${esc(q.poin)} poin</span>` : ""
    }${q.polaDari ? `<span class="tag u">Pola: ${esc(q.polaDari)}</span>` : ""}</header>
<div class="sq-b">${mob(q.soal)}${jawab}<p class="hs" role="status" hidden></p></div>
<div class="rv">${det("h", "Petunjuk", q.petunjuk ? mob(q.petunjuk) : "")}<p class="lk-n">${mode === "esai" ? "Coba jawab dulu, lalu buka kunci jawaban" : "Kunci jawaban terbuka setelah kamu menjawab"}</p><div class="kunci" hidden>${det("a", "Jawaban", mob(q.jawaban))}${det("p", "Pembahasan lengkap", mob(q.pembahasan))}</div></div>
<footer class="sq-f"><span>Hasilku:</span>${[["bisa", "Bisa"], ["ragu", "Ragu"], ["belum", "Belum bisa"]]
      .map(([v, l]) => `<button type="button" class="rt" data-q="${esc(q.id)}" data-v="${v}">${l}</button>`)
      .join("")}</footer></article>`;
  }

  return { md, mob, blocks, soalCard, babById, babLabel, url };
}

export function eachBlock(a: Block[] | undefined, fn: (b: Block) => void) {
  for (const b of a || []) {
    if (!b) continue;
    fn(b);
    if (Array.isArray(b.blok)) eachBlock(b.blok, fn);
    if (b.kiri?.blok) eachBlock(b.kiri.blok, fn);
    if (b.kanan?.blok) eachBlock(b.kanan.blok, fn);
  }
}

export function words(o: unknown): number {
  let n = 0;
  const w = (v: unknown, k?: string) => {
    if (k === "svg") return;
    if (typeof v === "string") n += v.split(/\s+/).length;
    else if (Array.isArray(v)) v.forEach((x) => w(x));
    else if (v && typeof v === "object") for (const kk in v as any) w((v as any)[kk], kk);
  };
  w(o);
  return n;
}

export const menit = (b: Bab) => Math.max(5, Math.round(words([b.jembatan, b.bagian, b.ringkasan]) / 120 / 5) * 5);

export function levels(c: Course) {
  const memo: Record<string, number> = {};
  const stack = new Set<string>();
  const ids = new Set(c.bab.map((b) => b.id));
  const L = (id: string): number => {
    if (memo[id] != null) return memo[id];
    if (stack.has(id)) return 0;
    stack.add(id);
    const b = c.bab.find((x) => x.id === id);
    const ps = (b?.prasyarat || []).filter((p) => ids.has(p));
    const v = ps.length ? 1 + Math.max(...ps.map(L)) : 0;
    stack.delete(id);
    return (memo[id] = v);
  };
  const uj = c.k.ujian || [];
  const akhir = uj.length > 1 ? uj[uj.length - 1].id : null;
  const lama = (b: Bab) => !!akhir && (b.ujian || []).length > 0 && !b.ujian!.includes(akhir);
  const rows: Bab[][] = [];
  for (const b of c.bab) if (!lama(b)) (rows[L(b.id)] ||= []).push(b);
  const out = rows.filter(Boolean);
  const bawah = c.bab.filter(lama);
  return bawah.length ? [...out, bawah] : out;
}

export function filterCss(c: Course) {
  return (c.k.ujian || [])
    .map((u) => {
      const f = `.kr[data-f="${u.id}"]`;
      return `${f} .fd[data-u]:not([data-u~="${u.id}"]){opacity:.38}${f} .fx[data-u]:not([data-u~="${u.id}"]){display:none}`;
    })
    .join("");
}

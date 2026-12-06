"use client";
import { useEffect } from "react";

const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const dayDiff = (a: string, b: string) => Math.round((+new Date(b + "T00:00:00") - +new Date(a + "T00:00:00")) / 864e5);

export function store(prefix: string) {
  return {
    get<T>(k: string, d: T): T {
      try {
        const v = localStorage.getItem(prefix + k);
        return v == null ? d : (JSON.parse(v) as T);
      } catch {
        return d;
      }
    },
    set(k: string, v: unknown) {
      try {
        localStorage.setItem(prefix + k, JSON.stringify(v));
      } catch {}
    },
  };
}

function parseAngka(raw: string): number | null {
  let s = raw.trim().replace(/\s+/g, "").replace(/−/g, "-").replace(/[%a-zA-Zµμ]+$/, "");
  const fr = /^(-?[\d.,]+)\/(-?[\d.,]+)$/.exec(s);
  if (fr) {
    const a = parseAngka(fr[1]);
    const b = parseAngka(fr[2]);
    return a != null && b ? a / b : null;
  }
  if (s.includes(".") && s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return parseFloat(s);
}
const normTeks = (s: string) =>
  s.toLowerCase().replace(/[\s,;→>\-–]+/g, " ").replace(/[()]/g, "").trim();

function cekIsian(i: HTMLInputElement): boolean {
  const v = i.value;
  if (i.dataset.n != null) {
    const x = parseAngka(v);
    const n = +i.dataset.n;
    const tol = Math.max(+(i.dataset.tol || 0), Math.abs(n) * 1e-9);
    return x != null && Math.abs(x - n) <= tol + 1e-12;
  }
  const ok: string[] = JSON.parse(i.dataset.t || "[]");
  return ok.some((t) => normTeks(t) === normTeks(v));
}

export default function CourseClient({ prefix, babIds, ujianIds }: { prefix: string; babIds: string[]; ujianIds: string[] }) {
  useEffect(() => {
    const S = store(prefix);
    const kr = document.getElementById("kr")!;
    const $$ = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];

    const applyFilter = (f: string) => {
      kr.dataset.f = f;
      $$(".chip[data-f]").forEach((b) => b.classList.toggle("on", b.dataset.f === f));
      window.dispatchEvent(new CustomEvent("kr-filter", { detail: f }));
      applyQ();
    };
    const applyPaham = () => {
      let n = 0;
      for (const id of babIds) {
        const ok = S.get("paham:" + id, false);
        if (ok) n++;
        $$(`[data-id="${id}"]`).forEach((e) => e.classList.toggle("ok", ok));
        $$(`[data-paham="${id}"]`).forEach((b) => {
          b.classList.toggle("done", ok);
          b.innerHTML = ok
            ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Sudah dipahami'
            : "Tandai sudah dipahami";
        });
      }
      const pr = document.getElementById("prog");
      if (pr) pr.textContent = babIds.length ? `${n}/${babIds.length} paham` : "";
      const pn = document.getElementById("pahamN");
      if (pn) pn.textContent = String(n);
    };
    const applyRating = () => {
      let bisa = 0;
      const seen = new Set<string>();
      $$(".rt[data-q]").forEach((b) => {
        const v = S.get<string>("soal:" + b.dataset.q, "");
        b.classList.toggle("on", v === b.dataset.v);
        if (v === "bisa" && b.dataset.v === "bisa" && !seen.has(b.dataset.q!)) {
          seen.add(b.dataset.q!);
          bisa++;
        }
      });
      const e = document.getElementById("bisaN");
      if (e) e.textContent = String(bisa);
    };
    const applyQ = () => {
      const qb = document.getElementById("qbab") as HTMLSelectElement | null;
      const ql = document.getElementById("qlvl") as HTMLSelectElement | null;
      if (!qb || !ql) return;
      const f = kr.dataset.f || "semua";
      let any = false;
      $$(".qg").forEach((g) => {
        const gOk = f === "semua" || !g.hasAttribute("data-u") || (g.dataset.u || "").split(" ").includes(f);
        let vis = 0;
        g.querySelectorAll<HTMLElement>(".sq").forEach((q) => {
          const ok = (qb.value === "semua" || q.dataset.bab === qb.value) && (ql.value === "semua" || q.dataset.lvl === ql.value);
          q.hidden = !ok;
          if (ok) vis++;
        });
        g.hidden = !vis;
        if (vis && gOk) any = true;
      });
      const em = document.getElementById("qempty");
      if (em) em.hidden = any;
    };
    const applyPlan = () => {
      const td = today();
      $$(".day[data-date]").forEach((d) => {
        d.classList.toggle("today", d.dataset.date === td);
        d.classList.toggle("past", d.dataset.date! < td);
      });
      $$("input[data-rc]").forEach((i) => {
        const on = S.get(i.dataset.rc!, false);
        (i as HTMLInputElement).checked = on;
        i.closest("li")!.classList.toggle("done", on);
      });
      $$("[data-count]").forEach((e) => {
        const n = dayDiff(td, e.dataset.count!);
        e.textContent = n > 0 ? String(n) : n === 0 ? "Hari ini" : "Selesai";
        const l = e.parentElement!.querySelector<HTMLElement>("[data-countlbl]");
        if (l) l.hidden = n <= 0;
      });
    };

    const buka = (sq: HTMLElement, pesan: string, cls: string) => {
      const hs = sq.querySelector<HTMLElement>(".hs")!;
      hs.textContent = pesan;
      hs.className = "hs " + cls;
      hs.hidden = !pesan;
      sq.querySelector<HTMLElement>(".kunci")!.hidden = false;
      sq.querySelector<HTMLElement>(".lk-n")!.hidden = true;
    };
    const periksa = (sq: HTMLElement, t: HTMLElement) => {
      const m = sq.dataset.m;
      if (m === "pg") {
        const ol = sq.querySelector<HTMLElement>(".pg-i")!;
        if (ol.classList.contains("dj")) return;
        const k = +ol.dataset.k!;
        const o = +t.dataset.o!;
        ol.classList.add("dj");
        ol.querySelectorAll<HTMLButtonElement>(".opt").forEach((b) => {
          const i = +b.dataset.o!;
          b.classList.toggle("ya", i === k);
          b.classList.toggle("no", i === o && o !== k);
          b.setAttribute("aria-pressed", String(i === o));
        });
        buka(sq, o === k ? "Benar" : `Belum tepat. Jawabannya ${"ABCDEFGH"[k]}`, o === k ? "ya" : "no");
      } else if (m === "bs") {
        const rows = [...sq.querySelectorAll<HTMLElement>(".bs-r")];
        const kosong = rows.filter((r) => !r.querySelector(".bs-b.on")).length;
        if (kosong) {
          const hs = sq.querySelector<HTMLElement>(".hs")!;
          hs.textContent = kosong === 1 && rows.length === 1 ? "Pilih jawabanmu dulu" : `Masih ada ${kosong} pernyataan yang belum dijawab`;
          hs.className = "hs";
          hs.hidden = false;
          return;
        }
        let ok = 0;
        rows.forEach((r) => {
          const b = r.querySelector<HTMLElement>(".bs-b.on")!;
          const benar = b.dataset.b === r.dataset.k;
          if (benar) ok++;
          r.classList.toggle("ya", benar);
          r.classList.toggle("no", !benar);
        });
        buka(sq, rows.length === 1 ? (ok ? "Benar" : "Belum tepat") : `${ok} dari ${rows.length} benar`, ok === rows.length ? "ya" : "no");
      } else if (m === "isi") {
        const ins = [...sq.querySelectorAll<HTMLInputElement>(".ci input")];
        if (ins.every((i) => !i.value.trim())) {
          const hs = sq.querySelector<HTMLElement>(".hs")!;
          hs.textContent = "Isi jawabanmu dulu";
          hs.className = "hs";
          hs.hidden = false;
          return;
        }
        let ok = 0;
        ins.forEach((i) => {
          const b = cekIsian(i);
          if (b) ok++;
          i.classList.toggle("ya", b);
          i.classList.toggle("no", !b);
        });
        buka(sq, ins.length === 1 ? (ok ? "Benar" : "Belum tepat") : `${ok} dari ${ins.length} benar`, ok === ins.length ? "ya" : "no");
      } else {
        buka(sq, "", "");
      }
    };

    const onClick = (e: MouseEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("button,a");
      if (!t) return;
      const sq = t.closest<HTMLElement>(".sq[data-m]");
      if (sq && (t.classList.contains("opt") || t.classList.contains("ck"))) {
        periksa(sq, t);
        return;
      }
      if (sq && t.classList.contains("bs-b")) {
        t.parentElement!.querySelectorAll(".bs-b").forEach((b) => b.classList.toggle("on", b === t));
        t.parentElement!.classList.remove("ya", "no");
        return;
      }
      if (t.dataset.f) {
        S.set("filter", t.dataset.f);
        applyFilter(t.dataset.f);
      } else if (t.dataset.paham) {
        const k = "paham:" + t.dataset.paham;
        S.set(k, !S.get(k, false));
        applyPaham();
      } else if (t.dataset.q) {
        const k = "soal:" + t.dataset.q;
        S.set(k, S.get<string>(k, "") === t.dataset.v ? "" : t.dataset.v);
        applyRating();
      } else if (t.dataset.sec) {
        document.getElementById(t.dataset.sec)?.scrollIntoView({ behavior: "smooth" });
      } else if (t.classList.contains("cp")) {
        const code = t.closest(".kd")!.querySelector("code")!.textContent || "";
        navigator.clipboard?.writeText(code).then(
          () => {
            t.textContent = "Tersalin";
            setTimeout(() => (t.textContent = "Salin"), 1500);
          },
          () => {},
        );
      }
    };
    const onChange = (e: Event) => {
      const t = e.target as HTMLInputElement;
      if (t.id === "qbab" || t.id === "qlvl") applyQ();
      else if (t.dataset.rc) {
        S.set(t.dataset.rc, t.checked);
        t.closest("li")!.classList.toggle("done", t.checked);
      }
    };
    const onInput = (e: Event) => {
      const t = e.target as HTMLInputElement;
      if (t.classList.contains("es")) {
        const sq = t.closest<HTMLElement>(".sq")!;
        S.set("isi:" + sq.dataset.sq, t.value);
        sq.querySelector<HTMLButtonElement>(".ck")!.disabled = t.value.trim().length < 15;
        return;
      }
      if (t.closest(".ci")) {
        t.classList.remove("ya", "no");
        return;
      }
      if (t.id !== "gq") return;
      const q = t.value.toLowerCase().trim();
      let n = 0;
      $$(".gl .ist-i[data-s]").forEach((r) => {
        r.hidden = !!q && !(r.dataset.s || "").includes(q);
        if (!r.hidden) n++;
      });
      const em = document.getElementById("gempty");
      if (em) em.hidden = n > 0;
    };

    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    document.addEventListener("input", onInput);
    let f = S.get<string>("filter", "semua");
    if (f !== "semua" && !ujianIds.includes(f)) f = "semua";
    applyFilter(f);
    applyPaham();
    applyRating();
    applyPlan();
    $$(".sq[data-m=esai]").forEach((sq) => {
      const v = S.get<string>("isi:" + sq.dataset.sq, "");
      const ta = sq.querySelector<HTMLTextAreaElement>(".es");
      if (!ta || !v) return;
      ta.value = v;
      sq.querySelector<HTMLButtonElement>(".ck")!.disabled = v.trim().length < 15;
    });
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "Enter" && t.closest(".ci")) {
        e.preventDefault();
        const sq = t.closest<HTMLElement>(".sq")!;
        periksa(sq, sq.querySelector<HTMLElement>(".ck")!);
      }
    };
    document.addEventListener("keydown", onKey);
    if (matchMedia("(max-width:900px)").matches) {
      const d = document.getElementById("nvbab") as HTMLDetailsElement | null;
      if (d) d.open = false;
      const nav = document.getElementById("nav");
      if (nav) document.documentElement.style.setProperty("--navh", nav.offsetHeight + "px");
    }
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("change", onChange);
      document.removeEventListener("input", onInput);
      document.removeEventListener("keydown", onKey);
    };
  }, [prefix, babIds, ujianIds]);
  return null;
}

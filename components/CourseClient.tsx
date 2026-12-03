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

    const onClick = (e: MouseEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("button,a");
      if (!t) return;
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
    };
  }, [prefix, babIds, ujianIds]);
  return null;
}

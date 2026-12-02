"use client";
import { useEffect } from "react";

export default function GrafEdges({ edges }: { edges: [string, string][] }) {
  useEffect(() => {
    const w = document.getElementById("graf");
    if (!w) return;
    const svg = w.querySelector("svg")!;
    const draw = () => {
      const r = w.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
      let p = "";
      for (const [from, to] of edges) {
        const a = w.querySelector(`[data-id="${CSS.escape(from)}"]`);
        const c = w.querySelector(`[data-id="${CSS.escape(to)}"]`);
        if (!a || !c) continue;
        const A = a.getBoundingClientRect();
        const C = c.getBoundingClientRect();
        const x1 = A.left + A.width / 2 - r.left, y1 = A.bottom - r.top;
        const x2 = C.left + C.width / 2 - r.left, y2 = C.top - r.top - 4;
        const my = (y1 + y2) / 2;
        p += `<path class="eg" d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}" marker-end="url(#ah)"/>`;
      }
      svg.innerHTML = `<defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="ahp" d="M0,0 L10,5 L0,10 z"/></marker></defs>${p}`;
    };
    const ro = new ResizeObserver(draw);
    ro.observe(w);
    draw();
    return () => ro.disconnect();
  }, [edges]);
  return null;
}

import fs from "node:fs";
import path from "node:path";
import type { Bab, Block, Course, Kursus, Paket, Rencana, Semester } from "./types";

const ROOT = path.join(process.cwd(), "content");
const IDRE = /^[a-z0-9][a-z0-9-]*$/;
const BLOCKS = new Set(["p", "h", "list", "box", "inti", "rumus", "istilah", "diagram", "contoh", "tabel", "kode", "banding", "langkah"]);

function read<T>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch (e) {
    throw new Error(`Konten rusak: ${path.relative(process.cwd(), file)}: ${(e as Error).message}`);
  }
}

function fail(where: string, msg: string): never {
  throw new Error(`Konten tidak valid (${where}): ${msg}`);
}

function checkBlocks(where: string, arr: unknown) {
  if (arr == null) return;
  if (!Array.isArray(arr)) fail(where, "blok harus array");
  (arr as Block[]).forEach((b, i) => {
    if (!b || !BLOCKS.has(b.t)) fail(`${where}[${i}]`, `jenis blok tidak dikenal: ${b && b.t}`);
    if (Array.isArray(b.blok)) checkBlocks(`${where}[${i}].blok`, b.blok);
  });
}

function loadCourse(sem: string, dir: string): Course {
  const k = read<Kursus>(path.join(dir, "kursus.json"));
  const where = `${sem}/${path.basename(dir)}`;
  if (!k.kode || !k.nama) fail(where, "kode dan nama wajib");
  checkBlocks(`${where}/kursus.gambaranBesar`, k.gambaranBesar);
  checkBlocks(`${where}/kursus.cheatsheet`, k.cheatsheet);
  const ids = (k.bab || []).filter((i) => IDRE.test(i) || fail(where, `id bab salah: ${i}`));
  const bab = ids.map((id) => {
    const b = read<Bab>(path.join(dir, `${id}.json`));
    if (b.id !== id) fail(`${where}/${id}`, "field id harus sama dengan nama file");
    (b.bagian || []).forEach((s, i) => checkBlocks(`${where}/${id}.bagian[${i}]`, s.blok));
    return b;
  });
  const paket = (k.paket || []).map((id) => {
    if (!IDRE.test(id)) fail(where, `id paket salah: ${id}`);
    return read<Paket>(path.join(dir, `${id}.json`));
  });
  const rf = path.join(dir, "rencana.json");
  const rencana = k.rencana && fs.existsSync(rf) ? read<Rencana>(rf) : null;
  const slug = k.kode.toLowerCase();
  return { sem, slug, base: `/${sem}/${slug}`, k: { ...k, semester: sem }, bab, paket, rencana };
}

let cache: Course[] | null = null;

export function allCourses(): Course[] {
  if (cache) return cache;
  const out: Course[] = [];
  if (!fs.existsSync(ROOT)) return (cache = out);
  for (const sem of fs.readdirSync(ROOT).sort()) {
    const sd = path.join(ROOT, sem);
    if (!fs.statSync(sd).isDirectory() || !IDRE.test(sem)) continue;
    for (const c of fs.readdirSync(sd).sort()) {
      const cd = path.join(sd, c);
      if (fs.statSync(cd).isDirectory() && fs.existsSync(path.join(cd, "kursus.json"))) out.push(loadCourse(sem, cd));
    }
  }
  const seen = new Set<string>();
  for (const c of out) {
    if (seen.has(c.base)) fail(c.base, "kode matkul ganda di semester yang sama");
    seen.add(c.base);
  }
  return (cache = out);
}

export function semesters(): Semester[] {
  const f = path.join(ROOT, "semester.json");
  const listed: Semester[] = fs.existsSync(f) ? read<Semester[]>(f) : [];
  const used = new Set(allCourses().map((c) => c.sem));
  const extra = [...used].filter((s) => !listed.some((x) => x.id === s)).map((id) => ({ id, nama: id }));
  return [...listed.filter((s) => used.has(s.id)), ...extra];
}

export function getCourse(sem: string, slug: string): Course {
  const c = allCourses().find((x) => x.sem === sem && x.slug === slug);
  if (!c) throw new Error(`Matkul tidak ditemukan: ${sem}/${slug}`);
  return c;
}

export const JENIS_LABEL: Record<string, string> = {
  "wajib-prodi": "Wajib prodi",
  "wajib-itb": "Wajib ITB",
  pilihan: "Pilihan",
};

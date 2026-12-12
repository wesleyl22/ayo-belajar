#!/usr/bin/env python3
"""Validate and package a course folder for the belajar-dari-nol study page.

Usage:
  kursus.py validate <course_dir> [--katex]
  kursus.py standalone <course_dir> -o <out.html>
  kursus.py ringkas <course_dir>
  kursus.py pulihkan <course_dir> <saved_file>...   (files saved by read_file paths=[...])
  kursus.py ekstrak <standalone.html> <course_dir>

<course_dir> holds index.html (optional) and data/ with kursus.json, one JSON per bab,
one per paket, and optionally rencana.json.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.normpath(os.path.join(HERE, "..", "assets", "index.html"))
IDRE = re.compile(r"^[a-z0-9][a-z0-9-]*$")
BOX = {"definisi", "intuisi", "jebakan", "sering-keluar", "penting", "analogi", "catatan"}
TIPE = {"pg", "uraian", "isian", "hitungan", "kode", "bukti", "benar-salah", "tracing"}
JENIS_HARI = {"belajar", "latihan", "review", "simulasi", "istirahat"}
SVG_OK = set("svg g rect circle ellipse line polyline polygon path text tspan textpath defs marker "
              "lineargradient radialgradient stop title desc use pattern clippath mask symbol".split())


class R:
    def __init__(self):
        self.err, self.warn, self.tex = [], [], []

    def e(self, where, msg): self.err.append(f"{where}: {msg}")
    def w(self, where, msg): self.warn.append(f"{where}: {msg}")


def load(path, r):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        r.e(os.path.basename(path), "file tidak ada")
    except json.JSONDecodeError as x:
        r.e(os.path.basename(path), f"JSON tidak valid baris {x.lineno} kolom {x.colno}: {x.msg}")
    return None


def text(where, s, r):
    """Check inline mini-markup and collect $..$ math."""
    if s is None:
        return
    if not isinstance(s, str):
        r.e(where, f"harus teks, bukan {type(s).__name__}")
        return
    t = s.replace("\\$", "")
    t = re.sub(r"`[^`\n]+`", "", t)
    for m in re.finditer(r"\$\$([\s\S]+?)\$\$", t):
        r.tex.append((where, m.group(1).strip(), True))
    t2 = re.sub(r"\$\$[\s\S]+?\$\$", "", t)
    for m in re.finditer(r"\$([^$\n]+?)\$", t2):
        r.tex.append((where, m.group(1), False))
    plain = re.sub(r"\$([^$\n]+?)\$", "", t2)
    if re.search(r"(?<![=<>!])!(?!=)", plain):
        r.w(where, "ada tanda seru; tulis sebagai pernyataan biasa")
    if re.sub(r"\$([^$\n]+?)\$", "", t2).count("$"):
        r.w(where, "ada tanda $ tanpa pasangan (tulis \\\\$ untuk dolar biasa)")
    if re.search(r"<(script|iframe|img|div|span|br|b|i)\b", s, re.I):
        r.w(where, "berisi tag HTML; teks ditampilkan apa adanya, pakai **tebal**, *miring*, `kode`, $math$")


def svg(where, src, r):
    if not isinstance(src, str) or not src.strip().startswith("<svg"):
        r.e(where, "svg harus string yang diawali <svg")
        return
    try:
        root = ET.fromstring(src)
    except ET.ParseError as x:
        r.e(where, f"SVG bukan XML valid: {x}")
        return
    if "viewBox" not in root.attrib:
        r.e(where, "SVG wajib punya viewBox")
    for el in root.iter():
        tag = el.tag.split("}")[-1].lower()
        if tag not in SVG_OK:
            r.e(where, f"elemen <{tag}> tidak diizinkan di diagram (akan dihapus)")
        for k, v in el.attrib.items():
            if k.lower().startswith("on"):
                r.e(where, f"atribut {k} tidak diizinkan")
    if not any(el.tag.split("}")[-1] == "text" for el in root.iter()):
        r.w(where, "diagram tanpa label teks")


def blocks(where, arr, r):
    if not isinstance(arr, list):
        r.e(where, "blok harus berupa array")
        return
    for i, b in enumerate(arr):
        w = f"{where}[{i}]"
        if not isinstance(b, dict) or "t" not in b:
            r.e(w, "blok wajib punya field t")
            continue
        t = b["t"]
        w = f"{w}<{t}>"
        if t in ("p", "h", "inti"):
            if not b.get("x"):
                r.e(w, "field x kosong")
            text(w, b.get("x"), r)
        elif t == "list":
            if not b.get("items"):
                r.e(w, "items kosong")
            for j, it in enumerate(b.get("items") or []):
                text(f"{w}.items[{j}]", it, r)
        elif t == "box":
            if b.get("jenis") not in BOX:
                r.e(w, f"jenis harus salah satu dari {sorted(BOX)}")
            if "blok" in b:
                blocks(w + ".blok", b["blok"], r)
            elif not b.get("x"):
                r.e(w, "box wajib punya x atau blok")
            text(w + ".x", b.get("x"), r)
            text(w + ".judul", b.get("judul"), r)
        elif t == "rumus":
            if not b.get("tex"):
                r.e(w, "tex kosong")
            else:
                r.tex.append((w, b["tex"], True))
            for j, s in enumerate(b.get("simbol") or []):
                if not (isinstance(s, list) and len(s) == 2):
                    r.e(f"{w}.simbol[{j}]", "format [tex, arti]")
                    continue
                r.tex.append((f"{w}.simbol[{j}]", s[0], False))
                text(f"{w}.simbol[{j}]", s[1], r)
            if not b.get("simbol"):
                r.w(w, "rumus tanpa arti simbol")
            if not b.get("kapan"):
                r.w(w, "rumus tanpa 'kapan dipakai'")
            text(w, b.get("kapan"), r)
        elif t == "istilah":
            for j, it in enumerate(b.get("items") or []):
                if not it.get("term") or not it.get("arti"):
                    r.e(f"{w}.items[{j}]", "wajib term dan arti")
                text(f"{w}.items[{j}]", it.get("arti"), r)
        elif t == "diagram":
            svg(w, b.get("svg"), r)
            if not b.get("caption"):
                r.w(w, "diagram tanpa caption")
            text(w, b.get("caption"), r)
        elif t == "contoh":
            if not b.get("soal"):
                r.e(w, "soal kosong")
            mixed(w + ".soal", b.get("soal"), r)
            for j, l in enumerate(b.get("langkah") or []):
                if isinstance(l, dict):
                    text(f"{w}.langkah[{j}]", l.get("judul"), r)
                    if isinstance(l.get("x"), list):
                        blocks(f"{w}.langkah[{j}].x", l["x"], r)
                    else:
                        text(f"{w}.langkah[{j}]", l.get("x"), r)
                else:
                    text(f"{w}.langkah[{j}]", l, r)
            if not b.get("langkah"):
                r.w(w, "contoh soal tanpa langkah")
            text(w, b.get("jawaban"), r)
        elif t == "tabel":
            n = len(b.get("kepala") or [])
            if not n:
                r.e(w, "kepala kosong")
            for j, row in enumerate(b.get("baris") or []):
                if len(row) != n:
                    r.e(f"{w}.baris[{j}]", f"jumlah sel {len(row)} != kolom {n}")
                for c in row:
                    text(f"{w}.baris[{j}]", c, r)
        elif t == "kode":
            if not isinstance(b.get("x"), str):
                r.e(w, "x (kode) kosong")
        elif t == "banding":
            for side in ("kiri", "kanan"):
                s = b.get(side)
                if not isinstance(s, dict):
                    r.e(w, f"{side} wajib ada")
                    continue
                if "blok" in s:
                    blocks(f"{w}.{side}.blok", s["blok"], r)
                for p in s.get("poin") or []:
                    text(f"{w}.{side}", p, r)
        elif t == "langkah":
            for j, it in enumerate(b.get("items") or []):
                if not it.get("judul"):
                    r.e(f"{w}.items[{j}]", "judul kosong")
                text(f"{w}.items[{j}]", it.get("x"), r)
        else:
            r.e(w, "jenis blok tidak dikenal")


def mixed(where, v, r):
    if isinstance(v, list):
        blocks(where, v, r)
    else:
        text(where, v, r)


def soal(where, q, r, ids, bab_ids):
    if not q.get("id") or not IDRE.match(str(q.get("id"))):
        r.e(where, "id soal kosong/format salah (huruf kecil, angka, -)")
    elif q["id"] in ids:
        r.e(where, f"id soal duplikat: {q['id']}")
    else:
        ids.add(q["id"])
    if q.get("bab") and q["bab"] not in bab_ids:
        r.e(where, f"bab {q['bab']} tidak ada")
    if q.get("level") not in (1, 2, 3):
        r.e(where, "level harus 1, 2, atau 3")
    if q.get("tipe") and q["tipe"] not in TIPE:
        r.w(where, f"tipe tidak dikenal: {q['tipe']}")
    if q.get("tipe") == "pg" and len(q.get("pilihan") or []) < 2:
        r.e(where, "soal pg wajib punya pilihan")
    for k in ("soal", "jawaban"):
        if not q.get(k):
            r.e(where, f"{k} kosong")
    if not q.get("pembahasan"):
        r.w(where, "tanpa pembahasan")
    stem = q.get("soal") if isinstance(q.get("soal"), str) else json.dumps(q.get("soal"), ensure_ascii=False)
    if re.search(r"\b(UAS|UTS|Kuis)\s*\d{4}", stem or ""):
        r.w(where, "soal menyebut ujian asli; untuk situs publik buat soal baru dan sebut sumbernya di polaDari")
    for k in ("soal", "jawaban", "pembahasan", "petunjuk"):
        mixed(f"{where}.{k}", q.get(k), r)
    for j, p in enumerate(q.get("pilihan") or []):
        text(f"{where}.pilihan[{j}]", p, r)
    pil = [str(p).strip() for p in (q.get("pilihan") or [])]
    if pil and not isinstance(q.get("kunci"), int):
        j = str(q.get("jawaban") or "").strip()
        m = re.match(r"^([A-H])[.)]\s*(.*)$", j)
        if j not in pil and not (m and (m.group(2).strip() in pil or "ABCDEFGH".index(m.group(1)) < len(pil))):
            r.w(where, "jawaban pilihan ganda tidak cocok dengan salah satu pilihan; isi kunci (indeks 0..n-1) agar bisa dicek")
    if q.get("tipe") == "benar-salah":
        j = str(q.get("jawaban") or "").strip()
        if j.lower() not in ("benar", "salah") and not re.search(r"\b[A-H]\s+(benar|salah|ya|tidak)\b", j, re.I):
            r.w(where, "jawaban benar-salah harus 'Benar', 'Salah', atau 'A benar, B salah, ...' agar bisa dicek")
    for j, c in enumerate(q.get("cek") or []):
        w = f"{where}.cek[{j}]"
        if not isinstance(c, dict) or not c.get("label"):
            r.e(w, "cek wajib punya label")
        elif ("nilai" in c) == ("teks" in c):
            r.e(w, "cek wajib punya tepat satu dari nilai (angka) atau teks (daftar jawaban)")
        elif "nilai" in c and not isinstance(c["nilai"], (int, float)):
            r.e(w, "nilai harus angka")
        elif "teks" in c and not (isinstance(c["teks"], list) and c["teks"]):
            r.e(w, "teks harus daftar jawaban yang diterima")


def data_dir(d):
    return os.path.join(d, "data") if os.path.isdir(os.path.join(d, "data")) else d


def validate(d, use_katex=False, quiet=False):
    r = R()
    data = data_dir(d)
    k = load(os.path.join(data, "kursus.json"), r)
    if k is None:
        return report(r, quiet)
    for f in ("kode", "nama", "ringkas"):
        if not k.get(f):
            r.e("kursus", f"{f} kosong")
    if k.get("jenis") and k["jenis"] not in ("wajib-prodi", "wajib-itb", "pilihan"):
        r.e("kursus", "jenis harus wajib-prodi, wajib-itb, atau pilihan")
    if not k.get("jenis"):
        r.w("kursus", "jenis matkul belum diisi")
    text("kursus.ringkas", k.get("ringkas"), r)
    ujian = {u.get("id") for u in k.get("ujian") or []}
    for u in k.get("ujian") or []:
        if not IDRE.match(str(u.get("id", ""))):
            r.e("kursus.ujian", f"id ujian salah: {u.get('id')}")
        if u.get("tanggal") and not re.match(r"^\d{4}-\d{2}-\d{2}$", u["tanggal"]):
            r.e("kursus.ujian", f"tanggal harus YYYY-MM-DD: {u['tanggal']}")
    blocks("kursus.gambaranBesar", k.get("gambaranBesar") or [], r)
    blocks("kursus.cheatsheet", k.get("cheatsheet") or [], r)
    bab_ids = list(k.get("bab") or [])
    if len(set(bab_ids)) != len(bab_ids):
        r.e("kursus.bab", "ada id bab ganda")
    babs, soal_ids, fc = {}, set(), 0
    for bid in bab_ids:
        if not IDRE.match(bid):
            r.e("kursus.bab", f"id salah: {bid}")
            continue
        b = load(os.path.join(data, f"{bid}.json"), r)
        if b is None:
            continue
        babs[bid] = b
        w = bid
        if b.get("id") != bid:
            r.e(w, f"field id ({b.get('id')}) harus sama dengan nama file")
        for f in ("nomor", "judul", "satuKalimat", "bagian", "ringkasan"):
            if not b.get(f):
                r.e(w, f"{f} kosong")
        if not b.get("jembatan"):
            r.w(w, "tanpa jembatan dari bab sebelumnya")
        for u in b.get("ujian") or []:
            if u not in ujian:
                r.e(w, f"ujian {u} tidak ada di kursus.ujian")
        mixed(w + ".jembatan", b.get("jembatan"), r)
        text(w + ".satuKalimat", b.get("satuKalimat"), r)
        n_dg = n_box = 0
        for i, s in enumerate(b.get("bagian") or []):
            if not s.get("judul"):
                r.e(f"{w}.bagian[{i}]", "judul kosong")
            elif str(s["judul"]).rstrip().endswith("."):
                r.w(f"{w}.bagian[{i}]", "judul bagian diakhiri titik")
            blocks(f"{w}.bagian[{i}]", s.get("blok") or [], r)
            for x in s.get("blok") or []:
                n_dg += x.get("t") == "diagram"
                n_box += x.get("t") in ("box", "rumus", "contoh", "inti", "langkah", "banding", "istilah")
        if n_dg == 0:
            r.e(w, "bab tanpa diagram (minimal 1)")
        if not any(x.get("t") == "istilah" for s in b.get("bagian") or [] for x in s.get("blok") or []):
            r.w(w, "bab tanpa blok istilah")
        if not any(x.get("t") == "contoh" for s in b.get("bagian") or [] for x in s.get("blok") or []):
            r.w(w, "bab tanpa contoh soal yang dikerjakan")
        for x in b.get("ringkasan") or []:
            text(w + ".ringkasan", x, r)
        for i, c in enumerate(b.get("flashcard") or []):
            fc += 1
            if not c.get("depan") or not c.get("belakang"):
                r.e(f"{w}.flashcard[{i}]", "wajib depan dan belakang")
            text(f"{w}.flashcard[{i}]", c.get("depan"), r)
            text(f"{w}.flashcard[{i}]", c.get("belakang"), r)
        if not b.get("flashcard"):
            r.w(w, "tanpa flashcard")
        for i, q in enumerate(b.get("soal") or []):
            soal(f"{w}.soal[{i}]", q, r, soal_ids, set(bab_ids))
    for bid, b in babs.items():
        for p in b.get("prasyarat") or []:
            if p not in babs:
                r.e(bid, f"prasyarat {p} tidak ada")
    seen, stack = set(), set()

    def dfs(x):
        if x in stack:
            r.e(x, "prasyarat membentuk lingkaran")
            return
        if x in seen:
            return
        stack.add(x)
        for p in babs.get(x, {}).get("prasyarat") or []:
            if p in babs:
                dfs(p)
        stack.discard(x)
        seen.add(x)
    for x in babs:
        dfs(x)
    for i, x in enumerate(k.get("bobot") or []):
        if not isinstance(x.get("frekuensi"), (int, float)):
            r.e(f"kursus.bobot[{i}]", "frekuensi harus angka (jumlah soal nyata)")
        for bid in x.get("bab") or []:
            if bid not in babs:
                r.e(f"kursus.bobot[{i}]", f"bab {bid} tidak ada")
    if k.get("bobot") and not k.get("bobotSumber"):
        r.e("kursus", "bobot wajib disertai bobotSumber (dari soal apa saja)")
    for p in k.get("polaSoal") or []:
        if p.get("ujian") not in ujian:
            r.e("kursus.polaSoal", f"ujian {p.get('ujian')} tidak ada")
    n_pk = 0
    for pid in k.get("paket") or []:
        p = load(os.path.join(data, f"{pid}.json"), r)
        if p is None:
            continue
        if p.get("id") != pid:
            r.e(pid, "field id harus sama dengan nama file")
        if p.get("ujian") and p["ujian"] not in ujian:
            r.e(pid, f"ujian {p['ujian']} tidak ada")
        for i, q in enumerate(p.get("soal") or []):
            n_pk += 1
            soal(f"{pid}.soal[{i}]", q, r, soal_ids, set(bab_ids))
    if k.get("rencana"):
        rc = load(os.path.join(data, "rencana.json"), r)
        if rc:
            if rc.get("ujian") and rc["ujian"] not in ujian:
                r.e("rencana", f"ujian {rc['ujian']} tidak ada")
            for i, h in enumerate(rc.get("hari") or []):
                if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(h.get("tanggal"))):
                    r.e(f"rencana.hari[{i}]", "tanggal harus YYYY-MM-DD")
                for f in h.get("fokus") or []:
                    if f not in babs:
                        r.e(f"rencana.hari[{i}]", f"bab {f} tidak ada")
                if h.get("jenis") and h["jenis"] not in JENIS_HARI:
                    r.w(f"rencana.hari[{i}]", f"jenis tidak dikenal: {h['jenis']}")
                for t in h.get("tugas") or []:
                    text(f"rencana.hari[{i}]", t, r)
            mixed("rencana.strategi", rc.get("strategi"), r)
    if use_katex:
        check_tex(r)
    if not quiet:
        print(f"Kursus {k.get('kode')} · {k.get('nama')}: {len(babs)} bab, "
              f"{len(soal_ids)} soal ({n_pk} di paket), {fc} flashcard, {len(r.tex)} ekspresi math")
    return report(r, quiet)


def check_tex(r):
    node = shutil.which("node")
    if not node:
        r.w("katex", "node tidak ada, cek LaTeX dilewati")
        return
    cache = os.path.expanduser("~/.cache/bdn-katex")
    if not os.path.isdir(os.path.join(cache, "node_modules", "katex")):
        os.makedirs(cache, exist_ok=True)
        p = subprocess.run(["npm", "install", "--silent", "--prefix", cache, "katex@0.16.11"],
                           capture_output=True, text=True)
        if p.returncode:
            r.w("katex", "gagal memasang katex, cek LaTeX dilewati")
            return
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump([[w, t, d] for w, t, d in r.tex], f)
        tmp = f.name
    js = ("const k=require(process.argv[1]);const a=require(process.argv[2]);const o=[];"
          "for(const [w,t,d] of a){try{k.renderToString(t,{displayMode:d,throwOnError:true,strict:false,output:'mathml'})}"
          "catch(e){o.push(w+': LaTeX error: '+e.message.split('\\n')[0]+' | '+t)}}console.log(JSON.stringify(o))")
    p = subprocess.run([node, "-e", js, os.path.join(cache, "node_modules", "katex"), tmp],
                       capture_output=True, text=True)
    os.unlink(tmp)
    try:
        r.err.extend(json.loads(p.stdout or "[]"))
    except json.JSONDecodeError:
        r.w("katex", "cek LaTeX gagal dijalankan: " + (p.stderr or "")[:200])


def report(r, quiet=False):
    for x in r.err:
        print("ERROR  " + x)
    if not quiet:
        for x in r.warn:
            print("WARN   " + x)
    print(f"{len(r.err)} error, {len(r.warn)} peringatan")
    return 1 if r.err else 0


def standalone(d, out):
    data = data_dir(d)
    k = json.load(open(os.path.join(data, "kursus.json"), encoding="utf-8"))
    bundle = {
        "kursus": k,
        "bab": [json.load(open(os.path.join(data, f"{i}.json"), encoding="utf-8")) for i in k.get("bab") or []],
        "paket": [json.load(open(os.path.join(data, f"{i}.json"), encoding="utf-8")) for i in k.get("paket") or []],
        "rencana": json.load(open(os.path.join(data, "rencana.json"), encoding="utf-8")) if k.get("rencana") else None,
    }
    tpl_path = os.path.join(d, "index.html")
    html = open(tpl_path if os.path.exists(tpl_path) else TEMPLATE, encoding="utf-8").read()
    payload = json.dumps(bundle, ensure_ascii=False).replace("</", "<\\/")
    marker = '<script type="application/json" id="embedded"></script>'
    if marker not in html:
        sys.exit("template tidak punya slot embedded")
    html = html.replace(marker, f'<script type="application/json" id="embedded">{payload}</script>')
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    print(f"ditulis {out} ({len(html)//1024} KB)")


def ringkas(d):
    """Compact view of what the page already has, for deciding the next update."""
    data = data_dir(d)
    k = json.load(open(os.path.join(data, "kursus.json"), encoding="utf-8"))
    print(f"{k.get('kode')} {k.get('nama')} | ujian: " +
          ", ".join(f"{u['id']}={u.get('nama')}@{u.get('tanggal', '?')}" for u in k.get("ujian") or []))
    for bid in k.get("bab") or []:
        p = os.path.join(data, f"{bid}.json")
        if not os.path.exists(p):
            print(f"  {bid}: (file tidak ada)")
            continue
        b = json.load(open(p, encoding="utf-8"))
        print(f"  {bid} #{b.get('nomor')} {b.get('judul')} | ujian {b.get('ujian')} | prasyarat {b.get('prasyarat')} "
              f"| {len(b.get('soal') or [])} soal, {len(b.get('flashcard') or [])} kartu")
        for x in b.get("ringkasan") or []:
            print(f"      - {x}")
    for pid in k.get("paket") or []:
        p = json.load(open(os.path.join(data, f"{pid}.json"), encoding="utf-8"))
        print(f"  paket {pid}: {p.get('judul')} ({len(p.get('soal') or [])} soal, ujian {p.get('ujian')})")
    print(f"  bobot: {len(k.get('bobot') or [])} topik | polaSoal: {len(k.get('polaSoal') or [])} | rencana: {bool(k.get('rencana'))}")


def pulihkan(d, files):
    """Put files saved from an artifact (random names) back under their served paths."""
    os.makedirs(os.path.join(d, "data"), exist_ok=True)
    for f in files:
        raw = open(f, encoding="utf-8").read()
        if raw.lstrip().lower().startswith("<!doctype html"):
            dest = os.path.join(d, "index.html")
        else:
            j = json.loads(raw)
            if "hari" in j:
                name = "rencana"
            elif "nama" in j and "bab" in j and "kode" in j:
                name = "kursus"
            elif isinstance(j.get("id"), str) and IDRE.match(j["id"]):
                name = j["id"]
            else:
                print(f"tidak dikenali, dilewati: {f}")
                continue
            dest = os.path.join(d, "data", name + ".json")
        shutil.copyfile(f, dest)
        print(f"{os.path.basename(f)} -> {os.path.relpath(dest, d)}")
    tv = template_version(os.path.join(d, "index.html"))
    print(f"versi template di artifact: {tv}, versi template plugin: {template_version(TEMPLATE)}")


def template_version(path):
    if not os.path.exists(path):
        return None
    m = re.search(r'<meta name="bdn-template" content="(\d+)">', open(path, encoding="utf-8").read())
    return int(m.group(1)) if m else 0


def ekstrak(html_path, d):
    """Turn a standalone page back into index.html + data/*.json."""
    html = open(html_path, encoding="utf-8").read()
    m = re.search(r'<script type="application/json" id="embedded">(.*?)</script>', html, re.S)
    if not m or not m.group(1).strip():
        sys.exit("file ini tidak berisi data tertanam")
    bundle = json.loads(m.group(1))
    os.makedirs(os.path.join(d, "data"), exist_ok=True)
    dump = lambda name, obj: json.dump(obj, open(os.path.join(d, "data", name + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    dump("kursus", bundle["kursus"])
    for x in bundle.get("bab") or []:
        dump(x["id"], x)
    for x in bundle.get("paket") or []:
        dump(x["id"], x)
    if bundle.get("rencana"):
        dump("rencana", bundle["rencana"])
    clean = html.replace(m.group(0), '<script type="application/json" id="embedded"></script>')
    open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(clean)
    print(f"diekstrak ke {d}: {len(bundle.get('bab') or [])} bab, {len(bundle.get('paket') or [])} paket")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    v = sp.add_parser("validate"); v.add_argument("dir"); v.add_argument("--katex", action="store_true")
    s = sp.add_parser("standalone"); s.add_argument("dir"); s.add_argument("-o", "--out", required=True)
    g = sp.add_parser("ringkas"); g.add_argument("dir")
    ex = sp.add_parser("ekstrak"); ex.add_argument("html"); ex.add_argument("dir")
    pl = sp.add_parser("pulihkan"); pl.add_argument("dir"); pl.add_argument("files", nargs="+")
    a = ap.parse_args()
    if a.cmd == "validate":
        sys.exit(validate(a.dir, a.katex))
    elif a.cmd == "standalone":
        standalone(a.dir, a.out)
    elif a.cmd == "ekstrak":
        ekstrak(a.html, a.dir)
    elif a.cmd == "pulihkan":
        pulihkan(a.dir, a.files)
    else:
        ringkas(a.dir)

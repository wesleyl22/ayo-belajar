# Ayo Belajar

Catatan belajar dari nol untuk mata kuliah Teknik Informatika ITB: peta materi, penjelasan per bab dengan diagram, latihan soal, flashcard, dan glosarium.

Rangkuman ini tidak resmi. Selalu cocokkan dengan slide dosen. Kalau menemukan kesalahan, buka issue lewat tombol "Laporkan kesalahan" di setiap halaman.

## Struktur

```
content/
  semester.json                 daftar semester (id, nama, periode)
  2026-ganjil/IF2120/           satu folder per matkul
    kursus.json                 info matkul, ujian, daftar bab dan paket soal
    bab-01.json …               isi tiap bab
    paket-uts-1.json            paket latihan soal
    rencana.json                (opsional) contoh rencana belajar
app/, components/, lib/         situs Next.js (static export)
scripts/kursus.py               validator konten
```

Format konten sama dengan plugin `belajar-dari-nol` (blok `p`, `box`, `rumus`, `diagram`, `contoh`, dll).

## Perintah

```bash
npm install
npm run dev          # http://localhost:3000
npm run validate     # cek semua konten, termasuk LaTeX
npm run build        # hasil statis di out/
```

Setiap push ke `main` di-deploy otomatis oleh Vercel. GitHub Actions menjalankan validasi dan build di setiap push.

## Kredit

Arah visual dan aturan UI situs ini diadaptasi dari [unslop](https://github.com/heydamir/unslop) karya Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), berlisensi CC BY 4.0.

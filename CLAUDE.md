# ayo-belajar

Public study site (Next.js static export on Vercel) built from JSON content written by the `belajar-dari-nol` plugin.

## Content
- One folder per course: `content/<semester-id>/<KODE>/` with `kursus.json`, `bab-XX.json`, `paket-*.json`, optional `rencana.json`. No `data/` subfolder here.
- `kursus.json` also has `jenis` (`wajib-prodi` | `wajib-itb` | `pilihan`) and optional `sks`. The semester comes from the folder; add new semesters to `content/semester.json` (`{"id","nama":"Semester N","periode"}`).
- Block and question format: see the plugin's `references/format-data.md`.
- Questions are interactive on the site. `pg`: `jawaban` must equal one of `pilihan` (or set `kunci`, index from 0). `benar-salah`: `jawaban` is `Benar`/`Salah` or `A benar, B salah, …` (ya/tidak also works). `isian`/`hitungan`/`tracing` with a final value: add `cek: [{"label", "nilai", "tol"?, "satuan"?} | {"label", "teks": [accepted answers]}]`. Without `cek`, the question is answered in a text box and the key unlocks after the reader writes something.
- The site is public. Write explanations in your own words; exercises are new questions modelled on past patterns. Never paste slide text, slide images, or original exam questions verbatim. Keep transcriptions and analysis notes out of the repo.

## Before committing
- `bash scripts/validate-all.sh` must report 0 errors, and `npm run build` must pass.
- Commit messages: short, Indonesian or English, no Co-Authored-By or Claude-Session lines.
- Content updates go to a branch (`konten/<kode>-<ringkas>`) so Vercel builds a preview; merge to `main` only after the user approves. Changes to the site code follow the same flow unless the user says otherwise.

## UI
- The visual direction is written at the top of `app/globals.css` (adapted from unslop by Damir Sokolovsky, @heydamir, CC BY 4.0; keep the credit). Warm dark neutral ramp, one accent (highlighter yellow `--acc`), semantic `--pos`/`--neg` only for meaning.
- Chrome stays quiet: hairline borders, weights 400–600, sentence case, spacing on a 4px grid, one easing curve (`--ease`), line icons at stroke 1.5. Every content block that is not plain text has its own hue so it is noticed (see the header of app/globals.css); the chrome stays quiet.
- No gradients between hues, glows, emoji, uppercase tracked labels, italic emphasis, or trailing periods on headings and labels.

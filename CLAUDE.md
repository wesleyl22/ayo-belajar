# ayo-belajar

Public study site (Next.js static export on Vercel) built from JSON content written by the `belajar-dari-nol` plugin.

## Content
- One folder per course: `content/<semester-id>/<KODE>/` with `kursus.json`, `bab-XX.json`, `paket-*.json`, optional `rencana.json`. No `data/` subfolder here.
- `kursus.json` also has `jenis` (`wajib-prodi` | `wajib-itb` | `pilihan`) and optional `sks`. The semester comes from the folder; add new semesters to `content/semester.json` (`{"id","nama":"Semester N","periode"}`).
- Block and question format: see the plugin's `references/format-data.md`.
- The site is public. Write explanations in your own words; exercises are new questions modelled on past patterns. Never paste slide text, slide images, or original exam questions verbatim. Keep transcriptions and analysis notes out of the repo.

## Before committing
- `bash scripts/validate-all.sh` must report 0 errors, and `npm run build` must pass.
- Commit messages: short, Indonesian or English, no Co-Authored-By or Claude-Session lines.
- Content updates go to a branch (`konten/<kode>-<ringkas>`) so Vercel builds a preview; merge to `main` only after the user approves. Changes to the site code follow the same flow unless the user says otherwise.

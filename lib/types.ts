export type Block = { t: string; [k: string]: any };
export type Ujian = { id: string; nama: string; tanggal?: string; jam?: string };
export type Jenis = "wajib-prodi" | "wajib-itb" | "pilihan";

export type Kursus = {
  schema?: number;
  kode: string;
  nama: string;
  semester?: string;
  jenis?: Jenis;
  sks?: number;
  ringkas: string;
  ujian?: Ujian[];
  bab?: string[];
  paket?: string[];
  rencana?: boolean;
  gambaranBesar?: Block[];
  cheatsheet?: Block[];
  bobot?: { topik: string; bab?: string[]; frekuensi: number; catatan?: string }[];
  bobotSumber?: string;
  polaSoal?: { ujian: string; format?: string; ringkas?: string; tipe?: { nama: string; porsi?: string; contoh?: string }[]; ciri?: string[] }[];
};

export type Soal = {
  id: string;
  bab?: string;
  level: 1 | 2 | 3;
  tipe?: string;
  poin?: number;
  polaDari?: string;
  soal: string | Block[];
  pilihan?: string[];
  kunci?: number;
  cek?: Cek[];
  petunjuk?: string | Block[];
  jawaban: string | Block[];
  pembahasan?: string | Block[];
};

export type Cek = { label: string; nilai?: number; tol?: number; teks?: string[]; satuan?: string };

export type Flashcard = { jenis?: string; depan: string; belakang: string; id?: string };

export type Bab = {
  id: string;
  nomor: number;
  judul: string;
  ujian?: string[];
  prasyarat?: string[];
  sumber?: string;
  satuKalimat: string;
  jembatan?: string | Block[];
  bagian: { judul: string; blok: Block[] }[];
  ringkasan: string[];
  flashcard?: Flashcard[];
  soal?: Soal[];
};

export type Paket = {
  id: string;
  judul: string;
  ujian?: string;
  durasi?: string;
  sumberPola?: string;
  pengantar?: string | Block[];
  soal: Soal[];
};

export type Rencana = {
  ujian?: string;
  judul?: string;
  dibuat?: string;
  tanggalUjian?: string;
  strategi?: string | Block[];
  hari: { tanggal: string; jenis?: string; durasi?: string; fokus?: string[]; tugas?: string[] }[];
};

export type Semester = { id: string; nama: string; periode?: string };

export type Course = {
  sem: string;
  slug: string;
  base: string;
  k: Kursus;
  bab: Bab[];
  paket: Paket[];
  rencana: Rencana | null;
};

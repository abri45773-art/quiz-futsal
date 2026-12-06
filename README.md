# ⚽ Quiz Futsal dan Latihan

Quiz interaktif berbahasa Indonesia untuk belajar **futsal**: peraturan, teknik dasar, strategi & posisi, serta latihan fisik. Dibuat murni dengan **HTML, CSS, dan JavaScript** — tanpa framework, tanpa build tool, dan **bisa dijalankan langsung dari browser**.

> 🏆 Jawab cepat, jaga streak, kumpulkan skor, dan rebut gelar **MVP Futsal**.

---

## ✨ Fitur

| Fitur | Keterangan |
| --- | --- |
| 🎯 **5 mode kesulitan** | Mudah, Sedang, Sulit, Campuran, dan **Kustom** |
| ⚙️ **Mode Kustom** | Pilih sendiri level (1–3), kategori materi, waktu per soal, dan mode quiz |
| 📚 **36 soal** | Tersebar merata: 12 soal tiap level, 4 kategori materi |
| ⏱️ **Timer per soal** | 10 / 15 / 20 / 30 / 45 detik, atau tanpa timer dengan deadline absolut (tetap akurat walau tab dipindah) |
| 🏃 **Mode Latihan** | Pembahasan langsung muncul setelah menjawab |
| 📝 **Mode Ujian** | Umpan balik, skor, kunci jawaban & pembahasan ditampilkan di akhir |
| 🔥 **Streak & bonus poin** | Benar beruntun menambah poin; jawab cepat dapat bonus waktu |
| 📊 **Hasil lengkap** | Skor akhir, jumlah benar, akurasi, streak terbaik, dan rekap pembahasan semua soal |
| 🎧 **Efek suara** | Klik, benar, salah, tick timer, dan suara selesai (Web Audio API) |
| 🎵 **Musik latar orisinal** | Gitar klasik sintetis, drum, dan bass yang ringan; nonaktif secara bawaan |
| 🎚️ **Kontrol audio** | Toggle efek suara & musik, volume musik, dan lebar stereo (0–100%) |
| 📱 **Responsif** | Tampilan rapi dari layar HP sampai desktop |
| 🔒 **Aman** | Semua teks soal dirender sebagai teks (bukan HTML), input pengguna disanitasi whitelist/clamp |

---

## 🚀 Cara Menjalankan

### Opsi 1 — Buka langsung (paling cepat)
Klik dua kali `index.html`. Semua fitur berjalan tanpa server.

> Untuk mendengarkan musik, aktifkan Musik Latar terlebih dahulu; klik sekali di halaman jika belum berbunyi — browser modern baru mengizinkan audio setelah ada interaksi pengguna.

### Opsi 2 — Lewat server lokal (disarankan)
```bash
# Python 3
python3 -m http.server 8000

# atau Node.js
npx serve .
```
Lalu buka <http://localhost:8000>.

### Opsi 3 — Versi satu file
`quiz-futsal-dan-latihan.html` adalah versi **standalone**: HTML + CSS + JS dalam satu file, praktis untuk dikirim lewat chat atau di-upload ke hosting mana pun.

---

## 📁 Struktur Proyek

```
quiz-futsal/
├── index.html                    # Halaman utama (struktur markup saja)
├── assets/
│   ├── css/
│   │   └── style.css             # Semua styling tampilan + animasi
│   └── js/
│       ├── bank.js               # Bank soal (36 soal, 4 kategori, 3 level)
│       ├── audio.js              # Mesin audio: SFX + musik latar orisinal
│       └── app.js                # Logika quiz: setting, timer, skor, hasil
├── quiz-futsal-dan-latihan.html  # Versi standalone (satu file)
└── README.md
```

Urutan pemuatan script: `bank.js` → `audio.js` → `app.js`.

---

## 🧠 Cara Main & Aturan Skor

1. Pilih tingkat kesulitan (atau **Kustom** untuk mengatur semuanya sendiri).
2. Atur jumlah soal (5–20), waktu per soal, dan mode quiz.
3. Tekan **⚽ Mulai Quiz Sekarang!** dan jawab sebelum waktu habis.

**Perhitungan poin** (untuk jawaban benar):

```
poin = 100 + bonus_waktu + bonus_streak

bonus_waktu  = round((sisa_waktu / total_waktu) × 50)   → maksimal 50
bonus_streak = min((streak - 1) × 10, 50)               → maksimal 50
```

* Tanpa timer, bonus waktu bernilai tetap **25**.
* Jawaban salah atau waktu habis mereset streak ke **0**.

**Predikat akhir:**

| Akurasi | Predikat |
| --- | --- |
| ≥ 90% | 🏆 MVP Futsal! |
| ≥ 70% | 🔥 Pemain Inti |
| ≥ 50% | ⚽ Pemain Cadangan Berbakat |
| < 50% | 🌱 Pemain Pemula |

---

## 📚 Bank Soal

| Kategori | Jumlah |
| --- | --- |
| 📜 Peraturan | 12 |
| ⚽ Teknik Dasar | 8 |
| 🏃 Latihan & Fisik | 9 |
| 🧠 Strategi & Posisi | 7 |
| **Total** | **36** |

| Level | Jumlah |
| --- | --- |
| 🌱 1 — Mudah | 12 |
| 🔥 2 — Sedang | 12 |
| 👑 3 — Sulit | 12 |

Pilihan jawaban **diacak setiap kali bermain**, jadi posisi jawaban benar tidak bisa dihafal. Soal juga diacak per sesi.

### Menambah soal

Buka `assets/js/bank.js` dan tambahkan objek baru ke array `BANK`:

```js
{
  cat: "Peraturan",           // Peraturan | Teknik Dasar | Latihan & Fisik | Strategi & Posisi
  diff: 2,                    // 1 = mudah, 2 = sedang, 3 = sulit
  q: "Berapa jarak titik penalti futsal dari garis gawang?",
  opts: ["6 meter", "9 meter", "10 meter", "12 meter"], // tepat 4 pilihan
  ans: 0,                     // index jawaban benar
  exp: "Titik penalti futsal berada 6 meter dari garis gawang."
}
```

Aturan validasi (soal tidak valid otomatis diabaikan):

* `q` harus teks tidak kosong
* `opts` harus **tepat 4** pilihan unik, semuanya teks tidak kosong
* `ans` bilangan bulat 0–3
* `diff` harus 1, 2, atau 3
* `cat` harus salah satu dari 4 kategori di atas
* `exp` berisi teks pembahasan tidak kosong

---

## 🎵 Catatan Audio

Semua suara dibuat **programatik** dengan Web Audio API — tidak ada file audio eksternal, sehingga proyek tetap ringan dan bebas masalah lisensi. Musik latar menggunakan petikan gitar klasik sintetis, drum dan bass (84 BPM), tanpa efek berat; instrumennya bukan rekaman asli. Musik dijeda saat tab tidak terlihat dan dilanjutkan saat kembali jika masih aktif.

Bila browser tidak mendukung Web Audio, quiz **tetap berjalan normal** tanpa suara.

---

## 🛠️ Teknologi

* **HTML5** — struktur semantik, tanpa dependency
* **CSS3** — custom properties, grid, flexbox, animasi keyframe, backdrop-filter
* **JavaScript (ES6+)** — vanilla, tanpa framework maupun bundler
* **Web Audio API** — sintesis SFX dan musik
* **Google Fonts?** Tidak ada — memakai font sistem agar bisa jalan offline

---

## 🌐 Kompatibilitas Browser

| Browser | Status |
| --- | --- |
| Chrome / Edge (versi baru) | ✅ Penuh |
| Firefox | ✅ Penuh |
| Safari (macOS / iOS) | ✅ Penuh |
| Browser mobile modern | ✅ Penuh |

---

## 🧩 Troubleshooting

| Masalah | Solusi |
| --- | --- |
| Musik tidak berbunyi | Klik dulu di halaman (kebijakan autoplay browser), lalu cek toggle 🎵 dan volume |
| Halaman tampil tanpa style | Pastikan folder `assets/` ikut tersalin dan dibuka lewat `index.html` |
| Soal lebih sedikit dari yang diminta | Muncul notifikasi jumlah soal yang tersedia untuk filter tersebut — kurangi filter atau tambah soal di `bank.js` |
| Suara terasa terlalu lebar/aneh | Atur slider **Stereo Width** |

---

## 📄 Lisensi

Bebas digunakan untuk latihan, pembelajaran, dan kegiatan olahraga. Silakan modifikasi sesuai kebutuhan — menambah soal, mengganti tema, atau memakainya untuk kuis kelas dan ekstrakurikuler futsal.

---

⚽ **Quiz Futsal dan Latihan** — dibuat untuk belajar sambil bermain. Selamat berlatih, calon MVP! 🏆

## 🔒 Batas keamanan

Halaman memakai Content Security Policy untuk membatasi sumber skrip dan mencegah pemuatan sumber eksternal yang tidak diperlukan. Versi standalone memakai hash skrip inline; perbarui hash CSP jika skripnya diubah. Kebijakan ini bukan pengganti header keamanan server (seperti HTTPS dan `frame-ancestors`). Semua soal dan jawaban berada di browser, sehingga mode ujian tidak mencegah pengguna yang membuka developer tools melihat atau mengubahnya. Jangan gunakan aplikasi ini sebagai ujian berisiko tinggi tanpa validasi dan penilaian di server.

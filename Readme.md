
# 📶 XL-Ku Telegram Bot

Telegram bot untuk mengecek informasi kartu XL dan Axis melalui layanan `xl-ku.my.id`.

Proyek ini menggunakan dua komponen utama:
- **XL-Ku Scraper** — mengambil data informasi kartu, paket, kuota, Circle/Akrab, dan daftar area.
- **Telegram Bot** — menyediakan antarmuka Telegram berbasis tombol interaktif untuk menggunakan fitur scraper.

---

**Catatan:** Jangan menghapus atribusi creator asli ketika memodifikasi atau membagikan ulang scraper.

---

## ✨ Fitur Utama

### 1. Cek Kuota

Mengambil informasi kartu dan paket XL/Axis berdasarkan nomor telepon.

Informasi yang dikembalikan:
- Nomor telepon.
- Operator.
- Status verifikasi.
- Jenis jaringan.
- Umur kartu.
- Masa aktif kartu.
- Masa tenggang.
- Dukungan VoLTE.
- Daftar paket aktif.
- Nama paket.
- Tanggal kedaluwarsa paket.
- Sisa kuota.
- Total kuota.
- Persentase kuota.

### 2. Cek Circle / Akrab

Memeriksa informasi kelayakan nomor untuk berlangganan paket Circle/Akrab.

Data yang dikembalikan:
- Nomor telepon.
- Status bisa subscribe.
- Informasi tambahan.
- Catatan dari layanan.

### 3. Cek Area

Mengambil daftar area dari file `area_list.json`.

Data dibagi menjadi dua kategori:
- Akrab.
- Bebas Puas.

Fitur pencarian area mendukung penyaringan berdasarkan nama atau kode area.

### 4. Telegram Bot

Bot menyediakan antarmuka tombol interaktif:
- Cek Kuota.
- Cek Circle.
- Cek Area.
- Tentang Bot.
- Channel.
- Kembali ke Menu.
- Coba Lagi.
- Refresh Menu.

Bot menggunakan mekanisme edit pesan agar tampilan menu tidak terus menumpuk.

### 5. Force Join

Sebelum menggunakan bot, pengguna diminta bergabung dengan channel dan grup yang telah ditentukan.

Daftar saat ini:
- `@chbotrev`
- `@botrev`

Terdapat tombol verifikasi untuk memeriksa status keanggotaan.

---

## 🧰 Teknologi

| Teknologi | Kegunaan |
|---|---|
| Node.js | Runtime JavaScript |
| Axios | HTTP request ke layanan XL-Ku |
| node-telegram-bot-api | Integrasi Telegram Bot |
| fs | Membaca file scraper |
| crypto | Hash dan validasi integritas header |
| vm | Menjalankan JavaScript dalam sandbox |
| Map | Penyimpanan sesi dan cache sementara |
| Telegram Bot API | Menu dan interaksi pengguna |

---

## 📁 Struktur Proyek

```text
xl-ku-telegram-bot/
│
├── index.js
├── xl-ku.js
├── package.json
└── README.md
```

### Penjelasan File

| File | Fungsi |
|---|---|
| `index.js` | Program utama Telegram Bot |
| `xl-ku.js` | Modul scraper XL-Ku |
| `package.json` | Konfigurasi proyek dan dependensi |
| `README.md` | Dokumentasi proyek |

---

## ⚙️ Konfigurasi

### index.js

Beberapa konfigurasi yang tersedia:

| Variabel | Fungsi |
|---|---|
| `BOT_TOKEN` | Token Telegram Bot |
| `creator` | Nama creator scraper |
| `channelUrl` | Link channel informasi |
| `channelTg` | Link channel Telegram bot |
| `REQUIRED_CHATS` | Daftar channel/grup wajib |
| `JOIN_CACHE_MS` | Durasi cache status keanggotaan |

### xl-ku.js

| Variabel | Fungsi |
|---|---|
| `BASE_URL` | Website sumber data |
| `UA` | User-Agent HTTP |
| `WM` | Informasi creator dan saluran |

---

## 🔄 Alur Kerja Sistem

### 1. Inisialisasi Bot

Ketika program dijalankan:
1. Telegram Bot diinisialisasi.
2. Polling Telegram diaktifkan.
3. Map untuk sesi pengguna dibuat.
4. Map cache force join dibuat.
5. Bot mulai menerima pesan dan callback.

### 2. Pemeriksaan Keanggotaan

Ketika pengguna menjalankan `/start`:
1. Sesi pengguna diatur ke kondisi awal.
2. Bot memeriksa keanggotaan channel dan grup.
3. Jika belum bergabung, bot menampilkan halaman force join.
4. Jika sudah bergabung, bot menampilkan menu utama.

Cache pemeriksaan keanggotaan memiliki durasi 30 detik.

Jika bot tidak dapat memeriksa keanggotaan karena masalah akses atau konfigurasi, kode mencatat peringatan dan tidak langsung memblokir pengguna.

### 3. Proses Cek Kuota

Alurnya:
1. Pengguna memilih menu Cek Kuota.
2. Bot meminta nomor XL/Axis.
3. Nomor dinormalisasi.
4. Bot memvalidasi format nomor.
5. Modul `xl-ku.js` mengambil header dinamis.
6. Scraper mengirim request ke endpoint informasi paket.
7. Respons diproses menjadi struktur data.
8. Bot menampilkan hasil dalam format Telegram HTML.

### 4. Proses Cek Circle

Alurnya:
1. Pengguna memilih Cek Circle.
2. Bot meminta nomor.
3. Nomor dinormalisasi dan divalidasi.
4. Scraper mengambil header dinamis.
5. Request dikirim ke endpoint Circle.
6. Respons ditampilkan melalui Telegram.

### 5. Proses Cek Area

Alurnya:
1. Pengguna memilih Cek Area.
2. Bot meminta nama kota atau kabupaten.
3. Scraper mengambil `area_list.json`.
4. Data Akrab dan Bebas Puas dipisahkan.
5. Jika terdapat keyword, data difilter.
6. Bot menampilkan hasil pencarian.

---

## 🔌 Modul Scraper

File `xl-ku.js` menyediakan empat fungsi utama.

| Fungsi | Alias Export | Keterangan |
|---|---|---|
| `checkPackage()` | `check`, `kuota` | Mengambil informasi paket dan kuota |
| `checkCircle()` | `circle` | Mengambil informasi Circle/Akrab |
| `getArea()` | `area` | Mengambil daftar area |

### 1. checkPackage(msisdn)

Mengambil informasi:
- Identitas kartu.
- Operator.
- Status verifikasi.
- Jenis jaringan.
- Masa aktif dan tenggang.
- Dukungan VoLTE.
- Paket aktif.
- Detail kuota setiap paket.

### 2. checkCircle(msisdn)

Mengambil:
- Status kelayakan subscribe.
- Informasi Circle.
- Catatan tambahan.

### 3. getArea(keyword)

Mengambil daftar area dari sumber JSON.

Parameter `keyword` bersifat opsional.

Jika keyword kosong, seluruh data dikembalikan. Jika diisi, data difilter berdasarkan `label` atau `value`.

---

## 🧩 Fungsi Pendukung

### Pada Scraper

| Fungsi | Keterangan |
|---|---|
| `_ld()` | Mendekode nilai internal untuk validasi header |
| `_hd()` | Membaca header komentar dan menghitung SHA-256 |
| `_ck()` | Memeriksa integritas header |
| `cleanNumber()` | Membersihkan dan menormalisasi nomor |
| `getDynamicHeaders()` | Mengambil header dari JavaScript sumber |

### Pada Telegram Bot

| Fungsi | Keterangan |
|---|---|
| `esc()` | Escape karakter HTML |
| `wibNow()` | Mengambil waktu WIB |
| `bar()` | Membuat indikator visual persentase |
| `normalizeNumber()` | Menormalisasi nomor |
| `isValidNumber()` | Memvalidasi format nomor |
| `safeEdit()` | Mengedit pesan dengan fallback |
| `checkJoinDetailed()` | Memeriksa status join beserta error |
| `checkJoin()` | Pemeriksaan join sederhana |
| `forceJoinKeyboard()` | Membuat tombol join |
| `sendForceJoin()` | Menampilkan halaman force join |
| `mainMenuKeyboard()` | Membuat keyboard utama |
| `backKeyboard()` | Membuat tombol kembali |
| `backWithRetry()` | Membuat tombol retry dan kembali |
| `mainMenuText()` | Membuat teks menu utama |
| `sendMainMenu()` | Mengirim atau mengedit menu |
| `formatKuota()` | Memformat hasil kuota |
| `formatCircle()` | Memformat hasil Circle |
| `formatArea()` | Memformat hasil area |
| `runKuota()` | Menjalankan proses cek kuota |
| `runCircle()` | Menjalankan proses cek Circle |
| `runArea()` | Menjalankan proses cek area |

---

## ⌨️ Perintah Telegram

| Perintah | Fungsi |
|---|---|
| `/start` | Membuka menu utama |
| `/help` | Menampilkan bantuan |
| `/cek nomor` | Mengecek kuota |
| `/circle nomor` | Mengecek Circle/Akrab |
| `/area kota` | Mencari area |

Contoh format perintah:

```text
/cek 083152255454
/circle 083152255454
/area jakarta
```

Selain perintah, pengguna juga dapat menggunakan tombol menu dan mengirimkan input sesuai instruksi bot.

---

## 📊 Format Hasil

### Hasil Kuota

Informasi ditampilkan dalam beberapa bagian:
1. Identitas kartu.
2. Informasi VoLTE.
3. Daftar paket aktif.
4. Detail sisa dan total kuota.
5. Persentase kuota dengan indikator visual.
6. Waktu pemrosesan dan waktu WIB.

### Hasil Circle

Informasi ditampilkan dalam bagian:
1. Nomor.
2. Status bisa subscribe.
3. Informasi.
4. Catatan tambahan.
5. Waktu pemrosesan.

### Hasil Area

Informasi ditampilkan dalam bagian:
1. Keyword pencarian.
2. Jumlah area Akrab.
3. Jumlah area Bebas Puas.
4. Daftar area yang ditemukan.

Tampilan Telegram membatasi daftar yang ditampilkan menjadi maksimal 15 entri per kategori.

---

## 💾 Penyimpanan Data

Berdasarkan kode yang tersedia:

- Sesi pengguna disimpan menggunakan `Map`.
- Cache keanggotaan disimpan menggunakan `Map`.
- Tidak terdapat database SQLite atau MySQL.
- Tidak terdapat penyimpanan permanen untuk riwayat pemeriksaan.
- Data sesi akan hilang ketika proses Node.js berhenti atau dimulai ulang.

---

## ⚠️ Batasan dan Catatan Teknis

1. Data bergantung pada ketersediaan layanan `xl-ku.my.id`.
2. Perubahan endpoint atau format respons dapat menyebabkan scraper gagal.
3. Header dinamis diambil dari JavaScript sumber.
4. Request memiliki timeout yang ditentukan di masing-masing fungsi.
5. Tidak terdapat sistem pembatasan penggunaan atau rate limit pada kode bot.
6. Tidak terdapat sistem database pengguna.
7. Tidak terdapat panel administrator.
8. Tidak terdapat sistem statistik penggunaan.
9. Belum terdapat sistem pencatatan riwayat pemeriksaan secara permanen.
10. Bot menggunakan polling, bukan webhook.

---

## 🔐 Keamanan dan Hal yang Perlu Diperhatikan

### 1. Token Bot

Token Telegram ditulis langsung di dalam `index.js`.

Jika kode dibagikan secara publik, token tersebut dapat disalahgunakan. Token yang sudah terlanjur terekspos sebaiknya segera dirotasi melalui BotFather.

### 2. Data Nomor Telepon

Nomor yang diperiksa dikirim ke layanan eksternal `xl-ku.my.id`.

Karena itu, jangan menganggap data sepenuhnya diproses secara lokal. Pengguna perlu mengetahui bahwa pemeriksaan melibatkan layanan pihak ketiga.

### 3. JavaScript Dinamis

Scraper mengambil JavaScript dari server eksternal dan menjalankannya menggunakan modul `vm`.

Meskipun menggunakan sandbox, eksekusi kode eksternal tetap perlu ditinjau secara berkala. Jangan menganggap kode dari server selalu aman.

### 4. Force Join

Pemeriksaan keanggotaan menggunakan cache 30 detik. Selain itu, jika pemeriksaan gagal karena bot tidak memiliki akses yang diperlukan, implementasi saat ini memilih untuk tidak memblokir pengguna.

### 5. Pengelolaan Sesi

Sesi disimpan di memori menggunakan `Map`. Sesi tidak bertahan setelah bot restart.

---

## 🛠️ Pengembangan Selanjutnya

Beberapa pengembangan yang dapat dipertimbangkan:

- Memperbaiki penyimpanan sesi agar lebih konsisten.
- Menambahkan rate limit per pengguna.
- Menambahkan logging yang lebih terstruktur.
- Menambahkan penanganan error API yang lebih spesifik.
- Memisahkan konfigurasi sensitif dari source code.
- Menambahkan pengujian untuk fungsi scraper.
- Menambahkan pemeriksaan keamanan terhadap JavaScript dinamis.
- Memperbaiki mekanisme retry agar semua jenis pemeriksaan dapat diulang.
- Menambahkan dokumentasi respons API berdasarkan hasil pengujian aktual.

---

## 📌 Kesimpulan

XL-Ku Telegram Bot merupakan wrapper Telegram untuk modul XL-Ku Scraper.

Scraper bertanggung jawab mengambil dan mengolah data dari `xl-ku.my.id`, sedangkan bot menyediakan antarmuka Telegram untuk mengakses tiga fitur utama:

1. Cek kuota dan paket aktif.
2. Cek Circle/Akrab.
3. Cek daftar area.

Proyek ini menggunakan Node.js, Axios, dan Telegram Bot API dengan sistem polling serta antarmuka berbasis inline keyboard.

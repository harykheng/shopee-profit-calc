# Panduan Pemakaian — Profit Shopee

Panduan untuk pemakai aplikasi (pemilik, cici, adik). Tidak perlu paham teknis.
Untuk setup database dan deploy, lihat [README.md](README.md).

---

## Daftar isi

1. [Aplikasi ini untuk apa?](#1-aplikasi-ini-untuk-apa)
2. [Rutinitas tiap awal bulan (ringkas)](#2-rutinitas-tiap-awal-bulan-ringkas)
3. [File apa saja yang perlu di-download dari Shopee](#3-file-apa-saja-yang-perlu-di-download-dari-shopee)
4. [Halaman Upload](#4-halaman-upload)
5. [Halaman HPP](#5-halaman-hpp)
6. [Halaman Biaya](#6-halaman-biaya)
7. [Halaman Rekap](#7-halaman-rekap)
8. [Halaman Iklan](#8-halaman-iklan)
9. [Halaman Simulasi Harga](#9-halaman-simulasi-harga)
10. [Pertanyaan yang sering muncul](#10-pertanyaan-yang-sering-muncul)
11. [Kamus istilah](#11-kamus-istilah)
12. [Akun dan pengaturan hitungan](#12-akun-dan-pengaturan-hitungan)

---

## 1. Aplikasi ini untuk apa?

Menghitung **untung bersih per bulan** untuk toko Shopee **Harel Beauty** dan **Oraiste Beauty
House**, dan menilai **iklan Shopee** per produk.

```
Untung bersih = Uang masuk dari Shopee − Modal barang terjual − Biaya
```

| Bagian | Diambil dari |
|---|---|
| **Uang masuk** | Laporan penghasilan Shopee "Sudah Dilepas" (uang yang sudah cair ke saldo) |
| **Modal** | Export pesanan Shopee × HPP yang diisi di halaman HPP |
| **Biaya** | Diisi di halaman Biaya (iklan Shopee bisa terisi otomatis) |

Hal penting yang perlu diingat:

- **Bulan dihitung dari tanggal uang cair**, bukan tanggal pesanan dibuat. Di Shopee, uang cair di
  hari yang sama dengan pesanan selesai.
- **Modal hanya dari barang yang selesai** di bulan itu. Barang batal dan barang retur tidak
  dihitung.
- **Toko dipilih di pilihan Toko pada menu** (di bar paling atas, di laptop maupun HP/iPad) dan
  berlaku untuk semua halaman. Selalu cek nama toko sebelum upload.
- **Menu dibagi dua:** *Lihat hasil* (Rekap, Iklan, Simulasi Harga) dan *Input bulanan* (Upload, HPP,
  Biaya). Di laptop menunya ada di **bar atas**; di HP/iPad keenam menu ada di **bawah layar**.
  Aplikasi langsung terbuka di **Rekap**, dan angka **untung bersih** tampil paling atas.

**Pertama kali memakai: 3 langkah.** Toko yang baru mulai disambut panduan di halaman Rekap:
**Upload laporan Shopee → Masukkan HPP → Lihat hasil keuntungan**. Langkah yang sudah beres diberi
centang hijau (dicek dari data yang tersimpan, jadi tetap benar walau pindah dari laptop ke HP), dan tombol
di langkah yang sedang dikerjakan langsung membuka halamannya. Selama panduan ini tampil, halaman Upload dan
HPP menampilkan satu baris "Langkah 2 dari 3 …" dengan tombol ke langkah berikutnya. Begitu laporan dan
semua HPP terisi, Rekap langsung menampilkan untung bersih, dengan kartu hijau **3 dari 3 langkah selesai**
di hari itu. Setelah itu panduan tidak muncul lagi; kekurangan data bulan berikutnya diingatkan oleh
pengingat otomatis (di bawah).

---

---

## 2. Rutinitas tiap awal bulan (ringkas)

Lakukan di awal bulan untuk bulan sebelumnya (contoh: awal September untuk Agustus). Ulangi untuk
**tiap toko**.

1. **Download** 3 jenis file dari Shopee Seller Centre ([lihat bagian 3](#3-file-apa-saja-yang-perlu-di-download-dari-shopee)).
2. **Upload** → upload export pesanan (Excel) dan laporan penghasilan (Excel "Sudah Dilepas").
3. **HPP** → isi HPP produk yang masih merah.
4. **Iklan** → upload file data iklan (.csv). Biaya iklan Shopee terisi otomatis.
5. **Biaya** → isi Meta Ads, packaging, lain-lain. Kalau tidak ada, simpan Rp0.
6. **Rekap** → cek statusnya **Angka final**. Kalau masih **Belum lengkap**, ikuti daftar
   yang muncul.

> Upload file yang sama dua kali **aman**. Data tidak akan dobel.

**Butuh bantuan?** Tombol hijau **Bantuan** di pojok kanan bawah (di HP, tepat di atas menu bawah)
membuka WhatsApp ke pengelola. Pesan awalnya sudah berisi akun, toko, dan halaman yang sedang kamu
buka, jadi tinggal tulis masalahnya lalu kirim. Tombol ini ada juga di halaman login.

**Login.** Tekan ikon **mata** di ujung kanan kolom password untuk memastikan ketikanmu benar; tekan
sekali lagi untuk menutupnya. Ikon yang sama ada di halaman daftar uji coba dan di **Akun → Ganti password**.

**Pengingat otomatis.** Kalau rekap bulan lalu belum lengkap, kartu pengingat muncul di atas halaman
("Rekap September 2026 belum lengkap") dengan tombol langsung ke langkah yang tersisa: Upload laporan,
Upload pesanan, Isi HPP, atau Isi biaya. Kartu ini ikut berubah begitu kamu menyimpan data, dan
hilang sendiri saat angka sudah final. **Ingatkan besok** menyembunyikannya sampai hari berikutnya.
Toko yang baru mulai tidak ditagih untuk bulan yang memang belum pernah dipakai.

---

## 3. File apa saja yang perlu di-download dari Shopee

### a. Export pesanan (Excel .xlsx)

**Pesanan Saya → Export**, status **Semua**.

- Ambil rentang agak lebar: **dari pertengahan bulan sebelumnya sampai akhir bulan ini**. Uang yang
  cair di awal bulan sering berasal dari pesanan akhir bulan sebelumnya.
- Status **Semua** (bukan hanya Selesai), supaya aplikasi juga tahu pesanan yang batal atau masih
  dikirim. Ini dipakai di tab "Semua pesanan" dan untuk menghitung ROAS nyata di halaman Iklan.
  File dari tab Semua bernama **`Order.all…`**. Kalau namanya `Order.toship…` (tab Perlu Dikirim),
  `Order.completed…` (tab Selesai), dan sebagainya, aplikasi tetap menyimpannya tetapi memberi peringatan
  kuning: pesanan dengan status lain di tanggal itu tidak ikut. Export ulang dari tab **Semua**.
- Status **"Pesanan diterima, namun Pembeli masih dapat mengajukan pengembalian hingga …"** dihitung
  sebagai **selesai** (uangnya sudah bisa cair). Rincian status di Rekap memberi catatan **"N pesanan
  masih bisa diretur pembeli sampai …"**: angkanya sudah bisa dipakai, tapi bisa bergeser sedikit kalau
  ada retur. Setelah tanggal itu lewat, Rekap dan kartu pengingat di atas halaman mengingatkan untuk
  **upload ulang export pesanan bulan itu** supaya retur (kalau ada) tercatat dan angkanya final.

### b. Laporan penghasilan (Excel "Sudah Dilepas")

**Keuangan → Penghasilan Saya → tab Sudah Dilepas → Export** (.xlsx).

- Pilih periode **1 bulan penuh** (tanggal 1 sampai akhir bulan), sama seperti laporan bulanan.
- Angkanya sama persis dengan PDF laporan bulanan, ditambah **rincian per pesanan dan per produk**
  (biaya admin, proses pesanan, Gratis Ongkir XTRA, retur). Rincian ini disimpan untuk hitungan untung
  per produk yang lebih tepat.
- **PDF laporan bulanan** ("Catatan Transaksi Penghasilan") masih bisa di-upload, misalnya untuk bulan
  lama. Untuk satu bulan cukup salah satu. Kalau keduanya di-upload, yang disimpan **terakhir** menjadi
  acuan biaya penyesuaian bulan itu, jadi tidak ada yang dobel.

### c. Data iklan (CSV)

**Iklan Saya → Download Data**.

- Pilih periode **1 bulan penuh** (tanggal 1 sampai akhir bulan).
- Download file-file ini dengan **periode yang sama**:

| File | Wajib? | Gunanya |
|---|---|---|
| **Data Keseluruhan** | Ya | Total semua iklan → mengisi Biaya Iklan Shopee |
| **Rincian Data Iklan Produk Otomatis** | Ya, kalau pakai Iklan Produk Otomatis | Biaya per produk |
| **Semua Data Grup Iklan** | Kalau pakai grup iklan | Biaya per produk di dalam grup |

> **Mau beberapa bulan? Download per bulan.** File dengan periode 2–3 bulan sekaligus hanya
> berisi **total**, tanpa rincian per bulan, jadi tidak bisa dipecah. Lebih baik download per bulan
> (cukup ganti tanggal lalu download lagi), lalu upload semuanya sekaligus.

---

## 4. Halaman Upload

1. Kalau akunmu punya lebih dari satu toko, cek kotak **"Disimpan ke toko …"**. Kalau salah, ganti toko di pilihan toko
   pada bar atas.
2. **Kotak 1:** pilih file Excel export pesanan.
3. **Kotak 2:** pilih file Excel "Sudah Dilepas" (atau PDF laporan bulanan).
4. **Kotak 3 (kalau beriklan):** pilih **semua file .csv iklan 1 bulan penuh sekaligus**. Boleh dari
   beberapa bulan; aplikasi mengelompokkannya per bulan sendiri. File yang bukan 1 bulan penuh (mis. 7
   hari) **tidak disimpan**; untuk itu pakai **Cek cepat** di halaman Iklan (lihat
   [Halaman Iklan](#8-halaman-iklan)).
5. Cek **preview** tiap kotak: jumlah pesanan per status, jumlah hari uang cair, total penghasilan,
   biaya penyesuaian, dan ringkasan iklan per periode.
6. Di kotak **Simpan laporan**, cek daftar yang akan disimpan, lalu tekan **Simpan semua**. Satu tombol
   untuk semua file; kotak yang tidak diisi dilewati saja.

Kalau ada file yang gagal dibaca, file itu tidak ikut disimpan (yang lain tetap). Kalau penyimpanan
terputus di tengah, file tetap terpilih: tekan **Simpan semua** lagi, datanya tidak akan dobel.

Setelah disimpan muncul ringkasan:
- berapa data baru, diperbarui, atau sama seperti sebelumnya;
- **daftar produk yang belum punya HPP**, dengan tombol ke halaman HPP.

Kalau salah memilih file (misalnya PDF di kotak Excel), aplikasi akan memberi tahu dengan jelas.

**Akun uji coba: data 1 bulan.** Selama uji coba, laporan penghasilan dan data iklan hanya bisa disimpan
untuk **1 bulan** (dihitung dari bulan uang cair dan bulan periode iklan). Pilih bulan yang sudah selesai,
biasanya **bulan lalu**: bulan pertama yang disimpan tidak bisa diganti sendiri (minta bantuan admin
kalau salah bulan). Kotak di atas halaman Upload menunjukkan bulan yang sudah terpakai. Upload ulang bulan
itu selalu boleh. Kalau file berisi bulan lain, tombol simpan tidak bisa ditekan dan aplikasi menyebut
bulannya. Export pesanan tidak dibatasi (boleh rentang lebar seperti biasa). Setelah berlangganan, batas
ini hilang.
Saat pertama membuka halaman Upload (selama belum ada bulan tersimpan), layar menggelap dan hanya kotak ini
yang menyala, sampai kamu menekan **Saya mengerti**. Muncul sekali setiap login.

---

## 5. Halaman HPP

HPP = harga modal per barang.

- Produk baru **otomatis masuk** dari upload export pesanan.
- Produk yang HPP-nya kosong berlatar **merah muda** dan bertuliskan **Belum diisi**. Isi langsung di kolomnya, lalu angkanya
  tersimpan. Centang **Hanya yang belum ada HPP** untuk menampilkan yang kosong saja.
- **Isi per 1 unit yang dijual di Shopee.** Untuk paket grosir (contoh: "Bedak 6PCS"), isi HPP
  **untuk 1 paket**, bukan per pcs.

### HPP dikunci saat upload

Modal tiap pesanan memakai HPP **pada saat pesanan itu di-upload sebagai selesai**. Jadi kalau HPP
naik bulan ini, profit bulan-bulan lalu **tidak ikut berubah**.

Kalau HPP baru diisi **setelah** upload (atau ada yang salah isi), buka **Rekap** → bulan itu →
**Hitung ulang HPP**:
- **Isi yang HPP-nya kosong saja (disarankan)**: hanya mengisi barang yang HPP-nya belum ada.
- **Semua barang pakai HPP saat ini**: semua barang bulan itu memakai HPP terbaru (untung bulan itu
  bisa berubah).

---

## 6. Halaman Biaya

Biaya di luar laporan penghasilan Shopee, per toko per bulan:

| Kategori | Keterangan |
|---|---|
| **Iklan Shopee** | Terisi **otomatis** dari data iklan yang di-upload (file Data Keseluruhan 1 bulan penuh). Boleh diubah manual, tapi akan tertimpa lagi kalau data iklan bulan itu di-upload ulang. |
| **Meta Ads** | Iklan Facebook/Instagram |
| **Packaging** | Bubble wrap, lakban, kardus, dll. |
| **Lain-lain** | Biaya lain |

- Pilih bulan, isi angka, lalu tekan **Simpan biaya**.
- Kalau memang tidak ada biaya, **tetap simpan Rp0**. Rekap baru dianggap lengkap kalau biaya
  sudah pernah disimpan.

---

## 7. Halaman Rekap

Pilih bulan di atas. Untuk melihat beberapa bulan, pilih **"Lihat beberapa bulan"**.

Rekap dibaca seperti cerita, dari atas ke bawah:

| Bab | Isi |
|---|---|
| **Bab 1 · Untung bersih** | Kalimat besar, mis. "Agustus 2026, Harel Beauty untung bersih", lalu angkanya besar berwarna hijau (**Rp2,78 juta**), angka tepatnya (Rp2.785.162), stiker status bulan, dan kotak **"Kenapa untungnya segini?"**: maksimal 3 penyebab terbesar, misalnya iklan yang terlalu besar dibanding omzet, produk yang rugi, atau potongan Shopee, masing-masing dengan tautan ke tempat memperbaikinya. Kalau laporan penghasilan belum ada, kotak itu diganti lembar **"Dari setiap Rp100 yang masuk"**. Kalau rugi, kalimatnya bilang "rugi" dan angkanya merah. |
| **Bab 2 · Dari omzet sampai untung** | Hitungannya, mulai dari omzet (lihat di bawah). |
| **Bab 3 · Iklan** | Ringkasan iklan bulan yang sama (untung/rugi setelah iklan, iklan yang sebaiknya dimatikan). Hanya muncul kalau melihat satu bulan; kalau belum ada data iklan 1 bulan penuh, ada ajakan untuk upload. |
| **Bab 4 · Pesanan & produk** | Tab-tab rincian (lihat di bawah). |

> Angka besar di Bab 1 dibulatkan ke bawah supaya mudah dibaca ("Rp2,78 juta"). Angka pastinya
> selalu ada di kalimat "Tepatnya …" dan di Bab 2.

### Dari mana angkanya (Bab 2)

Di atasnya ada satu batang **"Dari omzet, uangnya ke mana saja"**: berapa persen omzet untuk potongan
Shopee, modal, iklan, packaging, dan berapa yang jadi untung. Arahkan kursor (atau ketuk di HP) ke bagian
batang atau ke nama di bawahnya untuk melihat nominal Rupiahnya. Lalu hitungannya, dibaca dari atas ke bawah:

```
+ Omzet                       Rp…   (harga produk yang uangnya cair bulan ini)
− Refund ke pembeli           Rp…
− Voucher dari penjual        Rp…
− Potongan Shopee             Rp…   (biaya admin, Gratis Ongkir XTRA, biaya proses pesanan, …)
+ Kompensasi / penyesuaian    Rp…
= Uang masuk dari Shopee      Rp…
− Modal barang terjual        Rp…   (barang selesai × HPP)
− Biaya                       Rp…   (iklan, packaging, dll.)
= UNTUNG BERSIH               Rp…
```

- Baris yang nilainya Rp0 tidak ditampilkan. Ongkir yang ditanggung toko hanya muncul kalau ada.
- Dengan laporan **PDF**, omzet sudah dipotong refund dan biaya admin digabung dengan biaya proses
  pesanan (PDF tidak memisahkannya). Dengan Excel **"Sudah Dilepas"**, semuanya terpisah.

- **Barang terjual** = jumlah pcs/unit yang selesai dan uangnya cair bulan itu.
- **Barang retur.** Uang barang yang diretur sudah dikembalikan ke pembeli (sudah terpotong di uang
  masuk). Secara bawaan, aplikasi menganggap barang retur **kembali ke stok**, jadi modalnya tidak
  dihitung hilang. Kalau barang retur tokomu biasanya rusak atau tidak bisa dijual lagi, turunkan
  "Barang retur yang bisa dijual lagi" di **Akun → Pengaturan hitungan**. Modal barang retur yang
  hilang lalu ikut dihitung di baris Modal ("termasuk Rp… dari barang retur yang tidak bisa dijual
  lagi").
- Tombol **ⓘ Kenapa X, bukan Y?** menjelaskan kenapa jumlah barang terjual beda dengan barang yang
  dipesan bulan itu (ada yang batal, masih dikirim, retur, atau selesai bulan berikutnya).

### Status bulan

| Status | Artinya |
|---|---|
| **Angka final** | Semua data lengkap. Untung bersih adalah angka pasti. |
| **Belum lengkap · N hal** | Klik untuk melihat apa yang kurang. |

Yang dicek:
1. Laporan penghasilan bulan itu sudah di-upload (Excel "Sudah Dilepas" atau PDF).
2. Semua uang yang cair sudah ketemu pesanannya. Kalau belum, biasanya export pesanan bulan
   sebelumnya belum di-upload. Kalau laporan penghasilannya Excel "Sudah Dilepas", aplikasi menyebut
   **nomor pesanannya**: yang tidak ada di export pesanan sama sekali, dan yang ada tapi statusnya belum
   Selesai (upload ulang export pesanan yang terbaru).
3. Semua barang sudah punya HPP.
4. Biaya sudah disimpan (boleh Rp0).

> Kadang muncul catatan **"Rp… cair 1–2 hari setelah tanggal pesanan selesai"**. Itu normal:
> pesanan selesai malam hari, Shopee mencairkan uangnya besok. Datanya sudah cocok dan tidak
> menghalangi status final.

### Tab-tab di Bab 4

| Tab | Isi |
|---|---|
| **Semua pesanan** | Semua pesanan yang **dibuat** di bulan itu (selesai, masih dikirim, batal) dan **untung** dari pesanan yang sudah selesai. Kalau uang tiap pesanan sudah ada di laporan Excel "Sudah Dilepas", angkanya pasti; kalau belum (laporan PDF, atau uangnya belum cair), ditulis **perkiraan** karena PDF hanya mencatat uang cair per hari. |
| **Per produk** | Barang terjual dan modal per produk, plus daftar barang retur. Dengan laporan Excel "Sudah Dilepas", tiap produk juga menampilkan **uang masuk** (setelah potongan Shopee asli) dan **untung** sebelum biaya iklan & packaging, dengan label **RUGI** (untung di bawah 0) atau **TIPIS** (di bawah 10% dari uang masuk). Urutannya bisa diganti: **Terlaris**, **Paling untung**, atau **Rugi dulu**. Kalau sebagian uangnya belum cair, tertulis dari berapa barang angka itu dihitung. |
| **Per bulan** | Muncul kalau melihat beberapa bulan sekaligus. |

### Download rekap (.md)

Tombol **Download rekap (.md)** di samping pilihan bulan menyimpan rekap bulan (atau beberapa bulan) yang
sedang dilihat sebagai satu file. Isinya sama dengan halaman Rekap:
- untung bersih, status bulan (final atau apa yang belum lengkap), pesanan yang masih bisa diretur, dan
  "Kenapa untungnya segini?";
- hitungan dari omzet sampai untung, plus "kenapa N barang" kalau jumlah barangnya beda dengan yang dipesan;
- **Iklan**: untung setelah iklan, iklan yang sebaiknya dimatikan (Takedown), tabel per produk yang diiklankan
  (biaya, ROAS nyata, balik modal, target ROAS isi di Shopee, untung setelah iklan), dan produk terjual yang
  layak diiklankan. Untuk beberapa bulan, iklan digabung seperti "Gabungkan beberapa bulan" di halaman Iklan,
  dengan kolom per bulan. Hanya data iklan **1 bulan penuh** yang dipakai; kalau belum ada, file menyebutnya;
- **Semua pesanan** yang masuk (selesai, masih diproses, batal) dan untung dari pesanan yang selesai;
- tabel per bulan (kalau beberapa bulan) dan per produk (urut dari yang paling untung).

**Tidak ada data pembeli** (nomor pesanan, nama, alamat). Data iklan dihitung saat tombol ditekan, jadi
tombolnya menampilkan "Menyiapkan file…" sebentar.

Kegunaannya:
- **Arsip bulanan**: simpan di laptop/Drive supaya angka bulan lalu tetap ada walau datanya diubah.
- **Dikirim** ke keluarga, partner, atau akuntan (file .md adalah teks biasa: bisa dibuka di Notepad,
  TextEdit, atau aplikasi catatan).
- **Ditanyakan ke Claude**: lampirkan filenya di chat; di bagian bawah file ada contoh pertanyaan.

> File ini berisi HPP dan untung toko. Bagikan hanya ke orang atau layanan yang kamu percaya.
> Kalau statusnya masih **Belum lengkap**, angkanya bisa berubah: download lagi setelah data lengkap.

---

## 8. Halaman Iklan

Menilai iklan Shopee **per produk**: mana yang perlu dimatikan, mana yang bagus, dan berapa target
ROAS yang sebaiknya diisi di Shopee.

### Cara upload

Data iklan **1 bulan penuh** di-upload di **halaman Upload** (kotak **3. Data iklan**), bersama export
pesanan dan laporan penghasilan, lalu disimpan sekaligus. Untuk cek iklan **beberapa hari terakhir**,
pakai **Cek cepat** (di bawah): tidak disimpan.

1. Pilih toko di pilihan Toko pada menu.
2. Di kotak **3. Data iklan**, tekan **Pilih file**, lalu pilih **semua file .csv iklan sekaligus**.
   Boleh dari beberapa bulan; aplikasi mengelompokkannya per periode sendiri.
3. Cek preview tiap periode:
   - **1 bulan penuh + Data Keseluruhan** → "Biaya Iklan Shopee [bulan] diisi otomatis: Rp…"
   - **1 bulan penuh tanpa Data Keseluruhan** → disimpan, tapi Biaya Iklan Shopee belum diisi.
   - **7 hari / bukan 1 bulan penuh** → **tidak disimpan**; ada tautan ke Cek cepat.
   - **File berisi beberapa bulan sekaligus** → **tidak disimpan**; download ulang per bulan.
4. Tekan **Simpan semua**, lalu **Lihat analisis iklan**.

> Supaya hasilnya akurat, **upload export pesanan untuk periode yang sama dulu** (halaman
> Upload). Laporan iklan Shopee ikut menghitung pesanan yang kemudian **batal** atau **diretur**;
> aplikasi menguranginya memakai data pesanan. Retur yang terjadi setelah export di-download baru
> terhitung setelah export pesanan di-upload ulang (aman, tidak dobel).

Kalau file iklan dari toko yang sebelumnya disimpan ke toko lain, akan muncul peringatan
**"Cek toko dulu"**.

Data 7 hari yang dulu sempat tersimpan tetap ada dan tetap bisa dipilih di **Periode iklan**.

### Cek cepat (beberapa hari, data iklan tidak disimpan)

**Khusus pelanggan berlangganan.** Selama uji coba, tombol **Cek cepat** tidak bisa ditekan; pakai data
iklan 1 bulan penuh lewat halaman Upload.

Untuk melihat apakah iklan **beberapa hari terakhir** jalan bagus, misalnya setelah memasang iklan
baru atau mengganti target ROAS.

1. Download dari Shopee untuk tanggal yang sama (mis. 3 atau 7 hari terakhir):
   - **data iklan** (.csv), dan
   - **export pesanan** (.xlsx): Pesanan Saya → Export, status **Semua**, dan
   - boleh ditambah **laporan penghasilan "Sudah Dilepas"** (.xlsx): Keuangan → Penghasilan Saya → Sudah
     Dilepas → Export. Ini supaya potongan Shopee per produk (admin, Gratis Ongkir XTRA) memakai angka asli.
2. Di halaman Iklan, tekan **Cek cepat**, lalu pilih **semua filenya sekaligus** (iklan, pesanan, penghasilan).
   Boleh **2 periode** (mis. minggu lalu dan minggu ini) supaya kelihatan naik atau turun.
3. Per produk muncul: **Lanjut**, **Lanjut, pantau**, **Stop**, **Belum cukup data**, atau **Isi HPP**,
   beserta biaya per klik, % klik yang jadi pesanan, ROAS nyata, dan ROAS balik modal. Aturan Stop sama
   dengan penilaian bulanan.

- **Data iklan tidak disimpan.** Hasilnya hilang saat halaman ditutup. HPP, potongan, dan target untung
  diambil dari data toko yang sudah ada.
- **Sejak tarif Gratis Ongkir XTRA baru (1 Des 2026)** muncul kotak kuning yang langsung menjawab **berapa produk
  sudah memakai tarif baru** (mis. "2 dari 16 produk sudah memakai tarif Gratis Ongkir XTRA baru"), atau "belum
  terbaca" kalau laporan penghasilan yang di-upload belum berisi pesanan sejak 1 Des. Kotaknya mulai **tertutup**;
  tekan judulnya untuk membuka apa yang harus dilakukan dan daftar produk per kelompok: tarif baru (dengan persen
  admin & XTRA), perkiraan dari kategori, tarif lama, dan perkiraan (lihat "Dari mana angka-angkanya?" di bawah). Tekan lagi untuk menutup.
  File .md menulis daftar yang sama.
- **Export pesanan disimpan** seperti di halaman Upload (nanti dipakai juga untuk Rekap; upload ulang
  tidak membuat dobel), jadi tidak perlu bolak-balik ke halaman Upload. Dengan pesanan, aplikasi tahu
  **variasi mana yang terjual** dan pesanan batal ikut dikurangi.
- **Laporan penghasilan "Sudah Dilepas" juga disimpan** seperti di halaman Upload (dipakai juga untuk Rekap;
  upload ulang tidak membuat dobel). Aplikasi mengenali sendiri mana export pesanan dan mana laporan
  penghasilan. Muncul kotak hijau **"Laporan penghasilan tersimpan"**, dan kotak tarif Gratis Ongkir XTRA langsung
  memakai pesanan sejak 1 Des di file itu. Penjualan yang dihitung tetap dari data iklan dan export pesanan,
  **sudah cair atau belum**: file ini hanya sumber persen potongan. Kalau **nama toko di file berbeda** dengan
  toko yang dipilih, file **tidak disimpan**; kalau memang tokomu (hanya beda penulisan), upload lewat halaman
  Upload, yang menanyakan dulu sebelum menyimpan. Mode Batas modal tetap hanya membaca data iklan.
- **Lupa memilih export pesanan?** Muncul kotak kuning **"Pesanan tanggal ini belum ada, label Stop/Lanjut
  belum pasti"** dengan tombol **Pilih export pesanan**. Hasil langsung dihitung ulang tanpa memilih file
  iklan lagi. Kalau pesanan sudah ada tapi pesanan hari terakhir belum ikut, pakai tombol **Perbarui
  pesanan**.
- **HPP per barang** di tiap kartu menunjukkan HPP yang dipakai dan asalnya:
  - **"variasi yang terjual, dari halaman HPP"** atau **"rata-rata N variasi yang terjual"**: HPP tiap
    variasi yang laku di pesanan, dirata-rata sesuai jumlah terjualnya. Ini yang paling tepat.
  - **"dari halaman HPP (pesanannya belum ada)"**: belum ada pesanan produk ini di tanggal itu.
  - Kalau kamu memakai **HPP sementara**, baris ini tidak muncul; angkanya ada di kolom isian.
- **Variasi terjual yang belum punya HPP** disebut namanya di kotak kuning, dengan tautan **Isi HPP per
  variasi di halaman HPP** (terbuka di tab baru, langsung dicari nama produknya). Setelah HPP diisi dan kamu
  kembali ke tab Cek cepat, hasilnya dihitung ulang sendiri, tanpa memilih file lagi.
- **Export pesanan dari tab selain Semua** (mis. file `Order.toship…` dari tab Perlu Dikirim) tetap
  disimpan, tetapi muncul kotak kuning **"Export pesanan belum lengkap"**: pesanan yang sudah dikirim,
  selesai, atau batal di tanggal itu tidak ikut, jadi variasi yang terjual dan pesanan batal belum lengkap.
- **Produk dengan beberapa variasi** (mis. 50g, 85g, 150g) yang pesanannya belum ada diberi tanda **Belum
  pasti**: HPP-nya diambil dari rata-rata semua variasi, padahal belum tentu variasi itu yang laku. Label
  Stop/Lanjut-nya bisa salah. Pilih export pesanan, atau isi **HPP sementara** kalau kamu tahu variasi
  mana yang laku.
- **Produk baru yang belum punya HPP** (biasanya karena export pesanannya belum di-upload) muncul dengan
  label **Isi HPP** dan kolom **HPP sementara per barang**. Isi perkiraan modalnya, maka ROAS balik modal
  dan label Lanjut/Stop langsung muncul. Angka ini hanya dipakai di Cek cepat dan **diingat di browser
  ini** (untuk cek berikutnya), tidak masuk ke halaman HPP. Kosongkan kolomnya untuk menghapus. HPP resmi
  tetap diisi di halaman HPP setelah export pesanan di-upload.
  HPP sementara adalah **satu angka untuk semua variasi** produk itu. Kalau variasinya beda modal, lebih
  tepat isi HPP tiap variasi di halaman HPP lewat tautan di kartu, lalu kosongkan HPP sementaranya.
- **Angkanya cenderung terlalu bagus.** Pesanan batal dan retur biasanya baru kelihatan 1–2 minggu
  kemudian. Pakai untuk melihat arah, bukan untung akhir.
- Makin pendek periodenya, makin sering hasilnya **Belum cukup data**. Itu jawaban yang jujur: tunggu
  beberapa hari lagi.

#### Batas modal untuk data iklan toko lain (hanya di Profit Shopee)

Untuk membaca data iklan **toko lain** (mis. calon pelanggan) yang modalnya tidak kamu tahu. Di atas kotak
Cek cepat pilih **Batas modal (toko lain)**, lalu pilih file **data iklan (.csv)** dari toko itu.

- Per produk muncul **modal per barang paling tinggi** supaya iklan masih untung sesuai target (5%), dan
  batas **balik modal** (untung Rp0). Label: **Ada batas**, **Tipis** (bisa balik modal tapi target untung
  tidak mungkin), **Rugi** (potongan + iklan sudah lebih besar dari harga jual, rugi berapa pun modalnya),
  **Belum terjual**.
- **HPP, pesanan, dan potongan tokomu tidak dipakai.** Isi dua anggapan di atas sesuai toko yang dicek:
  **Potongan Shopee** (admin kategori + XTRA + biaya proses) dan **Batal + retur** (bawaan 10%, karena ROAS
  di Shopee ikut menghitung pesanan batal dan retur). Semua angka langsung berubah.
- Kalau seller memberi tahu modalnya, isi di kolom **Modal per barang**: muncul untung/rugi per barang dan
  total dari iklan itu. Isian ini tidak disimpan.
- Tombol **Salin untuk chat** / **Salin semua untuk chat** menyalin kalimat siap kirim, lengkap dengan
  anggapan potongan dan batal + retur yang dipakai.
- Export pesanan **tidak diterima** di mode ini, supaya pesanan toko lain tidak tersimpan ke tokomu. Data
  iklannya juga tidak disimpan.

**Bertanya lebih dalam ke Claude.** Di bawah daftar produk ada tombol **Download untuk Claude (.md)**.
File itu berisi ringkasan dan dua tabel per produk (hasil iklan: biaya, klik, ROAS, label; lalu untung & target ROAS: HPP, potongan, untung), cara
membaca tiap angka, peringatan bahwa data beberapa hari belum lengkap, dan beberapa pertanyaan pembuka.

Kalau **export pesanan dipilih di Cek cepat** (bersama data iklan, atau lewat tombol Pilih/Perbarui pesanan), file
.md juga berisi dua bagian, dihitung per pesanan (No. Pesanan) yang dibuat di periode iklan:
- **Pembatalan & retur**: jumlah pesanan, batal, retur, dan nilainya; penyebab batal per kelompok (**oleh
  penjual**, mis. telat kirim atau produk habis; **oleh pembeli**; **otomatis oleh sistem**, mis. belum dibayar);
  daftar pesanan yang batal karena penjual (bisa dicegah) dengan batas kirimnya; barang yang diretur; batal per
  produk; dan jumlah pesanan & batal per **metode pembayaran** (COD, SPayLater, ShopeePay, …).
- **Voucher & diskon**: total tiap sumber (voucher/diskon/paket diskon dari penjual atau Shopee, koin) dan
  persennya dari Subtotal Pesanan, plus voucher per produk. Kalau ada **voucher ditanggung penjual**, file
  menandainya karena itu mengurangi untung. Voucher yang ditulis ulang di tiap baris produk satu pesanan dihitung
  sekali.

Bagian ini dibaca dari file yang kamu pilih saat itu dan **tidak disimpan**. Metode pembayaran hanya dijumlah
per metode; nama, alamat, no. HP, dan username pembeli tidak dibaca. Kalau export pesanan tidak dipilih di Cek
cepat, file menulis bahwa bagian ini tidak tersedia.
Lampirkan file itu di chat Claude, lalu tanyakan apa saja, misalnya produk mana yang perlu diubah target
ROAS-nya.

- File dibuat di browser dan **tidak disimpan** di aplikasi. Tidak ada data pembeli di dalamnya.
- Isinya termasuk **HPP dan untung toko**. Bagikan hanya ke layanan yang kamu percaya.
- Kalau HPP sementara diubah, download lagi supaya filenya ikut angka terbaru.

### Melihat hasil

Pilih **Periode iklan**:
- satu periode (misalnya "1–31 Jul 2026 (1 bulan)"), atau
- **Gabungkan beberapa bulan…** → pilih bulan dari/sampai.

**Kenapa digabung?** Supaya penilaian lebih valid. Contoh: produk A di Juli baru diiklankan 1 hari
(belum ada penjualan), di Agustus sudah full. Kalau dilihat Juli saja, produk A "Data belum cukup".
Kalau digabung, produk A dinilai dari data Juli + Agustus.
- Di tampilan gabungan ada tabel **Per bulan** (biaya, omzet, ROAS, untung tiap bulan).
- Tiap kartu produk punya baris **Per bulan**, jadi kelihatan produk mana yang baru jalan sebentar.
- Yang ikut digabung hanya data iklan **1 bulan penuh** (data mingguan tidak ikut, supaya tidak
  dobel).

### Ringkasan iklan (paling atas)

Paling atas ada kalimat jawaban, mis. **"Juli 2026, iklan rugi Rp283 ribu"** dan berapa iklan yang
sebaiknya dimatikan. Di bawahnya rinciannya:

```
Biaya iklan                                   Rp…
Omzet dari iklan (versi Shopee)               Rp…
Omzet dari iklan tanpa batal & retur          Rp…   (ROAS nyata …)
Untung produk yang diiklankan (sebelum iklan) Rp…
Untung setelah iklan                          Rp…
```

**Untung setelah iklan** minus artinya iklan bulan itu lebih mahal daripada untung yang dihasilkan
produk-produk yang diiklankan.

### Kartu per produk

Hasil per produk bisa dilihat dalam dua bentuk. Pilih di tombol **Kartu / Daftar** di sebelah saringan
label (pilihan diingat di browser ini):

- **Kartu**: satu kartu lengkap per produk.
- **Daftar**: satu baris per produk berisi label, biaya iklan, terjual, ROAS nyata, dan untung setelah
  iklan (di HP hanya biaya iklan dan untung setelah iklan; terjual dan ROAS nyata ada di rincian).
  Cocok untuk membandingkan banyak produk sekaligus. Ketuk baris untuk membuka rinciannya (isi
  yang sama dengan kartu, termasuk saran).

Tiap kartu berisi:

| Baris | Artinya |
|---|---|
| **Biaya iklan** | Total biaya iklan produk ini (semua jenis iklan dijumlahkan) |
| **Terjual** | Terjual dari iklan, **sudah dikurangi pesanan batal dan barang retur** ("Shopee: …" = angka versi Shopee) |
| **ROAS nyata** | Omzet tanpa pesanan batal & retur ÷ biaya iklan |
| **Balik modal butuh ROAS** | Di bawah angka ini, iklan produk ini **rugi** |
| **Saran target ROAS di Shopee** | Angka untuk diisi di pengaturan iklan (GMV Max ROAS) supaya masih **untung 5%** setelah iklan. Sudah termasuk cadangan pesanan batal dan retur. |
| **Untung setelah iklan** | Untung produk ini dikurangi biaya iklannya |
| **Untung per barang (sebelum iklan)** | Harga jual − potongan Shopee − HPP |
| **Untung harga di bawah 20%** | Harga sekarang belum memberi untung 20%; ditampilkan harga yang dibutuhkan |
| **Saran** | Kalimat singkat apa yang sebaiknya dilakukan |

### Arti label

| Label | Artinya | Yang sebaiknya dilakukan |
|---|---|---|
| **Hero** | ROAS nyata jauh di atas saran (≥ 1,2× saran) dan sudah terjual minimal 3 | Pertahankan, budget boleh dinaikkan |
| **Aman** | ROAS nyata sudah sesuai target | Pertahankan |
| **ROAS terlalu kecil** | Sudah di atas balik modal, tapi untungnya belum sampai 5% | Naikkan target ROAS di Shopee ke angka saran, atau naikkan harga |
| **Takedown** | Iklan rugi: ROAS di bawah balik modal, atau biaya sudah habis tanpa penjualan, atau harga jual sudah rugi | Matikan iklan, atau naikkan harga |
| **Data belum cukup** | Terjual kurang dari 3, atau biaya masih kecil tanpa penjualan | Tunggu dulu |
| **HPP belum diisi** | Untung belum bisa dihitung | Isi HPP produk ini |

Produk yang **belum ada penjualan** dan biayanya masih kecil dikumpulkan di bagian bawah
("N produk lain belum ada penjualan").

Kalau tertulis **"tidak mungkin"** di saran target ROAS, artinya untung per barang terlalu tipis.
Iklan tidak akan bisa memberi untung 5% (atau ROAS yang dibutuhkan di atas 50). Solusinya
**naikkan harga**; harga yang dibutuhkan ditampilkan di kartu.

### Produk yang belum diiklankan: mana yang cocok dicoba?

Di bawah kartu iklan ada kotak **"N produk belum diiklankan, tapi untungnya cukup untuk diiklankan"**.
Isinya produk yang terjual di periode itu **tanpa iklan**. Butuh export pesanan periode yang sama.

Produk disarankan kalau:
- sudah laku minimal 3 tanpa iklan (batal & retur tidak dihitung),
- HPP sudah diisi,
- batal + retur tidak lebih dari 20%,
- target ROAS-nya (untuk untung 5% setelah iklan) **lebih kecil dari ROAS nyata iklan tokomu** di
  periode itu. Artinya, kalau iklannya sebagus rata-rata iklan tokomu, produk ini masih untung.

Urutannya: yang paling laku tanpa iklan di atas. Angka di kanan adalah **target ROAS minimal** untuk
diisi di Shopee saat membuat iklan baru: batas bawah supaya masih untung 5%. Makin tinggi angka yang
diisi, makin hemat iklannya dan makin besar untung per barang, tapi biasanya makin sedikit yang terjual.

Produk lain ada di **"N produk lain belum disarankan"**, masing-masing dengan alasannya (ROAS yang
dibutuhkan terlalu tinggi, untung terlalu tipis, banyak batal/retur, HPP kosong, atau baru laku sedikit).
Kalau alasannya **untung terlalu tipis**, masalahnya ada di harga, bukan di iklan: untung per barang
(sebelum iklan) dan harga jual untuk untung 20% ditampilkan, plus tombol ke **Simulasi Harga**.

**Penting:** ini hanya cek **untung**, bukan jaminan laku. Aplikasi tidak tahu berapa orang yang
melihat atau mengeklik produkmu. Mulai dengan budget kecil, lalu lihat hasilnya di halaman ini setelah
1–2 minggu (pakai **Cek cepat**).

### Dari mana angka-angkanya?

- **Potongan Shopee asli per produk.** Kalau laporan Excel "Sudah Dilepas" sudah di-upload, potongan
  tiap produk diambil langsung dari laporan itu (dicocokkan lewat Kode Produk di data iklan), minimal 3
  pesanan per produk di bulan iklan, atau ditambah 3 bulan sebelumnya. Kartu produk menulis "asli dari
  laporan penghasilan". Pesanan yang di-refund tidak ikut dihitung.
- **Kalau belum ada potongan asli**, potongan diambil dari laporan penghasilan periode itu (admin, gratis ongkir XTRA,
  biaya proses, voucher). Kalau belum ada, dipakai 3 bulan sebelumnya; kalau tidak ada juga,
  dipakai 15%. Itu **rata-rata seluruh toko**. Kalau kamu sudah mengisi biaya admin tiap produk
  (lihat "Kategori biaya admin" di Simulasi Harga), potongan tiap produk digeser sesuai admin-nya:
  produk berkategori admin tinggi dinilai lebih berat, yang rendah lebih ringan, dan totalnya
  tetap cocok dengan uang yang benar-benar cair. Produk yang belum diisi memakai rata-rata toko.
  Kartu produk menulis "disesuaikan admin produk ini" atau "rata-rata toko".
- **Tarif Gratis Ongkir XTRA baru** (mulai **1 Desember 2026**; Shopee Mall mulai **1 Januari 2027**).
  Untuk periode iklan sejak tanggal itu, potongan asli tiap produk dipisah: pesanan yang **dibuat sejak 1 Des**
  di laporan penghasilan dipakai sendiri (cukup **1 pesanan**). Biaya admin dan Gratis Ongkir XTRA dihitung
  sebagai persen dari **harga produk − voucher/diskon yang kamu tanggung**, sama seperti Shopee; biaya proses
  pesanan dari pesanan itu juga; biaya lain (voucher, ongkir, AMS) dari semua pesanan produk itu.
  Contoh: admin 9% + Rp1.250 per pesanan (±1,9% di harga Rp67.000) + XTRA 7,5% = potongan ±18,4%.
  Produk yang **belum punya pesanan sejak 1 Des** di laporan penghasilan:
  - **Kategori produknya sudah dipilih di Simulasi Harga**: potongan dari pesanan lamanya, tapi Gratis Ongkir
    XTRA lama diganti **persen XTRA kategori itu** (angka yang sama dengan di Simulasi, sudah dikurangi selisih
    tarif tokomu di Pengaturan hitungan). Biaya admin, biaya proses, dan biaya lain tetap dari pesanan lama.
    Ditandai **"(perkiraan dari kategori)"**.
  - **Kategori belum dipilih**: tarif lamanya apa adanya, ditandai **"(tarif baru belum terbaca)"**. Potongan
    sebenarnya bisa lebih besar, tapi aplikasi **tidak menambah angka rata-rata**. Pilih kategorinya di Simulasi
    Harga supaya XTRA barunya ikut dihitung.
  Begitu ada pesanan sejak 1 Des di laporan penghasilan, tarif asli itu yang dipakai, apa pun kategorinya. Upload
  laporan penghasilan terbaru supaya tarif aslinya terbaca. Produk tanpa potongan asli sama sekali ditandai
  **"(perkiraan)"**. Kotak "Tarif Gratis Ongkir XTRA baru" di halaman Iklan dan Cek cepat (dan file .md) menyebut
  produk mana yang sudah tarif asli, mana yang perkiraan dari kategori, mana yang masih tarif lama, dan mana yang
  perkiraan, lengkap dengan persen admin & XTRA tiap produk.
- **Harga jual** diambil dari export pesanan (rata-rata harga yang benar-benar terjual).
- **HPP** dari halaman HPP (rata-rata variasi, ditimbang sesuai jumlah terjual).
- **Target untung 5%** setelah iklan dan **target harga 20%** bisa diubah oleh pengelola aplikasi
  (`src/lib/adsMath.ts`).

---

## 9. Halaman Simulasi Harga

Dipakai **sebelum jualan produk baru atau sebelum ganti harga**. Isi beberapa angka (atau pilih
produk yang sudah pernah di-upload), hasilnya langsung keluar. Angka simulasi **tidak disimpan**;
kalau halaman ditutup, isinya hilang. Yang bisa disimpan hanya **% admin dan XTRA (termasuk kategorinya) per produk**
(lihat di bawah). Untuk **grup iklan** (beberapa produk dengan satu target ROAS), lihat bagian
"Grup iklan" di bawah.

Bedanya dengan halaman Iklan: halaman Iklan menilai yang **sudah terjadi** (dari data upload),
sedangkan Simulasi Harga menghitung **sebelum** terjadi. Potongan Shopee dihitung **per komponen**
(admin %, Gratis Ongkir XTRA %, dan biaya proses yang tetap per order), jadi lebih tepat untuk
memutuskan harga satu produk daripada rata-rata potongan di halaman Iklan.

**Akun uji coba: maksimal 10 produk.** Selama uji coba, Simulasi Harga bisa dipakai untuk 10 produk
berbeda, di Satu produk maupun Grup iklan. Satu produk dihitung sekali: mengubah harga, ROAS, atau biaya
produk yang sama **tidak** menambah hitungan, dan produk yang sudah pernah dicoba tetap bisa dibuka lagi.
Produk yang diketik sendiri dihitung per modal (HPP). Sisa jatah tertulis di atas kotak pilih produk.
Kalau jatah habis, hasil untuk produk baru tidak tampil (di Grup iklan, produk itu tidak ikut dihitung).
Butuh lebih? Minta tambahan jatah ke pengelola (lalu muat ulang halaman). Setelah berlangganan, batas ini
hilang.

### Cara pakai

1. Buka menu **Simulasi** (judul halamannya "Simulasi Harga"). Nama toko di judul mengikuti pilihan Toko pada menu.
2. **Pilih produk (opsional)**: ketik nama produk, lalu pilih variasinya. Lihat
   [Memakai produk yang sudah di-upload](#memakai-produk-yang-sudah-di-upload). Untuk produk baru
   yang belum pernah dijual, lewati saja.
3. Isi atau ubah kolom-kolomnya. Angka diperbarui setelah kolom ditinggalkan atau tombol Enter
   ditekan.

| Kolom | Isi | Bawaan |
|---|---|---|
| **HPP per unit jual** | Modal per 1 unit yang dijual di Shopee. Paket/bundling: HPP per paket. | – |
| **Harga jual** | Harga jual per unit/paket **setelah diskon dan voucher yang kamu tanggung** (Shopee menghitung biaya admin dan XTRA dari harga ini). **Kosongkan** untuk melihat saran harga dari modal (lihat di bawah). | – |
| **Kategori produk** | Ketik nama kategori atau jenis produk (mis. *sabun*), lalu pilih. Mengisi biaya admin dan XTRA sekaligus. | belum dipilih |
| **Biaya admin** | Dropdown: **Ikut kategori** (bisa dipilih setelah Kategori produk diisi), kategori buatan toko, atau **Isi sendiri** (muncul kolom persen, boleh pakai koma, mis. 8,25). | ikut kategori; kategori belum dipilih: Isi sendiri 8,25% |
| **Ikut Gratis Ongkir XTRA** | Centang kalau produk ikut program ini. Persennya mengikuti **Kategori produk** (lihat [Kategori produk: biaya admin & XTRA](#kategori-produk-biaya-admin--xtra)). Belum dipilih = dihitung seperti Perawatan & Kecantikan (9%, maks Rp60.000). | dicentang, kategori belum dipilih (9%) |
| **Dapat potongan XTRA pengguna iklan** | Muncul kalau ikut XTRA. Dicentang = syarat iklan Shopee terpenuhi, persen XTRA **1,5 poin lebih rendah** (mis. 9% jadi 7,5%). Hapus centang untuk melihat untung kalau syaratnya tidak terpenuhi (lihat *Dari mana selisih ini?* di [Kategori produk: biaya admin & XTRA](#kategori-produk-biaya-admin--xtra)). Hanya untuk coba-coba, tidak disimpan. Di **Grup iklan** centang ini ada di kotak *Biaya per order*. | dicentang kalau selisih tarif XTRA di Pengaturan hitungan 1,5 poin atau lebih |
| **Biaya tambahan** | Tombol **+ Tambah biaya lain** untuk biaya di luar daftar ini (mis. komisi affiliate, cashback, biaya layanan). Tiap baris diberi nama dan dipilih **%** (dari harga jual) atau **Rp** (per order). Diingat di browser ini untuk semua produk di toko itu; tidak ikut tombol *Simpan untuk produk ini*. Hanya di simulasi satu produk. | kosong |
| **Biaya proses pesanan** | Biaya tetap per order dari Shopee | Rp1.250 |
| **Packaging per order** | Bubble wrap, lakban, kardus, dll. per order | Rp0 |
| **ROAS realistis** | ROAS yang biasa didapat di iklan (lihat halaman Iklan) | 5,5 |
| **ROAS aktual** (opsional) | ROAS nyata iklan produk ini, kalau iklannya sudah jalan | kosong |

### Belum tahu mau jual berapa? (saran harga dari modal)

Untuk produk baru: isi **HPP** saja dan biarkan **Harga jual** kosong. Halaman langsung menjawab,
mis. **"Modal Rp5.000: jual minimal Rp11.000, isi target ROAS 4,78."**, dan menampilkan kartu
**Pilih harga jual**:

| Harga | Arti |
|---|---|
| **Balik modal setelah iklan** | Harga terendah yang tidak rugi kalau iklan mendapat ROAS realistis. Untungnya ±Rp0, jangan di bawah ini. |
| **Disarankan** | Harga terendah yang masih **untung 5% setelah iklan** di ROAS realistis. |
| **Untung 20% sebelum iklan** | Harga supaya untung 20% kalau tanpa iklan. |
| +10%, +20%, +50% | Beberapa harga di atasnya, untuk melihat seberapa longgar target ROAS-nya. |

Di setiap harga tertulis untung per order, **target ROAS yang diisi di Shopee**, dan untung/rugi
kalau iklan mendapat ROAS realistis. Tekan **Pakai** untuk memakai harga itu; rinciannya langsung
muncul seperti biasa. Semua harga dibulatkan ke atas ke Rp1.000.

Contoh modal Rp5.000 (admin 8,25%, ikut XTRA 9%, proses Rp1.250, ROAS realistis 5,5): Rp10.000 butuh
ROAS 6,56 (terlalu tinggi), **Rp11.000 cukup ROAS 4,78**, Rp13.000 cukup ROAS 3,37. Untuk barang
murah, biaya proses Rp1.250 per order terasa berat, jadi harganya biasanya perlu ±2× modal.

### Memakai produk yang sudah di-upload

Setelah produk dipilih, kolom-kolom ini terisi otomatis. Di bawah kolomnya tertulis asal angkanya
(↳ …):

| Kolom | Diambil dari |
|---|---|
| **HPP** | Halaman HPP. Kalau masih kosong, muncul peringatan dan tombol **Isi HPP**. |
| **Harga jual** | Harga per barang di **pesanan terakhir** variasi itu (pesanan batal tidak dihitung), beserta tanggalnya |
| **ROAS aktual** | **ROAS nyata** produk itu di data iklan **terbaru** (halaman Iklan). Kosong kalau produknya tidak diiklankan di periode itu. |
| **Biaya admin & XTRA** | Nilai yang pernah disimpan untuk produk ini (termasuk kategori XTRA dan ukuran khusus); kalau belum pernah, nilai bawaan (8,25%, ikut XTRA, kategori belum dipilih) |

Semua angka tetap **bisa diubah**. Contoh: ubah harga jual untuk melihat efeknya kalau harga
dinaikkan. Mengubah angka di sini tidak mengubah data di halaman lain.

**% admin dan XTRA tidak ada di file export Shopee**, jadi dipilih lewat **Kategori produk** (lihat
[Kategori produk: biaya admin & XTRA](#kategori-produk-biaya-admin--xtra)). Pilih sekali yang benar,
lalu tekan **Simpan untuk produk ini**. Nilainya tersimpan untuk **semua variasi**
produk itu dan dipakai lagi di semua perangkat dan semua akun.

**Kategori biaya admin (buatan toko, opsional).** Tarif standar Shopee sudah terisi dari Kategori
produk. Buat kategori sendiri hanya kalau tarif tokomu **berbeda** dari tabel Shopee, misalnya toko
yang dapat **insentif UMK 50%** (Perawatan Tubuh 8,25% → 4,125%) atau penjual **Shopee Mall**. Buka
**Kategori biaya admin** di bagian atas halaman Simulasi Harga, buat daftar kategori tokomu (mis.
"Skincare UMK" 4,125%), lalu pilihkan kategori untuk tiap produk di bagian "Kategori tiap produk".
Setelah itu:

- Di Simulasi, kategori buatan toko muncul di dropdown **Biaya admin** dan menang atas kategori produk.
- Kalau Shopee mengubah persen sebuah kategori, ubah satu kali di daftar: semua produk di kategori
  itu ikut, di Simulasi maupun di halaman Iklan.
- Menghapus kategori tidak menghapus produk: produk kembali ke isian manual dengan persen
  terakhirnya.

Tekan **Ganti / isi manual** untuk memilih produk lain atau mengisi semuanya sendiri.

### Kategori produk: biaya admin & XTRA

Di kolom **Kategori produk**, ketik nama kategori atau **jenis produk**, mis. *sabun*, *serum*, *kaos*,
lalu pilih dari daftar. Setiap pilihan menampilkan biaya admin dan XTRA-nya, mis. *Perawatan Tubuh ·
Sabun Mandi · admin 8,25% · XTRA 9%*. Satu pilihan mengisi **dua-duanya**:

- **Biaya admin** jadi dropdown: **Ikut kategori (8,25%)**, kategori buatan toko (kalau ada), atau
  **Isi sendiri** (muncul kolom persen). Tarifnya dari tabel Shopee sesuai **Jenis penjual** tokomu di
  **Akun → Pengaturan hitungan**: **Non-Star, Star, atau Star+** (tarifnya sama; contoh Perawatan Tubuh
  8,25%) atau **Shopee Mall** (Perawatan Tubuh 9,95%).
- **Gratis Ongkir XTRA** memakai persen kategori itu (lihat di bawah).
- **Shopee Mall** juga kena **Biaya Pembayaran 1,8%** dari harga jual (maks Rp50.000 per barang), semua
  kategori. Muncul sebagai baris sendiri di Rincian per order dan ikut dihitung di saran harga & Grup iklan.

Ikon ⓘ di samping kolom menjelaskan asal angkanya; arahkan kursor (laptop) atau ketuk (HP).
Di **Grup iklan**, setiap baris punya kolom Kategori produk yang sama; memilihnya mengisi Biaya admin
baris itu (tetap bisa diubah).

#### Biaya Gratis Ongkir XTRA per kategori

Sejak **1 Desember 2026** (penjual Non-Shopee Mall; Shopee Mall mulai **1 Januari 2027**) biaya
Gratis Ongkir XTRA **berbeda per kategori produk**, bukan lagi 4% untuk semua (aplikasi dulu memakai 4%):

- **Produk ukuran biasa**: 1,5% sampai 11% dari harga jual, **maks Rp60.000 per barang**.
- **Produk ukuran khusus**: 3,5% sampai 13%, **maks Rp80.000 per barang**.
- Contoh: semua sub kategori **Perawatan & Kecantikan** (Perawatan Wajah, Kosmetik, Parfum, dll.)
  **9%** (ukuran khusus 11%).

Cara pakai: pilih **Kategori produk** (di atas), lalu centang **Ikut Gratis Ongkir XTRA**; persennya
tertulis di sampingnya. Beberapa sub kategori punya lebih dari satu tarif; pilihannya diberi nama jenis
produk (mis. *Perawatan Diri: Hand Sanitizer*). Kalau produkmu **ukuran khusus**
(berat 5 kg atau lebih, atau panjang/lebar/tinggi 60 cm atau lebih, atau volume 20.000 cm³ atau lebih),
centang **Produk ukuran khusus**. Rincian per order langsung memakai persen dan batas yang benar,
begitu juga saran harga dari modal.

Pilih produk yang sudah di-upload lalu tekan **Simpan untuk produk ini**: kategori produk ikut tersimpan
untuk semua variasinya, dan halaman **Iklan** ikut memakai biaya admin & XTRA-nya untuk produk itu.

Tarif diambil dari Seller Centre → Pusat Edukasi Penjual, artikel *Kategori Produk Gratis Ongkir
XTRA* dan *Rincian Biaya Penjual Shopee per Kategori Produk*. Penjual **Shopee Mall** sampai 31 Desember 2026 masih memakai tarif XTRA lama (umumnya 3 poin lebih
rendah, maks Rp40.000 per barang), jadi hasilnya sedikit lebih tinggi dari kenyataan sampai tanggal itu.
Kalau mau tepat di bulan Desember, isi selisih tarif XTRA **3** di Pengaturan hitungan, lalu kembalikan ke
0 mulai 1 Januari 2027.

**Tarif di pesananmu lebih rendah dari tabel?** Bisa terjadi: ada toko yang dipotong lebih kecil dari
tabel Shopee (contoh: Perawatan Tubuh di tabel 9%, di pesanan 7,5%). Cek satu pesanan di Seller Centre →
**Pesanan Saya → Periksa Rincian → Informasi Pembayaran**: bagi **Biaya Gratis Ongkir XTRA** dengan harga
produknya (Rp5.400 ÷ Rp72.000 = 7,5%). Selisihnya dengan tabel (9 − 7,5 = **1,5**) diisi di **Akun →
Pengaturan hitungan → Tarif Gratis Ongkir XTRA tokomu lebih rendah dari tabel Shopee**. Semua kategori
di Simulasi dan halaman Iklan langsung ikut turun, dan di bawah pilihan kategori tertulis
"Tabel Shopee 9% − 1,5 poin". Produk yang kategorinya belum dipilih (perkiraan 9%) juga ikut dikurangi.

**Dari mana selisih ini?** Biasanya dari program Shopee **"Hemat Biaya Layanan s.d. 1,5% dengan Tingkatkan
Penggunaan Saldo Iklan"** (terlihat di Seller Centre): selama penggunaan saldo iklan minimal **4%** dari
penjualan, biaya layanan Gratis Ongkir XTRA tokomu lebih rendah. Artinya selisih ini **bisa hilang** kalau
iklan dikurangi di bawah batas itu, dan Gratis Ongkir XTRA **semua produk** (termasuk yang tidak diiklankan)
naik lagi. Selama selisih terisi, halaman **Iklan** dan **Cek cepat** menampilkan kotak **"Biaya iklan ±…% dari
penjualan toko"**: biaya iklan periode itu ÷ penjualan pesanan yang tidak batal, dibandingkan batas 4%, plus
batas biaya iklan terkecil supaya syaratnya tetap tercapai. Kotaknya kuning kalau sudah dekat batas (di bawah
5%) dan merah kalau di bawah 4%. Ini perkiraan; rumus dan periode penilaian Shopee tidak diketahui, angka resminya
ada di Seller Centre. File .md Cek cepat juga menulisnya di "Penting dibaca dulu", supaya saran mematikan
iklan memperhitungkan batas ini.

**Di Simulasi Harga** ada centang **Dapat potongan XTRA pengguna iklan (−1,5 poin)** (Satu produk: di bawah
*Ikut Gratis Ongkir XTRA*; Grup iklan: di kotak *Biaya per order*). Kalau selisih tarif tokomu 1,5 poin atau
lebih, centang ini otomatis tercentang, karena selisih itu sudah termasuk potongan iklan (tidak dihitung dua
kali). Hapus centangnya untuk melihat harga dan target ROAS kalau syarat iklan **tidak** terpenuhi: XTRA naik
1,5 poin. Toko yang belum dapat potongan bisa mencentangnya untuk melihat untungnya kalau syarat terpenuhi.
Perubahan centang di Simulasi tidak disimpan; halaman Iklan tetap memakai selisih tersimpan.

**Tidak perlu menghitung sendiri:** kalau laporan penghasilan yang di-upload sudah berisi minimal 3 pesanan
sejak 1 Des 2026 dari produk yang kategorinya sudah dipilih, aplikasi membandingkan XTRA asli pesanan itu
dengan tabel Shopee. Kalau selisihnya seragam dan berbeda dari yang tersimpan, muncul kotak **"Pesananmu
dipotong Gratis Ongkir XTRA 7,5%, tabel Shopee 9%"** dengan tombol **Pakai selisih 1,5 poin** (di halaman
Iklan, Cek cepat, dan Akun → Pengaturan hitungan). Tidak ada yang berubah sebelum tombol ditekan; setelah
ditekan, angka di halaman itu langsung dihitung ulang. Kalau pesananmu ternyata dipotong sesuai tabel
padahal selisih masih terisi, tombolnya **Kembalikan selisih ke 0**. Produk yang kategorinya belum dipilih
tidak ikut dibandingkan, karena tabelnya belum diketahui.

**Kategori belum dipilih** dihitung seperti **Perawatan & Kecantikan** (tabel 9%, ukuran khusus 11%, maks
Rp60.000/Rp80.000), kira-kira tengah tabel Shopee. Kalau produkmu di kategori lain, pilih kategorinya supaya
tepat: misalnya Handphone hanya 1,5% dan Kamera 5%, sedangkan Aksesoris Rambut 11%.

### Rincian per order (nota)

```
  Harga jual                    Rp…
− Biaya admin                   Rp…   (admin % × harga jual)
− Biaya proses pesanan          Rp…   (tetap per order)
− Gratis Ongkir XTRA            Rp…   (% kategori × harga jual, maks Rp60.000/Rp80.000 per barang, kalau ikut)
− Biaya tambahan (kalau ada)    Rp…   (satu baris per biaya, % × harga jual atau Rp per order)
− Packaging                     Rp…
= Penghasilan                   Rp…   (uang cair per order, setelah packaging)
− HPP                           Rp…
= UNTUNG PER ORDER              Rp…   (dan % dari harga jual, sebelum iklan)
```

Kalau untungnya minus, muncul tulisan **"Harga ini sudah rugi tanpa iklan"**. Artinya harga jual
harus dinaikkan dulu, belum usah memikirkan iklan.

### Hasil

| Angka | Artinya |
|---|---|
| **Balik modal butuh ROAS** | ROAS minimum supaya iklan tidak rugi (harga jual ÷ untung per order). Di bawah angka ini, setiap order dari iklan rugi. |
| **Saran target ROAS di Shopee** | Angka untuk diisi di pengaturan iklan supaya masih **untung 5%** dari harga jual setelah iklan. Rumusnya sama dengan halaman Iklan, tapi **tanpa cadangan pesanan batal** (simulasi tidak punya data batal), jadi sebaiknya diisi sedikit lebih tinggi. |
| **Harga minimum balik modal di ROAS …** | Harga jual terendah supaya iklan dengan **ROAS realistis** tidak rugi. Kalau harga sekarang di bawah ini, iklan hampir pasti rugi. |
| **Harga untuk untung 5% setelah iklan** | Harga jual supaya, dengan ROAS realistis, masih untung 5% setelah biaya iklan. |
| **Harga untuk untung 20%** | Harga jual supaya untung 20% (sebelum iklan). |

- Semua saran harga **dibulatkan ke atas ke Rp1.000**; angka persisnya tertulis kecil di bawahnya.
- Kalau tertulis **"tidak mungkin, untung per barang terlalu tipis"**: potongan Shopee dan biaya
  iklan sudah terlalu besar dibanding harga, jadi berapa pun harganya target itu tidak tercapai
  dengan ROAS tersebut (atau ROAS yang dibutuhkan di atas 50).

### Kalau ROAS aktual diisi

Muncul kotak dengan stiker **IKLAN UNTUNG** (hijau) atau **IKLAN RUGI** (merah) dan rupiahnya per order:

- **Biaya iklan per order** = harga jual ÷ ROAS aktual
- **Untung setelah iklan** = untung per order − biaya iklan per order

Contoh: HPP Rp46.668, harga Rp65.000, admin 8,25%, ikut XTRA 9%, ROAS aktual 6,94:
- untung per order ±Rp5.870;
- biaya iklan per order ±Rp9.366;
- jadi **iklan rugi ±Rp3.496 per order**. Balik modal butuh ROAS 11,07, sedangkan ROAS aktual baru 6,94.

### Grup iklan (beberapa produk, satu target ROAS)

Di Shopee, beberapa produk bisa dijadikan **satu grup iklan dengan satu target ROAS**. Pilih tab
**"Grup iklan (beberapa produk)"** di atas halaman Simulasi untuk menghitung target ROAS yang
diisi di Shopee untuk grup itu. Grup **tidak disimpan**; pilih produknya lagi setiap kali.

**Cara pakai:**
1. Ketik nama produk, lalu pilih. Harga jual, HPP, dan jumlah terjual terisi otomatis dari bulan
   pesanan terbaru yang sudah di-upload (harga & HPP = rata-rata variasi yang terjual). Semua angka
   bisa diubah.
2. Produk yang **belum pernah terjual** (produk baru): pilih **"+ Produk baru (belum ada di data)"**,
   lalu isi nama, harga jual, dan HPP-nya. Kolom **Terjual / bulan** boleh dikosongkan.
3. Biaya proses pesanan, packaging, dan ROAS realistis di kanan berlaku untuk semua produk di grup.

**Dua target yang dihitung:**

| Target | Artinya | Kapan dipakai |
|---|---|---|
| **Sesuai porsi penjualan** | Grup secara keseluruhan untung 5% setelah iklan, kalau porsi penjualannya seperti kolom "Terjual / bulan". Lebih rendah, jadi iklan lebih leluasa. | Semua produk sudah punya data penjualan. |
| **Aman untuk semua produk** | Setiap produk tetap untung 5% setelah iklan, berapa pun porsinya. Sama dengan target produk yang untungnya paling tipis. | Ada produk baru / porsinya belum diketahui. |

Kalimat besar di atas ("Isi target ROAS grup: …") sudah memilihkan salah satunya. Di bawahnya
tertulis produk mana yang **menentukan target aman** dan berapa targetnya kalau produk itu
dipisah ke grup/iklan sendiri.

**Kenapa ada produk yang ditandai merah?** Dengan satu ROAS untuk semua produk, produk yang
untungnya tipis bisa rugi walaupun grupnya untung. Di tiap produk tertulis untung/rugi per order
di ROAS grup. Pilihannya: pisahkan produk itu ke grup lain, naikkan harganya, atau pakai target
aman.

> Kalau target grup jauh di atas ROAS realistis, Shopee akan menahan belanja iklan supaya target
> tercapai, jadi iklan grup jarang tampil. Biasanya itu tanda ada produk yang untungnya terlalu tipis
> untuk ikut grup.

---

## 10. Pertanyaan yang sering muncul

**Upload file yang sama dua kali, apakah dobel?**
Tidak. Pesanan, penghasilan, dan data iklan dikenali dan diperbarui, tidak ditambah lagi.

**Akun uji coba: kenapa laporan bulan lain ditolak?**
Uji coba (7 hari) bisa menyimpan data 1 bulan dan Simulasi Harga untuk 10 produk; Cek cepat di halaman Iklan
khusus pelanggan berlangganan (lihat
[Halaman Upload](#4-halaman-upload) dan [Simulasi Harga](#9-halaman-simulasi-harga)). Data yang sudah
tersimpan tetap aman. Setelah berlangganan, bulan lain bisa langsung di-upload.

**Kenapa "Barang terjual" di Rekap lebih sedikit dari jumlah barang yang dipesan bulan itu?**
Rekap hanya menghitung barang yang **selesai dan uangnya cair** di bulan itu. Barang yang batal,
masih dikirim, retur, atau baru selesai bulan depan tidak ikut. Klik **ⓘ Kenapa …?** untuk
rinciannya. Semua pesanan yang dibuat bulan itu bisa dilihat di tab **Semua pesanan**.

**Paket grosir (mis. 6PCS) dihitung berapa?**
Shopee menghitung 1 paket = 1 barang. Jadi HPP diisi **per paket**, dan "Barang terjual" menghitung
paketnya, bukan pcs di dalamnya.

**Status "Ada uang cair dari pesanan yang belum di-upload", padahal sudah upload?**
Lihat daftar nomor pesanan di bawah status itu (Rekap → bulannya); aplikasi menyebut langkahnya:
- **"statusnya belum Selesai"**: export pesanan di-download waktu pesanan itu masih dikirim. Download
  ulang export pesanan terbaru (status **Semua**) lalu upload lagi; datanya tidak akan dobel.
- **"tidak ada di export pesanan"**: pesanan itu dibuat di bulan lain. 6 angka pertama nomor pesanan
  adalah tanggal pesanan dibuat (TTBBHH, mis. 260928… = 28 September 2026); aplikasi menyebut bulan
  export yang perlu di-upload.

Kalau uangnya hanya cair 1–2 hari setelah pesanan selesai, aplikasi sudah mengenalinya otomatis dan
tidak dianggap kurang. Data iklan tidak berpengaruh ke status ini.

**Ada "refund sudah dipotong" di nota.**
Itu pengembalian dana ke pembeli yang dipotong Shopee dari uang cair. Sudah ikut dihitung; tidak
menghalangi status final.

**Ada "penyesuaian" di nota.**
Biaya penyesuaian dari laporan penghasilan (mis. kompensasi barang hilang). Sudah ikut dihitung
sebagai uang masuk.

**Bisa upload data iklan Juli–September dalam 1 file lalu dipecah per bulan?**
Tidak bisa. File Shopee untuk periode panjang hanya berisi total, tanpa rincian per bulan. File
seperti itu tetap bisa di-upload untuk analisis gabungan, tapi Biaya per bulan tidak terisi.
Disarankan download per bulan lalu upload semuanya sekaligus.

**ROAS di laporan Shopee bagus, kenapa di aplikasi labelnya Takedown?**
Dua alasan:
1. Shopee ikut menghitung pesanan yang batal dan barang yang diretur, jadi ROAS versi Shopee lebih tinggi dari kenyataan.
2. ROAS "bagus" tergantung untung per barang. Produk dengan untung tipis butuh ROAS sangat tinggi
   supaya tidak rugi. Lihat baris **Balik modal butuh ROAS** di kartu produk.

**Salah upload ke toko lain?**
Hubungi pengelola aplikasi untuk menghapus datanya. Untuk mencegahnya, selalu cek nama toko di bar atas
sebelum upload. Kotak data iklan di halaman Upload juga memberi peringatan kalau tokonya terlihat beda.

**Mau mulai dari nol lagi (data toko dikosongkan)?**
Minta ke pengelola aplikasi. Pengelola bisa mengosongkan export pesanan, laporan penghasilan, produk & HPP,
biaya, dan data iklan tokomu sekaligus. **Nama toko, akun, password, dan masa langganan tidak berubah.** Setelah
itu panduan 3 langkah (Upload → HPP → Lihat hasil) muncul lagi di Rekap. Data yang sudah dikosongkan tidak bisa
dikembalikan.

**Apakah data pembeli tersimpan?**
Tidak. Nama, alamat, no. HP, username, catatan, dan no. resi pembeli **tidak pernah dibaca maupun
disimpan**. File dibaca langsung di browser.

---

## 11. Kamus istilah

| Istilah | Artinya |
|---|---|
| **HPP** | Harga pokok / modal per barang |
| **Uang cair / dana dilepas** | Uang pesanan yang sudah masuk ke saldo penjual |
| **Potongan Shopee** | Biaya admin, biaya proses pesanan, Gratis Ongkir XTRA, voucher, dll. |
| **Omzet** | Total harga jual barang |
| **ROAS** | Omzet ÷ biaya iklan. ROAS 10 = biaya iklan Rp1.000 menghasilkan omzet Rp10.000 |
| **ROAS nyata** | ROAS setelah pesanan batal dan retur dikurangi |
| **Balik modal (BEP)** | Titik di mana iklan tidak untung dan tidak rugi |
| **Takedown** | Matikan iklan produk itu |
| **Hero** | Produk yang iklannya paling menghasilkan |
| **Angka final** | Semua data bulan itu lengkap; untung bersih adalah angka pasti |

---

## 12. Akun dan pengaturan hitungan

Buka lewat ikon orang di pojok kanan atas.

**Daftar uji coba lewat link.** Kalau kamu menerima link uji coba dari pengelola, buka link itu, isi
**email**, **buat password** sendiri, **no HP (WhatsApp)**, dan pilih dari mana kamu tahu aplikasi ini, lalu tekan **Mulai uji coba 7 hari**. Akunmu langsung jadi dan
aplikasi langsung terbuka. Simpan password-nya: dipakai untuk masuk lagi nanti (di perangkat lain juga).
Kalau muncul "link tidak berlaku" atau "kuota habis", minta link baru ke pengelola. Email yang sudah
punya akun tidak bisa daftar lagi; pakai **Masuk**. No HP hanya dipakai pengelola untuk menghubungimu soal uji coba
dan bantuan.

**Login pertama: nama toko.** Kalau akunmu dibuat tanpa nama toko, aplikasi menanyakan **nama tokomu di
Shopee** saat pertama login. Tulis persis seperti di Seller Centre: nama ini dicocokkan dengan laporan
yang kamu upload. Hanya bisa diisi sekali; kalau salah, hubungi admin.

### Pengaturan hitungan (per toko)

Lima pengaturan yang sebelumnya sama untuk semua toko. Sekarang tiap toko boleh punya sendiri:

| Pengaturan | Artinya | Bawaan |
|---|---|---|
| **Jenis penjual** | **Non-Star, Star, atau Star+**, atau **Shopee Mall**. Menentukan tabel biaya admin per kategori produk; Shopee Mall juga kena Biaya Pembayaran 1,8% (maks Rp50.000 per barang). Dipakai Simulasi Harga dan halaman Iklan | Non-Star, Star, atau Star+ |
| **Target untung setelah iklan** | Untung yang kamu inginkan dari harga jual setelah dikurangi potongan Shopee, modal, dan iklan. Menentukan saran target ROAS (Simulasi Harga) dan label Hero / Aman / ROAS terlalu kecil / Takedown di halaman Iklan | 5% |
| **Target untung harga jual** | Untung yang kamu inginkan dari harga jual sebelum iklan. Menentukan saran harga; produk yang untungnya di bawah angka ini diberi saran menaikkan harga | 20% |
| **Barang retur yang bisa dijual lagi** | 100% = barang retur kembali ke stok (modalnya tidak hilang). 0% = seluruh modal barang retur dihitung sebagai kerugian | 100% |
| **Tarif Gratis Ongkir XTRA tokomu lebih rendah dari tabel Shopee** | Dalam poin persen, untuk toko yang di pesanannya dipotong lebih kecil dari tabel XTRA Shopee (lihat [Biaya Gratis Ongkir XTRA per kategori](#kategori-produk-biaya-admin--xtra)). Contoh tabel 9%, pesanan 7,5% → isi 1,5. Dipakai Simulasi Harga dan halaman Iklan. Aplikasi menawarkan angkanya (tombol **Pakai selisih …**) kalau laporan penghasilan sudah punya pesanan sejak 1 Des | 0 |

Contoh: kalau margin produkmu memang tipis (mis. 12%), target 5% setelah iklan akan membuat hampir
semua iklan berlabel "ROAS terlalu kecil". Turunkan targetnya ke 2–3% supaya label mencerminkan
kenyataan tokomu.

Yang perlu diingat:

- Kolom yang dikosongkan kembali ke angka bawaan. Tombol **Kembalikan ke bawaan** mengisi semuanya.
- Target hanya mengubah **saran dan label**, bukan uang yang sebenarnya diterima.
- Pengaturan **retur** mengubah angka Rekap, dan berlaku untuk **semua bulan** (bulan lama ikut
  dihitung ulang). Harga jual dan HPP yang tersimpan tidak berubah.
- Kalau langganan habis, pengaturan hanya bisa dilihat.

### Ganti password

Dijelaskan di banner kuning bagian atas selama kamu masih memakai password dari pengelola. Selama
password itu belum diganti, kartu **Ganti password** tampil paling atas di halaman Akun.

### Lupa password

Di halaman login, tekan **Lupa password?**. WhatsApp ke pengelola terbuka dengan pesan yang sudah
berisi emailmu. Pengelola membuatkan password baru (password lama tidak bisa dilihat siapa pun, termasuk
pengelola) dan mengirimkannya lewat WhatsApp. Setelah login dengan password baru itu, banner kuning muncul
lagi: ganti password-nya sendiri di halaman **Akun**. Akunmu juga otomatis keluar dari perangkat lain.

### Data saya

Data tokomu adalah milikmu. Di halaman Akun, **Minta salinan data** dan **Minta hapus data & akun**
membuka WhatsApp ke pengelola dengan pesan yang sudah berisi akun dan tokomu. Pengelola memprosesnya
secara manual setelah memastikan permintaan itu benar dari pemilik akun. Penghapusan tidak bisa
dibatalkan, jadi minta salinan dulu kalau kamu masih membutuhkan datanya.

**Catatan pemakaian.** Aplikasi mencatat **kapan** kamu masuk, berhasil upload, dan membuka Rekap, supaya
pengelola tahu bagian mana yang sudah dicoba dan bisa membantu kalau kamu tersendat. Yang dicatat hanya nama
kegiatan dan waktunya; isi laporan, angka untung, produk, dan data pembeli **tidak** ikut dicatat. Catatan
ini ikut di salinan data dan ikut terhapus saat data dihapus.

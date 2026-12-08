# CONTEXT — Profit Shopee / HitungCuan

Ringkasan proyek untuk siapa pun yang melanjutkan pengembangan (developer atau asisten AI). Baca ini
dulu sebelum mengubah kode. Untuk **pemakai aplikasi**: [PANDUAN.md](PANDUAN.md). Untuk **setup**
(Supabase, akun, deploy, migration): [README.md](README.md). Untuk **operasional** (ekspor/hapus data
toko, pantau error): [OPERASI.md](OPERASI.md). Fakta produk: [PRODUCT.md](PRODUCT.md). Sistem desain:
[DESIGN.md](DESIGN.md).

Terakhir diperbarui: 7 Desember 2026 (potongan iklan per produk dari pesanan bertarif XTRA baru; file .md Cek cepat: pembatalan & retur, voucher & diskon).

---

## 1. Aplikasi ini apa

Web app yang mengubah file export Shopee menjadi keputusan: **untung bersih per bulan dan per
produk**, iklan mana yang rugi, dan harga/target ROAS yang masih untung. Satu kode, dua deploy
(`VITE_APP_NAME`):

1. **Profit Shopee** (keluarga): 3 akun, 2 toko kosmetik (**Harel Beauty**, **Oraiste Beauty House**),
   semua akun melihat kedua toko, tanpa langganan.
2. **HitungCuan** (banyak pelanggan): penjual Shopee kecil, tiap akun hanya melihat tokonya sendiri,
   langganan per toko (`stores.active_until`). Toko yang langganannya habis = **baca saja**.

Pemakai **bukan orang teknis**, terutama di **laptop**; HP/iPad harus tetap jalan. Pengelola membuat
**link uji coba** di halaman **Pengelola** (`#/pengelola`, hanya akun di `platform_admins`); calon pelanggan
yang membuka link (`#/coba?kode=…`) membuat akun uji cobanya sendiri (email + password). Akun berlangganan
tetap dibuat pengelola. Pengelola juga memperpanjang langganan dan jadi kontak bantuan (WhatsApp,
`VITE_SUPPORT_WA`). Tidak ada daftar tanpa link, pembayaran, atau reset password mandiri: "Lupa password?" membuka WhatsApp, lalu pengelola menjalankan
`admin_reset_password` (OPERASI.md). Password asli tidak pernah bisa dibaca (hanya hash bcrypt).

Pertanyaan yang dijawab:
1. Bulan ini untung berapa, dan kenapa? (Rekap)
2. Iklan mana yang dimatikan, dipertahankan, atau diubah target ROAS-nya? (Iklan)
3. Sebelum jualan / ganti harga: jual berapa, target ROAS berapa? (Simulasi Harga)

```
Untung bersih = Uang masuk dari Shopee (dana dilepas + penyesuaian) − Modal (qty terjual × HPP) − Biaya
```

## 2. Aturan wajib (jangan dilanggar)

- **Bahasa Indonesia** sederhana untuk semua teks aplikasi dan dokumen pemakai.
- **Privasi pembeli**: nama, alamat, no. HP, username, catatan pembeli, no. resi, metode bayar
  **tidak pernah dibaca maupun disimpan**. Satu pengecualian (keputusan pemilik 7 Des 2026): **Metode Pembayaran**
  dibaca di Cek cepat dari export pesanan yang dipilih saat itu, **hanya untuk dijumlah per metode** di file .md
  (`src/lib/parsers/orderInsights.ts`), tidak disimpan dan tidak ditulis per pesanan. Username tetap tidak dibaca. Daftar kolom pesanan di `BUYER_PRIVATE_COLUMNS`
  (`src/lib/shopeeColumns.ts`, ada test-nya). Parser penghasilan Excel juga tidak membaca kolom pembeli
  (ada test-nya).
- **File Shopee asli** hanya di `sample-data/` (gitignored). Jangan di-commit atau disalin. `*.xlsx` /
  `*.csv` di-gitignore kecuali `tests/fixtures/` (isinya DUMMY). Test yang butuh file palsu sebaiknya
  membuat workbook di dalam test (lihat `tests/incomeXlsx.test.ts`).
- **Pemisahan toko**: semua tabel pakai RLS. Anggota toko boleh **membaca** (`is_store_member`),
  **menulis** hanya kalau langganan aktif (`is_store_active`). View wajib `security_invoker = true`.
  Tabel/view baru yang punya `store_id` harus ditambahkan ke `supabase/uji-pemisahan-toko.sql` dan
  `scripts/check-tenant-isolation.mjs`, serta ke `admin_export_store` / `admin_delete_store`.
- **Halaman Pengelola** hanya untuk akun di `platform_admins` (diisi lewat SQL Editor dengan
  `admin_set_platform_admin`). Fungsinya `security definer` dan **wajib** menolak akun lain
  (`is_platform_admin()`); halaman itu menampilkan data akun (email, tanggal, login terakhir), **tidak
  pernah** isi toko pelanggan. Fungsi `security definer` baru yang bisa dipanggil aplikasi harus
  ditambahkan ke daftar pengecualian dan diuji di `uji-pemisahan-toko.sql` + `check-tenant-isolation.mjs`.
  Satu-satunya pintu **tanpa login** yang membuat data: `claim_trial_link` (hanya dengan kode link yang
  benar, kuota & masa berlaku dicek di database, toko yang dibuat selalu uji coba).
- **Perubahan database** hanya lewat file SQL **baru** di `supabase/migrations/` (aman diulang, tidak
  menghapus data). Pemilik menjalankannya **manual** di SQL Editor Supabase, jadi setiap fitur yang
  butuh SQL **harus disebutkan jelas**, termasuk urutannya terhadap deploy, dan dicatat di README.
- **Upload ulang file yang sama harus aman** (upsert / ganti per periode, tidak dobel).
- **HPP dikunci saat item menjadi Selesai** (`hpp_snapshot`); mengubah HPP tidak mengubah bulan yang
  tersimpan kecuali lewat **Hitung ulang HPP** (HPP yang masih kosong diisi otomatis saat buka Rekap).
- **Untung bersih bulanan (`monthly_recap`) jangan diubah diam-diam**: perubahan rumus = keputusan
  pemilik.
- Setiap perubahan: `npm test` dan `npm run build` harus lulus.

## 3. Stack & deploy

- React 19 + Vite + TypeScript + Tailwind CSS v4 (token di `@theme`, `src/index.css`).
- Supabase (Postgres + Auth + RLS). Aplikasi hanya pakai `VITE_SUPABASE_URL` dan
  `VITE_SUPABASE_ANON_KEY`. **Jangan** pakai service_role.
- File dibaca **di browser**: SheetJS (`xlsx`, versi di `vendor/`) untuk export pesanan dan penghasilan
  Excel, pdf.js untuk penghasilan PDF, parser CSV sendiri untuk iklan. File asli tidak di-upload.
- Vitest untuk test. Tidak ada library chart/UI tambahan.
- Deploy: **Cloudflare Workers Builds** (static assets, `wrangler.jsonc`). Build menulis
  `dist/_headers` (CSP, anti-iframe, HSTS). README masih menjelaskan Vercel juga; keduanya bisa.
- Branch: `main` = production. `multi-tenant` = branch kerja HitungCuan, masuk ke `main` lewat PR.
- Navigasi pakai hash (`#/rekap`, `#/iklan?cek=1`, …), lihat `src/lib/router.ts`.

## 4. Struktur kode

```
supabase/migrations/        Skema, RLS, fungsi simpan, view rekap (urut nama file)
supabase/uji-pemisahan-toko.sql  Uji pemisahan toko langsung di SQL Editor (semua harus LULUS)
scripts/check-tenant-isolation.mjs  Uji yang sama lewat API dengan 2 akun tes
src/lib/shopeeColumns.ts    SATU-SATUNYA tempat nama kolom/label file Shopee (pesanan, PDF, Excel penghasilan, CSV iklan)
src/lib/parsers/            orders.ts (xlsx pesanan), orderInsights.ts (batal/voucher, Cek cepat saja), income.ts + incomeFile.ts + pdfText.ts (PDF),
                            incomeXlsx.ts (Excel "Sudah Dilepas"), ads.ts (csv), common.ts
src/lib/api.ts              Semua query Supabase
src/lib/monthStatus.ts      Status bulan "Angka final / Belum lengkap"
src/lib/recapMath.ts        Hitungan Rekap: perkiraan/untung pesanan, rincian omzet (incomeBreakdown),
                            untung per produk (productRows/sortProducts), diagnosa Bab 1 (recapInsights)
src/lib/adsMath.ts          Iklan per produk, potongan asli per Kode Produk, simulasi harga, grup iklan
src/lib/adCandidates.ts     Calon iklan: produk terjual yang belum diiklankan, apakah untungnya cukup untuk diiklankan
src/lib/adsLoad.ts          Memuat data untuk analisis iklan (halaman Iklan, Cek cepat, bab Iklan di Rekap)
src/lib/adsQuickExport.ts   Label Cek cepat + file .md hasil Cek cepat untuk dibagikan ke Claude
src/lib/productFees.ts      Potongan asli per produk dari laporan penghasilan, tarif XTRA lama & baru dipisah
src/lib/adUsage.ts          Biaya iklan ÷ penjualan toko vs syarat 4% diskon XTRA (komponen AdUsageNote, baris .md)
src/lib/xtraDiscountSuggest.ts  Saran selisih tarif XTRA toko dari XTRA asli pesanan sejak tarif baru vs tabel kategori
src/lib/orderInsights.ts    Bagian Pembatalan & retur, Voucher & diskon di file .md Cek cepat (parser: parsers/orderInsights.ts)
src/lib/hppLimit.ts         Batas modal dari data iklan saja (mode Cek cepat untuk toko lain, hanya Profit Shopee)
src/lib/recapExport.ts      Angka Bab 1–2 Rekap (recapSummary, dipakai halaman & file) + file .md rekap (termasuk iklan & semua pesanan)
src/lib/feeCategories.ts    Kategori biaya admin per toko
src/lib/storeSettings.ts    Pengaturan hitungan per toko (target untung, retur)
src/lib/trialLinks.ts       Link uji coba: alamat #/coba?kode=…, cek isian daftar, teks undangan, ringkasan link
src/lib/trialAccounts.ts    Halaman Pengelola: password acak, tanggal bawaan (7 hari), cek isian, teks WhatsApp, status pelanggan
src/lib/storeReset.ts       Reset data toko (Pelanggan): cek nama konfirmasi, kalimat hasil
src/lib/activity.ts         Catatan aktivitas: tahap (belum dipakai → sudah bayar), rincian untuk Pelanggan, sumber link
src/lib/onboarding.ts       Panduan pengguna baru (Upload → HPP → Lihat hasil): langkah dari data toko + tanda kecil di localStorage
src/components/Onboarding.tsx  Hook useOnboarding (dimuat di App), panduan lengkap di Rekap, baris langkah di Upload & HPP
src/lib/trialLimits.ts      Batas uji coba: bulan yang diisi upload, cek 1 bulan, kunci jatah simulasi per produk, pesan
src/components/trialSim.tsx Hook jatah simulasi uji coba (Satu produk & Grup iklan) + pesan jatah habis
src/lib/errors.ts           Pesan error ramah + petunjuk migration yang belum dijalankan (untuk pengelola)
src/lib/format.ts           Format Rupiah/angka/bulan (formatRupiahShort = "Rp2,78 juta", dibulatkan ke bawah)
src/pages/                  Login, Daftar (SignupPage, dari link uji coba), Upload, HPP, Biaya, Rekap, Iklan (+ AdsQuickCheck), Simulasi (+ AdGroupSim), Akun, Pengelola (OperatorPage)
src/components/             ui.tsx, pickers.tsx, icons.tsx, motion.tsx, adsUpload.tsx, MonthlyReminder.tsx, download.ts (unduh file di browser)
tests/                      Test Vitest; *.local.test.ts memakai file asli di sample-data/ (dilewati kalau tidak ada)
```

Fungsi hitungan dibuat **murni** (tanpa Supabase) di `src/lib/*` supaya bisa dites; halaman hanya
memuat data dan menampilkan.

## 5. Data & database

Migration (jalankan berurutan; file baru ditandai):

| File | Isi |
|---|---|
| `20260930000000_init.sql` | Toko, produk, order_items, income (per tanggal cair), expenses; RLS; view rekap |
| `20261004000000_income_adjustments.sql` | Biaya penyesuaian dari laporan penghasilan |
| `20261005000000_all_order_statuses.sql` | Semua status pesanan (selesai/proses/batal) + "Pesanan masuk" |
| `20261006000000_ads.sql` | Laporan & baris data iklan |
| `20261007000000_product_fee_settings.sql` | `admin_pct` & `xtra` per produk |
| **`20261201020000_store_seller_type.sql`** | `store_settings.seller_type` (`non_mall` / `mall`, null = non_mall): tabel admin per kategori & Biaya Pembayaran Mall. Boleh sebelum/sesudah deploy: tanpa SQL ini semua toko Non-Mall, menyimpan Shopee Mall ditolak dengan petunjuk SQL |
| **`20261201010000_store_xtra_discount.sql`** | `store_settings.xtra_discount_pct` (0–10 poin persen): tarif XTRA toko lebih rendah dari tabel Shopee, berlaku untuk semua kategori XTRA, termasuk bawaan 9% kalau kategori belum dipilih. Boleh sebelum/sesudah deploy: tanpa SQL ini selisih = 0, dan menyimpan selisih ≠ 0 ditolak dengan petunjuk SQL |
| **`20261201000000_product_xtra_category.sql`** | `products.xtra_category` (kunci kategori produk Shopee dari `src/lib/shopeeCategories.ts`, untuk admin & XTRA) & `products.xtra_large` (ukuran khusus). Kolom di tabel yang sudah ada: RLS, ekspor & hapus ikut. Boleh sebelum/sesudah deploy: tanpa SQL ini dropdown tetap menghitung, kategorinya saja tidak disimpan |
| `20261012000000_multi_tenant.sql` | `store_members`, `active_until`, RLS per toko |
| `20261013000000_read_only_when_expired.sql` | Baca saja kalau langganan habis |
| `20261014000000_fee_categories.sql` | Kategori biaya admin |
| `20261015000000_store_settings.sql` | Pengaturan hitungan per toko; modal retur yang hilang |
| `20261016000000_operations.sql` | `client_errors`, fungsi admin ekspor/hapus toko |
| **`20261020000000_income_orders.sql`** | Tabel `income_orders` (penghasilan per pesanan & produk), `income_adjustments.order_no`, RPC `save_income_report`. **Wajib sebelum deploy PR #25** |
| **`20261021000000_income_per_order_views.sql`** | View `order_item_income`, `income_order_match`, `income_product_monthly`; kolom baru di `product_monthly_recap` |
| **`20261022000000_income_monthly_breakdown.sql`** | View `income_monthly_breakdown` (Bab 2 Rekap dari omzet) |
| **`20261023000000_admin_reset_password.sql`** | Fungsi admin `admin_reset_password(email, password)` untuk SQL Editor: ganti password (bcrypt), hapus penanda `password_changed` supaya banner muncul lagi, keluarkan semua sesi. Tidak dipakai aplikasi |
| **`20261124000000_close_old_trial_claim.sql`** | `claim_trial_link` versi 3 isian (tanpa no HP) ditutup untuk `anon`/`authenticated`; tetap ada karena dipanggil versi 5 isian. Jalankan **sesudah** deploy versi 23 Nov |
| **`20261123000000_trial_signup_profile.sql`** | Tabel `trial_signups` (per toko: `phone` format `628…`, `heard_from`; tanpa hak untuk aplikasi; ikut `admin_export_store` / `admin_delete_store`), `normalize_phone_id()` (sama dengan `normalizePhone`), `claim_trial_link` versi **5 isian** (no HP + tahu dari mana; memanggil versi 3 isian, yang kini juga mengembalikan `store_id` dan tetap ada untuk jeda deploy), `platform_signup_details()` (pengelola). Jalankan **sebelum** deploy |
| **`20261111000000_trial_links.sql`** | Tabel `trial_links` (hanya hash SHA-256 kode, kuota 1–1000, berlaku 1–90 hari, bisa dimatikan; tanpa hak untuk aplikasi), `stores.trial_link_id`. Isi `platform_create_trial` dipindah ke `create_store_account` (internal, tertutup; `platform_create_trial` 4 parameter = cek pengelola + panggil itu, perilaku sama). Pengelola: `platform_create_trial_link`, `platform_list_trial_links`, `platform_revoke_trial_link`. **Tanpa login**: `trial_link_status(kode)` dan `claim_trial_link(kode, email, password)` (kunci baris link, toko uji coba 7 hari WIB, `name_pending`, `password_changed`). Jalankan **sebelum** deploy |
| **`20261116000000_activity_events.sql`** | Tabel `activity_events` (toko, akun, nama kegiatan, waktu; **tanpa** isi laporan; tanpa hak untuk aplikasi). Trigger di `stores`: `trial_registered` (trial_link_id terisi) dan `subscription_paid` (uji coba → berlangganan / tanggal berakhir maju). `log_activity(toko, kegiatan)` untuk aplikasi (anggota toko; hanya `trial_logged_in`, `report_uploaded`, `profit_report_viewed`; maks. 1 per 30/1/10 menit, 500/hari/toko). `platform_activity_summary()` (pengelola). `trial_links.source` + `platform_create_trial_link(jumlah, hari, sumber)`; `platform_list_trial_links` ikut mengembalikan `source` (dibuat ulang). Ekspor/hapus admin ikut. Boleh sebelum/sesudah deploy |
| **`20261118000000_platform_reset_store_data.sql`** | `platform_reset_store_data(store_id, nama_toko)`: hanya pengelola, nama toko harus diketik ulang (huruf besar/kecil bebas). Menghapus `order_items`, `products`, `income`, `income_adjustments`, `income_orders`, `expenses`, `ad_reports` (+`ad_rows`), `trial_simulations` satu toko; **tidak** menyentuh `stores`, `store_members`, `store_settings`, `fee_categories`, `activity_events`. Tombol **Reset data** di Pelanggan. Boleh sebelum/sesudah deploy |
| **`20261103000000_trial_simulation_10.sql`** | `trial_simulation_limit()` = **10** (sebelumnya 50). Jalankan sebelum/bersamaan deploy |
| **`20261102000000_trial_simulation_bonus.sql`** | `stores.trial_sim_bonus`; `use_trial_simulation` memakai batas 50 + bonus toko; `platform_add_trial_simulations(id, n)` (pengelola, 1–1000, menumpuk) dan `platform_trial_simulation_usage()` (pemakaian per toko uji coba). Boleh sebelum/sesudah deploy |
| **`20261101000000_platform_reset_password.sql`** | `platform_reset_password(email, password)`: hanya pengelola, hanya akun yang anggota toko, **menolak akun pengelola** (supaya tidak bisa saling ambil alih); memanggil `admin_reset_password`. Tombol **Reset password** di Pelanggan. Boleh sebelum/sesudah deploy |
| **`20261031000000_platform_set_subscription.sql`** | `platform_subscribe_store(store_id, sampai)`: hanya pengelola; `trial = false` + tanggal langganan (tombol **Jadikan berlangganan** di Pelanggan). Boleh sebelum/sesudah deploy |
| **`20261030000000_platform_create_account.sql`** | `platform_create_account(email, password, nama, sampai, minta_nama, uji_coba)`: memanggil `platform_create_trial` (4 parameter, cek pengelola) lalu mengatur `trial` & `name_pending`. Untuk akun yang langsung berlangganan. Jalankan sebelum/bersamaan deploy |
| **`20261029000000_store_name_by_customer.sql`** | `stores.name_pending`; `platform_create_trial(…, p_ask_name)` (versi 5 parameter, memanggil versi 4) memasang tanda kalau nama dikosongkan pengelola; `set_store_name()` (security definer, anggota toko, sekali saja). Aplikasi menampilkan jendela "nama tokomu di Shopee" saat login. Boleh sebelum/sesudah deploy |
| **`20261028000000_trial_limits_total.sql`** | Angka batas uji coba jadi data **1 bulan** dan simulasi **50 produk selama uji coba** (`use_trial_simulation` menghitung produk berbeda sepanjang masa uji coba, catatan lama tidak dihapus). Butuh 20261027; jalankan sebelum/bersamaan deploy |
| **`20261027000000_trial_limits.sql`** | Batas toko uji coba (`stores.trial`): trigger per perintah di `income`, `income_adjustments`, `income_orders`, `ad_reports` menolak kalau bulan data (uang cair / periode iklan) > 2 (`trial_months_used`, `trial_month_limit()`); tabel `trial_simulations` + RPC `use_trial_simulation` (security definer, cek anggota) untuk 10 produk simulasi/hari (`trial_simulation_limit()`). Ekspor/hapus admin ikut. Butuh 20261026; boleh sebelum/sesudah deploy |
| **`20261026000000_platform_admin.sql`** | Halaman Pengelola: tabel `platform_admins`, `stores.trial` & `stores.created_at`, `is_platform_admin()`, `platform_create_trial()` (tulis langsung ke `auth.users` + `auth.identities`, lalu toko + pemilik), `platform_list_customers()`, `admin_set_platform_admin()` (SQL Editor). Boleh sebelum/sesudah deploy (tanpa SQL ini ikon tidak muncul) |

Sumber data per bulan per toko:
- **Export pesanan** (.xlsx, status **Semua**, rentang lebar) → `order_items`.
- **Laporan penghasilan**, salah satu:
  - **Excel "Sudah Dilepas"** (Keuangan → Penghasilan Saya → Sudah Dilepas → Export), **disarankan**:
    sheet `Penghasilan` (baris `Order` + `Sku`), `Summary`, `Adjustment`. Disimpan sebagai uang cair
    per hari di `income` (dijumlah dari baris Order, sama persis dengan PDF; dicek pada data Juli 2026)
    + rincian per pesanan & produk di `income_orders` + penyesuaian dengan nomor pesanan.
  - **PDF bulanan** ("Catatan Transaksi Penghasilan"): hanya uang cair per hari + penyesuaian. Masih
    diterima (bulan lama).
  - Keduanya disimpan lewat `save_income_report` dalam satu transaksi. **Penyesuaian di periode
    laporan diganti, bukan ditambah**: PDF dan Excel mencatat penyesuaian yang sama dengan tanggal
    berbeda (mis. 30 vs 31 Juli), jadi upload keduanya akan dobel kalau ditambah. Laporan yang disimpan
    terakhir menjadi acuan periode itu.
- **Data iklan** (.csv: Data Keseluruhan, Rincian Iklan Produk Otomatis, Semua Data Grup Iklan) →
  `ad_reports` / `ad_rows`. 1 bulan penuh otomatis mengisi Biaya → Iklan Shopee.
- **HPP** manual per produk/variasi; **Biaya** (Meta Ads, packaging, lain-lain) manual.

Basis bulan: uang masuk dihitung di **bulan cair**, modal di **bulan pesanan selesai** (WIB). Di akhir
bulan bisa bergeser 1–2 hari; sengaja belum diubah (keputusan pemilik, mengubah angka lama).

Pencocokan per pesanan (`order_item_income`): uang satu pesanan (`income_orders`) dibagi ke item
Selesai pesanan itu sesuai subtotal × qty bersih ÷ qty. Pesanan 1 produk = persis; banyak produk bisa
selisih < Rp1 karena pembulatan. **ID Produk** di Excel penghasilan = **Kode Produk** di CSV iklan.

## 6. Rumus & aturan bisnis penting

Konstanta (`src/lib/adsMath.ts`, sebagian bisa diubah per toko lewat `store_settings`):
`ADS_TARGET_PROFIT = 5%`, `PRICE_TARGET_MARGIN = 20%`, `DEFAULT_FEE_RATE = 15%`,
`MIN_SALES_FOR_VERDICT = 3`, `HERO_FACTOR = 1,2`, `MAX_TARGET_ROAS = 50`, `XTRA_FEE_RATE = 4%` (tarif lama, hanya
cadangan `simulatePrice` kalau `xtraRate` tidak diberikan; halaman selalu memberi `xtraRate`),
`MIN_LINES_FOR_ACTUAL_FEE = 3`. Rekap: `THIN_MARGIN = 10%` (`recapMath.ts`), `MAX_SHIFT_DAYS = 2`.

**Status bulan** "Angka final" kalau: laporan penghasilan ada, semua uang cair ketemu pesanannya
(geser ≤ 2 hari dianggap cocok), semua barang punya HPP, biaya sudah disimpan (boleh Rp0). Dengan
Excel "Sudah Dilepas", daftar cek menyebut **nomor pesanan** yang cair tapi tidak ada / belum Selesai
di export pesanan (`income_order_match`).

**Rekap**
- Bab 1: kalimat + angka besar + kotak **"Kenapa untungnya segini?"** (`recapInsights`, maks. 3, urutan:
  iklan ≥ 10% omzet, produk rugi/tipis, potongan Shopee, modal ≥ 70% omzet). Tanpa rincian omzet,
  diganti batang "Dari setiap Rp100 yang masuk". Margin = untung ÷ omzet (atau ÷ uang masuk tanpa rincian).
- Bab 2: dari **omzet** → refund → voucher → ongkir (kalau ≠ 0) → potongan Shopee per jenis →
  penyesuaian → uang masuk → modal → biaya → untung, + batang "dari omzet, uangnya ke mana saja".
  Excel: omzet = harga produk, admin & proses terpisah. PDF: omzet = subtotal setelah refund, admin +
  proses digabung. Kalau rincian tidak pas sampai rupiah dengan uang cair → tampilan lama.
- Tab Semua pesanan: untung pesanan yang dibuat bulan itu; uang asli per pesanan kalau ada, sisanya
  **perkiraan** (uang cair per hari dibagi sesuai nilai penjualan).
- Tab Per produk: uang masuk & untung asli (sebelum iklan), label **RUGI** (< 0) / **TIPIS** (< 10% dari
  uang masuk), urutan Terlaris / Paling untung / Rugi dulu.

**Iklan per produk**
- ROAS nyata = omzet iklan tanpa pesanan batal & retur ÷ biaya iklan.
- Potongan Shopee per produk: **asli** dari Excel "Sudah Dilepas" per Kode Produk (≥ 3 pesanan, bulan
  iklan atau + 3 bulan sebelumnya, tanpa pesanan refund); kalau tidak ada → rata-rata toko digeser
  sesuai kategori admin; kalau tidak ada juga → rata-rata toko; tanpa laporan → 15%.
- Target ROAS (untung 5%) = 1 ÷ (margin − 5%); untuk Shopee dinaikkan dengan porsi batal + retur.
- Label: Takedown, ROAS terlalu kecil, Aman, Hero (ROAS nyata ≥ target × 1,2), Data belum cukup, HPP kosong.
- **Cek cepat**: CSV beberapa hari, tidak disimpan, boleh HPP sementara, bisa di-download sebagai .md untuk Claude.
  Export pesanan tanggal yang sama boleh dipilih di sana, sekaligus dengan CSV iklan (disimpan seperti Upload). Tanpa pesanan, HPP produk
  bervariasi = rata-rata variasi dan ditandai "Belum pasti".

**Calon iklan** (`findAdCandidates`, kotak di bawah kartu iklan, hanya kalau export pesanan ada): produk
yang terjual di periode itu dan **belum punya biaya iklan**. Layak kalau terjual bersih ≥ 3, HPP ada, batal +
retur ≤ 20% (`MAX_LOST_SHARE_FOR_ADS`), dan target ROAS (untung toko setelah iklan) ≤ **ROAS nyata iklan toko**
periode itu (tanpa biaya iklan: semua yang mungkin dianggap layak). Potongan memakai aturan yang sama dengan
iklan (`resolveProductFee`; ID Produk dicari dari nama di laporan penghasilan). Urut: paling laku tanpa iklan.
Sengaja hanya cek untung: tanpa data dilihat/klik (export Performa Produk belum dibaca), jadi tidak ada
"perkiraan untung kalau diiklankan". Tahap 2 (belum): parser Performa Produk untuk konversi, butuh tabel baru.

**Simulasi Harga** — potongan per komponen: admin % × harga + XTRA + biaya proses tetap per
order (bawaan Rp1.250) + packaging. **Kategori produk Shopee** (`src/lib/shopeeCategories.ts`, 334 pilihan,
disimpan di `products.xtra_category`) mengisi admin & XTRA sekaligus; dicari lewat `CategoryCombobox`
(nama, sub kategori, jenis produk). Admin: tabel Non-Star/Star/Star+ dan tabel Shopee Mall (seller.shopee.co.id/edu/article/15965), dipilih
`store_settings.seller_type` (`adminPctOf`). Shopee Mall + Biaya Pembayaran 1,8% maks Rp50.000 per barang
(article/6756; `paymentRateOf` → `simulatePrice` `paymentRate`/`paymentCap`). Saran harga dengan beberapa batas
per barang dihitung per rentang harga di antara titik batas. Mall memakai tabel XTRA baru (Mall resminya mulai
1 Jan 2027; selisih 3 poin bisa diisi sementara). Urutan admin (`effectiveAdminPct`): kategori buatan
toko > `admin_pct` (isian sendiri) > kategori produk Shopee (disimpan dengan `admin_pct` null supaya ikut tabel).
XTRA = min(% kategori × harga, batas per barang) (tarif mulai 1 Des 2026 Non-Mall / 1 Jan 2027 Mall; ukuran biasa
1,5–11% maks Rp60.000, ukuran khusus 3,5–13% maks Rp80.000; seller.shopee.co.id/edu/article/24877). Kedua tabel
digabung per jenis produk; sub kategori yang tarifnya beda antar jenis dipecah (kunci `<sub>--<jenis pertama>`).
Kategori tanpa tarif XTRA (Bahan Pokok, Tiket, dll.) → bawaan.
Kategori belum dipilih → seperti kelompok E (`DEFAULT_XTRA_PCT` 9% / 11%, dengan batas; keputusan pemilik
1 Des 2026, 4% lama terlalu rendah). Persen kategori (termasuk bawaan) dikurangi `store_settings.xtra_discount_pct`
(selisih tarif toko; contoh Harel Beauty: Perawatan Tubuh tabel 9%, pesanan asli 7,5% → 1,5; tarif lama
juga 1,5 di bawah tabel: kelompok D 5,5% vs asli 4%). Simulasi (Satu produk & Grup iklan) punya centang
coba-coba `AdsPromoToggle` "Dapat potongan XTRA pengguna iklan (−1,5 poin)" (`XTRA_ADS_PROMO_PCT`): awalnya
tercentang kalau selisih toko ≥ 1,5 (`storeHasAdsPromo`, selisih dari pesanan asli dianggap sudah memuat potongan
iklan); `xtraDiscountOf` = selisih di luar 1,5 poin itu + 1,5 kalau dicentang (tidak pernah dua kali). Tidak
disimpan; Iklan memakai selisih tersimpan. Saran harga: kalau XTRA kena batas, batasnya dihitung sebagai biaya
tetap. Halaman Iklan (`productFeeComponents`) memakai % kategori XTRA produk (tanpa batas). Potongan asli per produk di analisis iklan: `src/lib/productFees.ts` (`productFeesFromIncome`, dari baris
`income_orders` lewat `fetchIncomeFeeLines`, dipanggil di `computeAdsAnalysis`). Periode iklan yang menyentuh tanggal
tarif XTRA baru (`XTRA_CHANGE_DATE`: Non-Mall 2026-12-01, Mall 2027-01-01): pesanan yang **dibuat** sejak tanggal itu
dipakai sendiri, cukup 1 pesanan; admin % dan XTRA % = biaya ÷ (harga produk − voucher penjual, yaitu bagian minus
`voucher_subsidi`), proses dari pesanan itu, biaya lain dari semua pesanan produk (≥ 3, kalau kurang dari pesanan baru);
potongan = (admin % + XTRA %) × (1 − porsi voucher penjual) + proses ÷ harga + biaya lain ÷ harga. Tanpa pesanan
bertarif baru = tarif lama (pesanan sebelum tanggal itu, ≥ 3, bulan periode lalu 3 bulan sebelumnya). Kalau kategori
produk sudah dipilih di Simulasi (`productCategoryXtraRates` di feeCategories.ts, per `productKey` nama laporan
penghasilan; tabel − selisih toko, 0 kalau tidak ikut XTRA): potongan = tarif lama − XTRA lama ÷ harga + XTRA kategori ×
(harga − voucher penjual) ÷ harga, `tariff: 'kategori'`, tanda "(perkiraan dari kategori)" (keputusan pemilik 7 Des).
Kategori belum dipilih: tarif lama apa adanya, tanda "(tarif baru belum terbaca)", **tanpa tambahan rata-rata**; tanpa
potongan asli = "(perkiraan)". Daftar per produk
(`feeTariffSummary`/`feeTariffLines`, komponen `FeeTariffNote`) di Iklan, Cek cepat, file .md Cek cepat ("Penting
dibaca dulu") & bab Iklan Rekap. Rata-rata toko (`feeRateFromIncome`) tidak ditambah apa pun. Penyesuaian
`xtraChange.ts` (6 Des) dihapus: tarif baru produk diambil dari tabel kategori (9% kalau kategori belum dipilih) dan
dibandingkan dengan XTRA ÷ subtotal semua hari cair sejak awal bulan, sehingga HEROCYN (asli 4,5%) ikut +3,7%. Saran harga dari modal (`priceLadder`), Grup iklan
(`simulateAdGroup`, tidak disimpan).

## 7. Halaman

| Halaman | Isi |
|---|---|
| Rekap | Toko baru: **panduan 3 langkah** di atas (Upload laporan → Masukkan HPP → Lihat hasil), lihat `onboardingView`. 4 bab: Untung + diagnosa, Dari omzet sampai untung, Iklan bulan itu, Pesanan & produk (tab). Bisa beberapa bulan. |
| Iklan | Ringkasan untung/rugi iklan, kartu per produk dengan label & sumber potongan, gabungan beberapa bulan, Cek cepat. |
| Simulasi Harga | Satu produk (termasuk saran harga dari modal, kategori admin) dan Grup iklan. |
| Upload | 1. Export pesanan (.xlsx) · 2. Laporan penghasilan (.xlsx "Sudah Dilepas" atau .pdf) · 3. Data iklan (.csv). Preview, satu tombol simpan. File salah kotak diberi pesan jelas. |
| HPP | Isi HPP per produk/variasi; filter yang belum diisi. |
| Biaya | Iklan Shopee, Meta Ads, packaging, lain-lain per bulan. |
| Akun | Ganti password, pengaturan hitungan per toko, data saya. |
| Pelanggan / Buat akun | Hanya pengelola (`#/pelanggan` = halaman awal pengelola, `#/pengelola` = Buat akun). Pelanggan: semua toko dikelompokkan Uji coba / Berlangganan / Berakhir, email pemilik, sisa hari, login terakhir; tanpa isi toko. Tombol per toko: Jadikan berlangganan/Perpanjang, Reset password, Tambah jatah simulasi, **Reset data** (isi toko dikosongkan, hanya jumlah baris yang ditampilkan). Buat akun: **link uji coba** (1/10/50 orang, berlaku 7/30 hari, teks siap kirim, daftar link aktif + Matikan) dan akun **berlangganan** (1 bulan / 1 tahun, nama toko boleh kosong, teks login siap kirim). Halaman daftar `#/coba?kode=…` tampil tanpa login (`SignupPage`, sebelum cek sesi di App). Pengelola tanpa toko hanya melihat 2 menu ini. |

## 8. Desain

Detail di [DESIGN.md](DESIGN.md) (kulit "Dapur Terang", sama dengan landing HitungCuan):
- Latar krem hangat `#fffbf6`, lembar putih untuk rincian, aksen biru `#2b3a9e`, untung hijau
  `#146c43`, rugi merah `#c4361e`, kuning `#f5d547` untuk stiker/peringatan.
- Huruf: **Parkinsans** (judul & angka besar), **Plus Jakarta Sans** (lainnya, angka tabular).
- Setiap halaman **menjawab dulu dalam satu kalimat**, lalu rinciannya. Satu angka cukup ditampilkan
  sekali; jangan mengulang angka yang sama di banyak kotak (pelajaran dari dashboard kompetitor).
- Gerak hanya untuk perubahan keadaan; mati saat `prefers-reduced-motion`.
- Tidak boleh scroll ke samping dari lebar 360px; tombol minimal 44px.

## 9. Cara kerja pengembangan

```bash
npm install
cp .env.example .env.local   # isi URL & anon key Supabase
npm run dev                  # http://localhost:5173
npm test
npm run build
```

- Kalau Shopee mengganti format file: ubah `src/lib/shopeeColumns.ts`, lalu `npm test`.
- Fitur baru: logika di `src/lib/*` + test di `tests/`, tampilan di `src/pages/*`, lalu perbarui
  PANDUAN.md (cara pakai) dan README/CONTEXT kalau ada SQL atau setup baru.
- SQL baru: uji di Postgres lokal kalau bisa (tiruan `auth.uid()`, role `anon`/`authenticated`), lalu
  jalankan `supabase/uji-pemisahan-toko.sql` (semua LULUS).
- Cek tampilan di laptop (1440px) dan HP (390px).

## 10. Riwayat singkat

| PR | Isi |
|---|---|
| #1–#13 | Upload & parser, HPP, Biaya, Rekap + status bulan, iklan per produk, Simulasi Harga, PANDUAN |
| #14–#17 | Redesain nota kasir → "Cerita Bulan Ini", animasi, Grup iklan, Saran harga dari modal |
| #19 | Redesain "Dapur Terang" (kulit landing HitungCuan) di semua halaman |
| #20 | Header keamanan (`dist/_headers`) |
| #21 | Uji pemisahan toko tetap jalan walau ada migration terlewat |
| #22 | Iklan: retur ikut dikurangi dari ROAS nyata |
| #23–#24 | Iklan: Cek cepat beberapa hari, HPP sementara |
| #25 | Penghasilan Excel "Sudah Dilepas" (per pesanan), untung per produk & potongan iklan asli, nomor pesanan di status bulan, Rekap: diagnosa Bab 1, Bab 2 dari omzet, urutan produk untung/rugi. Butuh 3 SQL baru (20261020–22). Plus `admin_reset_password` (SQL 20261023) untuk lupa password. |

| (26 Okt) | Halaman Pengelola: buat akun uji coba dari aplikasi, daftar toko + login terakhir. SQL 20261026. |
| (27 Okt) | Batas uji coba: data 2 bulan (laporan penghasilan & iklan; export pesanan bebas), Simulasi 10 produk/hari (per produk, Satu & Grup berbagi jatah). SQL 20261027. |
| (28 Okt) | Batas uji coba diubah pemilik: data 1 bulan, Simulasi 50 produk selama uji coba. SQL 20261028. Cek cepat iklan dimatikan untuk uji coba (khusus berlangganan; hanya di aplikasi, tanpa SQL). |
| (29 Okt) | Nama toko boleh dikosongkan di Pengelola: pemilik mengisinya sendiri saat login pertama (sekali). SQL 20261029. |
| (30 Okt) | Pengelola: halaman awal = Pelanggan (uji coba / berlangganan / berakhir); Buat akun = uji coba atau langsung berlangganan. Pengelola tanpa toko hanya melihat 2 menu itu. SQL 20261030. |
| (31 Okt) | Pelanggan: tombol **Jadikan berlangganan** di toko uji coba (1 bulan / 1 tahun / tanggal, mulai hari ini) dan **Perpanjang** di toko berlangganan (lanjut dari tanggal berakhir kalau masih aktif, `extendedEnd`). SQL 20261031 dipakai keduanya. `Modal` kini lewat portal ke body (lapisan gelap menutup seluruh layar). |
| (1 Nov) | Pelanggan: tombol **Reset password** (password acak + teks WhatsApp; akun pengelola ditolak). SQL 20261101. |
| (2 Nov) | Pelanggan: pemakaian simulasi tiap toko uji coba + tombol **Tambah jatah simulasi** (per toko). SQL 20261102. |
| (23 Nov) | Daftar lewat link meminta **no HP (WhatsApp)** dan **tahu dari mana** (pilihan + Lainnya). Tampil di Pelanggan (nomor = tautan WhatsApp). Data pribadi pemilik akun, bukan pembeli; disimpan per toko di `trial_signups`. SQL 20261123. |
| (11 Nov) | Uji coba lewat **link**: pengelola menekan Buat link, calon pelanggan daftar sendiri (email + password sendiri, tanpa banner ganti password) dan langsung masuk ke Rekap. Form uji coba manual dihapus; akun berlangganan tetap dibuat pengelola. Email tidak diverifikasi (sama seperti sebelumnya). SQL 20261111. |
| (16 Nov) | **Catatan aktivitas**: daftar, masuk, upload, buka Rekap, sudah bayar (nama kegiatan + waktu saja). Pelanggan menampilkan tahap tiap toko (kuning = perlu di-follow up), rincian, dan sumber; kalimat atas menyebut berapa uji coba yang sudah upload. Isian **Sumber** di Buat link. Aplikasi mengirim lewat `logActivity` (tidak ditunggu, gagal = diam). "Sudah bayar" = pengelola menandai, bukan bukti transfer. SQL 20261116. |
| (3 Nov) | Uji coba diubah pemilik: **7 hari** (bawaan form, `DEFAULT_TRIAL_DAYS`), data tetap 1 bulan, Simulasi **10 produk**. SQL 20261103. |
| (3 Nov) | Pratinjau tautan (Open Graph) untuk deploy HitungCuan: `public/og/hitungcuan.png` (sumber `scripts/og/`, `npm run og`), meta tag dari `shareMeta()` di vite.config.ts, alamat dari `VITE_SITE_URL` (default app.studioharel.id). Tanpa SQL. |
| (3 Nov) | Status export **"Pesanan diterima, namun Pembeli masih dapat mengajukan pengembalian hingga …"** (dana sudah bisa cair) dihitung **selesai** (`statusGroup`, `RECEIVED_STATUS_PREFIX`); tanpa Waktu Pesanan Selesai tetap `proses`. Sebelumnya uangnya masuk tapi modalnya tidak. Data lama: upload ulang export pesanan (SQL backfill di 20261005 belum mengenal status ini, jangan dijalankan ulang). Kalimat "uang cair belum ketemu pesanannya" kini menyebut langkah yang tepat (`missingOrdersAction`). Tanpa SQL. |
| (3 Nov) | Catatan masa pengembalian: barang selesai yang statusnya masih "Pesanan diterima…hingga TGL" (`returnWindow`, `fetchReturnWindowItems`) tampil di rincian status Rekap; tidak menghalangi "Angka final". Setelah TGL lewat, Rekap + kartu pengingat (`buildReminder`, judul "hampir final") menyuruh upload ulang export pesanan bulan itu. Tanpa SQL. |
| (5 Nov) | Dicek dengan data asli: saat status "Pesanan diterima…" berubah jadi "Selesai", **Waktu Pesanan Selesai di export tidak berubah**. Jadi upload ulang tidak memindahkan modal ke bulan lain; `completed_at` tidak perlu dikunci. |
| (8 Nov) | Cek cepat iklan: tombol **Download untuk Claude (.md)** (`src/lib/adsQuickExport.ts`): ringkasan + 2 tabel per produk (hasil iklan; untung & target ROAS), definisi rumus, peringatan data beberapa hari, pertanyaan pembuka. Dibuat di browser, tanpa data pembeli; berisi HPP/untung toko. Tanpa SQL. |
| (8 Nov) | Cek cepat: tombol **Pilih export pesanan** di dalam Cek cepat kalau pesanan tanggal itu belum ada (disimpan lewat `saveOrderItems` seperti Upload, lalu `loadAdsContext` dimuat ulang). Produk tanpa pesanan yang HPP-nya rata-rata beberapa variasi ditandai (`hppAvgVariants`, dari `fallbackVariants`) dan boleh ditimpa HPP sementara; tanda juga di file .md. Tanpa SQL. |
| (8 Nov) | Cek cepat: pemilih file menerima data iklan (.csv) + export pesanan (.xlsx) sekaligus (pesanan disimpan dulu, lalu dihitung). Peringatan pesanan kosong jadi kotak kuning berjudul; kalau pesanan sudah ada, ada tombol **Perbarui pesanan**. Tanpa SQL. |
| (14 Nov) | Cek cepat: kartu produk menampilkan **HPP per barang** + asalnya (`hppSource`: pesanan / produk / sementara, `hppSoldVariants`). Variasi terjual tanpa HPP disebut namanya (`missingHppVariants`, dari `variant_name`/`sku` baris pesanan; juga di file .md) dengan tautan tab baru ke `#/hpp?cari=…` (HppPage `initialSearch`); data toko dimuat ulang saat tab Cek cepat terlihat lagi. Export pesanan dari tab selain Semua (`Order.toship…` dll., `orderExportTabWarning`) tetap disimpan tapi diperingatkan, di Upload dan Cek cepat. Tanpa SQL. |
| (16 Nov) | Iklan: kotak **calon iklan** (produk belum diiklankan yang untungnya cukup, patokan ROAS nyata toko), `src/lib/adCandidates.ts`. Potongan & statistik pesanan per produk dipisah jadi `resolveProductFee` / `orderLineStats` (hasil `analyzeAds` sama). Tanpa SQL. |
| (16 Nov) | **Panduan pengguna baru** (`src/lib/onboarding.ts`, `src/components/Onboarding.tsx`): Upload laporan Shopee → Masukkan HPP → Lihat hasil keuntungan, menggantikan layar "3 langkah" lama di Rekap kosong (yang hilang setelah file pertama sehingga langkah HPP tidak pernah terlihat). Langkah dari data (`fetchSetupProgress`: ada pesanan, ada penghasilan, jumlah produk & HPP kosong). Tampil kalau belum ada pesanan/penghasilan, atau HPP belum ada sama sekali / panduan sudah pernah tampil di perangkat ini (`localStorage onboarding:<toko>`); toko lama dengan produk baru tanpa HPP tidak kena (urusan pengingat bulanan). Selesai = upload + HPP lengkap → Rekap langsung tampil + kartu "3 dari 3 langkah selesai" di hari itu. Selama panduan tampil, kartu pengingat bulanan disembunyikan; Upload & HPP menampilkan baris langkah. Simpan HPP kini memanggil `notifyDataChanged`. Tanpa SQL. |
| (18 Nov) | Pelanggan: tombol **Reset data** per toko (`ResetDataDialog`, `src/lib/storeReset.ts`): kosongkan pesanan, penghasilan, produk & HPP, biaya, iklan, simulasi terpakai; nama toko/akun/langganan/pengaturan tetap; konfirmasi dengan mengetik nama toko. Hanya pengelola (di Rekap/panduan pelanggan sengaja tidak ada: uji coba bisa memakainya untuk melewati batas 1 bulan data). SQL 20261118. |
| (27 Nov) | Rekap: tombol **Download rekap (.md)** (`src/lib/recapExport.ts`): untung, status bulan + hal yang belum lengkap, diagnosa, hitungan dari omzet, per bulan, per produk (urut paling untung), cara membaca, contoh pertanyaan untuk Claude. Angka Bab 1–2 kini dihitung satu fungsi `recapSummary` (halaman & file sama; rumus tidak berubah). Tanpa data pembeli, tanpa bab iklan. Dibuat di browser. Tanpa SQL. |
| (1 Des) | Simulasi Harga: biaya Gratis Ongkir XTRA **per kategori produk Shopee** (dropdown `XtraPicker` di Satu produk & tiap baris Grup iklan, + ukuran khusus) menggantikan 4% tetap. Tabel tarif di kode (`src/lib/xtraCategories.ts`, 278 baris dari artikel Seller Centre; baris sepeda motor di halaman Shopee tertulis di bawah Perlengkapan Rumah, di sini kategori Sepeda Motor). `simulatePrice` / `simulateAdGroup` terima `xtraRate` + `xtraCap`. Kategori disimpan per produk lewat tombol Simpan. SQL 20261201. |
| (1 Des) | Akun → Pengaturan hitungan: **selisih tarif Gratis Ongkir XTRA** dari tabel Shopee (poin persen), dipakai `xtraRateOf` di Simulasi & `productFeeComponents` di Iklan. Keterangan ukuran khusus (≥ 5 kg / sisi ≥ 60 cm / ≥ 20.000 cm³) dan "harga setelah diskon & voucher yang kamu tanggung" di kolom Harga jual. SQL 20261201010000. |
| (1 Des) | Kategori XTRA **belum dipilih** kini dihitung seperti kelompok E (9% / 11%, dengan batas, ikut selisih toko), bukan 4% lama (keputusan pemilik). Contoh angka di PANDUAN dihitung ulang. Tanpa SQL. |
| (1 Des) | **Kategori produk Shopee** satu untuk admin & XTRA: `src/lib/shopeeCategories.ts` (menggantikan `xtraCategories.ts`) menggabungkan tabel admin Non-Star/Star/Star+ (artikel 15965) dan XTRA (24877) per jenis produk; kotak cari `CategoryCombobox` (jenis produk ikut dicari, mis. "sabun"), Biaya admin jadi dropdown (Ikut kategori / kategori buatan toko / Isi sendiri), keterangan XTRA & ukuran khusus jadi ikon ⓘ (`InfoTip`, hover + ketuk). Kategori biaya admin buatan toko kini opsional (tarif khusus, mis. insentif UMK). Tanpa SQL baru (kolom `xtra_category` dari 20261201). |
| (1 Des) | **Shopee Mall**: Akun → Pengaturan hitungan → Jenis penjual; tabel admin Mall per kategori (kolom `adminPctMall`, 334 pilihan; "2.50%" bertitik di halaman Shopee kini terbaca benar) dan Biaya Pembayaran 1,8% maks Rp50.000 (baris nota sendiri, ikut saran harga & Grup iklan, Iklan memakai admin Mall). SQL 20261201020000. |
| (1 Des, dari `main`) | Cek cepat: mode **Batas modal (toko lain)** (`src/lib/hppLimit.ts`, `src/pages/HppLimitCheck.tsx`), tampil hanya kalau bukan HitungCuan (`!isHitungCuan`). Dari data iklan saja: harga = omzet ÷ terjual, ROAS nyata = ROAS Shopee × (1 − anggapan batal + retur), batas modal balik modal = harga × (1 − potongan) − harga ÷ ROAS nyata, batas untung = itu − target untung × harga (dibulatkan ke bawah per Rp50). Potongan & batal + retur diisi manual (awal: potongan toko, 10%); HPP/pesanan/potongan toko tidak dipakai; export pesanan ditolak di mode ini. Opsional modal per produk → untung/rugi; tombol salin teks untuk chat. Rumus untung bulanan tidak berubah. Tanpa SQL. |
| (17 Nov) | Data sample Cek cepat evaluasi 11.11: `npm run sample:1111` (`scripts/make-sample-1111.mjs`) → `sample-store/cek-cepat-1111/` (export pesanan 1–14 Nov + data iklan 2 periode 7 hari). Katalog/SKU/HPP sama dengan `npm run sample`; skenario: harga promo menaikkan ROAS balik modal (Sunscreen turun ke Lanjut, pantau; Micellar Stop), batal tinggi (Paket Hemat Stop), iklan tanpa penjualan (Hair Serum Stop), produk baru tanpa HPP (Glow Kit, Isi HPP). Tanpa SQL, tanpa perubahan aplikasi. |
| (18 Nov) | Data sample "laris belum tentu untung": `npm run sample:2produk` (`scripts/make-sample-2produk.mjs`) → `sample-store/2-produk/` (export pesanan + penghasilan "Sudah Dilepas" .xlsx Oktober 2026, 2 produk, 1 barang per pesanan; potongan per unit A Rp8.000, B Rp12.000 dari uang masuk asli). Tanpa SQL, tanpa perubahan aplikasi. |
| (3 Des) | File **rekap .md** kini lengkap: bagian **Iklan** (data iklan 1 bulan penuh di periode rekap, `loadMonthsAds` + `fullMonthAdsPeriod`; beberapa bulan = gabungan seperti halaman Iklan, kolom per bulan): untung setelah iklan, Takedown, tabel per produk, calon iklan, peringatan (bulan tanpa data, biaya belum dirinci, Biaya Iklan Shopee di halaman Biaya ≠ data iklan), definisi ROAS; bagian **Semua pesanan** (tab pesanan + perkiraan untung), "kenapa N barang", dan catatan masa pengembalian. Label iklan (`AD_VERDICT_LABEL`/`AD_VERDICT_ORDER`) dan pembulatan target ROAS ke atas (`roundUpRoas`) dipindah ke adsMath supaya halaman Iklan & file sama. Bab 3 Rekap memakai `loadMonthsAds`. Rumus untung tidak berubah. Tanpa SQL. |
| (7 Des) | **Cek cepat menerima laporan penghasilan "Sudah Dilepas" (.xlsx)**: file Excel yang dipilih di Cek cepat dikenali lewat nama sheet (`isIncomeXlsxFile` di parsers/orders.ts); laporan penghasilan diparse `parseIncomeXlsxFile` lalu disimpan `saveIncomeReport` (sama dengan Upload, `logActivity` 'report_uploaded'), export pesanan tetap jalur lama. Karena tidak ada langkah konfirmasi, file dengan nama toko berbeda ditolak (`shopNameDiffers` di parsers/income.ts, dipakai juga Upload). Mode Batas modal tetap menolak .xlsx. Batas uji coba ditegakkan trigger DB (Cek cepat memang hanya untuk pelanggan). Rumus tidak berubah. Tanpa SQL. |
| (8 Des) | Simulasi Harga: centang **Dapat potongan XTRA pengguna iklan (−1,5 poin)** (Satu produk di bawah XTRA, Grup iklan di Biaya per order) untuk melihat untung/target ROAS kalau syarat iklan 4% terpenuhi atau tidak. Awal = selisih toko ≥ 1,5; selisih lain di luar 1,5 tetap ikut; ⓘ XTRA merinci "tabel − potongan iklan − selisih lain". Asumsi: selisih ≥ 1,5 memuat potongan iklan (Shopee menulis "s.d. 1,5%"; kalau ternyata bertingkat, centang ini perkiraan). Tidak disimpan. Tanpa SQL. |
| (7 Des) | **Penggunaan iklan vs syarat diskon XTRA** (`src/lib/adUsage.ts`, `components/adUsageNote.tsx`): selisih 1,5 poin toko pemilik berasal dari program Shopee "Hemat Biaya Layanan s.d. 1,5% dengan Tingkatkan Penggunaan Saldo Iklan" (syarat penggunaan saldo iklan minimal 4%, `AD_USAGE_MIN_PCT`). Kalau toko memakai selisih XTRA (> 0), biaya iklan lengkap (Data Keseluruhan) dan ada export pesanan: biaya iklan ÷ penjualan pesanan tidak batal yang dibuat di periode itu, status aman / dekat (< 5%) / di bawah (< 4%), biaya iklan minimal. Tampil di Iklan (kartu ringkasan), Cek cepat, dan "Penting dibaca dulu" file .md (`adUsageLine`). Perkiraan; rumus & periode Shopee tidak diketahui. Pengaturan hitungan: keterangan asal selisih. `DecimalInput`: ruang kanan mengikuti panjang akhiran ("poin" tidak lagi menabrak angka); `Field.hint` boleh ReactNode. Tanpa SQL. |
| (7 Des) | **Saran selisih tarif XTRA dengan tombol** (`src/lib/xtraDiscountSuggest.ts`, komponen `components/xtraDiscountSuggest.tsx`, `saveXtraDiscount` di api.ts): pesanan yang dibuat sejak tarif baru di laporan penghasilan, hanya produk yang kategori produknya sudah dipilih & ikut XTRA (baris tanpa XTRA, refund, atau XTRA ≥ Rp60.000 dilewati); selisih = tabel − XTRA ÷ (harga − voucher penjual) per baris; saran = angka tengah, 1 desimal, minimal 3 baris dan ≥ 80% baris dalam ±0,3 poin; tidak muncul kalau sama dengan yang tersimpan. Tampil di halaman Iklan (kartu ringkasan), Cek cepat, dan Akun → Pengaturan hitungan; tombol hanya menyimpan `xtra_discount_pct` lalu menghitung ulang. Keputusan pemilik: tombol, bukan otomatis. Tanpa SQL baru (butuh 20261201010000). |
| (7 Des) | **Perkiraan dari kategori**: produk tanpa pesanan sejak 1 Des tapi kategori produknya sudah dipilih di Simulasi memakai XTRA kategori itu (+ admin, proses, biaya lain dari pesanan lama), tanda "(perkiraan dari kategori)"; tanpa kategori tetap "(tarif baru belum terbaca)". Kotak tarif XTRA: jawaban dulu, buka-tutup (`Alert collapsible`). Tanpa SQL. |
| (7 Des) | **Potongan iklan per produk dari pesanan bertarif XTRA baru** (`src/lib/productFees.ts`, menggantikan `xtraChange.ts`; lihat bagian 6). `fetchIncomeProductMonthly` diganti `fetchIncomeFeeLines` (baca `income_orders` langsung; view `income_product_monthly` tidak dipakai lagi, tetap ada). `fetchIncomeDays` kembali tanpa `biaya_gratis_ongkir`. File .md Cek cepat: bagian **Pembatalan & retur** dan **Voucher & diskon** setelah "Untung & target ROAS" (`src/lib/orderInsights.ts` + `src/lib/parsers/orderInsights.ts`, kolom di `ORDER_INSIGHT_COLUMNS` / `ORDER_DISCOUNT_COLUMNS`): dari export pesanan yang dipilih di Cek cepat (di memori, tidak disimpan), per No. Pesanan yang dibuat di periode iklan; voucher tingkat pesanan diambil sekali per pesanan; metode bayar hanya dijumlah; tanpa file = satu baris "tidak tersedia". Definisi batal penjual/pembeli/sistem, retur, voucher penjual vs Shopee di "Cara membaca angka". Rumus untung bulanan tidak berubah. Tanpa SQL. |
| (6 Des) | **Potongan iklan disesuaikan tarif XTRA baru** (dihapus 7 Des) (Iklan, Cek cepat termasuk isian awal Batas modal, file .md Cek cepat & bab Iklan Rekap): laporan penghasilan dasar potongan masih berisi pesanan bertarif lama, jadi ditambah selisih tarif XTRA baru − tarif XTRA di laporan (`src/lib/xtraChange.ts`, tes `tests/xtraChange.test.ts`). `fetchIncomeDays` kini ikut membaca `biaya_gratis_ongkir`. Rumus untung bulanan tidak berubah. Tanpa SQL. |

## 11. Keputusan & ide yang belum dikerjakan

- **Basis bulan modal vs uang cair** (lihat bagian 5): bisa diselaraskan dengan data per pesanan,
  tapi mengubah untung bulan lama. Tunggu keputusan pemilik.
- **Upload pesanan "Selesai saja"** (seperti kompetitor) belum diterima sebagai mode resmi; aplikasi
  sengaja memakai status Semua untuk melacak batal/dikirim/retur.
- Sengaja **tidak** diambil dari kompetitor: skor kesehatan toko, "potensi +Rp" kalau iklan dikurangi
  (menganggap penjualan tetap), tabel ongkir per produk (ongkir yang ditanggung toko biasanya Rp0).
- Batas diagnosa (iklan 10%, modal 70%, tipis 10%) adalah pilihan awal; bisa dijadikan pengaturan toko.
- Menyimpan grup iklan; membandingkan ROAS nyata grup dengan target grup.
- Halaman Pengelola: mengubah nama toko dan reset password akun pengelola masih lewat SQL Editor. Uji coba →
  berlangganan, perpanjang (31 Okt), dan reset password pelanggan (1 Nov) sudah lewat tombol. `platform_create_trial` menulis langsung ke tabel internal
  Supabase (`auth.users`); kalau format tabel itu berubah, uji kontrol di `uji-pemisahan-toko.sql`
  menunjukkan CEK. Alternatifnya Edge Function dengan `auth.admin.createUser`.

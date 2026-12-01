-- =============================================================================
-- Selisih tarif Gratis Ongkir XTRA per toko (store_settings.xtra_discount_pct)
--
-- Tabel tarif XTRA per kategori ada di kode aplikasi (src/lib/xtraCategories.ts),
-- sesuai artikel Shopee. Pesanan asli bisa dipotong lebih rendah dari tabel itu
-- (contoh: Perawatan Tubuh kelompok E di tabel 9%, di pesanan toko 7,5%). Kolom ini
-- menyimpan selisihnya dalam POIN PERSEN (1,5 = tabel 9% jadi 7,5%) dan berlaku
-- untuk semua kategori XTRA toko itu, di Simulasi Harga dan halaman Iklan.
--
-- Kosong (null) = 0, sama dengan tabel. Kolom di tabel yang sudah ada: RLS, ekspor &
-- hapus data toko ikut otomatis. Aman dijalankan lebih dari sekali. Tidak
-- mengubah/menghapus data yang ada. Boleh sebelum atau sesudah deploy: tanpa SQL ini
-- selisihnya dianggap 0 dan isian di Pengaturan hitungan menolak disimpan kalau bukan 0.
-- =============================================================================

alter table public.store_settings
  add column if not exists xtra_discount_pct numeric(4, 2)
    check (xtra_discount_pct is null or (xtra_discount_pct >= 0 and xtra_discount_pct <= 10));

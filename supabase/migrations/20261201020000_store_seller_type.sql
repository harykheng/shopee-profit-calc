-- =============================================================================
-- Jenis penjual per toko (store_settings.seller_type)
--
-- Biaya admin Shopee per kategori berbeda untuk penjual Shopee Mall dan penjual
-- Non-Star / Star / Star+ (tabel di src/lib/shopeeCategories.ts). Shopee Mall juga
-- kena Biaya Pembayaran 1,8% (maks Rp50.000 per barang). Kolom ini memilih tabelnya,
-- di Simulasi Harga dan halaman Iklan.
--
--   * 'non_mall' : Non-Star, Star, Star+ (bawaan; kosong/null juga berarti ini)
--   * 'mall'     : Shopee Mall
--
-- Kolom di tabel yang sudah ada: RLS, ekspor & hapus data toko ikut otomatis. Aman
-- dijalankan lebih dari sekali. Tidak mengubah/menghapus data yang ada. Boleh sebelum
-- atau sesudah deploy: tanpa SQL ini semua toko dihitung sebagai Non-Mall, dan memilih
-- Shopee Mall di Pengaturan hitungan ditolak dengan petunjuk SQL.
-- =============================================================================

alter table public.store_settings
  add column if not exists seller_type text
    check (seller_type is null or seller_type in ('non_mall', 'mall'));

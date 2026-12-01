-- =============================================================================
-- Kategori Gratis Ongkir XTRA per produk (halaman Simulasi Harga)
--
-- Mulai 1 Des 2026 (penjual Non-Shopee Mall) dan 1 Jan 2027 (Shopee Mall) biaya
-- Program Gratis Ongkir XTRA berbeda per kategori produk Shopee (1,5%–11% untuk
-- ukuran biasa, maks Rp60.000 per barang; 3,5%–13% untuk ukuran khusus, maks
-- Rp80.000). Tabel tarifnya ada di kode aplikasi (src/lib/xtraCategories.ts);
-- di sini hanya disimpan kategori yang dipilih untuk tiap produk.
--
--   * products.xtra_category : kunci kategori dari src/lib/xtraCategories.ts
--                              (null = belum dipilih, aplikasi memakai perkiraan 4%).
--   * products.xtra_large    : produk ukuran khusus (null/false = ukuran biasa).
--   * Satu produk = semua variasi dengan nama produk yang sama (sama seperti admin_pct).
--
-- Kolom baru di tabel products yang sudah ada: RLS, ekspor & hapus data toko ikut
-- otomatis (berlaku per baris). Aman dijalankan lebih dari sekali. Tidak
-- mengubah/menghapus data yang ada. Boleh sebelum atau sesudah deploy: tanpa SQL ini
-- dropdown tetap bisa dipakai untuk menghitung, hanya kategorinya tidak ikut disimpan.
-- =============================================================================

alter table public.products
  add column if not exists xtra_category text
    check (xtra_category is null or length(xtra_category) between 1 and 120),
  add column if not exists xtra_large boolean;

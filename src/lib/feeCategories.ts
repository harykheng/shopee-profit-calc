// Biaya admin & XTRA per produk: dari kategori toko, isian manual, atau kategori produk Shopee.
// Fungsi murni (tanpa Supabase).
import { productKey } from './adsMath'
import { adminPctOf, findShopeeCategory, xtraRateOf, type SellerType } from './shopeeCategories'
import type { FeeCategory, Product } from './types'

/** Nilai bawaan kalau produk belum pernah diisi (sama dengan bawaan halaman Simulasi). */
export const DEFAULT_ADMIN_PCT = 8.25
export const DEFAULT_XTRA = true

type ProductFees = Pick<Product, 'admin_pct' | 'fee_category_id' | 'xtra' | 'xtra_category'>

/**
 * Persen XTRA (pecahan) produk ini: sesuai kategori XTRA yang dipilih (belum dipilih = kelompok E 9%),
 * dikurangi selisih tarif toko. Batas per barang diabaikan.
 */
export function productXtraRate(p: Pick<Product, 'xtra_category' | 'xtra_large'>, xtraDiscount = 0): number {
  return xtraRateOf(findShopeeCategory(p.xtra_category), Boolean(p.xtra_large), xtraDiscount).rate
}

/**
 * Persen admin yang berlaku untuk produk ini, atau null kalau belum pernah diisi. Urutan:
 * 1. kategori biaya admin buatan toko (yang sudah dihapus dilewati),
 * 2. isian manual (admin_pct),
 * 3. kategori produk Shopee (tabel admin sesuai jenis penjual toko); disimpan dengan admin_pct kosong
 *    supaya ikut kalau tabelnya diperbarui.
 */
export function effectiveAdminPct(
  p: Partial<ProductFees>,
  categories: FeeCategory[],
  seller: SellerType = 'non_mall',
): number | null {
  if (p.fee_category_id !== null && p.fee_category_id !== undefined) {
    const cat = categories.find((c) => c.id === p.fee_category_id)
    if (cat) return Number(cat.admin_pct)
  }
  if (p.admin_pct !== null && p.admin_pct !== undefined) return Number(p.admin_pct)
  const cat = findShopeeCategory(p.xtra_category)
  return cat ? adminPctOf(cat, seller) : null
}

/**
 * Porsi potongan yang berbeda antar produk (admin + XTRA, 0–1) per nama produk.
 * Hanya produk yang admin-nya sudah diketahui; sisanya tidak ada di hasil.
 * Variasi satu produk bisa berbeda catatan, jadi diambil variasi pertama yang punya data.
 */
export function productFeeComponents(
  products: Product[],
  categories: FeeCategory[],
  xtraDiscount = 0,
  seller: SellerType = 'non_mall',
): Map<string, number> {
  const out = new Map<string, number>()
  for (const p of products) {
    const key = productKey(p.product_name)
    if (out.has(key)) continue
    const pct = effectiveAdminPct(p, categories, seller)
    if (pct === null) continue
    out.set(key, pct / 100 + ((p.xtra ?? DEFAULT_XTRA) ? productXtraRate(p, xtraDiscount) : 0))
  }
  return out
}

/**
 * Persen XTRA (pecahan) per nama produk (kunci productKey) untuk produk yang kategori produk Shopee-nya sudah
 * dipilih di Simulasi Harga: sama dengan angka di Simulasi (tabel − selisih tarif toko; 0 kalau tidak ikut XTRA).
 * Produk tanpa kategori tidak ada di hasil. Variasi pertama yang punya kategori yang dipakai.
 */
export function productCategoryXtraRates(
  products: Pick<Product, 'product_name' | 'xtra' | 'xtra_category' | 'xtra_large'>[],
  xtraDiscount = 0,
): Map<string, number> {
  const out = new Map<string, number>()
  for (const p of products) {
    const key = productKey(p.product_name)
    if (out.has(key) || !findShopeeCategory(p.xtra_category)) continue
    out.set(key, (p.xtra ?? DEFAULT_XTRA) ? productXtraRate(p, xtraDiscount) : 0)
  }
  return out
}

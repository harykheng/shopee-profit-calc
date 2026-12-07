// Saran selisih tarif Gratis Ongkir XTRA toko (Pengaturan hitungan) dari laporan penghasilan: XTRA asli pesanan
// yang dibuat sejak tarif baru dibandingkan dengan tabel Shopee kategori produknya. Fungsi murni (tanpa Supabase).
//
// Hanya produk yang kategori produk Shopee-nya sudah dipilih (di Simulasi Harga) dan ikut XTRA: tanpa kategori,
// tabelnya tidak diketahui. Saran hanya muncul kalau pesanan cukup dan selisihnya seragam, karena satu angka
// selisih berlaku untuk semua kategori.
import { productKey } from './adsMath'
import { XTRA_CHANGE_DATE, type IncomeFeeLine } from './productFees'
import { DEFAULT_XTRA_PCT, DEFAULT_XTRA_PCT_LARGE, XTRA_CAP, findShopeeCategory, type SellerType } from './shopeeCategories'
import { MAX_XTRA_DISCOUNT_PCT } from './storeSettings'
import type { Product } from './types'

/** Minimal pesanan (baris produk) sejak tarif baru sebelum menyarankan. */
export const MIN_SUGGEST_LINES = 3
/** Bagian pesanan yang selisihnya harus sama dengan angka tengah (± SUGGEST_TOLERANCE poin). */
const MIN_AGREE = 0.8
const SUGGEST_TOLERANCE = 0.3

export interface XtraDiscountSuggestion {
  /** Selisih yang disarankan (poin persen, 1 desimal). */
  suggestedPct: number
  /** Selisih yang tersimpan sekarang (poin persen). */
  currentPct: number
  /** XTRA asli dan tabel Shopee (persen, angka tengah) untuk kalimat saran. */
  actualPct: number
  tablePct: number
  /** Jumlah pesanan (baris produk) dan produk yang dipakai. */
  orders: number
  products: number
  /** Tanggal tarif baru (YYYY-MM-DD). */
  from: string
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function suggestXtraDiscount(input: {
  lines: IncomeFeeLine[]
  products: Pick<Product, 'product_name' | 'xtra' | 'xtra_category' | 'xtra_large'>[]
  seller: SellerType
  /** Selisih tersimpan (poin persen). */
  currentPct: number
}): XtraDiscountSuggestion | null {
  const from = XTRA_CHANGE_DATE[input.seller]

  // Tabel XTRA (persen) per nama produk; variasi pertama yang punya kategori.
  const tableByName = new Map<string, number>()
  for (const p of input.products) {
    const key = productKey(p.product_name)
    const cat = findShopeeCategory(p.xtra_category)
    if (tableByName.has(key) || !cat || p.xtra === false) continue
    tableByName.set(key, p.xtra_large ? (cat.xtraPctLarge ?? DEFAULT_XTRA_PCT_LARGE) : (cat.xtraPct ?? DEFAULT_XTRA_PCT))
  }

  const gaps: number[] = []
  const actuals: number[] = []
  const tables: number[] = []
  const names = new Set<string>()
  for (const l of input.lines) {
    if ((l.created_date || l.released_date) < from || Number(l.pengembalian_dana) !== 0) continue
    const table = tableByName.get(productKey(l.product_name ?? ''))
    if (table === undefined) continue
    const xtra = Math.abs(Number(l.biaya_gratis_ongkir) || 0)
    const base = Number(l.harga_produk) - Math.max(-Number(l.voucher_subsidi), 0)
    // Tanpa XTRA (tidak ikut program) atau mungkin kena batas per barang: tidak bisa dibandingkan.
    if (xtra <= 0 || base <= 0 || xtra >= XTRA_CAP) continue
    const actual = (xtra / base) * 100
    gaps.push(table - actual)
    actuals.push(actual)
    tables.push(table)
    names.add(productKey(l.product_name ?? ''))
  }
  if (gaps.length < MIN_SUGGEST_LINES) return null

  const mid = median(gaps)
  const agree = gaps.filter((g) => Math.abs(g - mid) <= SUGGEST_TOLERANCE).length
  if (agree / gaps.length < MIN_AGREE) return null

  const suggestedPct = Math.min(Math.max(round1(mid), 0), MAX_XTRA_DISCOUNT_PCT)
  if (Math.abs(suggestedPct - input.currentPct) < 0.1) return null
  return {
    suggestedPct,
    currentPct: input.currentPct,
    actualPct: round1(median(actuals)),
    tablePct: round1(median(tables)),
    orders: gaps.length,
    products: names.size,
    from,
  }
}

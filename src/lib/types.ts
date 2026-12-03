export interface Store {
  id: number
  name: string
  /** Langganan berlaku sampai tanggal ini ("YYYY-MM-DD"); null = tidak dibatasi. */
  active_until: string | null
  /** Toko uji coba (stores.trial): data maks. 2 bulan, simulasi maks. 10 produk per hari. Tidak ada = berbayar. */
  trial?: boolean
  /** Nama toko belum diisi pemiliknya (dibuat dari halaman Pengelola tanpa nama): tampilkan jendela isi nama. */
  name_pending?: boolean
}

export interface Product {
  id: number
  store_id: number
  sku: string
  sku_source: 'sku' | 'sku_induk' | 'nama'
  product_name: string
  variant_name: string
  hpp: number | null
  /** % biaya admin untuk Simulasi Harga (null = belum diisi). Ada setelah SQL 20261007 dijalankan. */
  admin_pct?: number | null
  /** Ikut Gratis Ongkir XTRA (null = belum diisi). */
  xtra?: boolean | null
  /** Kategori biaya admin (tabel fee_categories). null = isian manual. Ada setelah SQL 20261014 dijalankan. */
  fee_category_id?: number | null
  /**
   * Kategori produk Shopee (kunci di src/lib/shopeeCategories.ts): menentukan biaya XTRA, dan biaya admin kalau
   * admin_pct kosong. Nama kolom "xtra_category" dari versi awal. null = belum dipilih. Ada setelah SQL 20261201.
   */
  xtra_category?: string | null
  /** Produk ukuran khusus (tarif & batas XTRA lebih tinggi). */
  xtra_large?: boolean | null
  updated_at: string
}

/** Kategori biaya admin buatan toko sendiri, mis. "Skincare" 8,25%. */
export interface FeeCategory {
  id: number
  store_id: number
  name: string
  /** Persen biaya admin (0–100). */
  admin_pct: number
}

export type ExpenseCategory = 'iklan_shopee' | 'meta_ads' | 'packaging' | 'lain_lain'

export const EXPENSE_CATEGORIES: { key: ExpenseCategory; label: string }[] = [
  { key: 'iklan_shopee', label: 'Iklan Shopee' },
  { key: 'meta_ads', label: 'Meta Ads' },
  { key: 'packaging', label: 'Packaging' },
  { key: 'lain_lain', label: 'Lain-lain' },
]

export interface Expense {
  id: number
  store_id: number
  month: string
  category: ExpenseCategory
  amount: number
  note: string
}

export interface MonthlyRecap {
  store_id: number
  store_name: string
  month: string
  total_income: number
  subtotal_pesanan: number
  total_modal: number
  total_expenses: number
  iklan_shopee: number
  meta_ads: number
  packaging: number
  lain_lain: number
  net_profit: number
  margin_pct: number | null
  total_qty: number
  items_missing_hpp: number
  expense_entries: number
  /** Dana dilepas dari tabel harian (tanpa penyesuaian). Kosong kalau SQL ke-2 belum dijalankan. */
  income_released?: number
  /** Total biaya penyesuaian bulan itu (sudah termasuk di total_income). */
  adjustments?: number
  /** Modal barang retur yang tidak bisa dijual lagi (sudah termasuk di total_modal). Ada setelah SQL 20261015. */
  returned_loss?: number
}

export interface ProductRecap {
  store_id: number
  month: string
  sku: string
  product_name: string
  variant_name: string
  qty_sold: number
  qty_returned: number
  total_modal: number | null
  missing_hpp: boolean
  // Kolom dari SQL 20261021 (tidak ada kalau belum dijalankan). Uang masuk asli dari Excel "Sudah Dilepas".
  item_count?: number
  items_with_income?: number
  income?: number | null
  qty_with_income?: number | null
  modal_with_income?: number | null
}

export interface DailyReconciliation {
  store_id: number
  day: string
  month: string
  income_subtotal: number
  total_income: number
  orders_subtotal: number
  order_count: number
  difference: number
  has_income: boolean
  has_orders: boolean
}

export interface ReturnedItem {
  order_no: string
  sku: string
  product_name: string
  variant_name: string
  qty: number
  returned_qty: number
  return_status: string
  completed_at: string
}

/** Pesanan masuk per bulan pesanan dibuat & kelompok status (view orders_by_created). */
export interface OrdersByCreated {
  store_id: number
  month: string
  status_group: 'selesai' | 'proses' | 'batal'
  order_count: number
  qty: number
  qty_returned: number
  subtotal: number
  /** Perkiraan modal: HPP terkunci kalau ada, kalau belum pakai HPP saat ini. */
  modal: number | null
  modal_returned: number | null
  items_missing_hpp: number
}

export interface UpsertCounts {
  inserted: number
  updated: number
  unchanged: number
}

/** Satu file iklan yang sudah di-upload (tabel ad_reports). */
export interface AdReport {
  id: number
  store_id: number
  period_start: string
  period_end: string
  source: 'keseluruhan' | 'otomatis' | 'grup'
  shop_name: string
  uploaded_at: string
}

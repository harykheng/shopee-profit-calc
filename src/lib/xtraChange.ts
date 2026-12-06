// Kenaikan biaya Gratis Ongkir XTRA (tarif per kategori mulai 1 Des 2026 Non-Shopee Mall / 1 Jan 2027 Shopee
// Mall). Potongan Shopee di analisis iklan diambil dari laporan penghasilan yang sudah cair, jadi selama beberapa
// minggu setelah tanggal itu masih berisi pesanan dengan tarif lama dan terlalu kecil. Fungsi di sini menaksir
// kenaikannya supaya potongan itu disesuaikan. Fungsi murni (tanpa Supabase).
//
// Tabel tarif XTRA lama per kategori tidak ada di aplikasi, jadi tarif lama toko diambil dari laporannya sendiri:
// biaya Gratis Ongkir XTRA ÷ subtotal pesanan di hari-hari yang dipakai sebagai dasar potongan. Kenaikan toko =
// tarif baru rata-rata produk (tabel kategori, dikurangi selisih tarif toko) − tarif di laporan. Kenaikan tiap
// produk dibagi sebanding tarif barunya (produk bertarif 0 tidak naik). Makin banyak pesanan bertarif baru yang
// sudah cair, makin kecil kenaikannya, jadi penyesuaian ini hilang sendiri.
import type { SellerType } from './shopeeCategories'
import { formatPercent, periodDays } from './format'

/** Tanggal tarif XTRA per kategori mulai berlaku, per jenis penjual. */
export const XTRA_CHANGE_DATE: Record<SellerType, string> = {
  non_mall: '2026-12-01',
  mall: '2027-01-01',
}

/**
 * Uang yang cair sampai sekian hari sesudah tanggal berlaku kebanyakan masih dari pesanan bertarif lama. Kalau dasar
 * potongan tidak punya hari cair sebelum batas ini, dasarnya sudah bertarif baru dan tidak disesuaikan lagi.
 */
export const XTRA_CHANGE_SETTLE_DAYS = 30

export interface XtraChangeAdjustment {
  /** Tanggal tarif baru berlaku (YYYY-MM-DD). */
  from: string
  /** Tarif XTRA di laporan penghasilan dasar potongan (pecahan dari subtotal pesanan). */
  basisXtra: number
  /** Tarif XTRA baru rata-rata produk toko (ditimbang penjualan). */
  newXtra: number
  /** Porsi periode iklan yang jatuh pada / setelah tanggal berlaku (0–1). */
  periodShare: number
  /** Tambahan potongan rata-rata toko (pecahan). */
  storeUplift: number
  /** Tambahan potongan per produk = tarif XTRA baru produk × faktor ini. */
  factor: number
}

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/**
 * Taksiran kenaikan potongan karena tarif XTRA baru, atau null kalau tidak perlu: periode iklan seluruhnya sebelum
 * tanggal berlaku, dasar potongan sudah bertarif baru, belum ada laporan, atau tarif di laporan tidak lebih rendah.
 * `newRates` = tarif XTRA baru per nama produk (productKey); `sales` = nilai penjualan per nama produk di periode
 * (untuk menimbang rata-rata; kalau kosong, rata-rata biasa).
 */
export function xtraChangeAdjustment(input: {
  start: string
  end: string
  seller: SellerType
  basisDays: { released_date: string; subtotal_pesanan: number; biaya_gratis_ongkir?: number | null }[]
  newRates: Map<string, number>
  sales: Map<string, number>
}): XtraChangeAdjustment | null {
  const { start, end, seller, basisDays, newRates, sales } = input
  const from = XTRA_CHANGE_DATE[seller]
  if (end < from) return null
  const settled = addDays(from, XTRA_CHANGE_SETTLE_DAYS)
  if (!basisDays.some((d) => d.released_date < settled)) return null

  let subtotal = 0
  let xtra = 0
  for (const d of basisDays) {
    subtotal += Number(d.subtotal_pesanan)
    xtra += Math.abs(Number(d.biaya_gratis_ongkir ?? 0))
  }
  if (subtotal <= 0 || newRates.size === 0) return null
  const basisXtra = xtra / subtotal

  let weighted = 0
  let weights = 0
  for (const [key, rate] of newRates) {
    const w = sales.get(key) ?? 0
    weighted += w * rate
    weights += w
  }
  const newXtra = weights > 0 ? weighted / weights : [...newRates.values()].reduce((s, r) => s + r, 0) / newRates.size
  if (newXtra <= basisXtra) return null

  const periodShare = start >= from ? 1 : periodDays(from, end) / periodDays(start, end)
  const factor = (1 - basisXtra / newXtra) * periodShare
  return { from, basisXtra, newXtra, periodShare, storeUplift: newXtra * factor, factor }
}

/** Kalimat singkat untuk tampilan & file .md. */
export function xtraChangeNote(a: XtraChangeAdjustment): string {
  const pct = (n: number) => formatPercent(n * 100)
  return (
    `Potongan sudah ditambah ±${pct(a.storeUplift)} karena tarif Gratis Ongkir XTRA naik mulai ` +
    `${a.from === XTRA_CHANGE_DATE.non_mall ? '1 Des 2026' : '1 Jan 2027'}: laporan penghasilan yang dipakai masih ` +
    `banyak berisi pesanan bertarif lama (XTRA ${pct(a.basisXtra)} dari penjualan, tarif baru produkmu ±${pct(a.newXtra)})` +
    (a.periodShare < 1 ? `, untuk bagian periode sejak tanggal itu (${Math.round(a.periodShare * 100)}%)` : '') +
    '.'
  )
}

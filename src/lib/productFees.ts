// Potongan Shopee asli per produk (ID Produk = Kode Produk di data iklan) dari baris laporan penghasilan Excel
// "Sudah Dilepas" (tabel income_orders), dengan tarif sebelum dan sejak tarif Gratis Ongkir XTRA baru dipisah.
// Fungsi murni (tanpa Supabase).
//
// - Tarif lama: 1 − penghasilan ÷ harga produk dari pesanan yang dibuat SEBELUM tanggal tarif baru (minimal
//   MIN_LINES_FOR_ACTUAL_FEE pesanan; bulan periode dulu, kalau kurang pakai semua bulan yang diberikan).
// - Tarif baru (periode iklan yang menyentuh tanggal itu, minimal 1 pesanan yang dibuat sejak tanggal itu):
//   persen Biaya Administrasi dan Gratis Ongkir XTRA dihitung dari (harga produk − voucher/diskon yang ditanggung
//   penjual), sama seperti Shopee menghitungnya; Biaya Proses Pesanan dari pesanan bertarif baru itu juga. Biaya
//   lain (voucher penjual, ongkir, AMS, dll.) tidak ikut berubah karena tarif, jadi diambil dari semua pesanan
//   produk itu (lebih banyak contoh, lebih stabil).
// - Produk tanpa pesanan bertarif baru, tapi kategori produknya sudah dipilih di Simulasi Harga: potongan lama
//   dengan Gratis Ongkir XTRA lama diganti persen XTRA kategori itu (tabel Shopee − selisih tarif toko, sama dengan
//   Simulasi). Biaya admin, proses, dan biaya lain tetap dari pesanan lama. Ditandai "(perkiraan dari kategori)".
// - Kategori belum dipilih: tarif lama apa adanya, ditandai "(tarif baru belum terbaca)"; TIDAK ditambah angka
//   rata-rata.
import { MAX_PRODUCT_FEE_RATE, MIN_LINES_FOR_ACTUAL_FEE } from './adsMath'
import { formatPercent } from './format'
import type { SellerType } from './shopeeCategories'

/** Tanggal tarif Gratis Ongkir XTRA per kategori mulai berlaku, per jenis penjual. */
export const XTRA_CHANGE_DATE: Record<SellerType, string> = {
  non_mall: '2026-12-01',
  mall: '2027-01-01',
}

export const xtraChangeLabel = (from: string) => (from === XTRA_CHANGE_DATE.mall ? '1 Jan 2027' : '1 Des 2026')

/** Satu baris income_orders (satu produk di satu pesanan). Biaya boleh bertanda minus (seperti di file Shopee). */
export interface IncomeFeeLine {
  product_id: string
  product_name: string | null
  /** Tanggal pesanan dibuat (YYYY-MM-DD); kosong = pakai tanggal dana dilepas. */
  created_date: string | null
  released_date: string
  harga_produk: number
  pengembalian_dana: number
  voucher_subsidi: number
  biaya_admin: number
  biaya_proses: number
  biaya_gratis_ongkir: number
  total_income: number
}

export interface ProductFee {
  /** Potongan total (0–1) dari harga produk. */
  rate: number
  /**
   * 'baru' = sudah dari pesanan bertarif baru; 'kategori' = pesanan lama dengan XTRA dari kategori produk di
   * Simulasi; 'lama' = pesanan sebelum tanggal tarif baru apa adanya.
   */
  tariff: 'baru' | 'kategori' | 'lama'
  /**
   * Persen admin & XTRA (0–1). Tarif baru: dari harga − voucher penjual pesanan bertarif baru. Kategori: admin dari
   * pesanan lama, XTRA dari kategori. Tarif lama: null.
   */
  adminPct: number | null
  xtraPct: number | null
  /** Jumlah pesanan bertarif baru yang dipakai. */
  newLines: number
  name: string
}

export interface ProductFees {
  /** Tanggal tarif baru, atau null kalau periode seluruhnya sebelum tanggal itu (tidak perlu dipisah). */
  changeFrom: string | null
  /** Per ID Produk. */
  byId: Map<string, ProductFee>
}

const abs = (n: number) => Math.abs(Number(n) || 0)
const monthOf = (day: string) => `${day.slice(0, 7)}-01`

interface Totals {
  lines: number
  harga: number
  income: number
  admin: number
  proses: number
  xtra: number
  /** Voucher/diskon yang ditanggung penjual (positif). */
  sellerVoucher: number
}

function totals(lines: IncomeFeeLine[]): Totals {
  const t: Totals = { lines: 0, harga: 0, income: 0, admin: 0, proses: 0, xtra: 0, sellerVoucher: 0 }
  for (const l of lines) {
    t.lines++
    t.harga += Number(l.harga_produk)
    t.income += Number(l.total_income)
    t.admin += abs(l.biaya_admin)
    t.proses += abs(l.biaya_proses)
    t.xtra += abs(l.biaya_gratis_ongkir)
    // Kolom voucher berisi voucher penjual (minus) dan subsidi Shopee (plus); yang minus = ditanggung penjual.
    t.sellerVoucher += Math.max(-Number(l.voucher_subsidi), 0)
  }
  return t
}

const clamp = (r: number) => Math.min(Math.max(r, 0), MAX_PRODUCT_FEE_RATE)

/** Potongan total 1 − penghasilan ÷ harga, atau null kalau contohnya kurang. */
function totalRate(t: Totals, minLines: number): number | null {
  if (t.lines < minLines || t.harga <= 0) return null
  return clamp(1 - t.income / t.harga)
}

/**
 * Potongan asli per ID Produk. `periodStart`/`periodEnd` = periode iklan (YYYY-MM-DD); `lines` = baris laporan
 * penghasilan bulan periode + beberapa bulan sebelumnya. Pesanan yang di-refund dan baris tanpa ID Produk dilewati.
 */
export function productFeesFromIncome(input: {
  lines: IncomeFeeLine[]
  periodStart: string
  periodEnd: string
  seller: SellerType
  /**
   * Persen XTRA baru (0–1) dari kategori produk yang dipilih di Simulasi Harga, per nama produk (laporan
   * penghasilan); null = kategori belum dipilih. Tanpa ini semua produk tanpa pesanan baru memakai tarif lama.
   */
  categoryXtra?: (productName: string) => number | null
}): ProductFees {
  const { periodStart, periodEnd, seller } = input
  const from = XTRA_CHANGE_DATE[seller]
  const split = periodEnd >= from
  const periodMonth = monthOf(periodStart)

  const byProduct = new Map<string, IncomeFeeLine[]>()
  for (const l of input.lines) {
    if (!l.product_id || Number(l.pengembalian_dana) !== 0) continue
    const list = byProduct.get(l.product_id)
    if (list) list.push(l)
    else byProduct.set(l.product_id, [l])
  }

  const byId = new Map<string, ProductFee>()
  for (const [id, all] of byProduct) {
    const name = all.find((l) => l.product_name)?.product_name ?? ''
    const createdOf = (l: IncomeFeeLine) => l.created_date || l.released_date
    const fresh = split ? all.filter((l) => createdOf(l) >= from) : []
    const old = split ? all.filter((l) => createdOf(l) < from) : all

    if (fresh.length > 0) {
      const n = totals(fresh)
      const base = n.harga - n.sellerVoucher
      if (n.harga > 0 && base > 0) {
        const adminPct = n.admin / base
        const xtraPct = n.xtra / base
        // Biaya lain (voucher penjual, ongkir, AMS, …) dari semua pesanan produk ini kalau cukup, supaya
        // 1–2 pesanan yang kebetulan kena voucher tidak menentukan semuanya.
        const h = all.length >= MIN_LINES_FOR_ACTUAL_FEE ? totals(all) : n
        const other = (h.harga - h.income - h.admin - h.proses - h.xtra) / h.harga
        const sellerShare = h.sellerVoucher / h.harga
        const rate = clamp((adminPct + xtraPct) * (1 - sellerShare) + n.proses / n.harga + other)
        byId.set(id, { rate, tariff: 'baru', adminPct, xtraPct, newLines: n.lines, name })
        continue
      }
    }

    // Tarif lama: bulan periode dulu (minimal 3 pesanan), kalau kurang semua bulan yang diberikan.
    const inPeriod = totals(old.filter((l) => monthOf(l.released_date) >= periodMonth))
    const t = totalRate(inPeriod, MIN_LINES_FOR_ACTUAL_FEE) !== null ? inPeriod : totals(old)
    const rate = totalRate(t, MIN_LINES_FOR_ACTUAL_FEE)
    if (rate === null) continue

    // Belum ada pesanan bertarif baru: XTRA lama diganti XTRA kategori (kalau kategori sudah dipilih).
    const catXtra = split && name ? (input.categoryXtra?.(name) ?? null) : null
    if (catXtra !== null) {
      const base = t.harga - t.sellerVoucher
      const est = clamp(rate - t.xtra / t.harga + catXtra * (base / t.harga))
      byId.set(id, {
        rate: est,
        tariff: 'kategori',
        adminPct: base > 0 ? t.admin / base : null,
        xtraPct: catXtra,
        newLines: 0,
        name,
      })
      continue
    }
    byId.set(id, { rate, tariff: 'lama', adminPct: null, xtraPct: null, newLines: 0, name })
  }
  return { changeFrom: split ? from : null, byId }
}

/** Potongan per ID Produk saja (bentuk yang dipakai analyzeAds / findAdCandidates). */
export const feeRatesOf = (fees: ProductFees) => new Map([...fees.byId].map(([id, f]) => [id, f.rate]))

/** ID Produk per nama (kunci productKey dipakai pemanggil) dari baris laporan, ambil ID yang paling banyak pesanannya. */
export function productIdsByName(lines: IncomeFeeLine[], keyOf: (name: string) => string): Map<string, string> {
  const counts = new Map<string, Map<string, number>>()
  for (const l of lines) {
    const k = keyOf(l.product_name ?? '')
    if (!k || !l.product_id) continue
    const m = counts.get(k) ?? new Map<string, number>()
    m.set(l.product_id, (m.get(l.product_id) ?? 0) + 1)
    counts.set(k, m)
  }
  const out = new Map<string, string>()
  for (const [k, m] of counts) out.set(k, [...m].sort((a, b) => b[1] - a[1])[0][0])
  return out
}

/** Asal potongan satu produk di analisis iklan. */
type FeeSourceLike = { code: string; name: string; feeSource: 'aktual' | 'produk' | 'rata-rata' }

/**
 * Tanda di belakang potongan produk kalau periode menyentuh tarif baru: '' = tarif asli baru;
 * '(perkiraan dari kategori)' = pesanan lama dengan XTRA kategori; '(tarif baru belum terbaca)' = potongan asli tapi
 * dari pesanan bertarif lama; '(perkiraan)' = bukan potongan asli.
 */
export function feeTariffMark(p: FeeSourceLike, fees: ProductFees | null | undefined): string {
  if (!fees?.changeFrom) return ''
  if (p.feeSource !== 'aktual') return '(perkiraan)'
  const t = fees.byId.get(p.code)?.tariff
  return t === 'baru' ? '' : t === 'kategori' ? '(perkiraan dari kategori)' : '(tarif baru belum terbaca)'
}

/** Produk yang potongannya sudah dari pesanan bertarif baru. Persen 0–1. */
export interface TariffActual {
  name: string
  adminPct: number | null
  xtraPct: number | null
  newLines: number
}

export interface FeeTariffSummary {
  from: string
  actual: TariffActual[]
  /** Pesanan lama + XTRA dari kategori di Simulasi (adminPct dari pesanan lama, xtraPct dari kategori). */
  category: TariffActual[]
  oldTariff: string[]
  estimate: string[]
}

/** Persen tarif (0–1) untuk teks, '–' kalau kosong. */
export const tariffPct = (n: number | null) => (n === null ? '–' : formatPercent(n * 100))

/**
 * Produk mana yang sudah memakai tarif asli dan mana yang masih tarif lama / perkiraan (untuk tampilan & file .md),
 * atau null kalau periode seluruhnya sebelum tarif baru / tidak ada produk. Urutan produk dipertahankan.
 */
export function feeTariffSummary(products: FeeSourceLike[], fees: ProductFees | null | undefined): FeeTariffSummary | null {
  if (!fees?.changeFrom || products.length === 0) return null
  const actual: TariffActual[] = []
  const category: TariffActual[] = []
  const oldTariff: string[] = []
  const estimate: string[] = []
  for (const p of products) {
    const f = p.feeSource === 'aktual' ? fees.byId.get(p.code) : undefined
    const name = p.name.replace(/\s+/g, ' ').trim()
    if (f?.tariff === 'baru') actual.push({ name, adminPct: f.adminPct, xtraPct: f.xtraPct, newLines: f.newLines })
    else if (f?.tariff === 'kategori') category.push({ name, adminPct: f.adminPct, xtraPct: f.xtraPct, newLines: 0 })
    else if (f) oldTariff.push(name)
    else estimate.push(name)
  }
  return { from: fees.changeFrom, actual, category, oldTariff, estimate }
}

/** "Asepso (admin 8,3% dari pesanan lama, XTRA 7,5% dari kategori)" */
export const tariffCategoryText = (a: TariffActual) =>
  `${a.name} (admin ${tariffPct(a.adminPct)} dari pesanan lama, XTRA ${tariffPct(a.xtraPct)} dari kategori)`

/** "HEROCYN (admin 9%, XTRA 7,5%, 4 pesanan)" */
export const tariffActualText = (a: TariffActual) =>
  `${a.name} (admin ${tariffPct(a.adminPct)}, XTRA ${tariffPct(a.xtraPct)}, ${a.newLines} pesanan)`

/** Baris teks (markdown sederhana) dari feeTariffSummary. */
export function feeTariffLines(s: FeeTariffSummary): string[] {
  const date = xtraChangeLabel(s.from)
  const out: string[] = []
  out.push(
    `- **Tarif Gratis Ongkir XTRA baru mulai ${date}.** Potongan per produk diambil dari laporan penghasilan ` +
      `(Biaya Administrasi, Biaya Proses Pesanan, Gratis Ongkir XTRA per pesanan), tanpa tambahan angka rata-rata.`,
  )
  out.push(
    `  - Sudah memakai tarif asli sejak ${date}: ` + (s.actual.length > 0 ? s.actual.map(tariffActualText).join('; ') : 'belum ada') + '.',
  )
  if (s.category.length > 0) {
    out.push(
      `  - Perkiraan dari kategori (belum ada pesanan sejak ${date} di laporan penghasilan; Gratis Ongkir XTRA dari ` +
        `kategori produk di Simulasi Harga, biaya admin, proses, dan lainnya dari pesanan lama): ` +
        `${s.category.map(tariffCategoryText).join('; ')}.`,
    )
  }
  if (s.oldTariff.length > 0) {
    out.push(
      `  - Masih tarif lama, karena belum ada pesanan sejak ${date} di laporan penghasilan dan kategori produk belum ` +
        `dipilih di Simulasi Harga (tarif baru belum terbaca; potongan sebenarnya bisa lebih besar): ` +
        `${s.oldTariff.join('; ')}.`,
    )
  }
  if (s.estimate.length > 0) {
    out.push(`  - Perkiraan (belum ada potongan asli produk ini, pakai rata-rata toko): ${s.estimate.join('; ')}.`)
  }
  return out
}

// Batas modal: modal (HPP) per barang paling tinggi supaya iklan masih balik modal / untung, dari data iklan saja.
// Dipakai di Cek cepat (khusus Profit Shopee) untuk membaca data iklan toko lain tanpa tahu HPP-nya.
// Fungsi murni: tidak memakai HPP, pesanan, atau laporan toko yang sedang dibuka.
import { formatPercent, formatRupiah } from './format'

export interface HppLimitInput {
  name: string
  /** Biaya iklan, terjual, dan omzet versi Shopee (termasuk pesanan batal & retur). */
  spend: number
  sold: number
  gmv: number
  /** Potongan Shopee (0–1) dari harga jual: admin, XTRA, biaya proses, dll. */
  feeRate: number
  /** Anggapan porsi batal + retur (0–1). Dikurangi dari omzet & terjual Shopee. */
  lostShare: number
  /** Target untung setelah iklan (0–1) dari harga jual. */
  adsProfit: number
}

export type HppLimitStatus =
  /** Ada batas modal yang masih untung sesuai target. */
  | 'ok'
  /** Masih bisa balik modal, tapi tidak bisa mencapai target untung berapa pun modalnya. */
  | 'tipis'
  /** Potongan + biaya iklan sudah ≥ harga jual: rugi walau modalnya Rp0. */
  | 'rugi'
  /** Ada biaya iklan tapi belum ada penjualan. */
  | 'belum_terjual'

export interface HppLimitResult {
  name: string
  spend: number
  /** Harga jual rata-rata dari data iklan (omzet ÷ terjual). */
  price: number | null
  shopeeRoas: number | null
  /** ROAS setelah dikurangi anggapan batal + retur. */
  realRoas: number | null
  /** Terjual setelah dikurangi anggapan batal + retur. */
  netSold: number
  /** Biaya iklan per barang terjual (bersih). */
  adCostPerUnit: number | null
  /** Modal maksimal supaya untung Rp0 setelah iklan. null kalau tidak bisa dihitung. */
  breakEvenHpp: number | null
  /** Modal maksimal supaya untung sesuai target. null kalau tidak mungkin / tidak bisa dihitung. */
  targetHpp: number | null
  status: HppLimitStatus
}

/** Pembulatan ke bawah per Rp50 supaya angka batas tidak terlalu "pas" (dan tidak melebihi batas asli). */
const floor50 = (n: number) => Math.floor(n / 50) * 50

export function hppLimit(input: HppLimitInput): HppLimitResult {
  const { name, spend, sold, gmv, feeRate, adsProfit } = input
  const lost = Math.min(Math.max(input.lostShare, 0), 0.99)
  const price = sold > 0 && gmv > 0 ? gmv / sold : null
  const shopeeRoas = spend > 0 ? gmv / spend : null
  const realRoas = shopeeRoas !== null ? shopeeRoas * (1 - lost) : null
  const netSold = sold * (1 - lost)
  const base = { name, spend, price, shopeeRoas, realRoas, netSold }

  if (price === null || realRoas === null || realRoas <= 0 || netSold <= 0) {
    return { ...base, adCostPerUnit: null, breakEvenHpp: null, targetHpp: null, status: 'belum_terjual' }
  }
  // Biaya iklan per barang = harga ÷ ROAS nyata (sama dengan biaya ÷ terjual bersih).
  const adCostPerUnit = price / realRoas
  const breakEven = price * (1 - feeRate) - adCostPerUnit
  const target = breakEven - price * adsProfit
  if (breakEven <= 0) {
    return { ...base, adCostPerUnit, breakEvenHpp: null, targetHpp: null, status: 'rugi' }
  }
  return {
    ...base,
    adCostPerUnit,
    breakEvenHpp: floor50(breakEven),
    targetHpp: target > 0 ? floor50(target) : null,
    status: target > 0 ? 'ok' : 'tipis',
  }
}

/** Untung per barang & total setelah iklan kalau modalnya diketahui. null kalau batas tidak bisa dihitung. */
export function profitWithHpp(
  r: HppLimitResult,
  feeRate: number,
  hpp: number,
): { perUnit: number; total: number } | null {
  if (r.price === null || r.adCostPerUnit === null) return null
  const perUnit = r.price * (1 - feeRate) - hpp - r.adCostPerUnit
  return { perUnit, total: perUnit * r.netSold }
}

/** Urutan tampil: biaya iklan terbesar dulu (yang paling berpengaruh). */
export function sortBySpend(list: HppLimitResult[]): HppLimitResult[] {
  return [...list].sort((a, b) => b.spend - a.spend)
}

const roasText = (v: number | null) =>
  v === null ? '–' : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v)

/**
 * Teks siap kirim di chat untuk satu produk. Selalu menyebut anggapan potongan dan batal + retur,
 * supaya angka tidak dibaca sebagai pasti.
 */
export function hppLimitMessage(
  r: HppLimitResult,
  opts: { feeRate: number; lostShare: number; adsProfit: number; hpp?: number | null },
): string {
  const assumptions = `potongan Shopee ${formatPercent(opts.feeRate * 100)} dan batal + retur ${formatPercent(opts.lostShare * 100)}`
  const head = `${r.name}: biaya iklan ${formatRupiah(r.spend)}, ROAS di Shopee ${roasText(r.shopeeRoas)}.`
  if (r.status === 'belum_terjual') return `${head} Belum ada penjualan dari iklan ini, jadi biayanya belum menghasilkan apa-apa.`
  if (r.status === 'rugi') {
    return `${head} Dengan anggapan ${assumptions}, potongan + biaya iklan sudah habis memakan harga jual ${formatRupiah(r.price)}. Iklan ini rugi berapa pun modalnya.`
  }
  const target = formatPercent(opts.adsProfit * 100)
  const lines = [
    `${head} Dengan anggapan ${assumptions}, iklan ini baru balik modal kalau modal per barang di bawah ${formatRupiah(r.breakEvenHpp)}` +
      (r.targetHpp !== null
        ? `, dan untung ${target} kalau modal di bawah ${formatRupiah(r.targetHpp)}.`
        : `; untung ${target} tidak mungkin tercapai dengan ROAS ini.`),
  ]
  if (opts.hpp !== null && opts.hpp !== undefined) {
    const p = profitWithHpp(r, opts.feeRate, opts.hpp)
    if (p) {
      lines.push(
        `Dengan modal ${formatRupiah(opts.hpp)}, ${p.perUnit < 0 ? 'rugi' : 'untung'} sekitar ${formatRupiah(Math.abs(p.perUnit))} per barang setelah iklan (${p.total < 0 ? 'rugi' : 'untung'} sekitar ${formatRupiah(Math.abs(p.total))} dari iklan ini).`,
      )
    }
  }
  return lines.join(' ')
}

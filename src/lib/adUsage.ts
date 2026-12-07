// Penggunaan iklan (biaya iklan ÷ penjualan toko) dibandingkan syarat program Shopee "Hemat Biaya Layanan s.d.
// 1,5% dengan Tingkatkan Penggunaan Saldo Iklan": selama penggunaan iklan minimal AD_USAGE_MIN_PCT, biaya
// layanan Gratis Ongkir XTRA toko lebih rendah (selisih tarif XTRA di Pengaturan hitungan). Fungsi murni.
//
// Rumus pasti Shopee ("penggunaan biaya iklan bersih") dan periodenya tidak diketahui; ini perkiraan dari data
// yang ada: biaya iklan periode ini ÷ penjualan toko (pesanan dibuat di periode ini, tidak batal). Angka resmi
// ada di Seller Centre.

/** Syarat minimal penggunaan iklan (persen dari penjualan), dari halaman program di Seller Centre. */
export const AD_USAGE_MIN_PCT = 4
/** Di bawah batas × ini dianggap "dekat batas". */
const NEAR_FACTOR = 1.25

export interface AdUsage {
  /** Persen biaya iklan dari penjualan toko. */
  pct: number
  spend: number
  sales: number
  /** Biaya iklan paling kecil supaya tetap memenuhi syarat (Rp). */
  minSpend: number
  /** 'aman' = jauh di atas batas, 'dekat' = di atas batas tapi < 1,25 × batas, 'di_bawah' = di bawah batas. */
  status: 'aman' | 'dekat' | 'di_bawah'
}

export function adUsage(spend: number, sales: number, minPct = AD_USAGE_MIN_PCT): AdUsage | null {
  if (!(sales > 0) || !(spend >= 0)) return null
  const pct = (spend / sales) * 100
  const status = pct < minPct ? 'di_bawah' : pct < minPct * NEAR_FACTOR ? 'dekat' : 'aman'
  return { pct, spend, sales, minSpend: Math.ceil((sales * minPct) / 100), status }
}

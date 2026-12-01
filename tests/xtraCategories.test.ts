import { describe, expect, it } from 'vitest'
import { XTRA_FEE_RATE, priceLadder, simulatePrice, type PriceSimInput } from '../src/lib/adsMath'
import {
  XTRA_CAP,
  XTRA_CAP_LARGE,
  XTRA_CATEGORIES,
  findXtraCategory,
  xtraCategoryGroups,
  xtraCategoryLabel,
  xtraFeeFor,
  xtraRateOf,
} from '../src/lib/xtraCategories'

describe('tabel kategori XTRA', () => {
  it('kunci unik dan persen masuk akal', () => {
    expect(new Set(XTRA_CATEGORIES.map((c) => c.key)).size).toBe(XTRA_CATEGORIES.length)
    for (const c of XTRA_CATEGORIES) {
      expect(c.pct).toBeGreaterThan(0)
      expect(c.pct).toBeLessThan(20)
      expect(c.pctLarge).toBeGreaterThanOrEqual(c.pct)
      expect(c.code).toMatch(/^[A-H]$/)
    }
  })

  it('tarif Shopee mulai 1 Des 2026: contoh per kelompok', () => {
    expect(findXtraCategory('perawatan-kecantikan-perawatan-wajah')).toMatchObject({ code: 'E', pct: 9, pctLarge: 11 })
    expect(findXtraCategory('perawatan-kecantikan-kosmetik')).toMatchObject({ pct: 9, pctLarge: 11 })
    expect(findXtraCategory('audio-amplifier-mixer')).toMatchObject({ code: 'D', pct: 8.5, pctLarge: 10.5 })
    expect(Math.min(...XTRA_CATEGORIES.map((c) => c.pct))).toBe(1.5)
    expect(Math.max(...XTRA_CATEGORIES.map((c) => c.pct))).toBe(11)
    expect(Math.max(...XTRA_CATEGORIES.map((c) => c.pctLarge))).toBe(13)
  })

  it('sub kategori dengan beberapa tarif dibedakan per jenis produk', () => {
    const diri = XTRA_CATEGORIES.filter((c) => c.group === 'Kesehatan' && c.sub === 'Perawatan Diri')
    expect(diri.map((c) => c.code)).toEqual(['D', 'E', 'H'])
    expect(diri.every((c) => c.detail)).toBe(true)
    expect(xtraCategoryLabel(diri[0])).toBe('Perawatan Diri: Cairan Lensa & Obat Tetes Mata, Popok Dewasa')
    expect(xtraCategoryLabel(diri[1]).endsWith(', dll.')).toBe(true)
    expect(xtraCategoryLabel(findXtraCategory('perawatan-kecantikan-kosmetik')!)).toBe('Kosmetik')
  })

  it('motor punya kategori sendiri (di halaman Shopee tertulis di bawah Perlengkapan Rumah)', () => {
    const motor = XTRA_CATEGORIES.filter((c) => c.group === 'Sepeda Motor')
    expect(motor.length).toBeGreaterThan(0)
    expect(XTRA_CATEGORIES.some((c) => c.group === 'Perlengkapan Rumah' && /Motor/.test(c.sub))).toBe(false)
  })

  it('dropdown: kategori utama berurutan, semua baris masuk', () => {
    const groups = xtraCategoryGroups()
    expect(groups.reduce((s, g) => s + g.items.length, 0)).toBe(XTRA_CATEGORIES.length)
    expect(groups.map((g) => g.group)).toContain('Perawatan & Kecantikan')
  })

  it('kunci kosong / tidak dikenal → null', () => {
    expect(findXtraCategory(null)).toBeNull()
    expect(findXtraCategory('')).toBeNull()
    expect(findXtraCategory('tidak-ada')).toBeNull()
  })
})

describe('biaya XTRA', () => {
  const wajah = findXtraCategory('perawatan-kecantikan-perawatan-wajah')

  it('kategori belum dipilih: seperti kelompok E (9% / 11%), dengan batasnya', () => {
    expect(xtraRateOf(null, false)).toEqual({ rate: 0.09, cap: XTRA_CAP })
    expect(xtraRateOf(null, true)).toEqual({ rate: 0.11, cap: XTRA_CAP_LARGE })
    expect(xtraFeeFor(100_000, xtraRateOf(null, false))).toBeCloseTo(9_000)
    expect(xtraFeeFor(2_000_000, xtraRateOf(null, false))).toBe(60_000)
    // 4% lama hanya sisa cadangan simulatePrice kalau xtraRate tidak diberikan.
    expect(XTRA_FEE_RATE).toBe(0.04)
  })

  it('selisih tarif toko: Perawatan Tubuh 9% − 1,5 poin = 7,5% (pesanan asli Rp5.400 dari Rp72.000)', () => {
    const tubuh = findXtraCategory('perawatan-kecantikan-perawatan-tubuh')
    expect(tubuh).toMatchObject({ code: 'E', pct: 9 })
    const r = xtraRateOf(tubuh, false, 0.015)
    expect(r).toEqual({ rate: 0.075, cap: XTRA_CAP })
    expect(xtraFeeFor(72_000, r)).toBeCloseTo(5_400, 6)
    // Ukuran khusus ikut turun; batas tetap.
    expect(xtraRateOf(tubuh, true, 0.015)).toEqual({ rate: 0.095, cap: XTRA_CAP_LARGE })
    // Tidak pernah di bawah 0; perkiraan lama 4% (tanpa kategori) tidak ikut dikurangi.
    expect(xtraRateOf(findXtraCategory('audio-amplifier-mixer'), false, 0.5).rate).toBe(0)
    // Belum dipilih (kelompok E 9%) juga ikut dikurangi: 7,5%.
    expect(xtraRateOf(null, false, 0.015)).toEqual({ rate: 0.075, cap: XTRA_CAP })
  })

  it('ukuran biasa maks Rp60.000, ukuran khusus maks Rp80.000 per barang', () => {
    expect(xtraRateOf(wajah, false)).toEqual({ rate: 0.09, cap: XTRA_CAP })
    expect(xtraRateOf(wajah, true)).toEqual({ rate: 0.11, cap: XTRA_CAP_LARGE })
    expect(xtraFeeFor(100_000, xtraRateOf(wajah, false))).toBeCloseTo(9_000)
    expect(xtraFeeFor(1_000_000, xtraRateOf(wajah, false))).toBe(60_000)
    expect(xtraFeeFor(1_000_000, xtraRateOf(wajah, true))).toBe(80_000)
  })
})

describe('simulasi dengan tarif & batas XTRA', () => {
  const base: Omit<PriceSimInput, 'hpp' | 'price'> = {
    adminRate: 0.0825,
    xtra: true,
    xtraRate: 0.09,
    xtraCap: 60_000,
    processFee: 1250,
    packaging: 0,
    realisticRoas: 5.5,
  }

  it('harga murah: XTRA = persen × harga', () => {
    const r = simulatePrice({ ...base, hpp: 40_000, price: 100_000 })
    expect(r.xtraFee).toBeCloseTo(9_000)
    // 100.000 − 8.250 − 9.000 − 1.250 − 40.000
    expect(r.profit).toBeCloseTo(41_500)
  })

  it('harga mahal: XTRA berhenti di batasnya', () => {
    const r = simulatePrice({ ...base, hpp: 500_000, price: 1_000_000 })
    expect(r.xtraFee).toBe(60_000)
    expect(r.profit).toBeCloseTo(1_000_000 - 82_500 - 60_000 - 1_250 - 500_000)
  })

  it('tanpa xtraRate: tetap 4% seperti sebelumnya', () => {
    const r = simulatePrice({ ...base, xtraRate: undefined, xtraCap: undefined, hpp: 40_000, price: 100_000 })
    expect(r.xtraFee).toBeCloseTo(4_000)
  })

  it('tidak ikut XTRA: kategori diabaikan', () => {
    const r = simulatePrice({ ...base, xtra: false, hpp: 40_000, price: 100_000 })
    expect(r.xtraFee).toBe(0)
  })

  it('saran harga di atas batas: dihitung dengan XTRA = batasnya, dan harga itu memang untung 20%', () => {
    const r = simulatePrice({ ...base, hpp: 600_000, price: 1 })
    const p = r.priceTargetMargin?.exact ?? 0
    // Persen saja: 601.250 ÷ (1 − 0,0825 − 0,09 − 0,2) = 956.636 → XTRA 86.097 > batas.
    // Dengan batas: (601.250 + 60.000) ÷ (1 − 0,0825 − 0,2) = 921.603.
    expect(p).toBeCloseTo(661_250 / 0.7175, 3)
    const check = simulatePrice({ ...base, hpp: 600_000, price: p })
    expect(check.xtraFee).toBe(60_000)
    expect(check.margin).toBeCloseTo(0.2, 9)
  })

  it('saran harga di bawah batas: sama dengan rumus persen', () => {
    const r = simulatePrice({ ...base, hpp: 40_000, price: 1 })
    expect(r.priceTargetMargin?.exact).toBeCloseTo(41_250 / (1 - 0.0825 - 0.09 - 0.2), 6)
  })

  it('saran harga dari modal ikut tarif kategori', () => {
    const withCat = priceLadder({ ...base, hpp: 50_000 })
    const old = priceLadder({ ...base, xtraRate: undefined, xtraCap: undefined, hpp: 50_000 })
    expect(withCat.recommended).not.toBeNull()
    expect(withCat.recommended!).toBeGreaterThan(old.recommended!)
  })
})

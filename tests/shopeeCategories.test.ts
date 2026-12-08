import { describe, expect, it } from 'vitest'
import { XTRA_FEE_RATE, priceLadder, simulatePrice, type PriceSimInput } from '../src/lib/adsMath'
import {
  MALL_PAYMENT_CAP,
  SHOPEE_CATEGORIES,
  adminPctOf,
  paymentRateOf,
  XTRA_CAP,
  XTRA_CAP_LARGE,
  findShopeeCategory,
  matchingType,
  searchShopeeCategories,
  shopeeCategoryLabel,
  xtraFeeFor,
  xtraRateOf,
  XTRA_ADS_PROMO_PCT,
  storeHasAdsPromo,
  xtraDiscountOf,
} from '../src/lib/shopeeCategories'

const findXtraCategory = findShopeeCategory // nama lama di tes di bawah

describe('tabel kategori produk Shopee', () => {
  it('kunci unik, persen masuk akal', () => {
    expect(new Set(SHOPEE_CATEGORIES.map((c) => c.key)).size).toBe(SHOPEE_CATEGORIES.length)
    for (const c of SHOPEE_CATEGORIES) {
      expect(c.adminPct).toBeGreaterThan(0)
      expect(c.adminPct).toBeLessThanOrEqual(12.5)
      if (c.xtraPct !== null) {
        expect(c.xtraPct).toBeGreaterThan(0)
        expect(c.xtraPctLarge).toBeGreaterThanOrEqual(c.xtraPct)
      }
      expect(c.types.length).toBeGreaterThan(0)
    }
  })

  it('cocok dengan pesanan asli Harel Beauty: sabun batang = Perawatan Tubuh, admin 8,25%, XTRA 9%', () => {
    const tubuh = findShopeeCategory('perawatan-kecantikan-perawatan-tubuh')
    expect(tubuh).toMatchObject({ group: 'Perawatan & Kecantikan', adminPct: 8.25, xtraPct: 9, xtraPctLarge: 11 })
    // Biaya Platform Rp7.190 = 8,25% × Rp72.000 + Rp1.250
    expect(72_000 * (tubuh!.adminPct / 100) + 1_250).toBeCloseTo(7_190, 6)
    expect(findShopeeCategory('perawatan-kecantikan-kosmetik')).toMatchObject({ adminPct: 8.25, xtraPct: 9 })
    expect(findShopeeCategory('audio-amplifier-mixer')).toMatchObject({ adminPct: 9, xtraPct: 8.5, xtraPctLarge: 10.5 })
  })

  it('batas tarif sesuai artikel Shopee', () => {
    const admin = new Set(SHOPEE_CATEGORIES.map((c) => c.adminPct))
    expect([...admin].sort((a, b) => a - b)).toEqual([2.5, 4.25, 5.25, 6.5, 6.75, 8.25, 9, 9.5, 10])
    const xtra = SHOPEE_CATEGORIES.map((c) => c.xtraPct).filter((p): p is number => p !== null)
    expect(Math.min(...xtra)).toBe(1.5)
    expect(Math.max(...xtra)).toBe(11)
  })

  it('sub kategori dengan tarif berbeda antar jenis produk dipecah, kuncinya dari jenis produk', () => {
    const diri = SHOPEE_CATEGORIES.filter((c) => c.group === 'Kesehatan' && c.sub === 'Perawatan Diri')
    expect(diri.length).toBeGreaterThan(1)
    expect(diri.every((c) => c.split && c.key.startsWith('kesehatan-perawatan-diri--'))).toBe(true)
    expect(findShopeeCategory('kesehatan-perawatan-diri--hand-sanitizer')).toMatchObject({ adminPct: 10, xtraPct: 9 })
    expect(shopeeCategoryLabel(findShopeeCategory('kesehatan-perawatan-diri--hand-sanitizer')!)).toBe(
      'Perawatan Diri: Hand Sanitizer',
    )
    expect(shopeeCategoryLabel(findShopeeCategory('perawatan-kecantikan-kosmetik')!)).toBe('Kosmetik')
    const long = diri.find((c) => c.types.length > 48)!
    expect(shopeeCategoryLabel(long).endsWith(', dll.')).toBe(true)
  })

  it('motor & mobil memakai nama kategori XTRA (di halaman Shopee kadang tertulis di bawah kategori lain)', () => {
    expect(SHOPEE_CATEGORIES.some((c) => c.group === 'Sepeda Motor')).toBe(true)
    expect(SHOPEE_CATEGORIES.some((c) => c.group === 'Perlengkapan Rumah' && /Motor/.test(c.sub))).toBe(false)
  })

  it('kategori yang tidak ada di tabel XTRA: XTRA kosong (pakai bawaan)', () => {
    const kaleng = findShopeeCategory('makanan-minuman-bahan-pokok--buah-kaleng')
    expect(kaleng).toMatchObject({ adminPct: 9.5, xtraPct: null })
    expect(xtraRateOf(kaleng, false).rate).toBe(0.09)
  })

  it('kunci kosong / tidak dikenal → null', () => {
    expect(findShopeeCategory(null)).toBeNull()
    expect(findShopeeCategory('')).toBeNull()
    expect(findShopeeCategory('tidak-ada')).toBeNull()
  })
})

describe('Shopee Mall', () => {
  it('biaya admin Mall per kategori (artikel 15965): kecantikan 9,95%, motor 2,5%', () => {
    const tubuh = findShopeeCategory('perawatan-kecantikan-perawatan-tubuh')!
    expect(tubuh.adminPctMall).toBe(9.95)
    expect(adminPctOf(tubuh, 'mall')).toBe(9.95)
    expect(adminPctOf(tubuh, 'non_mall')).toBe(8.25)
    // Di halaman Shopee tertulis "2.50%" (titik), bukan 50%.
    expect(findShopeeCategory('sepeda-motor-sepeda-motor')!.adminPctMall).toBe(2.5)
  })
  it('semua kategori punya tarif Mall, dalam batas artikel (2,5%–11,7%)', () => {
    const mall = SHOPEE_CATEGORIES.map((c) => c.adminPctMall)
    expect(Math.min(...mall)).toBe(2.5)
    expect(Math.max(...mall)).toBe(11.7)
  })
  it('Biaya Pembayaran 1,8% maks Rp50.000 per barang, hanya Mall', () => {
    expect(paymentRateOf('mall')).toEqual({ rate: 0.018, cap: MALL_PAYMENT_CAP })
    expect(paymentRateOf('non_mall')).toEqual({ rate: 0, cap: null })
  })
})

describe('cari kategori', () => {
  it('kosong = semua', () => {
    expect(searchShopeeCategories('  ')).toHaveLength(SHOPEE_CATEGORIES.length)
  })
  it('dari jenis produk: "sabun" menemukan Perawatan Tubuh, dengan jenis yang cocok', () => {
    const hits = searchShopeeCategories('sabun')
    const tubuh = hits.find((c) => c.key === 'perawatan-kecantikan-perawatan-tubuh')
    expect(tubuh).toBeDefined()
    expect(matchingType(tubuh!, 'sabun')).toBe('Sabun Mandi')
  })
  it('huruf besar/kecil dan tanda baca tidak berpengaruh; semua kata harus ada', () => {
    expect(searchShopeeCategories('PERAWATAN wajah').map((c) => c.key)).toContain('perawatan-kecantikan-perawatan-wajah')
    expect(searchShopeeCategories('wajah zzzz')).toHaveLength(0)
  })
  it('yang cocok di nama sub kategori ditaruh di atas', () => {
    expect(searchShopeeCategories('kosmetik')[0].key).toBe('perawatan-kecantikan-kosmetik')
  })
  it('cocok di nama sub kategori: tidak perlu menampilkan jenis produk', () => {
    expect(matchingType(findShopeeCategory('perawatan-kecantikan-kosmetik')!, 'kosmetik')).toBeNull()
    expect(matchingType(findShopeeCategory('perawatan-kecantikan-kosmetik')!, '')).toBeNull()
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
    expect(tubuh).toMatchObject({ xtraPct: 9 })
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
  it('potongan pengguna iklan di simulasi: selisih toko ≥ 1,5 poin sudah termasuk, tidak dihitung dua kali', () => {
    expect(XTRA_ADS_PROMO_PCT).toBe(1.5)
    expect(storeHasAdsPromo(0)).toBe(false)
    expect(storeHasAdsPromo(0.01)).toBe(false)
    expect(storeHasAdsPromo(0.015)).toBe(true)
    expect(storeHasAdsPromo(0.03)).toBe(true)
    // Selisih 1,5 (dari pesanan asli): tetap 1,5 kalau dicentang, 0 kalau syarat iklan tidak terpenuhi.
    expect(xtraDiscountOf(0.015, true)).toBe(0.015)
    expect(xtraDiscountOf(0.015, false)).toBe(0)
    // Selisih 0: dicentang = 1,5.
    expect(xtraDiscountOf(0, true)).toBe(0.015)
    expect(xtraDiscountOf(0, false)).toBe(0)
    // Selisih lain di luar potongan iklan tetap ikut.
    expect(xtraDiscountOf(0.03, true)).toBe(0.03)
    expect(xtraDiscountOf(0.03, false)).toBe(0.015)
    expect(xtraDiscountOf(0.01, true)).toBe(0.025)
    expect(xtraDiscountOf(0.01, false)).toBe(0.01)
    const tubuh = findXtraCategory('perawatan-kecantikan-perawatan-tubuh')
    expect(xtraRateOf(tubuh, false, xtraDiscountOf(0, true))).toEqual({ rate: 0.075, cap: XTRA_CAP })
    expect(xtraRateOf(tubuh, false, xtraDiscountOf(0.015, false))).toEqual({ rate: 0.09, cap: XTRA_CAP })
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

  it('Shopee Mall: Biaya Pembayaran 1,8% ikut dipotong, maks Rp50.000 per barang', () => {
    const mall = { ...base, adminRate: 0.0995, paymentRate: 0.018, paymentCap: 50_000 }
    const r = simulatePrice({ ...mall, hpp: 40_000, price: 100_000 })
    expect(r.paymentFee).toBeCloseTo(1_800)
    // 100.000 − admin 9.950 − XTRA 9.000 − pembayaran 1.800 − proses 1.250 − HPP 40.000
    expect(r.profit).toBeCloseTo(38_000)
    expect(simulatePrice({ ...mall, hpp: 1_000_000, price: 5_000_000 }).paymentFee).toBe(50_000)
    expect(simulatePrice({ ...base, hpp: 40_000, price: 100_000 }).paymentFee).toBe(0)
  })

  it('saran harga dengan dua batas (XTRA & pembayaran): harga yang dihasilkan memang untung 20%', () => {
    const mall = { ...base, adminRate: 0.0995, paymentRate: 0.018, paymentCap: 50_000 }
    for (const hpp of [10_000, 400_000, 700_000, 2_000_000, 5_000_000]) {
      const p = simulatePrice({ ...mall, hpp, price: 1 }).priceTargetMargin!.exact
      const check = simulatePrice({ ...mall, hpp, price: p })
      expect(check.margin).toBeCloseTo(0.2, 9)
      // Harga sedikit di bawahnya belum untung 20%: ini harga terendah.
      expect(simulatePrice({ ...mall, hpp, price: p - 1 }).margin).toBeLessThan(0.2)
    }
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

import { describe, expect, it } from 'vitest'
import { actualFeeRates, analyzeAds, feeRateFromIncome, fullMonthAdsPeriod, fullMonthOf, productKey, verdictFor, type AdOrderLine } from '../src/lib/adsMath'
import type { AdRow } from '../src/lib/parsers/ads'

const row = (p: Partial<AdRow>): AdRow => ({
  ad_name: '',
  product_code: '',
  product_name: '',
  views: 0,
  clicks: 0,
  sold: 0,
  gmv: 0,
  spend: 0,
  ...p,
})

const orders = (name: string, kept: number, batal: number, price: number, hpp: number | null): AdOrderLine[] => [
  { product_name: name, status_group: 'selesai', qty: kept, subtotal: kept * price, hpp },
  ...(batal > 0 ? [{ product_name: name, status_group: 'batal' as const, qty: batal, subtotal: batal * price, hpp }] : []),
]

describe('analyzeAds', () => {
  // Data mirip Juli (angka dibulatkan, nama dummy), potongan Shopee 15%.
  const reports = [
    {
      source: 'keseluruhan' as const,
      rows: [
        row({ ad_name: 'Iklan Produk Otomatis', spend: 300_000 }),
        row({ ad_name: 'Dot [2]', product_code: 'D', product_name: 'Dot', spend: 20_000 }),
        row({ ad_name: 'Grup Iklan 1', spend: 5_000 }),
      ],
    },
    {
      source: 'otomatis' as const,
      rows: [
        row({ ad_name: 'Iklan Produk Otomatis', spend: 300_000 }),
        row({ ad_name: 'Iklan Produk Otomatis', product_code: 'D', product_name: 'Dot', sold: 27, gmv: 27 * 200_000, spend: 200_000 }),
        row({ ad_name: 'Iklan Produk Otomatis', product_code: 'B', product_name: 'Bedak', sold: 48, gmv: 48 * 30_000, spend: 150_000 }),
        row({ ad_name: 'Iklan Produk Otomatis', product_code: 'T', product_name: 'Tabur', sold: 10, gmv: 10 * 25_000, spend: 10_000 }),
        row({ ad_name: 'Iklan Produk Otomatis', product_code: 'S', product_name: 'Sabun', clicks: 4, spend: 2_000 }),
        row({ ad_name: 'Iklan Produk Otomatis', product_code: 'Z', product_name: 'Nol', spend: 0 }),
      ],
    },
  ]
  const a = analyzeAds({
    reports,
    orders: [
      ...orders('Dot', 23, 4, 200_000, 165_000),
      ...orders('BEDAK', 42, 6, 30_000, 21_000),
      ...orders('Tabur', 10, 0, 25_000, 15_000),
    ],
    feeRate: 0.15,
  })
  const byCode = Object.fromEntries(a.products.map((p) => [p.code, p]))

  it('retur dikurangi seperti batal: terjual, omzet, ROAS nyata, dan cadangan target ROAS', () => {
    const rep = [
      {
        source: 'otomatis' as const,
        rows: [row({ product_code: 'R', product_name: 'Retur', sold: 20, gmv: 20 * 100_000, spend: 100_000 })],
      },
    ]
    const base = { reports: rep, feeRate: 0.15 }
    // 20 dipesan: 2 batal, 18 selesai dengan 3 diretur → 5 dari 20 tidak jadi penjualan (25%).
    const withRetur = analyzeAds({
      ...base,
      orders: [
        { product_name: 'Retur', status_group: 'batal', qty: 2, subtotal: 200_000, hpp: 40_000 },
        { product_name: 'Retur', status_group: 'selesai', qty: 18, returned_qty: 3, subtotal: 1_800_000, hpp: 40_000 },
      ],
    }).products[0]
    const noRetur = analyzeAds({
      ...base,
      orders: [
        { product_name: 'Retur', status_group: 'batal', qty: 2, subtotal: 200_000, hpp: 40_000 },
        { product_name: 'Retur', status_group: 'selesai', qty: 18, subtotal: 1_800_000, hpp: 40_000 },
      ],
    }).products[0]
    expect(withRetur.batalQty).toBe(2)
    expect(withRetur.returQty).toBe(3)
    expect(withRetur.lostShare).toBeCloseTo(0.25, 10)
    expect(withRetur.netSold).toBeCloseTo(15, 10)
    expect(withRetur.netGmv).toBeCloseTo(1_500_000, 6)
    expect(withRetur.realRoas).toBeCloseTo(15, 10)
    expect(noRetur.lostShare).toBeCloseTo(0.1, 10)
    expect(noRetur.realRoas).toBeCloseTo(18, 10)
    // Harga jual tidak berubah oleh retur; cadangan target ROAS Shopee makin besar.
    expect(withRetur.price).toBe(100_000)
    expect(withRetur.targetRoas).toBeCloseTo(noRetur.targetRoas!, 10)
    expect(withRetur.shopeeTargetRoas!).toBeGreaterThan(noRetur.shopeeTargetRoas!)
    expect(withRetur.shopeeTargetRoas!).toBeCloseTo(withRetur.targetRoas! / 0.75, 10)
  })

  it('HPP sementara dipakai hanya kalau HPP dari pesanan/produk kosong', () => {
    const rep = [
      {
        source: 'otomatis' as const,
        rows: [
          row({ product_code: 'N', product_name: 'Produk Baru', sold: 10, gmv: 10 * 100_000, spend: 50_000 }),
          row({ product_code: 'L', product_name: 'Produk Lama', sold: 10, gmv: 10 * 100_000, spend: 50_000 }),
        ],
      },
    ]
    const tempHpp = new Map([
      [productKey('Produk Baru'), 40_000],
      [productKey('Produk Lama'), 1],
    ])
    const r = analyzeAds({
      reports: rep,
      orders: [{ product_name: 'Produk Lama', status_group: 'selesai', qty: 10, subtotal: 1_000_000, hpp: 30_000 }],
      feeRate: 0.15,
      tempHpp,
    })
    const baru = r.products.find((p) => p.code === 'N')!
    const lama = r.products.find((p) => p.code === 'L')!
    // Tanpa pesanan & tanpa HPP: pakai isian sementara, harga dari data iklan.
    expect(baru.hppTemp).toBe(true)
    expect(baru.hpp).toBe(40_000)
    expect(baru.unitProfit).toBeCloseTo(100_000 * 0.85 - 40_000, 6)
    expect(baru.verdict).not.toBe('hpp_kosong')
    // HPP resmi ada: isian sementara diabaikan.
    expect(lama.hppTemp).toBe(false)
    expect(lama.hpp).toBe(30_000)
    // Tanpa isian sementara: tetap kosong.
    const tanpa = analyzeAds({ reports: rep, orders: [], feeRate: 0.15 }).products.find((p) => p.code === 'N')!
    expect(tanpa.hpp).toBe(null)
    expect(tanpa.verdict).toBe('hpp_kosong')
  })

  it('qty retur tidak boleh melebihi qty pesanan', () => {
    const p = analyzeAds({
      reports: [{ source: 'otomatis' as const, rows: [row({ product_code: 'X', product_name: 'X', sold: 4, gmv: 400, spend: 10 })] }],
      orders: [{ product_name: 'X', status_group: 'selesai', qty: 4, returned_qty: 9, subtotal: 400, hpp: 50 }],
      feeRate: 0.15,
    }).products[0]
    expect(p.returQty).toBe(4)
    expect(p.lostShare).toBe(1)
  })

  it('harga jual dari export pesanan (tanpa batal); tanpa pesanan pakai omzet ÷ terjual iklan', () => {
    expect(byCode.D.price).toBe(200_000)
    expect(byCode.D.priceSource).toBe('pesanan')
    const noOrders = analyzeAds({ reports, orders: [], feeRate: 0.15 })
    const bedak = noOrders.products.find((p) => p.code === 'B')!
    expect(bedak.price).toBe(30_000)
    expect(bedak.priceSource).toBe('iklan')
    expect(noOrders.products.find((p) => p.code === 'S')?.priceSource ?? null).toBe(null)
  })

  it('total biaya dari Data Keseluruhan; grup tanpa rincian dilaporkan', () => {
    expect(a.totalSpend).toBe(325_000)
    expect(a.spendFrom).toBe('keseluruhan')
    expect(a.unallocated).toEqual([{ adName: 'Grup Iklan 1', spend: 5_000, need: 'grup' }])
  })

  it('menggabungkan iklan produk + otomatis untuk produk yang sama, dan melewati biaya 0', () => {
    expect(byCode.D.spend).toBe(220_000)
    expect(byCode.Z).toBeUndefined()
  })

  it('mengurangi pesanan batal (Shopee ikut menghitungnya)', () => {
    expect(byCode.D.batalQty).toBe(4)
    expect(byCode.D.netSold).toBeCloseTo(23)
    expect(byCode.D.netGmv).toBeCloseTo(23 * 200_000)
    expect(byCode.D.realRoas).toBeCloseTo((23 * 200_000) / 220_000)
  })

  it('margin tipis → takedown, ROAS saran tidak mungkin, harga ideal 20%', () => {
    // 200.000 × 0,85 − 165.000 = 5.000 (2,5%)
    expect(byCode.D.unitProfit).toBeCloseTo(5_000)
    expect(byCode.D.bepRoas).toBeCloseTo(40)
    expect(byCode.D.targetRoas).toBeNull()
    expect(byCode.D.verdict).toBe('takedown')
    expect(byCode.D.idealPrice).toBeCloseTo(165_000 / 0.65)
    expect(byCode.D.profitAfterAds).toBeCloseTo(23 * 5_000 - 220_000)
  })

  it('di atas balik modal tapi di bawah target 5% → ROAS terlalu kecil', () => {
    const b = byCode.B
    // 30.000 × 0,85 − 21.000 = 4.500 (15%): BEP 6,67, target 10
    expect(b.bepRoas).toBeCloseTo(1 / 0.15)
    expect(b.targetRoas).toBeCloseTo(10)
    // ROAS nyata 42 × 30.000 / 150.000 = 8,4
    expect(b.realRoas).toBeCloseTo(8.4)
    expect(b.verdict).toBe('kurang')
    // target untuk Shopee memperhitungkan batal 6/48
    expect(b.shopeeTargetRoas).toBeCloseTo(10 / (42 / 48))
  })

  it('ROAS saran di atas 50 dianggap tidak mungkin', () => {
    // margin 5,5% → target 1 / 0,005 = 200
    const r = analyzeAds({
      reports: [{ source: 'otomatis', rows: [row({ product_code: 'X', product_name: 'X', sold: 10, gmv: 1_000_000, spend: 10_000 })] }],
      orders: orders('X', 10, 0, 100_000, 79_500),
      feeRate: 0.15,
    })
    expect(r.products[0].margin).toBeCloseTo(0.055)
    expect(r.products[0].targetRoas).toBeNull()
    expect(r.products[0].shopeeTargetRoas).toBeNull()
  })

  it('label untuk tiap kasus', () => {
    expect(byCode.T.verdict).toBe('hero')
    expect(byCode.S.verdict).toBe('belum_cukup')
    // urutan: takedown dulu
    expect(a.products[0].code).toBe('D')
  })

  it('total untung setelah iklan = untung produk − semua biaya iklan', () => {
    const before = 23 * 5_000 + 42 * 4_500 + 10 * (25_000 * 0.85 - 15_000)
    expect(a.profitBeforeAds).toBeCloseTo(before)
    expect(a.profitAfterAds).toBeCloseTo(before - 325_000)
  })

  it('gabungan beberapa bulan: biaya dijumlah per periode, rincian hanya menutupi bulannya sendiri', () => {
    const jul = reports.map((r) => ({ ...r, period: '2026-07-01|2026-07-31' }))
    // Agustus: hanya Data Keseluruhan (rincian otomatis belum di-upload).
    const aug = [{ ...reports[0], period: '2026-08-01|2026-08-31' }]
    const r = analyzeAds({ reports: [...jul, ...aug], orders: [], feeRate: 0.15 })
    expect(r.totalSpend).toBe(325_000 * 2)
    expect(r.unallocated).toEqual([
      { adName: 'Grup Iklan 1', spend: 5_000, need: 'grup', period: '2026-07-01|2026-07-31' },
      { adName: 'Iklan Produk Otomatis', spend: 300_000, need: 'otomatis', period: '2026-08-01|2026-08-31' },
      { adName: 'Grup Iklan 1', spend: 5_000, need: 'grup', period: '2026-08-01|2026-08-31' },
    ])
    // Produk yang sama di dua bulan dijumlahkan.
    expect(r.products.find((p) => p.code === 'D')?.spend).toBe(200_000 + 20_000 * 2)
    expect(r.periodsWithoutKeseluruhan).toEqual([])
  })

  it('tanpa Data Keseluruhan: total dari baris total file rincian', () => {
    const r = analyzeAds({ reports: [reports[1]], orders: [], feeRate: 0.15 })
    expect(r.totalSpend).toBe(300_000)
    expect(r.spendFrom).toBe('rincian')
    // tanpa pesanan: harga dari data iklan, HPP tidak diketahui
    expect(r.products.find((p) => p.code === 'D')?.verdict).toBe('hpp_kosong')
  })

  it('HPP cadangan dipakai untuk produk tanpa pesanan', () => {
    const r = analyzeAds({ reports: [reports[1]], orders: [], feeRate: 0.15, fallbackHpp: new Map([['tabur', 15_000]]) })
    expect(r.products.find((p) => p.code === 'T')?.hpp).toBe(15_000)
    expect(r.products.find((p) => p.code === 'T')?.hppAvgVariants).toBe(0)
  })

  it('HPP cadangan dari beberapa variasi ditandai; HPP sementara boleh menggantikannya', () => {
    const base = { reports: [reports[1]], feeRate: 0.15, fallbackHpp: new Map([['tabur', 15_000]]) }
    const variants = new Map([['tabur', 3]])
    const avg = analyzeAds({ ...base, orders: [], fallbackVariants: variants }).products.find((p) => p.code === 'T')
    expect(avg?.hpp).toBe(15_000)
    expect(avg?.hppAvgVariants).toBe(3)

    const temp = analyzeAds({ ...base, orders: [], fallbackVariants: variants, tempHpp: new Map([['tabur', 8_000]]) })
    const t = temp.products.find((p) => p.code === 'T')
    expect(t?.hpp).toBe(8_000)
    expect(t?.hppTemp).toBe(true)
    expect(t?.hppAvgVariants).toBe(0)

    // Ada pesanan: HPP dari pesanan, tanpa tanda, dan HPP sementara tidak dipakai.
    const withOrders = analyzeAds({
      ...base,
      orders: orders('Tabur', 10, 0, 25_000, 9_000),
      fallbackVariants: variants,
      tempHpp: new Map([['tabur', 8_000]]),
    }).products.find((p) => p.code === 'T')
    expect(withOrders?.hpp).toBe(9_000)
    expect(withOrders?.hppAvgVariants).toBe(0)
    expect(withOrders?.hppTemp).toBe(false)
    expect(withOrders?.hppSource).toBe('pesanan')
    expect(avg?.hppSource).toBe('produk')
    expect(t?.hppSource).toBe('sementara')
  })

  it('asal HPP & variasi terjual yang belum punya HPP', () => {
    const line = (variant: string, qty: number, hpp: number | null) => ({
      product_name: 'Tabur',
      status_group: 'selesai' as const,
      qty,
      subtotal: qty * 25_000,
      hpp,
      sku: `TBR-${variant}`,
      variant_name: variant,
    })
    const base = { reports: [reports[1]], feeRate: 0.15 }
    const tabur = (r: ReturnType<typeof analyzeAds>) => r.products.find((p) => p.code === 'T')

    // Dua variasi ber-HPP: rata-rata tertimbang qty, dari pesanan.
    const both = tabur(analyzeAds({ ...base, orders: [line('50g', 3, 8_000), line('100g', 1, 12_000), line('50g', 1, 8_000)] }))
    expect(both?.hpp).toBe(8_800)
    expect(both?.hppSource).toBe('pesanan')
    expect(both?.hppSoldVariants).toBe(2)
    expect(both?.missingHppVariants).toEqual([])

    // Satu variasi belum ada HPP: tetap dihitung dari yang ada, variasinya disebut.
    const partial = tabur(analyzeAds({ ...base, orders: [line('50g', 2, 8_000), line('100g', 1, null)] }))
    expect(partial?.hpp).toBe(8_000)
    expect(partial?.hppIncomplete).toBe(true)
    expect(partial?.missingHppVariants).toEqual(['100g'])

    // Semua variasi terjual belum ada HPP: HPP sementara mengisi, variasinya tetap disebut.
    const none = tabur(
      analyzeAds({ ...base, orders: [line('100g', 1, null)], tempHpp: new Map([['tabur', 10_000]]) }),
    )
    expect(none?.hpp).toBe(10_000)
    expect(none?.hppSource).toBe('sementara')
    expect(none?.hppSoldVariants).toBe(0)
    expect(none?.missingHppVariants).toEqual(['100g'])

    // Tanpa nama variasi: SKU dipakai sebagai penanda.
    const noName = tabur(analyzeAds({ ...base, orders: [{ ...line('', 1, null), sku: 'TBR' }] }))
    expect(noName?.hppSource).toBe(null)
    expect(noName?.missingHppVariants).toEqual(['TBR'])
  })
})

describe('verdictFor', () => {
  const base = { spend: 50_000, netSold: 10, unitProfit: 5_000, realRoas: 8, bepRoas: 6, targetRoas: 10 }
  it('tanpa penjualan: takedown kalau biaya ≥ untung 1 barang', () => {
    expect(verdictFor({ ...base, netSold: 0, spend: 5_000 })).toBe('takedown')
    expect(verdictFor({ ...base, netSold: 0, spend: 4_999 })).toBe('belum_cukup')
    expect(verdictFor({ ...base, netSold: 0, unitProfit: null, spend: 9_999 })).toBe('belum_cukup')
    expect(verdictFor({ ...base, netSold: 0, unitProfit: null, spend: 10_000 })).toBe('takedown')
  })
  it('penjualan sedikit → belum cukup, kecuali jelas rugi', () => {
    expect(verdictFor({ ...base, netSold: 2 })).toBe('belum_cukup')
    expect(verdictFor({ ...base, netSold: 2, realRoas: 3, spend: 10_000 })).toBe('takedown')
  })
  it('urutan ambang', () => {
    expect(verdictFor({ ...base, realRoas: 5 })).toBe('takedown')
    expect(verdictFor({ ...base, realRoas: 8 })).toBe('kurang')
    expect(verdictFor({ ...base, realRoas: 11 })).toBe('aman')
    expect(verdictFor({ ...base, realRoas: 12 })).toBe('hero')
    expect(verdictFor({ ...base, targetRoas: null, realRoas: 50 })).toBe('kurang')
    expect(verdictFor({ ...base, unitProfit: -1, bepRoas: null })).toBe('takedown')
    expect(verdictFor({ ...base, unitProfit: null })).toBe('hpp_kosong')
  })
})

describe('helper', () => {
  it('productKey menyamakan nama iklan dan nama di pesanan', () => {
    expect(productKey('[BARU]  Lavojoy Mask [2]')).toBe(productKey('[baru] lavojoy mask'))
  })
  it('feeRateFromIncome', () => {
    expect(feeRateFromIncome([{ total_income: 85, subtotal_pesanan: 100 }])).toBeCloseTo(0.15)
    expect(feeRateFromIncome([])).toBeNull()
  })
  it('fullMonthOf', () => {
    expect(fullMonthOf('2026-07-01', '2026-07-31')).toBe('2026-07-01')
    expect(fullMonthOf('2026-02-01', '2026-02-28')).toBe('2026-02-01')
    expect(fullMonthOf('2026-07-01', '2026-07-30')).toBeNull()
    expect(fullMonthOf('2026-07-02', '2026-07-31')).toBeNull()
    expect(fullMonthOf('2026-07-01', '2026-08-31')).toBeNull()
  })
})

describe('actualFeeRates & analyzeAds — potongan asli per Kode Produk', () => {
  const rows = [
    // Bulan periode iklan (Juli): produk A cukup data, produk B hanya 1 pesanan.
    { month: '2026-07-01', product_id: 'A', lines: 5, harga_produk: 100_000, total_income: 82_000 },
    { month: '2026-07-01', product_id: 'B', lines: 1, harga_produk: 50_000, total_income: 45_000 },
    // 3 bulan sebelumnya: B jadi cukup kalau digabung, C cuma 2 pesanan.
    { month: '2026-05-01', product_id: 'B', lines: 4, harga_produk: 200_000, total_income: 175_000 },
    { month: '2026-06-01', product_id: 'C', lines: 2, harga_produk: 40_000, total_income: 30_000 },
  ]

  it('uses the ad period first, then earlier months, and needs enough orders', () => {
    const r = actualFeeRates(rows, '2026-07-01')
    expect(r.get('A')).toBeCloseTo(0.18)
    // B: 1 pesanan di Juli (kurang) → semua bulan: 1 − 220.000 / 250.000
    expect(r.get('B')).toBeCloseTo(0.12)
    expect(r.has('C')).toBe(false)
  })

  it('replaces the store average for matching product codes only', () => {
    const reports = [
      {
        source: 'otomatis' as const,
        rows: [
          row({ ad_name: 'Iklan Produk Otomatis', product_code: 'A', product_name: 'Bedak', sold: 10, gmv: 200_000, spend: 20_000 }),
          row({ ad_name: 'Iklan Produk Otomatis', product_code: 'X', product_name: 'Tabur', sold: 10, gmv: 200_000, spend: 20_000 }),
        ],
      },
    ]
    const orders: AdOrderLine[] = [
      { product_name: 'Bedak', status_group: 'selesai', qty: 10, subtotal: 200_000, hpp: 10_000 },
      { product_name: 'Tabur', status_group: 'selesai', qty: 10, subtotal: 200_000, hpp: 10_000 },
    ]
    const res = analyzeAds({ reports, orders, feeRate: 0.15, actualFees: actualFeeRates(rows, '2026-07-01') })
    const a = res.products.find((p) => p.code === 'A')!
    const x = res.products.find((p) => p.code === 'X')!
    expect(a).toMatchObject({ feeSource: 'aktual' })
    expect(a.feeRate).toBeCloseTo(0.18)
    expect(x).toMatchObject({ feeRate: 0.15, feeSource: 'rata-rata' })
    // Untung per barang: 20.000 × (1 − 18%) − 10.000
    expect(a.unitProfit).toBeCloseTo(6_400)
  })
})

describe('fullMonthAdsPeriod', () => {
  const r = (start: string, end: string, source = 'keseluruhan') => ({ period_start: start, period_end: end, source })

  it('satu bulan: tanpa months, periode = bulan itu', () => {
    const p = fullMonthAdsPeriod([r('2026-10-01', '2026-10-31'), r('2026-10-01', '2026-10-31', 'otomatis'), r('2026-10-01', '2026-10-07')], '2026-10-01', '2026-10-01')
    expect(p).toMatchObject({ start: '2026-10-01', end: '2026-10-31', months: undefined, missingMonths: [] })
    expect(p?.reports).toHaveLength(2)
  })

  it('beberapa bulan: gabungan, bulan tanpa data disebut', () => {
    const p = fullMonthAdsPeriod([r('2026-08-01', '2026-08-31'), r('2026-10-01', '2026-10-31')], '2026-08-01', '2026-11-01')
    expect(p).toMatchObject({
      start: '2026-08-01',
      end: '2026-10-31',
      months: ['2026-08-01', '2026-10-01'],
      missingMonths: ['2026-09-01', '2026-11-01'],
    })
  })

  it('tidak ada data 1 bulan penuh di rentang = null', () => {
    expect(fullMonthAdsPeriod([r('2026-10-01', '2026-10-15'), r('2026-09-01', '2026-09-30')], '2026-10-01', '2026-10-01')).toBeNull()
  })
})

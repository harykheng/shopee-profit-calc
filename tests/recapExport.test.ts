import { describe, expect, it } from 'vitest'
import { buildRecapExport, recapExportFileName, recapSummary, type RecapAdsExport } from '../src/lib/recapExport'
import type { AdProductResult, AdsAnalysis } from '../src/lib/adsMath'
import type { MonthStatus } from '../src/lib/monthStatus'
import type { IncomeBreakdownRow, ProductRecapRow } from '../src/lib/recapMath'
import type { MonthlyRecap } from '../src/lib/types'

const month = (m: Partial<MonthlyRecap>): MonthlyRecap => ({
  store_id: 1,
  store_name: 'Toko',
  month: '2026-10-01',
  total_income: 800_000,
  subtotal_pesanan: 1_000_000,
  total_modal: 400_000,
  total_expenses: 100_000,
  iklan_shopee: 100_000,
  meta_ads: 0,
  packaging: 0,
  lain_lain: 0,
  net_profit: 300_000,
  margin_pct: null,
  total_qty: 20,
  items_missing_hpp: 0,
  expense_entries: 1,
  adjustments: 0,
  ...m,
})

const finalStatus: MonthStatus = {
  final: true,
  hasIncome: true,
  missingOrders: { amount: 0, days: [] },
  ordersWithoutIncome: { orders: 0, days: [] },
  missingHpp: 0,
  expensesFilled: true,
  refunds: { amount: 0, days: [] },
  shifted: { amount: 0, days: [] },
}

const breakdownRow: IncomeBreakdownRow = {
  month: '2026-10-01',
  subtotal_pesanan: 1_000_000,
  subtotal_ongkir: 0,
  voucher_subsidi: 0,
  biaya_platform: -200_000,
  biaya_gratis_ongkir: 0,
  biaya_layanan_tambahan: 0,
  total_income: 800_000,
  order_count: 18,
  harga_produk: 1_000_000,
  pengembalian_dana: 0,
  biaya_admin: -150_000,
  biaya_proses: -50_000,
  orders_complete: true,
}

const product = (p: Partial<ProductRecapRow>): ProductRecapRow => ({
  sku: 'A',
  product_name: 'Serum',
  variant_name: '',
  qty_sold: 10,
  qty_returned: 0,
  total_modal: 200_000,
  missing_hpp: false,
  item_count: 10,
  items_with_income: 10,
  income: 500_000,
  qty_with_income: 10,
  modal_with_income: 200_000,
  ...p,
})

describe('recapSummary', () => {
  it('menjumlah bulan dan memakai rincian omzet kalau pas dengan uang masuk', () => {
    const s = recapSummary([month({})], [product({})], [breakdownRow])
    expect(s.totals.profit).toBe(300_000)
    expect(s.breakdown?.omzet).toBe(1_000_000)
    expect(s.margin).toBeCloseTo(30)
  })

  it('tanpa rincian yang pas: margin dari uang masuk', () => {
    const s = recapSummary([month({})], [], [{ ...breakdownRow, total_income: 700_000 }])
    expect(s.breakdown).toBeNull()
    expect(s.margin).toBeCloseTo(37.5)
  })
})

describe('buildRecapExport', () => {
  const base = {
    storeName: 'Toko | Cantik',
    createdAt: '2026-11-27T03:00:00Z',
    months: [month({})],
    products: [product({}), product({ sku: 'B', product_name: 'Toner', income: 100_000, modal_with_income: 150_000, total_modal: 150_000 })],
    breakdown: [breakdownRow],
    statuses: [{ month: '2026-10-01', status: finalStatus }],
  }

  it('berisi jawaban, hitungan dari omzet, dan produk urut paling untung', () => {
    const md = buildRecapExport(base)
    expect(md).toContain('# Rekap Oktober 2026: Toko / Cantik')
    expect(md).toContain('## Untung bersih: Rp300.000')
    expect(md).toContain('30% dari omzet')
    expect(md).toContain('**Status: Angka final.**')
    expect(md).toContain('| − Biaya admin | -Rp150.000 | 15% |')
    expect(md).toContain('| − Iklan Shopee | -Rp100.000 | 10% |')
    expect(md.indexOf('| Serum')).toBeLessThan(md.indexOf('| Toner'))
    expect(md).toMatch(/\| Toner \| – \| RUGI \|/)
    expect(md).not.toContain('## Per bulan')
  })

  it('menyebut hal yang belum lengkap dan tabel per bulan untuk beberapa bulan', () => {
    const md = buildRecapExport({
      ...base,
      months: [month({}), month({ month: '2026-11-01', net_profit: -50_000, expense_entries: 0 })],
      breakdown: [],
      statuses: [
        { month: '2026-10-01', status: finalStatus },
        { month: '2026-11-01', status: { ...finalStatus, final: false, expensesFilled: false } },
      ],
    })
    expect(md).toContain('# Rekap Oktober 2026 – November 2026')
    expect(md).toContain('Belum lengkap (1 hal)')
    expect(md).toContain('- November 2026: biaya belum diisi')
    expect(md).toContain('## Per bulan')
    expect(md).toContain('| November 2026 | Belum lengkap |')
  })

  it('kosong kalau tidak ada bulan', () => {
    expect(buildRecapExport({ ...base, months: [] })).toBe('')
  })
})

describe('buildRecapExport: iklan, pesanan, masa pengembalian', () => {
  const base = {
    storeName: 'Toko',
    createdAt: '2026-11-27T03:00:00Z',
    months: [month({})],
    products: [product({})],
    breakdown: [breakdownRow],
    statuses: [{ month: '2026-10-01', status: finalStatus }],
  }
  const adProduct = (p: Partial<AdProductResult>) =>
    ({
      code: '111',
      name: 'Serum',
      spend: 60_000,
      clicks: 300,
      netSold: 10,
      shopeeRoas: 4,
      realRoas: 3,
      bepRoas: 2,
      shopeeTargetRoas: 3.5,
      unitProfit: 20_000,
      margin: 0.4,
      profitAfterAds: 140_000,
      verdict: 'aman',
      ...p,
    }) as AdProductResult
  const analysis = (a: Partial<AdsAnalysis>): AdsAnalysis => ({
    totalSpend: 100_000,
    spendFrom: 'keseluruhan',
    periodsWithoutKeseluruhan: [],
    unallocated: [],
    products: [
      adProduct({}),
      adProduct({ code: '222', name: 'Toner', spend: 40_000, realRoas: 0.8, profitAfterAds: -30_000, verdict: 'takedown' }),
    ],
    adsGmv: 400_000,
    netGmv: 300_000,
    profitBeforeAds: 210_000,
    profitAfterAds: 110_000,
    productsWithoutProfit: 0,
    realRoas: 3,
    ...a,
  })
  const ads = (a: Partial<AdsAnalysis> = {}, extra: Partial<Extract<RecapAdsExport, { kind: 'ok' }>> = {}): RecapAdsExport => ({
    kind: 'ok',
    months: ['2026-10-01'],
    missingMonths: [],
    analysis: analysis(a),
    targets: { adsProfit: 0.05, priceMargin: 0.2 },
    hasOrders: true,
    candidates: {
      referenceRoas: 3,
      maybeAdvertised: false,
      candidates: [
        {
          name: 'Masker',
          sold: 12,
          price: 50_000,
          hpp: 20_000,
          hppIncomplete: false,
          feeRate: 0.2,
          feeSource: 'rata-rata',
          unitProfit: 20_000,
          margin: 0.4,
          lostShare: 0,
          targetRoas: 2.94,
          shopeeTargetRoas: 2.94,
          idealPrice: null,
          status: 'layak',
        },
      ],
    },
    ...extra,
  })

  it('bagian iklan: jawaban, Takedown dulu, calon iklan, definisi, pertanyaan', () => {
    const md = buildRecapExport({ ...base, ads: ads() })
    expect(md).toContain('## Iklan Oktober 2026: untung Rp110.000 setelah iklan')
    expect(md).toContain('**1 iklan sebaiknya dimatikan** (Takedown)')
    expect(md).toContain('jangan dikurangkan lagi')
    expect(md.indexOf('| Toner | 222 | Takedown |')).toBeLessThan(md.indexOf('| Serum | 111 | Aman |'))
    // Target ROAS dibulatkan ke atas seperti halaman Iklan (2,94 → 3,0).
    expect(md).toContain('| Masker | Layak diiklankan | 12 | Rp50.000 | Rp20.000 (40%) | 3,0 |')
    expect(md).toContain('**Label iklan**')
    expect(md).toContain('3. Iklan mana yang sebaiknya saya matikan')
    expect(md).toContain('(iklan per produk ada di bagian Iklan)')
    // Biaya Iklan Shopee di halaman Biaya sama dengan data iklan: tidak ada peringatan.
    expect(md).not.toContain('**Perhatian:**')
    expect(md.indexOf('## Iklan')).toBeLessThan(md.indexOf('## Per produk'))
  })

  it('biaya iklan di halaman Biaya beda dengan data iklan: diperingatkan', () => {
    const md = buildRecapExport({ ...base, ads: ads({ totalSpend: 150_000 }) })
    expect(md).toContain('**Perhatian:** Biaya Iklan Shopee di halaman Biaya (Oktober 2026) Rp100.000, sedangkan di data iklan Rp150.000')
  })

  it('beberapa bulan: kolom per bulan + total, bulan tanpa data disebut', () => {
    const md = buildRecapExport({
      ...base,
      months: [month({}), month({ month: '2026-11-01' }), month({ month: '2026-12-01' })],
      statuses: [],
      ads: ads(
        {},
        {
          months: ['2026-10-01', '2026-11-01'],
          missingMonths: ['2026-12-01'],
          perMonth: [
            { month: '2026-10-01', analysis: analysis({ totalSpend: 60_000 }) },
            { month: '2026-11-01', analysis: analysis({ totalSpend: 40_000 }) },
          ],
        },
      ),
    })
    expect(md).toContain('## Iklan Oktober 2026 – November 2026')
    expect(md).toContain('|  | Oktober 2026 | November 2026 | Total |')
    expect(md).toContain('| Biaya iklan | Rp60.000 | Rp40.000 | Rp100.000 |')
    expect(md).toContain('- Desember 2026 belum punya data iklan 1 bulan penuh')
  })

  it('belum ada data iklan / gagal dihitung', () => {
    expect(buildRecapExport({ ...base, ads: { kind: 'none' } })).toContain('Belum ada data iklan Shopee 1 bulan penuh untuk Oktober 2026')
    expect(buildRecapExport({ ...base, ads: { kind: 'error' } })).toContain('belum bisa dihitung saat file ini dibuat')
    expect(buildRecapExport(base)).not.toContain('## Iklan')
  })

  it('semua pesanan, kenapa N barang, dan masa pengembalian', () => {
    const md = buildRecapExport({
      ...base,
      returnWindows: [{ month: '2026-10-01', window: { orders: 3, until: '2026-11-04', passed: false } }],
      orders: {
        groups: [
          { status_group: 'selesai', order_count: 18, qty: 22, qty_returned: 2, subtotal: 1_100_000, modal: 440_000 },
          { status_group: 'batal', order_count: 2, qty: 2, qty_returned: 0, subtotal: 100_000, modal: null },
        ],
        estimate: { sales: 1_000_000, income: 800_000, fees: 200_000, modal: 400_000, profit: 400_000, missingHpp: 0, averaged: 0, exact: 20, items: 20 },
        flow: [
          { label: 'Barang dipesan di periode ini', value: 24, kind: 'start' },
          { label: 'batal', value: 2, kind: 'minus' },
          { label: 'retur', value: 2, kind: 'minus' },
          { label: 'Terjual & uangnya cair di periode ini', value: 20, kind: 'result' },
        ],
        withoutCreatedAt: 0,
      },
    })
    expect(md).toContain('3 pesanan Oktober 2026 masih bisa diretur pembeli sampai 4 Nov 2026')
    expect(md).toContain('Kenapa 20 barang, bukan 24?')
    expect(md).toContain('| − batal | 2 |')
    expect(md).toContain('| = **Terjual & uangnya cair di periode ini** | **20** |')
    expect(md).toContain('## Semua pesanan yang masuk di Oktober 2026')
    expect(md).toContain('| Selesai (2 barang diretur) | 18 | 22 | Rp1.100.000 | Rp440.000 |')
    expect(md).toContain('| Batal / belum bayar (tidak ada uang masuk) | 2 | 2 | Rp100.000 | tidak ada |')
    expect(md).toContain('### Untung dari pesanan Oktober 2026 yang selesai')
    expect(md).toContain('| = **Untung** (40% dari nilai penjualan) | **Rp400.000** |')
  })
})

describe('recapExportFileName', () => {
  it('satu bulan dan rentang', () => {
    expect(recapExportFileName('Harel Beauty', '2026-10-01', '2026-10-01')).toBe('rekap-harel-beauty-2026-10.md')
    expect(recapExportFileName('', '2026-09-01', '2026-10-01')).toBe('rekap-toko-2026-09-sampai-2026-10.md')
  })
})

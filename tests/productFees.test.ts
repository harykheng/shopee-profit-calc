import { describe, expect, it } from 'vitest'
import {
  XTRA_CHANGE_DATE,
  feeTariffMark,
  feeTariffLines,
  feeTariffSummary,
  tariffActualText,
  productFeesFromIncome,
  productIdsByName,
  type IncomeFeeLine,
} from '../src/lib/productFees'
import { productKey } from '../src/lib/adsMath'

/** Satu baris laporan penghasilan; biaya bertanda minus seperti di file Shopee. */
function line(p: Partial<IncomeFeeLine> & { harga: number; admin?: number; proses?: number; xtra?: number; voucher?: number; lain?: number }): IncomeFeeLine {
  const admin = p.admin ?? 0
  const proses = p.proses ?? 0
  const xtra = p.xtra ?? 0
  const voucher = p.voucher ?? 0
  const lain = p.lain ?? 0
  return {
    product_id: p.product_id ?? 'H',
    product_name: p.product_name ?? 'HEROCYN 50gr 6pcs',
    created_date: p.created_date ?? '2026-12-01',
    released_date: p.released_date ?? '2026-12-05',
    harga_produk: p.harga,
    pengembalian_dana: p.pengembalian_dana ?? 0,
    voucher_subsidi: voucher,
    biaya_admin: -admin,
    biaya_proses: -proses,
    biaya_gratis_ongkir: -xtra,
    total_income: p.harga + voucher - admin - proses - xtra - lain,
  }
}

const period = { periodStart: '2026-11-29', periodEnd: '2026-12-06', seller: 'non_mall' as const }

// Contoh pesanan asli setelah 1 Des (dari pemilik).
const herocyn = line({ harga: 65_000, admin: 5_850, proses: 1_250, xtra: 2_925 })
const asepso = line({ product_id: 'A', product_name: 'Asepso 6 PCS', harga: 72_000, admin: 5_940, proses: 1_250, xtra: 5_400 })
const pigeon = line({ product_id: 'P', product_name: 'Pigeon nipple', harga: 249_000, admin: 20_543, proses: 1_250, xtra: 18_675 })
const kemiri = line({ product_id: 'K', product_name: 'KemiriKu', harga: 189_000, admin: 15_593, proses: 1_250, xtra: 7_560 })
// Pesanan November (tarif lama): XTRA lebih kecil.
const old = (id: string, harga: number, xtraPct: number) =>
  line({ product_id: id, created_date: '2026-11-20', released_date: '2026-11-25', harga, admin: harga * 0.0825, proses: 1_250, xtra: harga * xtraPct })

describe('productFeesFromIncome', () => {
  it('tarif baru per produk dari pesanan sejak 1 Des, cukup 1 pesanan', () => {
    const f = productFeesFromIncome({ ...period, lines: [herocyn, asepso, pigeon, kemiri] })
    expect(f.changeFrom).toBe('2026-12-01')
    const h = f.byId.get('H')!
    expect(h).toMatchObject({ tariff: 'baru', newLines: 1 })
    expect(h.xtraPct).toBeCloseTo(0.045)
    expect(h.adminPct).toBeCloseTo(0.09)
    // 9% + Rp1.250/Rp65.000 + 4,5% ≈ 15,4% (bukan 18,4%).
    expect(h.rate).toBeCloseTo(0.135 + 1_250 / 65_000)
    expect(f.byId.get('A')!.xtraPct).toBeCloseTo(0.075)
    expect(f.byId.get('P')!.xtraPct).toBeCloseTo(0.075)
    expect(f.byId.get('K')!.xtraPct).toBeCloseTo(0.04)
  })

  it('pesanan bertarif lama tidak ikut menentukan admin & XTRA baru', () => {
    const f = productFeesFromIncome({ ...period, lines: [herocyn, old('H', 65_000, 0.03), old('H', 65_000, 0.03), old('H', 65_000, 0.03)] })
    expect(f.byId.get('H')!.xtraPct).toBeCloseTo(0.045)
    expect(f.byId.get('H')!.rate).toBeCloseTo(0.135 + 1_250 / 65_000)
  })

  it('produk tanpa pesanan sejak 1 Des: tarif lama apa adanya, tanpa tambahan', () => {
    const f = productFeesFromIncome({ ...period, lines: [old('L', 100_000, 0.03), old('L', 100_000, 0.03), old('L', 100_000, 0.03)] })
    const l = f.byId.get('L')!
    expect(l).toMatchObject({ tariff: 'lama', adminPct: null, xtraPct: null })
    expect(l.rate).toBeCloseTo(0.0825 + 0.0125 + 0.03)
  })

  it('tarif lama butuh minimal 3 pesanan; bulan periode dulu, lalu semua bulan', () => {
    const july = { periodStart: '2026-07-01', periodEnd: '2026-07-31', seller: 'non_mall' as const }
    const at = (id: string, month: string, harga: number, income: number) =>
      ({ ...line({ product_id: id, harga }), created_date: `${month}-10`, released_date: `${month}-15`, total_income: income })
    const lines = [
      ...Array.from({ length: 5 }, () => at('A', '2026-07', 20_000, 16_400)),
      at('B', '2026-07', 50_000, 45_000),
      ...Array.from({ length: 4 }, () => at('B', '2026-05', 50_000, 43_750)),
      at('C', '2026-06', 20_000, 15_000),
      at('C', '2026-06', 20_000, 15_000),
    ]
    const f = productFeesFromIncome({ ...july, lines })
    expect(f.changeFrom).toBeNull()
    expect(f.byId.get('A')!.rate).toBeCloseTo(0.18)
    // B: 1 pesanan di Juli (kurang) → semua bulan: 1 − 220.000 / 250.000
    expect(f.byId.get('B')!.rate).toBeCloseTo(0.12)
    expect(f.byId.has('C')).toBe(false)
  })

  it('admin & XTRA dihitung dari harga − voucher penjual; voucher penjual tetap mengurangi untung', () => {
    // Harga 100.000, voucher penjual 10.000 → dasar 90.000: admin 9.000 (10%), XTRA 4.500 (5%).
    const v = line({ product_id: 'V', harga: 100_000, voucher: -10_000, admin: 9_000, proses: 1_250, xtra: 4_500 })
    const f = productFeesFromIncome({ ...period, lines: [v] }).byId.get('V')!
    expect(f.adminPct).toBeCloseTo(0.1)
    expect(f.xtraPct).toBeCloseTo(0.05)
    // Potongan total = 1 − uang masuk ÷ harga (voucher penjual ikut).
    expect(f.rate).toBeCloseTo(1 - v.total_income / 100_000)
  })

  it('voucher Shopee (plus) tidak dianggap ditanggung penjual', () => {
    const v = line({ product_id: 'S', harga: 100_000, voucher: 0, admin: 9_000, xtra: 4_500 })
    const f = productFeesFromIncome({ ...period, lines: [{ ...v, voucher_subsidi: 5_000, total_income: v.total_income + 5_000 }] }).byId.get('S')!
    expect(f.adminPct).toBeCloseTo(0.09)
  })

  it('biaya lain (voucher, AMS, …) dari semua pesanan produk itu kalau cukup', () => {
    const lines = [
      herocyn,
      // Pesanan lama dengan biaya lain 2% dari harga.
      ...Array.from({ length: 3 }, () => ({ ...old('H', 65_000, 0.03), total_income: old('H', 65_000, 0.03).total_income - 1_300 })),
    ]
    const h = productFeesFromIncome({ ...period, lines }).byId.get('H')!
    // Biaya lain = 3 × 1.300 ÷ (4 × 65.000) = 1,5%.
    expect(h.rate).toBeCloseTo(0.135 + 1_250 / 65_000 + 0.015)
  })

  it('pesanan refund dan baris tanpa ID Produk dilewati; Shopee Mall mulai 1 Jan 2027', () => {
    const f = productFeesFromIncome({ ...period, lines: [{ ...herocyn, pengembalian_dana: -65_000 }, { ...asepso, product_id: '' }] })
    expect(f.byId.size).toBe(0)
    const mall = productFeesFromIncome({ ...period, seller: 'mall', lines: [herocyn, herocyn, herocyn] })
    expect(mall.changeFrom).toBeNull()
    expect(XTRA_CHANGE_DATE.mall).toBe('2027-01-01')
    expect(mall.byId.get('H')!.tariff).toBe('lama')
  })
})

describe('tanda & ringkasan tarif', () => {
  const fees = productFeesFromIncome({ ...period, lines: [herocyn, old('L', 100_000, 0.03), old('L', 100_000, 0.03), old('L', 100_000, 0.03)] })
  const products = [
    { code: 'H', name: 'HEROCYN', feeSource: 'aktual' as const },
    { code: 'L', name: 'Lama', feeSource: 'aktual' as const },
    { code: 'X', name: 'Baru jual', feeSource: 'produk' as const },
  ]

  it('menandai tarif lama dan perkiraan', () => {
    expect(feeTariffMark(products[0], fees)).toBe('')
    expect(feeTariffMark(products[1], fees)).toBe('(tarif baru belum terbaca)')
    expect(feeTariffMark(products[2], fees)).toBe('(perkiraan)')
    expect(feeTariffMark(products[1], { changeFrom: null, byId: fees.byId })).toBe('')
  })

  it('mengelompokkan produk', () => {
    const s = feeTariffSummary(products, fees)!
    expect(s.actual.map(tariffActualText)).toEqual(['HEROCYN (admin 9%, XTRA 4,5%, 1 pesanan)'])
    expect(s.oldTariff).toEqual(['Lama'])
    expect(s.estimate).toEqual(['Baru jual'])
  })

  it('ID Produk per nama: yang paling banyak pesanannya', () => {
    const ids = productIdsByName([herocyn, { ...herocyn, product_id: 'H2' }, herocyn], productKey)
    expect(ids.get(productKey('HEROCYN 50gr 6pcs'))).toBe('H')
  })
})

describe('perkiraan dari kategori (belum ada pesanan sejak 1 Des)', () => {
  const kemiriOld = [old('K', 189_000, 0.04), old('K', 189_000, 0.04), old('K', 189_000, 0.04)].map((l) => ({
    ...l,
    product_name: 'KemiriKu Minyak Rambut',
  }))
  const cat = (name: string) => (name.startsWith('KemiriKu') ? 0.075 : null)

  it('XTRA lama diganti XTRA kategori; admin, proses, dan biaya lain tetap dari pesanan lama', () => {
    const lama = productFeesFromIncome({ ...period, lines: kemiriOld }).byId.get('K')!
    const k = productFeesFromIncome({ ...period, lines: kemiriOld, categoryXtra: cat }).byId.get('K')!
    expect(lama.tariff).toBe('lama')
    expect(lama.rate).toBeCloseTo(0.0825 + 0.04 + 1_250 / 189_000)
    expect(k).toMatchObject({ tariff: 'kategori', newLines: 0 })
    expect(k.rate).toBeCloseTo(0.0825 + 0.075 + 1_250 / 189_000)
    expect(k.adminPct).toBeCloseTo(0.0825)
    expect(k.xtraPct).toBe(0.075)
  })

  it('voucher penjual: XTRA kategori dihitung dari harga − voucher', () => {
    const lines = kemiriOld.map((l) => ({ ...l, voucher_subsidi: -18_900, total_income: l.total_income - 18_900 }))
    const k = productFeesFromIncome({ ...period, lines, categoryXtra: cat }).byId.get('K')!
    expect(k.rate).toBeCloseTo(0.0825 + 0.1 + 1_250 / 189_000 + 0.075 * 0.9)
  })

  it('kategori belum dipilih: tarif lama; sudah ada pesanan sejak 1 Des: tarif asli', () => {
    const f = productFeesFromIncome({ ...period, lines: [...kemiriOld, old('X', 50_000, 0.04), old('X', 50_000, 0.04), old('X', 50_000, 0.04), herocyn], categoryXtra: () => 0.09 })
    expect(f.byId.get('K')!.tariff).toBe('kategori')
    expect(f.byId.get('H')!.tariff).toBe('baru')
    expect(f.byId.get('H')!.xtraPct).toBeCloseTo(0.045)
    const none = productFeesFromIncome({ ...period, lines: kemiriOld, categoryXtra: () => null })
    expect(none.byId.get('K')!.tariff).toBe('lama')
  })

  it('periode sebelum 1 Des: kategori tidak dipakai', () => {
    const f = productFeesFromIncome({ ...period, periodStart: '2026-11-01', periodEnd: '2026-11-30', lines: kemiriOld, categoryXtra: cat })
    expect(f.byId.get('K')!.tariff).toBe('lama')
  })

  it('tanda, kelompok, dan teks .md', () => {
    const fees = productFeesFromIncome({ ...period, lines: [...kemiriOld, old('L', 50_000, 0.04), old('L', 50_000, 0.04), old('L', 50_000, 0.04)], categoryXtra: cat })
    const products = [
      { code: 'K', name: 'KemiriKu Minyak Rambut', feeSource: 'aktual' as const },
      { code: 'L', name: 'Lama', feeSource: 'aktual' as const },
    ]
    expect(feeTariffMark(products[0], fees)).toBe('(perkiraan dari kategori)')
    expect(feeTariffMark(products[1], fees)).toBe('(tarif baru belum terbaca)')
    const s = feeTariffSummary(products, fees)!
    expect(s.category.map((c) => c.name)).toEqual(['KemiriKu Minyak Rambut'])
    expect(s.oldTariff).toEqual(['Lama'])
    const md = feeTariffLines(s).join('\n')
    expect(md).toContain('Perkiraan dari kategori')
    expect(md).toContain('KemiriKu Minyak Rambut (admin 8,3% dari pesanan lama, XTRA 7,5% dari kategori)')
    expect(md).toContain('kategori produk belum dipilih di Simulasi Harga')
  })
})

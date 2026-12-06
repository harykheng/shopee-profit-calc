import { describe, expect, it } from 'vitest'
import { XTRA_CHANGE_DATE, xtraChangeAdjustment, xtraChangeNote } from '../src/lib/xtraChange'

// Contoh Harel Beauty: XTRA asli lama 4% dari penjualan, tarif baru 9% − selisih toko 1,5 = 7,5%.
const oldDays = [
  { released_date: '2026-11-20', subtotal_pesanan: 1_000_000, biaya_gratis_ongkir: 40_000 },
  { released_date: '2026-12-03', subtotal_pesanan: 1_000_000, biaya_gratis_ongkir: 40_000 },
]
const base = {
  start: '2026-12-01',
  end: '2026-12-07',
  seller: 'non_mall' as const,
  basisDays: oldDays,
  newRates: new Map([['sabun', 0.075]]),
  sales: new Map([['sabun', 500_000]]),
}

describe('xtraChangeAdjustment', () => {
  it('menambah selisih tarif baru − tarif di laporan', () => {
    const a = xtraChangeAdjustment(base)!
    expect(a.from).toBe(XTRA_CHANGE_DATE.non_mall)
    expect(a.basisXtra).toBeCloseTo(0.04)
    expect(a.newXtra).toBeCloseTo(0.075)
    expect(a.storeUplift).toBeCloseTo(0.035)
    expect(0.075 * a.factor).toBeCloseTo(0.035)
    expect(a.periodShare).toBe(1)
  })

  it('kenaikan per produk sebanding tarif barunya; rata-rata ditimbang penjualan', () => {
    const a = xtraChangeAdjustment({
      ...base,
      newRates: new Map([
        ['sabun', 0.075],
        ['beras', 0],
      ]),
      sales: new Map([
        ['sabun', 300_000],
        ['beras', 100_000],
      ]),
    })!
    // Rata-rata baru = 0,075 × 3/4 = 5,625%; laporan 4% → toko +1,625 poin.
    expect(a.newXtra).toBeCloseTo(0.05625)
    expect(a.storeUplift).toBeCloseTo(0.01625)
    expect(0 * a.factor).toBe(0)
  })

  it('biaya XTRA bertanda minus tetap terbaca', () => {
    const a = xtraChangeAdjustment({ ...base, basisDays: oldDays.map((d) => ({ ...d, biaya_gratis_ongkir: -40_000 })) })!
    expect(a.basisXtra).toBeCloseTo(0.04)
  })

  it('periode iklan sebelum tanggal berlaku: tidak disesuaikan', () => {
    expect(xtraChangeAdjustment({ ...base, start: '2026-11-01', end: '2026-11-30' })).toBeNull()
  })

  it('periode yang melewati tanggal berlaku: hanya bagian sesudahnya', () => {
    const a = xtraChangeAdjustment({ ...base, start: '2026-11-24', end: '2026-12-07' })!
    expect(a.periodShare).toBeCloseTo(7 / 14)
    expect(a.storeUplift).toBeCloseTo(0.035 / 2)
  })

  it('Shopee Mall baru berlaku 1 Jan 2027', () => {
    expect(xtraChangeAdjustment({ ...base, seller: 'mall' })).toBeNull()
    const a = xtraChangeAdjustment({ ...base, seller: 'mall', start: '2027-01-01', end: '2027-01-07' })
    expect(a?.from).toBe('2027-01-01')
  })

  it('dasar potongan sudah bertarif baru (cair ≥ 30 hari sesudahnya): tidak disesuaikan', () => {
    const days = [{ released_date: '2027-01-05', subtotal_pesanan: 1_000_000, biaya_gratis_ongkir: 40_000 }]
    expect(xtraChangeAdjustment({ ...base, start: '2027-01-01', end: '2027-01-31', basisDays: days })).toBeNull()
  })

  it('laporan sudah memuat tarif baru (tidak lebih rendah): tidak disesuaikan', () => {
    const days = [{ released_date: '2026-12-20', subtotal_pesanan: 1_000_000, biaya_gratis_ongkir: 80_000 }]
    expect(xtraChangeAdjustment({ ...base, basisDays: days })).toBeNull()
  })

  it('makin banyak pesanan bertarif baru di laporan, makin kecil tambahannya', () => {
    const mixed = [...oldDays, { released_date: '2026-12-15', subtotal_pesanan: 2_000_000, biaya_gratis_ongkir: 150_000 }]
    const a = xtraChangeAdjustment({ ...base, basisDays: mixed })!
    // (80.000 + 150.000) ÷ 4.000.000 = 5,75% → +1,75 poin.
    expect(a.storeUplift).toBeCloseTo(0.0175)
  })

  it('tanpa laporan atau tanpa produk: null', () => {
    expect(xtraChangeAdjustment({ ...base, basisDays: [] })).toBeNull()
    expect(xtraChangeAdjustment({ ...base, newRates: new Map() })).toBeNull()
  })

  it('tanpa penjualan: rata-rata biasa', () => {
    const a = xtraChangeAdjustment({
      ...base,
      newRates: new Map([
        ['a', 0.09],
        ['b', 0.05],
      ]),
      sales: new Map(),
    })!
    expect(a.newXtra).toBeCloseTo(0.07)
  })
})

describe('xtraChangeNote', () => {
  it('menyebut tambahan, tarif laporan, dan tarif baru', () => {
    const note = xtraChangeNote(xtraChangeAdjustment(base)!)
    expect(note).toContain('±3,5%')
    expect(note).toContain('1 Des 2026')
    expect(note).toContain('XTRA 4%')
    expect(note).toContain('±7,5%')
  })
})

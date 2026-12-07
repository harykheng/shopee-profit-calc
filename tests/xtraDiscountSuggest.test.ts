import { describe, expect, it } from 'vitest'
import { suggestXtraDiscount } from '../src/lib/xtraDiscountSuggest'
import type { IncomeFeeLine } from '../src/lib/productFees'

// Perawatan Rambut: tabel XTRA 9%.
const HAIR = 'perawatan-kecantikan-perawatan-rambut'

function line(name: string, harga: number, xtraPct: number, extra: Partial<IncomeFeeLine> = {}): IncomeFeeLine {
  return {
    product_id: name,
    product_name: name,
    created_date: '2026-12-02',
    released_date: '2026-12-05',
    harga_produk: harga,
    pengembalian_dana: 0,
    voucher_subsidi: 0,
    biaya_admin: -harga * 0.0825,
    biaya_proses: -1250,
    biaya_gratis_ongkir: -harga * xtraPct,
    total_income: harga * (1 - 0.0825 - xtraPct) - 1250,
    ...extra,
  }
}

const product = (name: string, cat: string | null = HAIR, xtra: boolean | null = true) => ({
  product_name: name,
  xtra,
  xtra_category: cat,
  xtra_large: false,
})

const products = [product('Asepso'), product('HEROCYN'), product('Pigeon nipple')]
const real = [line('Asepso', 72_000, 0.075), line('HEROCYN', 67_000, 0.075), line('HEROCYN', 134_000, 0.075), line('Pigeon nipple', 249_000, 0.075)]

describe('suggestXtraDiscount', () => {
  it('pesanan 7,5% dengan tabel 9% → sarankan 1,5 poin', () => {
    const s = suggestXtraDiscount({ lines: real, products, seller: 'non_mall', currentPct: 0 })
    expect(s).toMatchObject({ suggestedPct: 1.5, currentPct: 0, actualPct: 7.5, tablePct: 9, orders: 4, products: 3, from: '2026-12-01' })
  })

  it('sudah sama dengan yang tersimpan → tidak ada saran', () => {
    expect(suggestXtraDiscount({ lines: real, products, seller: 'non_mall', currentPct: 1.5 })).toBeNull()
  })

  it('pesanan sesuai tabel tapi tersimpan 1,5 → sarankan 0', () => {
    const lines = real.map((l) => ({ ...l, biaya_gratis_ongkir: -Number(l.harga_produk) * 0.09 }))
    expect(suggestXtraDiscount({ lines, products, seller: 'non_mall', currentPct: 1.5 })?.suggestedPct).toBe(0)
    expect(suggestXtraDiscount({ lines, products, seller: 'non_mall', currentPct: 0 })).toBeNull()
  })

  it('kurang dari 3 pesanan → tidak ada saran', () => {
    expect(suggestXtraDiscount({ lines: real.slice(0, 2), products, seller: 'non_mall', currentPct: 0 })).toBeNull()
  })

  it('selisih tidak seragam → tidak ada saran', () => {
    const lines = [line('Asepso', 72_000, 0.075), line('HEROCYN', 67_000, 0.04), line('Pigeon nipple', 249_000, 0.06)]
    expect(suggestXtraDiscount({ lines, products, seller: 'non_mall', currentPct: 0 })).toBeNull()
  })

  it('hanya pesanan sejak tarif baru, produk berkategori, ikut XTRA, tanpa refund', () => {
    const lines = [
      ...real,
      line('Asepso', 72_000, 0.04, { created_date: '2026-11-25' }), // tarif lama
      line('Tanpa kategori', 50_000, 0.02),
      line('Tidak ikut', 50_000, 0.02),
      line('HEROCYN', 67_000, 0.02, { pengembalian_dana: -67_000 }),
      line('Pigeon nipple', 249_000, 0), // tanpa XTRA
    ]
    const s = suggestXtraDiscount({
      lines,
      products: [...products, product('Tanpa kategori', null), product('Tidak ikut', HAIR, false)],
      seller: 'non_mall',
      currentPct: 0,
    })
    expect(s).toMatchObject({ suggestedPct: 1.5, orders: 4 })
  })

  it('XTRA dihitung dari harga − voucher penjual', () => {
    const lines = real.map((l) => ({ ...l, voucher_subsidi: -Number(l.harga_produk) * 0.1, biaya_gratis_ongkir: -Number(l.harga_produk) * 0.9 * 0.075 }))
    expect(suggestXtraDiscount({ lines, products, seller: 'non_mall', currentPct: 0 })?.suggestedPct).toBe(1.5)
  })

  it('Shopee Mall: baru dari 1 Jan 2027', () => {
    expect(suggestXtraDiscount({ lines: real, products, seller: 'mall', currentPct: 0 })).toBeNull()
  })
})

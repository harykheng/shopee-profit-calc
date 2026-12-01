import { describe, expect, it } from 'vitest'
import { hppLimit, hppLimitMessage, profitWithHpp, sortBySpend, type HppLimitInput } from '../src/lib/hppLimit'

const base: HppLimitInput = {
  name: 'Serum',
  spend: 500_000 / 6,
  sold: 10,
  gmv: 500_000,
  feeRate: 0.2,
  lostShare: 0.1,
  adsProfit: 0.05,
}

describe('hppLimit', () => {
  it('menghitung batas modal balik modal & untung target dari data iklan saja', () => {
    const r = hppLimit(base)
    expect(r.price).toBe(50_000)
    expect(r.shopeeRoas).toBeCloseTo(6)
    expect(r.realRoas).toBeCloseTo(5.4)
    expect(r.netSold).toBeCloseTo(9)
    // Biaya iklan per barang = 50.000 ÷ 5,4 = 9.259,26 = biaya ÷ terjual bersih.
    expect(r.adCostPerUnit).toBeCloseTo(base.spend / 9)
    // 50.000 × 0,8 − 9.259,26 = 30.740,74 → dibulatkan ke bawah per Rp50.
    expect(r.breakEvenHpp).toBe(30_700)
    // dikurangi 5% × 50.000 = 28.240,74.
    expect(r.targetHpp).toBe(28_200)
    expect(r.status).toBe('ok')
  })

  it('modal tepat di batas balik modal → untung ≈ 0 setelah iklan', () => {
    const r = hppLimit({ ...base, lostShare: 0 })
    const exact = 50_000 * 0.8 - 50_000 / 6
    const p = profitWithHpp(r, base.feeRate, exact)!
    expect(p.perUnit).toBeCloseTo(0)
    expect(p.total).toBeCloseTo(0)
  })

  it('tanpa anggapan batal + retur, ROAS nyata = ROAS Shopee', () => {
    const r = hppLimit({ ...base, lostShare: 0 })
    expect(r.realRoas).toBeCloseTo(6)
    expect(r.netSold).toBe(10)
  })

  it('potongan + iklan ≥ harga → rugi berapa pun modalnya', () => {
    const r = hppLimit({ ...base, spend: 500_000, feeRate: 0.25 }) // ROAS 1 → iklan 100% harga
    expect(r.status).toBe('rugi')
    expect(r.breakEvenHpp).toBeNull()
    expect(r.targetHpp).toBeNull()
  })

  it('bisa balik modal tapi target untung tidak mungkin → tipis', () => {
    // ROAS 1,5 tanpa batal: iklan 66,7%; potongan 30% → sisa 3,3% < target 5%.
    const r = hppLimit({ ...base, spend: 500_000 / 1.5, feeRate: 0.3, lostShare: 0 })
    expect(r.status).toBe('tipis')
    expect(r.breakEvenHpp).toBe(1_650)
    expect(r.targetHpp).toBeNull()
  })

  it('ada biaya tapi belum terjual → belum_terjual', () => {
    const r = hppLimit({ ...base, sold: 0, gmv: 0 })
    expect(r.status).toBe('belum_terjual')
    expect(r.price).toBeNull()
    expect(r.breakEvenHpp).toBeNull()
  })

  it('anggapan batal + retur dibatasi 0–99%', () => {
    expect(hppLimit({ ...base, lostShare: -1 }).realRoas).toBeCloseTo(6)
    expect(hppLimit({ ...base, lostShare: 2 }).netSold).toBeGreaterThan(0)
  })
})

describe('sortBySpend', () => {
  it('biaya iklan terbesar dulu', () => {
    const list = [hppLimit({ ...base, name: 'A', spend: 10 }), hppLimit({ ...base, name: 'B', spend: 99 })]
    expect(sortBySpend(list).map((r) => r.name)).toEqual(['B', 'A'])
  })
})

describe('hppLimitMessage', () => {
  const opts = { feeRate: 0.2, lostShare: 0.1, adsProfit: 0.05 }

  it('menyebut batas modal dan anggapannya', () => {
    const text = hppLimitMessage(hppLimit(base), opts)
    expect(text).toContain('Serum')
    expect(text).toContain('Rp30.700')
    expect(text).toContain('Rp28.200')
    expect(text).toContain('potongan Shopee 20%')
    expect(text).toContain('batal + retur 10%')
  })

  it('dengan modal: untung/rugi per barang', () => {
    const rugi = hppLimitMessage(hppLimit(base), { ...opts, hpp: 35_000 })
    expect(rugi).toContain('Dengan modal Rp35.000, rugi sekitar')
    const untung = hppLimitMessage(hppLimit(base), { ...opts, hpp: 20_000 })
    expect(untung).toContain('Dengan modal Rp20.000, untung sekitar')
  })

  it('rugi berapa pun modalnya & belum terjual', () => {
    expect(hppLimitMessage(hppLimit({ ...base, spend: 500_000, feeRate: 0.25 }), opts)).toContain('rugi berapa pun modalnya')
    expect(hppLimitMessage(hppLimit({ ...base, sold: 0, gmv: 0 }), opts)).toContain('Belum ada penjualan')
  })

  it('target tidak mungkin disebut jujur', () => {
    const r = hppLimit({ ...base, spend: 500_000 / 1.5, feeRate: 0.3, lostShare: 0 })
    expect(hppLimitMessage(r, { ...opts, feeRate: 0.3, lostShare: 0 })).toContain('tidak mungkin tercapai')
  })
})

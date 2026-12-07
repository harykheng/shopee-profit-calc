import { describe, expect, it } from 'vitest'
import { AD_USAGE_MIN_PCT, adUsage } from '../src/lib/adUsage'

describe('adUsage', () => {
  it('persen biaya iklan dari penjualan dan batas minimal', () => {
    const u = adUsage(1_233_944, 9_250_800)!
    expect(u.pct).toBeCloseTo(13.34, 1)
    expect(u.minSpend).toBe(Math.ceil(9_250_800 * AD_USAGE_MIN_PCT / 100))
    expect(u.status).toBe('aman')
  })

  it('dekat batas dan di bawah batas', () => {
    expect(adUsage(450, 10_000)!.status).toBe('dekat')
    expect(adUsage(400, 10_000)!.status).toBe('dekat')
    expect(adUsage(399, 10_000)!.status).toBe('di_bawah')
    expect(adUsage(500, 10_000)!.status).toBe('aman')
  })

  it('tanpa penjualan tidak dihitung', () => {
    expect(adUsage(1000, 0)).toBeNull()
  })
})

describe('adUsageLine (.md Cek cepat)', () => {
  it('menyebut persen, syarat, dan batas biaya iklan', async () => {
    const { adUsageLine } = await import('../src/lib/adsQuickExport')
    const line = adUsageLine(adUsage(1_233_944, 9_250_800)!, 1.5)
    expect(line).toContain('±13,3% dari penjualan toko')
    expect(line).toContain('di atas syarat 4%')
    expect(line).toContain('diskon Gratis Ongkir XTRA 1,5 poin')
    expect(line).toContain('Hemat Biaya Layanan')
    expect(adUsageLine(adUsage(300, 10_000)!, 1.5)).toContain('**di bawah syarat 4%**')
  })
})

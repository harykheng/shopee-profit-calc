import * as XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { parseOrderInsightsWorkbook } from '../src/lib/parsers/orderInsights'
import { ORDER_SECTIONS_MISSING, cancelBy, cancelReasonText, summarizeOrders } from '../src/lib/orderInsights'
import { buildQuickExport } from '../src/lib/adsQuickExport'
import { BUYER_PRIVATE_COLUMNS } from '../src/lib/shopeeColumns'

// Export pesanan palsu: angka uang berupa TEKS dengan titik ribuan (seperti file asli), satu pesanan bisa beberapa
// baris dengan voucher tingkat pesanan ditulis ulang di tiap baris. Data pembeli palsu untuk cek privasi.
const HEADER = [
  'No. Pesanan', 'Status Pesanan', 'Alasan Pembatalan', 'Status Pembatalan/ Pengembalian',
  'Pesanan Harus Dikirimkan Sebelum (Menghindari keterlambatan)', 'Waktu Pesanan Dibuat', 'Metode Pembayaran',
  'Nama Produk', 'Nama Variasi', 'Jumlah', 'Returned quantity', 'Subtotal Pesanan', 'Diskon Dari Penjual',
  'Diskon Dari Shopee', 'Voucher Ditanggung Penjual', 'Voucher Ditanggung Shopee', 'Paket Diskon (Diskon dari Penjual)',
  'Paket Diskon (Diskon dari Shopee)', 'Potongan Koin Shopee', 'Cashback Koin', 'Username (Pembeli)', 'Nama Penerima',
  'No. Telepon', 'Alamat Pengiriman', 'Waktu Pesanan Selesai',
]
type R = Partial<Record<(typeof HEADER)[number], string | number>>
let n = 0
const row = (r: R) => {
  n++
  const base: R = {
    'Status Pesanan': 'Selesai',
    'Waktu Pesanan Dibuat': '2026-12-01 10:00',
    'Metode Pembayaran': 'ShopeePay',
    'Nama Variasi': '-',
    Jumlah: '1',
    'Returned quantity': '0',
    'Username (Pembeli)': `rahasia_user${n}`,
    'Nama Penerima': `Rahasia Nama ${n}`,
    'No. Telepon': `6281234567${String(n).padStart(3, '0')}`,
    'Alamat Pengiriman': `Jl. Rahasia No. ${n}`,
  }
  return HEADER.map((h) => ({ ...base, ...r })[h] ?? '')
}

const rows = [
  HEADER,
  // Dua pesanan selesai; yang kedua 2 produk dengan voucher Shopee yang ditulis ulang di tiap baris.
  row({ 'No. Pesanan': 'A1', 'Nama Produk': 'Asepso', 'Subtotal Pesanan': '72.000' }),
  row({ 'No. Pesanan': 'K1', 'Nama Produk': 'KemiriKu', 'Subtotal Pesanan': '189.000', 'Voucher Ditanggung Shopee': '47.250', 'Metode Pembayaran': 'COD (Bayar di Tempat)' }),
  row({ 'No. Pesanan': 'K1', 'Nama Produk': 'Asepso', 'Subtotal Pesanan': '72.000', 'Voucher Ditanggung Shopee': '47.250', 'Metode Pembayaran': 'COD (Bayar di Tempat)' }),
  // Batal karena penjual (telat kirim, produk habis), pembeli, sistem.
  row({
    'No. Pesanan': 'B1', 'Status Pesanan': 'Batal', 'Alasan Pembatalan': 'Penjual tidak mengatur pengiriman tepat waktu',
    'Nama Produk': 'Pigeon nipple', 'Nama Variasi': 'L', 'Subtotal Pesanan': '249.000',
    'Pesanan Harus Dikirimkan Sebelum (Menghindari keterlambatan)': '2026-12-01 23:59', 'Metode Pembayaran': 'COD (Bayar di Tempat)',
  }),
  row({ 'No. Pesanan': 'B2', 'Status Pesanan': 'Batal', 'Alasan Pembatalan': 'Produk habis', 'Nama Produk': 'Asepso', 'Subtotal Pesanan': '72.000' }),
  row({ 'No. Pesanan': 'B3', 'Status Pesanan': 'Batal', 'Alasan Pembatalan': 'Dibatalkan oleh Pembeli. Alasan: Ubah Pesanan yang Ada', 'Nama Produk': 'Asepso', 'Subtotal Pesanan': '72.000' }),
  row({ 'No. Pesanan': 'B4', 'Status Pesanan': 'Batal', 'Alasan Pembatalan': 'Pesanan belum dibayar', 'Nama Produk': 'HEROCYN', 'Subtotal Pesanan': '65.000', 'Metode Pembayaran': 'SPayLater' }),
  // Retur 1 dari 2 barang.
  row({ 'No. Pesanan': 'R1', 'Nama Produk': 'HEROCYN', Jumlah: '2', 'Returned quantity': '1', 'Subtotal Pesanan': '130.000', 'Status Pembatalan/ Pengembalian': 'Pengembalian Dana Disetujui' }),
  // Di luar periode.
  row({ 'No. Pesanan': 'X1', 'Nama Produk': 'Asepso', 'Subtotal Pesanan': '72.000', 'Waktu Pesanan Dibuat': '2026-11-20 10:00' }),
]

const wb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'orders')
const orders = parseOrderInsightsWorkbook(wb)
const s = summarizeOrders(orders, { from: '2026-11-29', to: '2026-12-06' })

describe('parseOrderInsightsWorkbook', () => {
  it('satu pesanan per No. Pesanan; uang teks bertitik terbaca rupiah penuh', () => {
    expect(orders).toHaveLength(8)
    const k1 = orders.find((o) => o.orderNo === 'K1')!
    expect(k1.lines.map((l) => l.subtotal)).toEqual([189_000, 72_000])
    // Voucher tingkat pesanan diambil sekali, bukan 2 × 47.250.
    expect(k1.discounts.voucherShopee).toBe(47_250)
  })

  it('tidak membaca data pribadi pembeli', () => {
    const json = JSON.stringify(orders)
    expect(json).not.toContain('rahasia')
    expect(json).not.toContain('Rahasia')
    expect(json).not.toContain('62812345')
    expect(BUYER_PRIVATE_COLUMNS).toContain('Username (Pembeli)')
  })
})

describe('summarizeOrders', () => {
  it('ringkasan per pesanan unik di periode', () => {
    expect(s).toMatchObject({ orders: 7, cancelled: 4, cancelledValue: 249_000 + 72_000 + 72_000 + 65_000, returned: 1, returnedValue: 65_000 })
  })

  it('mengelompokkan penyebab batal', () => {
    const g = Object.fromEntries(s.cancelGroups.map((x) => [x.by, x]))
    expect(g.penjual).toMatchObject({ orders: 2, value: 321_000 })
    expect(g.pembeli.reasons).toEqual([{ reason: 'Ubah Pesanan yang Ada', orders: 1, value: 72_000 }])
    expect(g.sistem.reasons[0]).toMatchObject({ reason: 'Pesanan belum dibayar', orders: 1 })
    expect(s.sellerCancels[0]).toMatchObject({ orderNo: 'B1', products: 'Pigeon nipple', variants: 'L', shipBy: '2026-12-01T23:59:00+07:00' })
  })

  it('per produk diurutkan dari nilai batal terbesar; metode bayar hanya jumlah', () => {
    expect(s.perProduct[0]).toMatchObject({ name: 'Pigeon nipple', orders: 1, cancelled: 1, cancelledValue: 249_000 })
    expect(s.perProduct.find((p) => p.name === 'Asepso')).toMatchObject({ orders: 4, cancelled: 2, returned: 0 })
    expect(s.payments.find((p) => p.method === 'COD (Bayar di Tempat)')).toEqual({ method: 'COD (Bayar di Tempat)', orders: 2, cancelled: 1 })
  })

  it('voucher hanya dari pesanan tidak batal, sekali per pesanan, dibagi ke produk', () => {
    expect(s.discounts.voucherSeller).toBe(0)
    expect(s.discounts.voucherShopee).toBe(47_250)
    expect(s.discountBase).toBe(72_000 + 261_000 + 130_000)
    const kemiri = s.voucherPerProduct.find((v) => v.name === 'KemiriKu')!
    expect(kemiri.ordersWithVoucher).toBe(1)
    expect(kemiri.voucherShopee).toBeCloseTo((47_250 * 189_000) / 261_000)
  })

  it('kelompok alasan', () => {
    expect(cancelBy('Penjual tidak mengatur pengiriman tepat waktu')).toBe('penjual')
    expect(cancelBy('Produk habis')).toBe('penjual')
    expect(cancelBy('Pesanan belum dibayar')).toBe('sistem')
    expect(cancelBy('Dibatalkan oleh Pembeli. Alasan: Ingin mengubah metode pembayaran')).toBe('pembeli')
    expect(cancelBy('Lainnya')).toBe('pembeli')
    expect(cancelBy('')).toBe('tidak diketahui')
    expect(cancelReasonText('Dibatalkan oleh Pembeli. Alasan: Lainnya')).toBe('Lainnya')
  })
})

describe('file .md Cek cepat', () => {
  const analysis = {
    totalSpend: 0, spendFrom: 'keseluruhan' as const, periodsWithoutKeseluruhan: [], unallocated: [], products: [],
    adsGmv: 0, netGmv: 0, profitBeforeAds: 0, profitAfterAds: 0, productsWithoutProfit: 0, realRoas: null,
  }
  const period = { start: '2026-11-29', end: '2026-12-06', days: 8, analysis, targets: { adsProfit: 0.05, priceMargin: 0.2 }, hasOrders: true }

  it('menulis Pembatalan & retur dan Voucher & diskon tanpa data pembeli', () => {
    const md = buildQuickExport({ storeName: 'T', createdAt: '2026-12-07', periods: [period], orderInsights: s })
    expect(md).toContain('## Pembatalan & retur')
    expect(md).toContain('| Nilai pesanan batal (Subtotal Pesanan) | Rp458.000 |')
    expect(md).toContain('| B1 | Pigeon nipple | L | 1 Des 2026 10:00 | 1 Des 2026 23:59 | Penjual tidak mengatur pengiriman tepat waktu | Rp249.000 |')
    expect(md).toContain('## Voucher & diskon')
    expect(md).toContain('**Voucher & paket diskon ditanggung penjual: Rp0.**')
    expect(md).toContain('**Batal oleh penjual**')
    expect(md).toContain('| COD (Bayar di Tempat) | 2 | 1 | 50% |')
    expect(md.indexOf('## Pembatalan & retur')).toBeGreaterThan(md.indexOf('## Per produk'))
    expect(md).not.toMatch(/rahasia|Rahasia|62812345/)
  })

  it('satu baris kalau export pesanan tidak dipilih', () => {
    const md = buildQuickExport({ storeName: 'T', createdAt: '2026-12-07', periods: [period] })
    expect(md).toContain(ORDER_SECTIONS_MISSING)
    expect(md).not.toContain('## Pembatalan & retur')
  })
})

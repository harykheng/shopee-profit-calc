// Bagian "Pembatalan & retur" dan "Voucher & diskon" untuk file .md Cek cepat, dari export pesanan yang dipilih di
// Cek cepat (lihat parsers/orderInsights.ts; tidak disimpan). Fungsi murni. Dihitung per PESANAN unik (No. Pesanan),
// kecuali yang disebut per barang. Tidak pernah menulis data pembeli; metode bayar hanya dijumlah per metode.
import { ORDER_DISCOUNT_COLUMNS, type OrderDiscountKey } from './shopeeColumns'
import { formatDateTime, formatNumber, formatPercent, formatRupiah, wibDay } from './format'

export interface InsightLine {
  productName: string
  variantName: string
  qty: number
  returnedQty: number
  subtotal: number
  /** Status Pembatalan/ Pengembalian baris ini (kosong kalau tidak ada). */
  returnStatus: string
}

export type DiscountTotals = Record<OrderDiscountKey, number>

/** Satu pesanan unik (No. Pesanan), baris produknya digabung. */
export interface InsightOrder {
  orderNo: string
  status: string
  /** Status pesanan "Batal". */
  cancelled: boolean
  cancelReason: string
  /** ISO WIB, atau null. */
  createdAt: string | null
  shipBy: string | null
  /** Hanya untuk dijumlah per metode; tidak pernah ditulis per pesanan. */
  payment: string
  lines: InsightLine[]
  /** Voucher & diskon satu pesanan (lihat ORDER_DISCOUNT_COLUMNS; nilai tingkat pesanan diambil sekali). */
  discounts: DiscountTotals
}

export const emptyDiscounts = (): DiscountTotals =>
  Object.fromEntries(ORDER_DISCOUNT_COLUMNS.map((c) => [c.key, 0])) as DiscountTotals

export type CancelBy = 'penjual' | 'pembeli' | 'sistem' | 'tidak diketahui'

export const CANCEL_BY_LABEL: Record<CancelBy, string> = {
  penjual: 'Oleh penjual',
  pembeli: 'Oleh pembeli',
  sistem: 'Otomatis oleh sistem',
  'tidak diketahui': 'Alasan tidak tertulis',
}

/** Alasan saja, tanpa awalan seperti "Dibatalkan oleh Pembeli. Alasan:". */
export function cancelReasonText(raw: string): string {
  const m = /alasan\s*:\s*(.+)$/i.exec(raw)
  return (m ? m[1] : raw).trim()
}

/**
 * Siapa yang membatalkan, dari kolom "Alasan Pembatalan". Alasan yang kesalahan penjual (telat kirim, produk habis)
 * dihitung "penjual" walaupun pembatalannya dilakukan sistem, karena itu yang bisa dicegah penjual.
 */
export function cancelBy(raw: string): CancelBy {
  const r = raw.toLowerCase()
  if (!r.trim()) return 'tidak diketahui'
  if (/penjual tidak mengatur pengiriman|tidak dikirim tepat waktu|produk habis|stok habis|oleh penjual/.test(r)) return 'penjual'
  if (/oleh pembeli/.test(r)) return 'pembeli'
  if (/belum dibayar|tidak dibayar|batas waktu pembayaran|oleh sistem|otomatis/.test(r)) return 'sistem'
  return 'pembeli'
}

const orderValue = (o: InsightOrder) => o.lines.reduce((s, l) => s + l.subtotal, 0)

/** Baris yang diretur / diajukan pengembalian (pesanan tidak batal). */
const returnLines = (o: InsightOrder) =>
  o.cancelled ? [] : o.lines.filter((l) => l.returnedQty > 0 || l.returnStatus !== '')
const returnValue = (l: { qty: number; returnedQty: number; subtotal: number }) =>
  l.returnedQty > 0 && l.qty > 0 ? (l.subtotal * Math.min(l.returnedQty, l.qty)) / l.qty : l.subtotal

export interface OrderInsights {
  /** Rentang tanggal pesanan dibuat yang dihitung (YYYY-MM-DD), atau null = semua isi file. */
  from: string | null
  to: string | null
  orders: number
  cancelled: number
  cancelledValue: number
  /** Pesanan "Belum Bayar" yang belum batal (bukan bagian dari batal). */
  unpaid: number
  returned: number
  returnedValue: number
  /** Per kelompok lalu per alasan. */
  cancelGroups: { by: CancelBy; orders: number; value: number; reasons: { reason: string; orders: number; value: number }[] }[]
  /** Pesanan batal karena penjual (bisa dicegah). */
  sellerCancels: {
    orderNo: string
    products: string
    variants: string
    createdAt: string | null
    shipBy: string | null
    reason: string
    value: number
  }[]
  returns: { orderNo: string; product: string; variant: string; qty: number; status: string; value: number }[]
  perProduct: { name: string; orders: number; cancelled: number; returned: number; cancelledValue: number }[]
  payments: { method: string; orders: number; cancelled: number }[]
  /** Voucher & diskon, hanya pesanan yang tidak batal. */
  discountBase: number
  discounts: DiscountTotals
  voucherPerProduct: { name: string; ordersWithVoucher: number; voucherSeller: number; voucherShopee: number }[]
}

/** Ringkas pesanan; `from`/`to` (YYYY-MM-DD) membatasi tanggal pesanan dibuat (WIB) kalau diberikan. */
export function summarizeOrders(all: InsightOrder[], range?: { from: string; to: string }): OrderInsights {
  const orders = range
    ? all.filter((o) => o.createdAt && wibDay(o.createdAt) >= range.from && wibDay(o.createdAt) <= range.to)
    : all
  const cancelled = orders.filter((o) => o.cancelled)

  // --- Penyebab batal
  const groups = new Map<CancelBy, Map<string, { orders: number; value: number }>>()
  for (const o of cancelled) {
    const by = cancelBy(o.cancelReason)
    const reason = cancelReasonText(o.cancelReason) || 'Tidak tertulis'
    const g = groups.get(by) ?? new Map()
    const e = g.get(reason) ?? { orders: 0, value: 0 }
    e.orders++
    e.value += orderValue(o)
    g.set(reason, e)
    groups.set(by, g)
  }
  const order: CancelBy[] = ['penjual', 'pembeli', 'sistem', 'tidak diketahui']
  const cancelGroups = order
    .filter((by) => groups.has(by))
    .map((by) => {
      const reasons = [...groups.get(by)!].map(([reason, e]) => ({ reason, ...e })).sort((a, b) => b.orders - a.orders || b.value - a.value)
      return { by, orders: reasons.reduce((s, r) => s + r.orders, 0), value: reasons.reduce((s, r) => s + r.value, 0), reasons }
    })

  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].join('; ')
  const sellerCancels = cancelled
    .filter((o) => cancelBy(o.cancelReason) === 'penjual')
    .map((o) => ({
      orderNo: o.orderNo,
      products: uniq(o.lines.map((l) => l.productName)),
      variants: uniq(o.lines.map((l) => l.variantName)),
      createdAt: o.createdAt,
      shipBy: o.shipBy,
      reason: cancelReasonText(o.cancelReason),
      value: orderValue(o),
    }))
    .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))

  // --- Retur
  const returns = orders.flatMap((o) =>
    returnLines(o).map((l) => ({
      orderNo: o.orderNo,
      product: l.productName,
      variant: l.variantName,
      qty: l.returnedQty,
      status: l.returnStatus || 'Barang dikembalikan',
      value: returnValue(l),
    })),
  )
  const returnedOrders = new Set(returns.map((r) => r.orderNo))

  // --- Per produk (pesanan unik per produk)
  const prod = new Map<string, { orders: number; cancelled: number; returned: number; cancelledValue: number }>()
  for (const o of orders) {
    const names = new Set(o.lines.map((l) => l.productName))
    const returnedNames = new Set(returnLines(o).map((l) => l.productName))
    for (const name of names) {
      const e = prod.get(name) ?? { orders: 0, cancelled: 0, returned: 0, cancelledValue: 0 }
      e.orders++
      if (o.cancelled) {
        e.cancelled++
        e.cancelledValue += o.lines.filter((l) => l.productName === name).reduce((s, l) => s + l.subtotal, 0)
      }
      if (returnedNames.has(name)) e.returned++
      prod.set(name, e)
    }
  }
  const perProduct = [...prod]
    .map(([name, e]) => ({ name, ...e }))
    .sort((a, b) => b.cancelledValue - a.cancelledValue || b.cancelled - a.cancelled || b.orders - a.orders)

  // --- Metode pembayaran (hanya jumlah)
  const pay = new Map<string, { orders: number; cancelled: number }>()
  for (const o of orders) {
    const e = pay.get(o.payment) ?? { orders: 0, cancelled: 0 }
    e.orders++
    if (o.cancelled) e.cancelled++
    pay.set(o.payment, e)
  }
  const payments = [...pay].map(([method, e]) => ({ method, ...e })).sort((a, b) => b.orders - a.orders)

  // --- Voucher & diskon (pesanan yang tidak batal; voucher tingkat pesanan dibagi ke produk sesuai nilainya)
  const kept = orders.filter((o) => !o.cancelled)
  const discounts = emptyDiscounts()
  const vp = new Map<string, { ordersWithVoucher: number; voucherSeller: number; voucherShopee: number }>()
  for (const o of kept) {
    for (const c of ORDER_DISCOUNT_COLUMNS) discounts[c.key] += o.discounts[c.key]
    const total = orderValue(o)
    const hasVoucher = o.discounts.voucherSeller > 0 || o.discounts.voucherShopee > 0
    for (const name of new Set(o.lines.map((l) => l.productName))) {
      const value = o.lines.filter((l) => l.productName === name).reduce((s, l) => s + l.subtotal, 0)
      const share = total > 0 ? value / total : 1 / new Set(o.lines.map((l) => l.productName)).size
      const e = vp.get(name) ?? { ordersWithVoucher: 0, voucherSeller: 0, voucherShopee: 0 }
      if (hasVoucher) e.ordersWithVoucher++
      e.voucherSeller += o.discounts.voucherSeller * share
      e.voucherShopee += o.discounts.voucherShopee * share
      vp.set(name, e)
    }
  }
  const voucherPerProduct = [...vp]
    .map(([name, e]) => ({ name, ...e }))
    .filter((e) => e.ordersWithVoucher > 0)
    .sort((a, b) => b.voucherSeller + b.voucherShopee - (a.voucherSeller + a.voucherShopee))

  return {
    from: range?.from ?? null,
    to: range?.to ?? null,
    orders: orders.length,
    cancelled: cancelled.length,
    cancelledValue: cancelled.reduce((s, o) => s + orderValue(o), 0),
    unpaid: orders.filter((o) => !o.cancelled && o.status.toLowerCase().includes('belum bayar')).length,
    returned: returnedOrders.size,
    returnedValue: returns.reduce((s, r) => s + r.value, 0),
    cancelGroups,
    sellerCancels,
    returns,
    perProduct,
    payments,
    discountBase: kept.reduce((s, o) => s + orderValue(o), 0),
    discounts,
    voucherPerProduct,
  }
}

// ---------------------------------------------------------------------------
// File .md
// ---------------------------------------------------------------------------

const cell = (text: string) => text.replace(/\r?\n/g, ' ').replace(/\|/g, '/').trim() || '–'
const pct = (part: number, whole: number) => (whole > 0 ? formatPercent((part / whole) * 100) : '–')

function table(out: string[], head: string[], textCols: number, rows: string[][]) {
  out.push(`| ${head.join(' | ')} |`)
  out.push(`|${head.map((_, i) => (i < textCols ? '---' : '---:')).join('|')}|`)
  for (const r of rows) out.push(`| ${r.join(' | ')} |`)
}

/** Kalimat kalau export pesanan tidak dipilih di Cek cepat. */
export const ORDER_SECTIONS_MISSING =
  '_Bagian "Pembatalan & retur" dan "Voucher & diskon" tidak tersedia: export pesanan tidak dipilih di Cek cepat ini._'

export function writePembatalan(out: string[], s: OrderInsights) {
  out.push('## Pembatalan & retur')
  out.push('')
  out.push(
    `Dari export pesanan yang dipilih di Cek cepat` +
      (s.from && s.to ? `, pesanan dibuat ${s.from === s.to ? s.from : `${s.from} s/d ${s.to}`}` : '') +
      '. Dihitung per pesanan (No. Pesanan), kecuali yang disebut per barang.',
  )
  out.push('')
  table(out, ['', 'Jumlah'], 1, [
    ['Pesanan', formatNumber(s.orders)],
    ['Batal', `${formatNumber(s.cancelled)} (${pct(s.cancelled, s.orders)})`],
    ['Nilai pesanan batal (Subtotal Pesanan)', formatRupiah(s.cancelledValue)],
    ['Retur / pengembalian', formatNumber(s.returned)],
    ['Nilai retur', formatRupiah(s.returnedValue)],
    ...(s.unpaid > 0 ? [['Belum bayar (belum batal)', formatNumber(s.unpaid)]] : []),
  ])
  out.push('')

  out.push('### Penyebab batal')
  out.push('')
  if (s.cancelGroups.length === 0) out.push('Tidak ada pesanan batal.')
  else
    table(
      out,
      ['Kelompok', 'Alasan', 'Pesanan', 'Nilai'],
      2,
      s.cancelGroups.flatMap((g) => [
        [`**${CANCEL_BY_LABEL[g.by]}**`, '**Semua**', `**${formatNumber(g.orders)}**`, `**${formatRupiah(g.value)}**`],
        ...g.reasons.map((r) => ['', cell(r.reason), formatNumber(r.orders), formatRupiah(r.value)]),
      ]),
    )
  out.push('')

  out.push('### Batal karena penjual (bisa dicegah)')
  out.push('')
  if (s.sellerCancels.length === 0) out.push('Tidak ada pesanan yang batal karena penjual.')
  else
    table(
      out,
      ['No. Pesanan', 'Produk', 'Variasi', 'Pesanan dibuat', 'Batas kirim', 'Alasan', 'Nilai'],
      6,
      s.sellerCancels.map((c) => [
        cell(c.orderNo),
        cell(c.products),
        cell(c.variants),
        c.createdAt ? formatDateTime(c.createdAt) : '–',
        c.shipBy ? formatDateTime(c.shipBy) : '–',
        cell(c.reason),
        formatRupiah(c.value),
      ]),
    )
  out.push('')

  out.push('### Retur / pengembalian')
  out.push('')
  if (s.returns.length === 0) out.push('Tidak ada retur atau pengajuan pengembalian.')
  else
    table(
      out,
      ['Produk', 'Variasi', 'Barang diretur', 'Status / alasan', 'Nilai'],
      2,
      s.returns.map((r) => [cell(r.product), cell(r.variant), formatNumber(r.qty), cell(r.status), formatRupiah(r.value)]),
    )
  out.push('')

  out.push('### Per produk')
  out.push('')
  table(
    out,
    ['Produk', 'Pesanan', 'Batal', 'Retur', 'Persen batal', 'Nilai batal'],
    1,
    s.perProduct.map((p) => [
      cell(p.name),
      formatNumber(p.orders),
      formatNumber(p.cancelled),
      formatNumber(p.returned),
      pct(p.cancelled, p.orders),
      formatRupiah(p.cancelledValue),
    ]),
  )
  out.push('')

  out.push('### Metode pembayaran')
  out.push('')
  table(
    out,
    ['Metode', 'Pesanan', 'Batal', 'Persen batal'],
    1,
    s.payments.map((p) => [cell(p.method), formatNumber(p.orders), formatNumber(p.cancelled), pct(p.cancelled, p.orders)]),
  )
  out.push('')
}

export function writeVoucher(out: string[], s: OrderInsights) {
  out.push('## Voucher & diskon')
  out.push('')
  const seller = ORDER_DISCOUNT_COLUMNS.filter((c) => c.by === 'penjual' && c.key !== 'discountSeller').reduce(
    (n, c) => n + s.discounts[c.key],
    0,
  )
  out.push(
    seller > 0
      ? `**Perhatian: ada voucher/paket diskon DITANGGUNG PENJUAL ${formatRupiah(seller)}.** Ini mengurangi untung. ` +
          'Potongan Shopee "asli produk ini" di atas sudah memasukkannya (dari laporan penghasilan); potongan perkiraan belum tentu.'
      : '**Voucher & paket diskon ditanggung penjual: Rp0.** Tidak ada voucher yang mengurangi untung di periode ini.',
  )
  out.push('')
  out.push(
    `Pesanan yang tidak batal, Subtotal Pesanan ${formatRupiah(s.discountBase)}. Voucher tingkat pesanan dihitung sekali ` +
      'per pesanan walaupun pesanannya berisi beberapa produk.',
  )
  out.push('')
  const by = { penjual: 'Penjual (mengurangi untung)', shopee: 'Shopee', cek: 'Tidak tertulis (cek laporan penghasilan)' }
  table(
    out,
    ['Sumber', 'Ditanggung', 'Total', 'Persen dari Subtotal Pesanan'],
    2,
    ORDER_DISCOUNT_COLUMNS.map((c) => [
      c.label,
      c.key === 'discountSeller' ? 'Penjual (sudah termasuk di harga jual)' : by[c.by],
      formatRupiah(s.discounts[c.key as OrderDiscountKey]),
      pct(s.discounts[c.key as OrderDiscountKey], s.discountBase),
    ]),
  )
  out.push('')
  out.push('### Voucher per produk')
  out.push('')
  if (s.voucherPerProduct.length === 0) out.push('Tidak ada pesanan yang memakai voucher.')
  else
    table(
      out,
      ['Produk', 'Pesanan pakai voucher', 'Voucher penjual', 'Voucher Shopee'],
      1,
      s.voucherPerProduct.map((v) => [
        cell(v.name),
        formatNumber(v.ordersWithVoucher),
        formatRupiah(Math.round(v.voucherSeller)),
        formatRupiah(Math.round(v.voucherShopee)),
      ]),
    )
  out.push('')
}

/** Definisi untuk bagian "Cara membaca angka". */
export const ORDER_DEFINITIONS = [
  '- **Batal oleh penjual** = pesanan batal karena kesalahan toko, mis. "Penjual tidak mengatur pengiriman tepat waktu" ' +
    '(telat kirim) atau "Produk habis". Ini yang bisa dicegah.',
  '- **Batal oleh pembeli** = pembeli membatalkan sendiri (mis. ubah pesanan, ubah alamat, Lainnya).',
  '- **Batal otomatis oleh sistem** = Shopee membatalkan, mis. pesanan belum dibayar sampai batas waktu.',
  '- **Retur / pengembalian** = pesanan tidak batal, tapi barangnya dikembalikan ("Returned quantity" lebih dari 0) ' +
    'atau ada pengajuan di kolom "Status Pembatalan/ Pengembalian". Nilai = Subtotal Pesanan barang yang diretur.',
  '- **Voucher ditanggung penjual** = dibayar toko, jadi mengurangi uang yang masuk dan untung. **Voucher ditanggung ' +
    'Shopee** = dibayar Shopee, tidak mengurangi untung toko. Untung di file ini hanya mengurangkan yang ditanggung ' +
    'penjual (lewat potongan Shopee dari laporan penghasilan). Diskon Dari Penjual sudah membuat harga jual lebih ' +
    'rendah, jadi tidak dikurangkan lagi.',
]

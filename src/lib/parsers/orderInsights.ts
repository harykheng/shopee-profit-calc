// Baca export pesanan untuk bagian "Pembatalan & retur" dan "Voucher & diskon" di file .md Cek cepat. Hasilnya hanya
// dipakai di browser selama Cek cepat terbuka: TIDAK disimpan. Data pribadi pembeli (BUYER_PRIVATE_COLUMNS: username,
// nama, alamat, no. HP, …) tidak dibaca. Metode pembayaran dibaca per pesanan hanya untuk dijumlah per metode.
import * as XLSX from 'xlsx'
import {
  CANCELLED_STATUS_KEYWORDS,
  HEADER_SEARCH_ROWS,
  ORDER_COLUMNS,
  ORDER_DISCOUNT_COLUMNS,
  ORDER_INSIGHT_COLUMNS,
  type OrderDiscountKey,
} from '../shopeeColumns'
import { emptyDiscounts, type InsightOrder } from '../orderInsights'
import { ParseError, cleanText, normalizeHeader, parseQty, parseRupiah, parseShopeeDateTime } from './common'
import { sheetToRows } from './orders'

const CANCELLED = CANCELLED_STATUS_KEYWORDS[0]

const BASE = {
  orderNo: ORDER_COLUMNS.orderNo,
  status: ORDER_COLUMNS.status,
  returnStatus: ORDER_COLUMNS.returnStatus,
  productName: ORDER_COLUMNS.productName,
  variantName: ORDER_COLUMNS.variantName,
  qty: ORDER_COLUMNS.qty,
  returnedQty: ORDER_COLUMNS.returnedQty,
  subtotal: ORDER_COLUMNS.subtotal,
  createdAt: ORDER_COLUMNS.createdAt,
  ...ORDER_INSIGHT_COLUMNS,
}
type BaseKey = keyof typeof BASE

/** Baca file .xlsx export pesanan (setelah parseOrdersFile berhasil). */
export function parseOrderInsightsFile(data: ArrayBuffer | Uint8Array): InsightOrder[] {
  return parseOrderInsightsWorkbook(XLSX.read(data, { type: 'array', dense: false }))
}

export function parseOrderInsightsWorkbook(workbook: XLSX.WorkBook): InsightOrder[] {
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name]
    if (!sheet) continue
    const rows = sheetToRows(sheet)
    for (let i = 0; i < Math.min(rows.length, HEADER_SEARCH_ROWS); i++) {
      const header = (rows[i] ?? []).map(normalizeHeader)
      const find = (aliases: readonly string[]) => header.findIndex((h) => aliases.map(normalizeHeader).includes(h))
      if (find(BASE.orderNo) < 0 || find(BASE.status) < 0 || find(BASE.subtotal) < 0) continue
      const cols = Object.fromEntries((Object.keys(BASE) as BaseKey[]).map((k) => [k, find(BASE[k])])) as Record<BaseKey, number>
      const discountCols = ORDER_DISCOUNT_COLUMNS.map((c) => ({ ...c, idx: find([c.header]) }))
      return readRows(rows.slice(i + 1), cols, discountCols)
    }
  }
  throw new ParseError('Kolom export pesanan tidak ditemukan.')
}

function readRows(
  rows: unknown[][],
  cols: Record<BaseKey, number>,
  discountCols: ((typeof ORDER_DISCOUNT_COLUMNS)[number] & { idx: number })[],
): InsightOrder[] {
  // Hanya kolom yang dipetakan yang dibaca; kolom data pribadi pembeli tidak pernah disentuh.
  const cell = (row: unknown[], k: BaseKey) => (cols[k] < 0 ? '' : row[cols[k]])
  const money = (v: unknown) => parseRupiah(v) ?? 0
  const orders = new Map<string, InsightOrder>()
  // Nilai tingkat pesanan per baris, untuk diputuskan setelah semua baris pesanan terbaca.
  const orderLevel = new Map<string, Map<OrderDiscountKey, number[]>>()

  for (const row of rows) {
    const orderNo = cleanText(cell(row, 'orderNo'))
    if (!orderNo) continue
    let o = orders.get(orderNo)
    if (!o) {
      const status = cleanText(cell(row, 'status'))
      o = {
        orderNo,
        status,
        cancelled: status.toLowerCase().includes(CANCELLED),
        cancelReason: cleanText(cell(row, 'cancelReason')).replace(/^-$/, ''),
        createdAt: parseShopeeDateTime(cell(row, 'createdAt')) ?? null,
        shipBy: parseShopeeDateTime(cell(row, 'shipBy')) ?? null,
        payment: cleanText(cell(row, 'payment')).replace(/^-$/, '') || 'Tidak tertulis',
        lines: [],
        discounts: emptyDiscounts(),
      }
      orders.set(orderNo, o)
      orderLevel.set(orderNo, new Map())
    }
    o.lines.push({
      productName: cleanText(cell(row, 'productName')),
      variantName: cleanText(cell(row, 'variantName')).replace(/^-$/, ''),
      qty: parseQty(cell(row, 'qty')) ?? 0,
      returnedQty: parseQty(cell(row, 'returnedQty')) ?? 0,
      subtotal: money(cell(row, 'subtotal')),
      returnStatus: cleanText(cell(row, 'returnStatus')).replace(/^-$/, ''),
    })
    for (const c of discountCols) {
      if (c.idx < 0) continue
      const v = Math.abs(money(row[c.idx]))
      if (c.level === 'baris') o.discounts[c.key] += v
      else {
        const list = orderLevel.get(orderNo)!
        list.set(c.key, [...(list.get(c.key) ?? []), v])
      }
    }
  }

  // Tingkat pesanan: Shopee menulis angka yang sama di setiap baris produk pesanan itu, jadi diambil sekali.
  // Kalau angkanya beda antar baris (dibagi per produk), dijumlah.
  for (const [orderNo, perKey] of orderLevel) {
    const o = orders.get(orderNo)!
    for (const [key, values] of perKey) {
      const nonZero = values.filter((v) => v !== 0)
      if (nonZero.length === 0) continue
      o.discounts[key] = nonZero.every((v) => v === nonZero[0]) ? nonZero[0] : nonZero.reduce((s, v) => s + v, 0)
    }
  }
  return [...orders.values()]
}

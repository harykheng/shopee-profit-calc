// Memuat data toko dan menghitung analisis iklan. Dipakai halaman Iklan, Cek cepat, dan bab Iklan di Rekap.
import {
  fetchAdReports,
  fetchAdRows,
  fetchFeeCategories,
  fetchIncomeDays,
  fetchIncomeProductMonthly,
  fetchItemsCreatedBetween,
  fetchProducts,
  fetchStoreSettings,
} from './api'
import {
  DEFAULT_FEE_RATE,
  MAX_PRODUCT_FEE_RATE,
  actualFeeRates,
  analyzeAds,
  feeRateFromIncome,
  fullMonthAdsPeriod,
  productKey,
  type AdReportRows,
  type AdsAnalysis,
  type Targets,
} from './adsMath'
import { findAdCandidates, type AdCandidates } from './adCandidates'
import { DEFAULT_XTRA, productFeeComponents, productXtraRate } from './feeCategories'
import { addMonths, formatMonth, monthEnd, wibDay } from './format'
import type { AdsParseResult } from './parsers/ads'
import { resolveSettings, targetsOf } from './storeSettings'
import type { AdReport } from './types'
import { xtraChangeAdjustment, type XtraChangeAdjustment } from './xtraChange'

export interface Period {
  key: string
  start: string
  end: string
  reports: AdReport[]
  /** Untuk gabungan: bulan-bulan (YYYY-MM-01) yang digabung. */
  months?: string[]
  /** Untuk gabungan: bulan di rentang yang belum punya data iklan 1 bulan penuh. */
  missingMonths?: string[]
}

export interface Loaded {
  /** Target untung toko yang dipakai untuk analisis ini (bawaan 5% setelah iklan, 20% sebelum iklan). */
  targets: Targets
  analysis: AdsAnalysis
  feeRate: number
  feeFrom: string | null
  hasOrders: boolean
  /** Untuk gabungan beberapa bulan: hasil per bulan. */
  perMonth?: { month: string; analysis: AdsAnalysis }[]
  /** Produk terjual yang belum diiklankan, dinilai apakah untungnya cukup untuk diiklankan. */
  candidates: AdCandidates
  /** Penyesuaian potongan karena tarif XTRA baru (lihat xtraChange.ts); null = tidak disesuaikan. */
  xtraChange: XtraChangeAdjustment | null
}

/** Muat & hitung analisis iklan satu periode tersimpan (dipakai halaman Iklan dan bab Iklan di Rekap). */
export function loadAdsAnalysis(storeId: number, period: Period): Promise<Loaded> {
  return buildAdsAnalysis(storeId, period.start, period.end, fetchAdRows(period.reports), period.months)
}

/** Hasil iklan bulan `from`..`to` untuk Rekap: data iklan 1 bulan penuh saja (sama dengan halaman Iklan). */
export type MonthsAds = { kind: 'none' } | { kind: 'ok'; period: Period & { missingMonths: string[] }; loaded: Loaded }

export async function loadMonthsAds(storeId: number, from: string, to: string): Promise<MonthsAds> {
  const period = fullMonthAdsPeriod(await fetchAdReports(storeId), from, to)
  if (!period) return { kind: 'none' }
  return { kind: 'ok', period, loaded: await loadAdsAnalysis(storeId, period) }
}

/** Data toko yang dibutuhkan analisis iklan untuk satu rentang tanggal (dimuat sekali). */
export interface AdsContext {
  start: string
  end: string
  items: Awaited<ReturnType<typeof fetchItemsCreatedBetween>>
  products: Awaited<ReturnType<typeof fetchProducts>>
  incomeDays: Awaited<ReturnType<typeof fetchIncomeDays>>
  categories: Awaited<ReturnType<typeof fetchFeeCategories>>
  settingsRow: Awaited<ReturnType<typeof fetchStoreSettings>> | null
  /** Potongan asli per ID Produk per bulan (Excel "Sudah Dilepas"): bulan periode + 3 bulan sebelumnya. */
  productIncome: Awaited<ReturnType<typeof fetchIncomeProductMonthly>>
}

export async function loadAdsContext(storeId: number, start: string, end: string): Promise<AdsContext> {
  const monthStart = `${start.slice(0, 7)}-01`
  const lastMonth = `${end.slice(0, 7)}-01`
  const [items, products, incomeDays, categories, settingsRow, productIncome] = await Promise.all([
    fetchItemsCreatedBetween(storeId, start, end),
    fetchProducts(storeId),
    fetchIncomeDays(storeId, addMonths(monthStart, -3), monthEnd(lastMonth)),
    // Kategori admin belum tentu ada (SQL 20261014 belum dijalankan): tanpa itu, hanya isian manual yang dipakai.
    fetchFeeCategories(storeId).catch(() => []),
    // Belum ada pengaturan / SQL 20261015 belum dijalankan: target bawaan.
    fetchStoreSettings(storeId).catch(() => null),
    // Kosong kalau Excel "Sudah Dilepas" belum di-upload / SQL 20261021 belum dijalankan.
    fetchIncomeProductMonthly(storeId, addMonths(monthStart, -3), lastMonth),
  ])
  return { start, end, items, products, incomeDays, categories, settingsRow, productIncome }
}

/**
 * Hitung analisis dari file iklan yang TIDAK disimpan (Cek cepat), memakai data toko yang sudah dimuat.
 * `tempHpp` = HPP sementara per nama listing untuk produk yang belum punya HPP. Tidak ada yang ditulis ke database.
 */
export function analyzeUnsavedAds(ctx: AdsContext, files: AdsParseResult[], tempHpp?: Map<string, number>): Loaded {
  const reports: AdReportRows[] = files.map((f) => ({ source: f.source, rows: f.rows, period: `${ctx.start}|${ctx.end}` }))
  return computeAdsAnalysis(ctx, reports, undefined, tempHpp)
}

async function buildAdsAnalysis(
  storeId: number,
  start: string,
  end: string,
  loadReports: Promise<AdReportRows[]>,
  months?: string[],
): Promise<Loaded> {
  const [reports, ctx] = await Promise.all([loadReports, loadAdsContext(storeId, start, end)])
  return computeAdsAnalysis(ctx, reports, months)
}

function computeAdsAnalysis(
  ctx: AdsContext,
  reports: AdReportRows[],
  months?: string[],
  tempHpp?: Map<string, number>,
): Loaded {
  const { start, end, items, products, incomeDays, categories, settingsRow, productIncome } = ctx
  const monthStart = `${start.slice(0, 7)}-01`
  const lastMonth = `${end.slice(0, 7)}-01`
  const settings = resolveSettings(settingsRow)
  const targets = targetsOf(settings)
  const feeComponents = productFeeComponents(products, categories, settings.xtraDiscount, settings.sellerType)

  // Potongan Shopee: bulan periode iklan; kalau belum ada, 3 bulan sebelumnya; kalau tidak ada juga, 15%.
  const inPeriod = incomeDays.filter((d) => d.released_date >= monthStart)
  let feeRate = feeRateFromIncome(inPeriod)
  let feeFrom: string | null = null
  let basisDays = inPeriod
  if (feeRate !== null) {
    feeFrom = monthStart === lastMonth ? formatMonth(monthStart) : `${formatMonth(monthStart)} – ${formatMonth(lastMonth)}`
  } else {
    feeRate = feeRateFromIncome(incomeDays)
    basisDays = incomeDays
    if (feeRate !== null) feeFrom = '3 bulan sebelumnya'
  }

  const hppBySku = new Map(products.map((p) => [p.sku, p.hpp === null ? null : Number(p.hpp)]))
  const fallback = new Map<string, number[]>()
  for (const p of products) {
    if (p.hpp === null) continue
    const k = productKey(p.product_name)
    fallback.set(k, [...(fallback.get(k) ?? []), Number(p.hpp)])
  }
  const fallbackHpp = new Map([...fallback].map(([k, v]) => [k, v.reduce((s, x) => s + x, 0) / v.length]))
  const fallbackVariants = new Map([...fallback].map(([k, v]) => [k, v.length]))

  const toLine = (i: (typeof items)[number]) => ({
    product_name: i.product_name,
    sku: i.sku,
    variant_name: i.variant_name ?? '',
    status_group: i.status_group,
    qty: Number(i.qty),
    returned_qty: Number(i.returned_qty ?? 0),
    subtotal: Number(i.subtotal),
    hpp: i.hpp_snapshot !== null ? Number(i.hpp_snapshot) : (hppBySku.get(i.sku) ?? null),
  })
  const baseRate = feeRate ?? DEFAULT_FEE_RATE
  const baseActualFees = actualFeeRates(productIncome, monthStart)
  const orders = items.map(toLine)

  // Tarif XTRA baru (1 Des 2026 / 1 Jan 2027): laporan dasar potongan bisa masih bertarif lama, jadi ditambah.
  const newRates = new Map<string, number>()
  for (const p of products) {
    const key = productKey(p.product_name)
    if (!newRates.has(key)) newRates.set(key, (p.xtra ?? DEFAULT_XTRA) ? productXtraRate(p, settings.xtraDiscount) : 0)
  }
  const salesOf = (lines: typeof orders) => {
    const out = new Map<string, number>()
    for (const l of lines) {
      if (l.status_group === 'batal') continue
      const k = productKey(l.product_name)
      out.set(k, (out.get(k) ?? 0) + l.subtotal)
    }
    return out
  }
  // ID Produk → nama, untuk menambah potongan asli per Kode Produk.
  const nameById = new Map<string, string>()
  for (const r of productIncome) if (r.product_name && !nameById.has(r.product_id)) nameById.set(r.product_id, productKey(r.product_name))
  const adjust = (s: string, e: string, lines: typeof orders, actual: Map<string, number>) => {
    const change =
      feeRate === null
        ? null
        : xtraChangeAdjustment({ start: s, end: e, seller: settings.sellerType, basisDays, newRates, sales: salesOf(lines) })
    if (!change) return { change, rate: baseRate, actual }
    const adjusted = new Map<string, number>()
    for (const [id, r] of actual) {
      const key = nameById.get(id)
      const up = key !== undefined && newRates.has(key) ? newRates.get(key)! * change.factor : change.storeUplift
      adjusted.set(id, Math.min(r + up, MAX_PRODUCT_FEE_RATE))
    }
    return { change, rate: baseRate + change.storeUplift, actual: adjusted }
  }
  const { change: xtraChange, rate, actual: actualFees } = adjust(start, end, orders, baseActualFees)

  const analysis = analyzeAds({
    reports,
    orders,
    feeRate: rate,
    fallbackHpp,
    fallbackVariants,
    feeComponents,
    targets,
    tempHpp,
    actualFees,
  })
  // Gabungan: hitung juga per bulan (data iklan & pesanan bulan itu saja) untuk dibandingkan.
  const perMonth =
    months && months.length > 1
      ? months.map((m) => {
          const monthOrders = items
            .filter((i) => i.created_at && wibDay(i.created_at).slice(0, 7) === m.slice(0, 7))
            .map(toLine)
          const fees = adjust(
            m,
            monthEnd(m),
            monthOrders,
            actualFeeRates(
              productIncome.filter((r) => r.month >= addMonths(m, -3) && r.month <= m),
              m,
            ),
          )
          return {
            month: m,
            analysis: analyzeAds({
              reports: reports.filter((r) => r.period === `${m}|${monthEnd(m)}`),
              orders: monthOrders,
              feeRate: fees.rate,
              fallbackHpp,
              fallbackVariants,
              feeComponents,
              targets,
              actualFees: fees.actual,
            }),
          }
        })
      : undefined
  // ID Produk per nama (dari laporan penghasilan) supaya produk tanpa iklan juga memakai potongan aslinya.
  const idLines = new Map<string, { id: string; lines: number }>()
  for (const r of productIncome) {
    const k = productKey(r.product_name ?? '')
    if (!k || (idLines.get(k)?.lines ?? -1) >= Number(r.lines)) continue
    idLines.set(k, { id: r.product_id, lines: Number(r.lines) })
  }
  const candidates = findAdCandidates({
    orders,
    analysis,
    feeRate: rate,
    feeComponents,
    actualFees,
    productIds: new Map([...idLines].map(([k, v]) => [k, v.id])),
    targets,
  })
  return { targets, analysis, feeRate: rate, feeFrom, hasOrders: items.length > 0, perMonth, candidates, xtraChange }
}


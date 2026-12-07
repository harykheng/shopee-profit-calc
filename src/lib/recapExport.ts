// Rekap bulanan sebagai file Markdown: untuk disimpan sebagai arsip, dikirim ke keluarga/akuntan, atau
// dilampirkan ke Claude. Fungsi murni: tidak ada data pembeli (tanpa nomor pesanan, nama, alamat), hanya
// angka yang sama dengan yang tampil di halaman Rekap.
import type { AdCandidates, CandidateStatus } from './adCandidates'
import { AD_VERDICT_LABEL, AD_VERDICT_ORDER, roundUpRoas, type AdsAnalysis, type Targets } from './adsMath'
import { formatRoas } from './adsQuickExport'
import { fileSlug, formatDate, formatMonth, formatNumber, formatPercent, formatRupiah } from './format'
import { monthTodos, type MonthStatus, type ReturnWindow } from './monthStatus'
import {
  THIN_MARGIN,
  type FlowStep,
  type ProfitEstimate,
  incomeBreakdown,
  productRows,
  recapInsights,
  sortProducts,
  type IncomeBreakdown,
  type IncomeBreakdownRow,
  type ProductRecapRow,
  type ProductRow,
  type RecapInsight,
} from './recapMath'
import type { MonthlyRecap } from './types'
import { feeTariffLines, feeTariffSummary, type ProductFees } from './productFees'

export interface RecapTotals {
  income: number
  adjustments: number
  modal: number
  returnedLoss: number
  expenses: number
  profit: number
  qty: number
}

export interface RecapSummary {
  totals: RecapTotals
  /** Rincian dari omzet, hanya kalau uang cairnya pas dengan rekap bulanan (sama dengan Bab 2). */
  breakdown: IncomeBreakdown | null
  /** Iklan Shopee + Meta Ads. */
  ads: number
  products: ProductRow[]
  insights: RecapInsight[]
  /** Untung ÷ omzet (atau ÷ uang masuk tanpa rincian), dalam persen. */
  margin: number | null
}

/** Angka Bab 1 & 2 Rekap. Dipakai halaman Rekap dan file .md supaya angkanya pasti sama. */
export function recapSummary(
  months: MonthlyRecap[],
  products: ProductRecapRow[],
  breakdownRows: IncomeBreakdownRow[],
): RecapSummary {
  const totals = months.reduce<RecapTotals>(
    (a, m) => ({
      income: a.income + Number(m.total_income),
      adjustments: a.adjustments + Number(m.adjustments ?? 0),
      modal: a.modal + Number(m.total_modal),
      returnedLoss: a.returnedLoss + Number(m.returned_loss ?? 0),
      expenses: a.expenses + Number(m.total_expenses),
      profit: a.profit + Number(m.net_profit),
      qty: a.qty + Number(m.total_qty),
    }),
    { income: 0, adjustments: 0, modal: 0, returnedLoss: 0, expenses: 0, profit: 0, qty: 0 },
  )
  const b = incomeBreakdown(breakdownRows)
  const breakdown = b && Math.abs(b.released + totals.adjustments - totals.income) <= 1 ? b : null
  const ads = months.reduce((n, m) => n + Number(m.iklan_shopee) + Number(m.meta_ads), 0)
  const rows = productRows(products)
  const insights = breakdown
    ? recapInsights({
        omzet: breakdown.omzet,
        shopeeFee: breakdown.shopeeFee,
        feeParts: breakdown.feeParts,
        ads,
        modal: totals.modal,
        profit: totals.profit,
        rugi: rows.filter((p) => p.status === 'rugi').length,
        tipis: rows.filter((p) => p.status === 'tipis').length,
      })
    : []
  const margin =
    breakdown && breakdown.omzet > 0
      ? (totals.profit / breakdown.omzet) * 100
      : totals.income > 0
        ? (totals.profit / totals.income) * 100
        : null
  return { totals, breakdown, ads, products: rows, insights, margin }
}

/** Isi sel tabel Markdown: tanpa garis tegak dan baris baru yang merusak tabel. */
const cell = (text: string) => text.replace(/\r?\n/g, ' ').replace(/\|/g, '/').trim()

/** Tabel Markdown; `textCols` kolom pertama rata kiri, sisanya (angka) rata kanan. */
function table(out: string[], head: string[], textCols: number, rows: string[][]) {
  out.push(`| ${head.join(' | ')} |`)
  out.push(`|${head.map((_, i) => (i < textCols ? '---' : '---:')).join('|')}|`)
  for (const r of rows) out.push(`| ${r.map(cell).join(' | ')} |`)
}

/** Nama file .md: rekap-<toko>-<bulan>.md atau rekap-<toko>-<dari>-sampai-<akhir>.md. */
export function recapExportFileName(storeName: string, from: string, to: string): string {
  const ym = (m: string) => m.slice(0, 7)
  const period = from === to ? ym(from) : `${ym(from)}-sampai-${ym(to)}`
  return `rekap-${fileSlug(storeName)}-${period}.md`
}

/** Bagian Iklan: data iklan 1 bulan penuh di periode rekap (sama dengan halaman Iklan / Bab 3 Rekap). */
export type RecapAdsExport =
  /** Belum ada data iklan 1 bulan penuh untuk bulan-bulan ini. */
  | { kind: 'none' }
  /** Data iklan ada, tapi gagal dihitung saat file dibuat. */
  | { kind: 'error' }
  | {
      kind: 'ok'
      /** Bulan (YYYY-MM-01) yang punya data iklan 1 bulan penuh. */
      months: string[]
      /** Bulan di periode rekap yang belum punya data iklan 1 bulan penuh. */
      missingMonths: string[]
      analysis: AdsAnalysis
      targets: Targets
      hasOrders: boolean
      /** Lebih dari 1 bulan: hasil per bulan. */
      perMonth?: { month: string; analysis: AdsAnalysis }[]
      /** Potongan asli per produk, tarif XTRA lama & baru dipisah (lihat productFees.ts). */
      productFees?: ProductFees | null
      candidates: AdCandidates
    }

/** Tab "Semua pesanan" Rekap: pesanan menurut tanggal dibuat (butuh SQL 20261005). */
export interface RecapOrdersExport {
  groups: {
    status_group: 'selesai' | 'proses' | 'batal'
    order_count: number
    qty: number
    qty_returned: number
    subtotal: number
    modal: number | null
  }[]
  estimate: ProfitEstimate | null
  /** "Kenapa N barang, bukan M?" (sama dengan Bab 2). */
  flow: FlowStep[]
  /** Barang dari upload versi lama tanpa tanggal pesanan dibuat. */
  withoutCreatedAt: number
}

const ORDER_GROUP_LABEL = {
  selesai: 'Selesai',
  proses: 'Masih diproses / dikirim',
  batal: 'Batal / belum bayar',
} as const

const CANDIDATE_LABEL: Record<CandidateStatus, string> = {
  layak: 'Layak diiklankan',
  berat: 'Berat: butuh ROAS di atas rata-rata toko',
  tidak_mungkin: 'Masalahnya di harga, bukan iklan',
  banyak_retur: 'Terlalu banyak batal/retur',
  hpp_kosong: 'HPP belum diisi',
  sedikit: 'Data belum cukup',
}

const EXPENSE_PARTS = [
  ['Iklan Shopee', 'iklan_shopee'],
  ['Meta Ads', 'meta_ads'],
  ['Packaging', 'packaging'],
  ['Lain-lain', 'lain_lain'],
] as const

/** Bangun file Markdown rekap untuk satu bulan atau beberapa bulan (`months` urut lama → baru). */
export function buildRecapExport(input: {
  storeName: string
  createdAt: string
  months: MonthlyRecap[]
  products: ProductRecapRow[]
  breakdown: IncomeBreakdownRow[]
  /** Status tiap bulan (sama dengan stiker "Angka final / Belum lengkap" di Rekap). */
  statuses: { month: string; status: MonthStatus }[]
  /** Pesanan yang masih dalam masa pengembalian, per bulan (sama dengan catatan di Bab 1). */
  returnWindows?: { month: string; window: ReturnWindow }[]
  /** Tidak diisi = bagian Iklan tidak ditulis. */
  ads?: RecapAdsExport
  /** Tidak diisi = bagian Semua pesanan tidak ditulis (mis. SQL ke-3 belum dijalankan). */
  orders?: RecapOrdersExport | null
}): string {
  const { storeName, createdAt, months, statuses, ads, orders } = input
  const returnWindows = input.returnWindows ?? []
  if (months.length === 0) return ''
  const first = months[0].month
  const last = months[months.length - 1].month
  const period = first === last ? formatMonth(first) : `${formatMonth(first)} – ${formatMonth(last)}`
  const s = recapSummary(months, input.products, input.breakdown)
  const t = s.totals
  const b = s.breakdown
  const loss = t.profit < 0
  const ofOmzet = (v: number) => (b && b.omzet > 0 ? formatPercent((v / b.omzet) * 100) : '')
  const out: string[] = []

  out.push(`# Rekap ${period}: ${cell(storeName)}`)
  out.push('')
  out.push(`Dibuat ${formatDate(createdAt)} dari aplikasi hitung untung toko. Tanpa data pembeli.`)
  out.push('')

  // --- Jawaban dulu -----------------------------------------------------------
  out.push(`## ${loss ? 'Rugi' : 'Untung bersih'}: ${formatRupiah(t.profit)}`)
  out.push('')
  out.push(
    `${period}, ${cell(storeName)} ${loss ? 'rugi' : 'untung bersih'} **${formatRupiah(Math.abs(t.profit))}**` +
      (s.margin !== null ? ` (${formatPercent(s.margin)} dari ${b ? 'omzet' : 'uang masuk'})` : '') +
      `, dari **${formatNumber(t.qty)} barang** yang sudah sampai ke pembeli dan uangnya cair.`,
  )
  out.push('')
  const todos = statuses.flatMap((x) => monthTodos(x.status).map((todo) => ({ month: x.month, todo })))
  if (statuses.length > 0 && todos.length === 0) {
    out.push('**Status: Angka final.** Semua laporan, HPP, dan biaya sudah lengkap.')
  } else if (todos.length > 0) {
    out.push(`**Status: Belum lengkap (${todos.length} hal).** Angka di atas masih bisa berubah:`)
    out.push('')
    for (const x of todos) out.push(`- ${months.length > 1 ? `${formatMonth(x.month)}: ` : ''}${x.todo.short}`)
  }
  out.push('')
  for (const { month: m, window: w } of returnWindows) {
    const label = formatMonth(m)
    const until = w.until ? formatDate(w.until) : null
    out.push(
      w.passed
        ? `Masa pengembalian ${formatNumber(w.orders)} pesanan ${label} sudah lewat (${until}). Export pesanan ${label} ` +
            'perlu di-upload ulang supaya barang yang diretur (kalau ada) tercatat.'
        : `${formatNumber(w.orders)} pesanan ${label} masih bisa diretur pembeli${until ? ` sampai ${until}` : ''}. ` +
            `Uangnya sudah cair dan sudah dihitung; kalau ada yang diretur, untung ${label} bisa bergeser sedikit.`,
    )
    out.push('')
  }

  if (s.insights.length > 0) {
    out.push('### Kenapa untungnya segini?')
    out.push('')
    for (const i of s.insights) out.push(`- **${i.title}** ${i.detail}`.trim())
    out.push('')
  }

  // --- Hitungannya ------------------------------------------------------------
  out.push(`## ${b ? (loss ? 'Dari omzet sampai rugi' : 'Dari omzet sampai untung') : 'Dari mana angkanya'}`)
  out.push('')
  const lines: string[][] = []
  const pct = (v: number) => (b ? [ofOmzet(v)] : [])
  if (b) {
    lines.push([
      'Omzet' + (b.orders !== null ? ` (${formatNumber(b.orders)} pesanan)` : ''),
      formatRupiah(b.omzet),
      '100%',
    ])
    if (b.refund !== 0) lines.push(['− Refund ke pembeli', formatRupiah(-b.refund), ofOmzet(b.refund)])
    if (b.voucher !== 0) lines.push(['− Voucher toko', formatRupiah(-b.voucher), ofOmzet(b.voucher)])
    if (b.ongkir !== 0) lines.push(['Ongkir', formatRupiah(b.ongkir), ofOmzet(Math.abs(b.ongkir))])
    for (const p of b.feeParts) lines.push([`− ${p.label}`, formatRupiah(-p.amount), ofOmzet(p.amount)])
    if (t.adjustments !== 0) lines.push(['Penyesuaian Shopee', formatRupiah(t.adjustments), ofOmzet(Math.abs(t.adjustments))])
  }
  lines.push(['= Uang masuk dari Shopee', formatRupiah(t.income), ...pct(t.income)])
  lines.push([
    `− Modal barang terjual (${formatNumber(t.qty)} barang × HPP)`,
    formatRupiah(-t.modal),
    ...pct(t.modal),
  ])
  const expenseRows = EXPENSE_PARTS.map(([label, key]) => [label, months.reduce((n, m) => n + Number(m[key]), 0)] as const)
  for (const [label, v] of expenseRows) if (v > 0) lines.push([`− ${label}`, formatRupiah(-v), ...pct(v)])
  const unfilled = months.filter((m) => Number(m.expense_entries) === 0)
  if (t.expenses === 0) lines.push(['− Biaya', unfilled.length > 0 ? 'belum diisi' : formatRupiah(0), ...pct(0)])
  lines.push([`= **${loss ? 'Rugi' : 'Untung bersih'}**`, `**${formatRupiah(t.profit)}**`, ...pct(t.profit)])
  table(out, b ? ['', 'Jumlah', '% dari omzet'] : ['', 'Jumlah'], 1, lines)
  out.push('')
  if (orders && orders.flow.length > 0 && orders.flow[0].value !== t.qty) {
    out.push(
      `Kenapa ${formatNumber(t.qty)} barang, bukan ${formatNumber(orders.flow[0].value)}? Untung dihitung dari barang ` +
        `yang sudah sampai ke pembeli dan uangnya cair di ${period}:`,
    )
    out.push('')
    table(
      out,
      ['', 'Barang'],
      1,
      orders.flow.map((f) => [
        f.kind === 'result' ? `= **${f.label}**` : `${f.kind === 'minus' ? '− ' : f.kind === 'plus' ? '+ ' : ''}${f.label}`,
        f.kind === 'result' ? `**${formatNumber(f.value)}**` : formatNumber(f.value),
      ]),
    )
    out.push('')
  }
  if (t.returnedLoss > 0) {
    out.push(`Modal sudah termasuk ${formatRupiah(t.returnedLoss)} dari barang retur yang tidak bisa dijual lagi.`)
    out.push('')
  }
  if (!b) {
    out.push(
      'Rincian dari omzet belum ada (laporan penghasilan PDF, atau rinciannya belum pas dengan uang cair), jadi ' +
        'hitungan dimulai dari uang masuk.',
    )
    out.push('')
  }

  if (ads) writeAds(out, ads, months, period)
  if (orders) writeOrders(out, orders, period)

  // --- Per bulan ---------------------------------------------------------------
  if (months.length > 1) {
    out.push('## Per bulan')
    out.push('')
    table(
      out,
      ['Bulan', 'Status', 'Uang masuk', 'Modal', 'Biaya', 'Untung bersih', 'Barang'],
      2,
      months.map((m) => {
        const st = statuses.find((x) => x.month === m.month)?.status
        return [
          formatMonth(m.month),
          st ? (monthTodos(st).length === 0 ? 'Final' : 'Belum lengkap') : '–',
          formatRupiah(Number(m.total_income)),
          formatRupiah(Number(m.total_modal)),
          formatRupiah(Number(m.total_expenses)),
          formatRupiah(Number(m.net_profit)),
          formatNumber(Number(m.total_qty)),
        ]
      }),
    )
    out.push('')
  }

  // --- Per produk --------------------------------------------------------------
  const withIncome = s.products.some((p) => p.itemsWithIncome > 0)
  const rows = sortProducts(s.products, withIncome ? 'untung' : 'terlaris')
  out.push('## Per produk')
  out.push('')
  if (rows.length === 0) {
    out.push(`Belum ada barang terjual di ${period}.`)
  } else {
    out.push(
      withIncome
        ? 'Urut dari yang paling untung. Uang masuk dan untung per produk dari laporan Excel "Sudah Dilepas" ' +
            '(potongan Shopee asli), **belum dikurangi iklan, packaging, dan biaya lain**' +
            (ads?.kind === 'ok' ? ' (iklan per produk ada di bagian Iklan).' : '.')
        : 'Urut dari yang paling laku. Untung per produk belum bisa dihitung (butuh laporan Excel "Sudah Dilepas").',
    )
    out.push('')
    table(
      out,
      [
        'Produk',
        'Variasi',
        'Tanda',
        'Terjual',
        'Retur',
        'Modal',
        ...(withIncome ? ['Uang masuk', 'Untung sebelum iklan', 'Margin'] : []),
      ],
      3,
      rows.map((r) => [
        r.name,
        r.variant || '–',
        r.missing ? 'HPP kosong' : r.status === 'rugi' ? 'RUGI' : r.status === 'tipis' ? 'TIPIS' : '',
        formatNumber(r.qty),
        formatNumber(r.returned),
        r.missing ? '–' : formatRupiah(r.modal),
        ...(withIncome
          ? [
              r.itemsWithIncome > 0 ? formatRupiah(r.income) : '–',
              r.profit !== null ? formatRupiah(r.profit) : '–',
              r.margin !== null ? formatPercent(r.margin * 100) : '–',
            ]
          : []),
      ]),
    )
    out.push('')
    if (withIncome) {
      out.push(
        `**RUGI** = untung di bawah 0. **TIPIS** = untung di bawah ${formatPercent(THIN_MARGIN * 100)} dari uang masuk. ` +
          '"–" = uangnya belum ada di laporan atau HPP kosong.',
      )
      out.push('')
    }
  }

  // --- Cara membaca & pertanyaan untuk Claude -----------------------------------
  out.push('## Cara membaca angka')
  out.push('')
  out.push('- **Untung bersih** = uang masuk dari Shopee − modal (jumlah terjual × HPP) − biaya (iklan, packaging, lain-lain).')
  out.push('- **Uang masuk** dihitung di bulan uangnya cair; **modal** di bulan pesanannya selesai (WIB). Di akhir bulan bisa bergeser 1–2 hari.')
  out.push('- **Omzet** = harga produk sebelum potongan (Excel "Sudah Dilepas") atau subtotal pesanan setelah refund (PDF).')
  out.push('- Barang retur tidak dihitung sebagai modal, kecuali yang tidak bisa dijual lagi.')
  if (ads?.kind === 'ok') {
    const target = formatPercent(ads.targets.adsProfit * 100)
    out.push('- **ROAS nyata** = omzet iklan setelah dikurangi pesanan batal dan retur ÷ biaya iklan. **ROAS Shopee** ikut menghitung pesanan batal dan retur.')
    out.push('- **Untung per barang (sebelum iklan)** = harga jual × (1 − potongan Shopee) − HPP. **Balik modal butuh ROAS** = 1 ÷ (untung per barang ÷ harga jual).')
    out.push(
      `- **Target ROAS isi di Shopee** = ROAS supaya untung ${target} dari harga jual setelah iklan (target toko), ` +
        'ditambah cadangan pesanan batal & retur. Angka ini yang diisi di pengaturan iklan Shopee.',
    )
    out.push('- **Untung setelah iklan** (bagian Iklan) = terjual nyata × untung per barang − biaya iklan, hanya produk yang diiklankan.')
    out.push(
      '- **Label iklan**: Takedown = ROAS nyata di bawah balik modal (iklan rugi); ROAS terlalu kecil = sudah balik modal ' +
        `tapi belum untung ${target}; Aman = di atas target; Hero = jauh di atas target; Data belum cukup = terjual ` +
        'kurang dari 3; HPP belum diisi = modal belum diketahui.',
    )
  }
  out.push('')
  out.push('## Kalau mau bertanya ke Claude')
  out.push('')
  out.push('Lampirkan file ini di chat, lalu misalnya tanyakan:')
  out.push('')
  out.push('1. Apa 3 hal yang paling berpengaruh ke untung bulan ini, dan apa yang bisa saya perbaiki dulu?')
  out.push('2. Produk mana yang sebaiknya saya naikkan harganya, kurangi iklannya, atau berhenti jual?')
  let q = 3
  if (ads?.kind === 'ok') out.push(`${q++}. Iklan mana yang sebaiknya saya matikan, pertahankan, atau ubah target ROAS-nya?`)
  if (months.length > 1) out.push(`${q++}. Bulan mana yang paling baik dan paling buruk, dan kenapa?`)
  out.push('')
  out.push('Semua angka sudah dihitung aplikasi; pakai definisi di "Cara membaca angka", jangan dihitung ulang dengan rumus lain.')
  out.push('')
  return out.join('\n')
}

/** Bagian Iklan: ringkasan, peringatan, per produk, dan produk yang layak diiklankan. */
function writeAds(out: string[], ads: RecapAdsExport, months: MonthlyRecap[], period: string) {
  if (ads.kind !== 'ok') {
    out.push('## Iklan')
    out.push('')
    out.push(
      ads.kind === 'none'
        ? `Belum ada data iklan Shopee 1 bulan penuh untuk ${period}, jadi iklan per produk belum bisa dinilai. ` +
            'Biaya iklan yang diisi di halaman Biaya tetap sudah dikurangi dari untung bersih di atas.'
        : 'Data iklan ada, tapi belum bisa dihitung saat file ini dibuat. Buka halaman Iklan untuk melihat rinciannya.',
    )
    out.push('')
    return
  }
  const a = ads.analysis
  const adsPeriod =
    ads.months.length === 1
      ? formatMonth(ads.months[0])
      : `${formatMonth(ads.months[0])} – ${formatMonth(ads.months[ads.months.length - 1])}`
  const loss = a.profitAfterAds < 0
  const takedown = a.products.filter((p) => p.verdict === 'takedown')

  out.push(`## Iklan ${adsPeriod}: ${loss ? 'rugi' : 'untung'} ${formatRupiah(Math.abs(a.profitAfterAds))} setelah iklan`)
  out.push('')
  out.push(
    `Biaya iklan Shopee **${formatRupiah(a.totalSpend)}**. Produk yang diiklankan untung ${formatRupiah(a.profitBeforeAds)} ` +
      `sebelum iklan, jadi setelah iklan **${formatRupiah(a.profitAfterAds)}**` +
      (a.realRoas !== null ? ` (ROAS nyata ${formatRoas(a.realRoas)})` : '') +
      '. ' +
      (takedown.length > 0
        ? `**${formatNumber(takedown.length)} iklan sebaiknya dimatikan** (Takedown).`
        : 'Tidak ada iklan yang perlu dimatikan.'),
  )
  out.push('')
  out.push(
    'Bagian ini hanya menghitung produk yang diiklankan, dari pesanan yang dibuat di periode iklan. Ini bukan bagian ' +
      'dari untung bersih di atas: biaya iklan sudah dikurangi di sana, jadi jangan dikurangkan lagi.',
  )
  out.push('')
  const tariff = feeTariffSummary(
    a.products.filter((p) => p.spend > 0),
    ads.productFees,
  )
  if (tariff) {
    out.push(...feeTariffLines(tariff))
    out.push('')
  }

  // Biaya Iklan Shopee di halaman Biaya (yang dipakai untung bersih) vs total di data iklan.
  if (a.spendFrom === 'keseluruhan') {
    const fromExpenses = months
      .filter((m) => ads.months.includes(m.month))
      .reduce((n, m) => n + Number(m.iklan_shopee), 0)
    if (Math.abs(fromExpenses - a.totalSpend) > 1) {
      out.push(
        `**Perhatian:** Biaya Iklan Shopee di halaman Biaya (${adsPeriod}) ${formatRupiah(fromExpenses)}, sedangkan di data ` +
          `iklan ${formatRupiah(a.totalSpend)}. Untung bersih di atas memakai angka halaman Biaya.`,
      )
      out.push('')
    }
  }

  const warnings: string[] = []
  if (ads.missingMonths.length > 0) {
    warnings.push(`${ads.missingMonths.map(formatMonth).join(', ')} belum punya data iklan 1 bulan penuh, jadi tidak ikut dihitung.`)
  }
  if (!ads.hasOrders) {
    warnings.push('Export pesanan untuk periode iklan belum di-upload: pesanan batal & retur belum dikurangi dan HPP belum dicocokkan.')
  }
  for (const u of a.unallocated) {
    const need = u.need === 'grup' ? 'Semua Data Grup Iklan' : 'Rincian Data Iklan Produk Otomatis'
    warnings.push(`${formatRupiah(u.spend)} biaya "${cell(u.adName)}" belum dirinci per produk (file "${need}" belum ikut); tetap dihitung di total.`)
  }
  if (a.periodsWithoutKeseluruhan.length > 0) {
    warnings.push('File "Data Keseluruhan" belum di-upload, jadi total biaya hanya dari file rincian (bisa kurang).')
  }
  if (a.productsWithoutProfit > 0) {
    warnings.push(`${formatNumber(a.productsWithoutProfit)} produk yang terjual belum ada HPP-nya, jadi untungnya belum ikut dihitung.`)
  }
  for (const w of warnings) out.push(`- ${w}`)
  if (warnings.length > 0) out.push('')

  const rows: [string, (x: AdsAnalysis) => string][] = [
    ['Biaya iklan', (x) => formatRupiah(x.totalSpend)],
    ['Omzet iklan (versi Shopee)', (x) => formatRupiah(x.adsGmv)],
    ['Omzet iklan (nyata, tanpa batal & retur)', (x) => formatRupiah(x.netGmv)],
    ['ROAS nyata', (x) => formatRoas(x.realRoas)],
    ['Untung sebelum iklan', (x) => formatRupiah(x.profitBeforeAds)],
    ['Untung setelah iklan', (x) => formatRupiah(x.profitAfterAds)],
  ]
  const cols = [...(ads.perMonth ?? []).map((m) => ({ label: formatMonth(m.month), a: m.analysis })), { label: ads.perMonth ? 'Total' : adsPeriod, a }]
  table(out, ['', ...cols.map((c) => c.label)], 1, rows.map(([label, f]) => [label, ...cols.map((c) => f(c.a))]))
  out.push('')

  const products = [...a.products].sort(
    (x, y) => AD_VERDICT_ORDER.indexOf(x.verdict) - AD_VERDICT_ORDER.indexOf(y.verdict) || y.spend - x.spend,
  )
  out.push('### Per produk yang diiklankan')
  out.push('')
  if (products.length === 0) {
    out.push('Belum ada biaya iklan yang terbagi ke produk.')
  } else {
    out.push('Urut dari yang perlu tindakan dulu (Takedown), lalu biaya iklan terbesar.')
    out.push('')
    // Target dibulatkan ke atas, sama dengan halaman Iklan.
    const tgt = (v: number | null, margin: number | null) =>
      v !== null ? formatRoas(roundUpRoas(v)) : margin === null ? '–' : 'tidak mungkin'
    table(
      out,
      [
        'Produk',
        'Kode Produk',
        'Label',
        'Biaya iklan',
        'Klik',
        'Terjual nyata',
        'ROAS Shopee',
        'ROAS nyata',
        'Balik modal butuh ROAS',
        'Target ROAS isi di Shopee',
        'Untung per barang',
        'Untung setelah iklan',
      ],
      3,
      products.map((p) => [
        p.name,
        p.code,
        AD_VERDICT_LABEL[p.verdict],
        formatRupiah(p.spend),
        formatNumber(p.clicks),
        formatNumber(Math.round(p.netSold)),
        formatRoas(p.shopeeRoas),
        formatRoas(p.realRoas),
        p.bepRoas !== null ? formatRoas(p.bepRoas) : p.unitProfit === null ? '–' : 'tidak mungkin',
        tgt(p.shopeeTargetRoas, p.margin),
        p.unitProfit === null ? '–' : formatRupiah(p.unitProfit),
        p.profitAfterAds === null ? '–' : formatRupiah(p.profitAfterAds),
      ]),
    )
  }
  out.push('')

  const { candidates, referenceRoas, maybeAdvertised } = ads.candidates
  if (ads.hasOrders && candidates.length > 0) {
    const layak = candidates.filter((c) => c.status === 'layak').length
    out.push('### Produk terjual yang belum diiklankan')
    out.push('')
    out.push(
      (layak > 0
        ? `${formatNumber(layak)} produk untungnya cukup untuk diiklankan. `
        : 'Belum ada produk lain yang untungnya cukup untuk diiklankan. ') +
        (referenceRoas !== null ? `Patokannya ROAS nyata iklan toko periode ini: ${formatRoas(referenceRoas)}. ` : '') +
        'Ini hanya cek untung; aplikasi tidak tahu berapa orang yang melihat produknya, jadi belum tentu laku saat diiklankan.' +
        (maybeAdvertised ? ' Ada biaya iklan yang belum dirinci per produk, jadi sebagian produk di sini mungkin sudah ikut diiklankan.' : ''),
    )
    out.push('')
    table(
      out,
      ['Produk', 'Status', 'Terjual nyata', 'Harga jual', 'Untung per barang', 'Target ROAS isi di Shopee'],
      2,
      candidates.map((c) => [
        c.name,
        CANDIDATE_LABEL[c.status],
        formatNumber(Math.round(c.sold)),
        c.price === null ? '–' : formatRupiah(c.price),
        c.unitProfit === null ? '–' : `${formatRupiah(c.unitProfit)}${c.margin !== null ? ` (${formatPercent(c.margin * 100)})` : ''}`,
        c.shopeeTargetRoas !== null ? formatRoas(roundUpRoas(c.shopeeTargetRoas)) : c.margin === null ? '–' : 'tidak mungkin',
      ]),
    )
    out.push('')
  }
}

/** Bagian Semua pesanan: pesanan menurut tanggal dibuat (sama dengan tab "Semua pesanan" Rekap). */
function writeOrders(out: string[], orders: RecapOrdersExport, period: string) {
  const groups = (['selesai', 'proses', 'batal'] as const).map((g) => {
    const rows = orders.groups.filter((r) => r.status_group === g)
    const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + f(r), 0)
    return {
      group: g,
      orders: sum((r) => Number(r.order_count)),
      qty: sum((r) => Number(r.qty)),
      returned: sum((r) => Number(r.qty_returned)),
      subtotal: sum((r) => Number(r.subtotal)),
      modal: sum((r) => Number(r.modal ?? 0)),
    }
  })
  const [done, proses] = groups
  const total = {
    orders: groups.reduce((n, g) => n + g.orders, 0),
    qty: groups.reduce((n, g) => n + g.qty, 0),
    subtotal: groups.reduce((n, g) => n + g.subtotal, 0),
    modal: done.modal + proses.modal,
  }

  out.push(`## Semua pesanan yang masuk di ${period}`)
  out.push('')
  if (total.qty === 0) {
    out.push(`Belum ada pesanan yang dibuat di ${period} (export pesanan dengan status Semua belum di-upload).`)
    out.push('')
  } else {
    out.push(
      `**${formatNumber(total.orders)} pesanan, ${formatNumber(total.qty)} barang**, dihitung dari tanggal pesanan dibuat ` +
        '(untuk melihat penjualan). Modal di tabel ini termasuk barang retur; pesanan yang masih diproses memakai HPP saat ini.',
    )
    out.push('')
    table(
      out,
      ['Status', 'Pesanan', 'Barang', 'Nilai penjualan', 'Modal'],
      1,
      [
        ...groups
          .filter((g) => g.group !== 'proses' || g.qty > 0)
          .map((g) => [
            ORDER_GROUP_LABEL[g.group] +
              (g.returned > 0 ? ` (${formatNumber(g.returned)} barang diretur)` : '') +
              (g.group === 'batal' ? ' (tidak ada uang masuk)' : ''),
            formatNumber(g.orders),
            formatNumber(g.qty),
            formatRupiah(g.subtotal),
            g.group === 'batal' ? 'tidak ada' : formatRupiah(g.modal),
          ]),
        ['**Total**', `**${formatNumber(total.orders)}**`, `**${formatNumber(total.qty)}**`, `**${formatRupiah(total.subtotal)}**`, `**${formatRupiah(total.modal)}**`],
      ],
    )
    out.push('')

    const est = orders.estimate
    if (est && done.qty > 0) {
      const exact = est.items > 0 && est.exact === est.items
      out.push(`### ${exact ? 'Untung' : 'Perkiraan untung'} dari pesanan ${period} yang selesai`)
      out.push('')
      table(
        out,
        ['', 'Jumlah'],
        1,
        [
          [`Nilai penjualan (${formatNumber(done.orders)} pesanan selesai)`, formatRupiah(est.sales)],
          [
            `− Potongan Shopee (admin, ongkir XTRA, voucher, refund${est.sales > 0 ? ` · ±${Math.round((est.fees / est.sales) * 100)}%` : ''})`,
            formatRupiah(-est.fees),
          ],
          [
            `− Modal barang (${formatNumber(done.qty - done.returned)} barang${done.returned > 0 ? `, tanpa ${formatNumber(done.returned)} barang retur` : ''})`,
            formatRupiah(-est.modal),
          ],
          [
            `= **${exact ? 'Untung' : 'Perkiraan untung'}**${est.sales > 0 ? ` (${formatPercent((est.profit / est.sales) * 100)} dari nilai penjualan)` : ''}`,
            `**${formatRupiah(est.profit)}**`,
          ],
        ],
      )
      out.push('')
      out.push(
        '**Belum dikurangi biaya (iklan, packaging, dll.)**. Beda dengan untung bersih di atas: untung bersih = barang ' +
          `yang sampai & uangnya cair di ${period}; angka ini = pesanan yang dibuat di ${period} dan sudah selesai, ` +
          'termasuk yang baru sampai bulan berikutnya.' +
          (exact
            ? ' Uang masuk tiap pesanan diambil dari laporan Excel "Sudah Dilepas", jadi potongannya angka asli.'
            : ` ${est.exact > 0 ? `${formatNumber(est.exact)} dari ${formatNumber(est.items)} barang memakai uang masuk asli; sisanya` : 'Potongan'} ` +
              'dibagi sesuai nilai penjualan dari uang cair per hari, jadi disebut perkiraan.') +
          (est.averaged > 0 ? ` ${formatNumber(est.averaged)} barang uangnya belum ada di laporan, jadi memakai rata-rata potongan.` : '') +
          (est.missingHpp > 0 ? ` ${formatNumber(est.missingHpp)} barang belum punya HPP, jadi modalnya belum lengkap.` : ''),
      )
      out.push('')
    }
  }
  if (orders.withoutCreatedAt > 0) {
    out.push(
      `${formatNumber(orders.withoutCreatedAt)} barang di-upload dengan versi lama dan belum punya tanggal pesanan dibuat, ` +
        'jadi belum terhitung di sini.',
    )
    out.push('')
  }
}

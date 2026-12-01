// Mode batas modal di Cek cepat (khusus Profit Shopee, tidak tampil di HitungCuan): membaca data iklan toko lain
// tanpa HPP. HPP, pesanan, dan potongan toko yang sedang dibuka TIDAK dipakai; potongan dan batal + retur diisi
// sebagai anggapan. Tidak ada yang disimpan.
import { useMemo, useState } from 'react'
import { Stamp, type StampTone } from '../components/ui'
import { RupiahInput } from '../components/pickers'
import { formatPeriod } from '../components/adsUpload'
import type { AdsAnalysis } from '../lib/adsMath'
import { formatRoas } from '../lib/adsQuickExport'
import { formatNumber, formatPercent, formatRupiah } from '../lib/format'
import { hppLimit, hppLimitMessage, profitWithHpp, sortBySpend, type HppLimitResult, type HppLimitStatus } from '../lib/hppLimit'

const STATUS: Record<HppLimitStatus, { label: string; tone: StampTone }> = {
  ok: { label: 'Ada batas', tone: 'gain' },
  tipis: { label: 'Tipis', tone: 'warn' },
  rugi: { label: 'Rugi', tone: 'loss' },
  belum_terjual: { label: 'Belum terjual', tone: 'neutral' },
}

/** Bawaan anggapan batal + retur (persen). */
const DEFAULT_LOST_PCT = 10

export function HppLimitCheck({
  analysis,
  start,
  end,
  days,
  defaultFeeRate,
  adsProfit,
}: {
  analysis: AdsAnalysis
  start: string
  end: string
  days: number
  /** Potongan rata-rata toko yang sedang dibuka, hanya sebagai isian awal. */
  defaultFeeRate: number
  adsProfit: number
}) {
  const [feePct, setFeePct] = useState(() => Math.round(defaultFeeRate * 100))
  const [lostPct, setLostPct] = useState(DEFAULT_LOST_PCT)
  // Modal yang diberitahu seller (opsional), per Kode Produk. Hanya selama halaman terbuka.
  const [hppByCode, setHppByCode] = useState<Record<string, number>>({})
  const [copied, setCopied] = useState<string | null>(null)

  const feeRate = feePct / 100
  const lostShare = lostPct / 100
  const rows = useMemo(
    () =>
      sortBySpend(
        analysis.products
          .filter((p) => p.spend > 0)
          .map((p) =>
            Object.assign(
              hppLimit({ name: p.name, spend: p.spend, sold: p.adsSold, gmv: p.adsGmv, feeRate, lostShare, adsProfit }),
              { code: p.code },
            ),
          ),
      ) as (HppLimitResult & { code: string })[],
    [analysis, feeRate, lostShare, adsProfit],
  )

  const message = (r: HppLimitResult & { code: string }) =>
    hppLimitMessage(r, { feeRate, lostShare, adsProfit, hpp: hppByCode[r.code] ?? null })

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000)
    } catch {
      setCopied(null)
      window.prompt('Salin teks ini:', text)
    }
  }

  const allText = [`Data iklan ${formatPeriod(start, end)} (${days} hari).`, ...rows.map(message)].join('\n\n')
  const unallocated = analysis.unallocated.reduce((s, u) => s + u.spend, 0)

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-tint p-4">
        <p className="font-semibold">Anggapan untuk toko ini</p>
        <p className="mt-1 text-sm text-ink-2">
          HPP, pesanan, dan potongan tokomu tidak dipakai. Ubah anggapan ini sesuai kategori dan program XTRA toko yang
          dicek; semua angka di bawah ikut berubah.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <PercentField
            label="Potongan Shopee"
            hint="Admin kategori + XTRA + biaya proses, dari harga jual."
            value={feePct}
            onChange={setFeePct}
            max={60}
          />
          <PercentField
            label="Batal + retur"
            hint="Shopee ikut menghitungnya di ROAS. Bawaan 10%."
            value={lostPct}
            onChange={setLostPct}
            max={90}
          />
        </div>
        <p className="mt-3 text-sm text-ink-2">
          Target untung setelah iklan: <strong className="text-ink">{formatPercent(adsProfit * 100)}</strong> dari harga
          jual (pengaturan tokomu).
        </p>
      </section>

      {unallocated > 0 && (
        <p className="rounded-xl border border-sun bg-sun-tint p-3 text-sm text-ink">
          Biaya iklan {formatRupiah(unallocated)} belum terbagi per produk (mis. Iklan Produk Otomatis). Minta juga file
          rinciannya kalau mau dihitung per produk.
        </p>
      )}

      {rows.length === 0 ? (
        <p className="text-ink-2">Belum ada produk dengan biaya iklan di file ini.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => copy('all', allText)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 font-semibold text-paper"
            >
              {copied === 'all' ? 'Tersalin' : 'Salin semua untuk chat'}
            </button>
            <span className="text-sm text-ink-3">Urut dari biaya iklan terbesar.</span>
          </div>
          <ul className="grid gap-4 md:grid-cols-2">
            {rows.map((r) => (
              <LimitRow
                key={r.code}
                r={r}
                feeRate={feeRate}
                adsProfit={adsProfit}
                hpp={hppByCode[r.code] ?? null}
                onHpp={(v) =>
                  setHppByCode((prev) => {
                    const next = { ...prev }
                    if (v === null) delete next[r.code]
                    else next[r.code] = v
                    return next
                  })
                }
                copied={copied === r.code}
                onCopy={() => copy(r.code, message(r))}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function LimitRow({
  r,
  feeRate,
  adsProfit,
  hpp,
  onHpp,
  copied,
  onCopy,
}: {
  r: HppLimitResult
  feeRate: number
  adsProfit: number
  hpp: number | null
  onHpp: (value: number | null) => void
  copied: boolean
  onCopy: () => void
}) {
  const s = STATUS[r.status]
  const withHpp = hpp !== null ? profitWithHpp(r, feeRate, hpp) : null
  const target = formatPercent(adsProfit * 100)
  return (
    <li className="flex flex-col rounded-2xl p-4 ring-1 ring-line">
      <div className="flex items-start justify-between gap-3">
        <p className="line-clamp-2 min-w-0 font-semibold leading-snug" title={r.name}>
          {r.name}
        </p>
        <Stamp tone={s.tone} tilt={false} size="xs" className="shrink-0">
          {s.label}
        </Stamp>
      </div>

      {/* Jawaban dulu: modal maksimal. */}
      <div className="mt-3">
        {r.status === 'belum_terjual' ? (
          <p className="text-ink-2">
            Biaya iklan {formatRupiah(r.spend)} belum menghasilkan penjualan, jadi batas modal belum bisa dihitung.
          </p>
        ) : r.status === 'rugi' ? (
          <p className="text-loss">
            <strong>Rugi berapa pun modalnya:</strong> potongan + biaya iklan sudah lebih besar dari harga jual.
          </p>
        ) : (
          <>
            <p className="text-sm text-ink-3">Untung {target} kalau modal per barang di bawah</p>
            <p className="num font-display text-2xl font-extrabold text-ink">
              {r.targetHpp !== null ? formatRupiah(r.targetHpp) : 'tidak mungkin'}
            </p>
            <p className="mt-1 text-sm text-ink-2">
              Balik modal (untung Rp0) kalau modal di bawah{' '}
              <strong className="num text-ink">{formatRupiah(r.breakEvenHpp)}</strong>.
            </p>
          </>
        )}
      </div>

      {r.status !== 'belum_terjual' && (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <Metric label="Biaya iklan" value={formatRupiah(r.spend)} />
          <Metric label="Harga rata-rata" value={formatRupiah(r.price)} />
          <Metric label="ROAS di Shopee" value={formatRoas(r.shopeeRoas)} detail={`setelah batal + retur: ${formatRoas(r.realRoas)}`} />
          <Metric label="Iklan per barang" value={formatRupiah(r.adCostPerUnit)} detail={`${formatNumber(Math.round(r.netSold))} terjual bersih`} />
        </dl>
      )}

      {r.status !== 'belum_terjual' && (
        <div className="mt-3 rounded-xl bg-tint p-3">
          <p className="mb-1.5 text-sm font-semibold">Modal per barang (kalau seller memberi tahu)</p>
          <RupiahInput value={hpp} onCommit={onHpp} ariaLabel={`Modal ${r.name}`} />
          {withHpp && (
            <p className={`mt-1.5 text-sm font-semibold ${withHpp.perUnit < 0 ? 'text-loss' : 'text-gain'}`}>
              {withHpp.perUnit < 0 ? 'Rugi' : 'Untung'} {formatRupiah(Math.abs(withHpp.perUnit))} per barang setelah
              iklan, {withHpp.total < 0 ? 'rugi' : 'untung'} {formatRupiah(Math.abs(withHpp.total))} dari iklan ini.
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onCopy}
        className="mt-3 inline-flex min-h-11 items-center self-start rounded-lg bg-paper px-4 font-semibold text-ink ring-1 ring-line hover:ring-accent"
      >
        {copied ? 'Tersalin' : 'Salin untuk chat'}
      </button>
    </li>
  )
}

function PercentField({
  label,
  hint,
  value,
  onChange,
  max,
}: {
  label: string
  hint: string
  value: number
  onChange: (value: number) => void
  max: number
}) {
  const [text, setText] = useState(String(value))
  const commit = () => {
    const n = Number(text.replace(',', '.'))
    if (text.trim() === '' || !Number.isFinite(n) || n < 0 || n > max) {
      setText(String(value))
      return
    }
    onChange(n)
  }
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <span className="relative mt-1 block">
        <input
          type="text"
          inputMode="decimal"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          }}
          className="num min-h-11 w-full rounded-xl border border-control bg-paper pl-3 pr-9 text-right text-base text-ink hover:border-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/25"
        />
        <span className="num pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3">%</span>
      </span>
      <span className="mt-1 block text-xs text-ink-3">{hint}</span>
    </label>
  )
}

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-ink-3">{label}</dt>
      <dd className="num text-base font-semibold text-ink">{value}</dd>
      {detail && <dd className="text-xs text-ink-3">{detail}</dd>}
    </div>
  )
}

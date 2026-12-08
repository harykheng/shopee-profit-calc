// Bagian yang dipakai bersama oleh Simulasi satu produk dan Simulasi grup iklan.
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { IconCornerDownRight, IconInfo, IconPlus, IconSearch, IconX } from '../components/icons'
import { RupiahInput } from '../components/pickers'
import { inputClass } from '../components/ui'
import { extraFeeLabel, type ExtraFee } from '../lib/extraFees'
import { AD_USAGE_MIN_PCT } from '../lib/adUsage'
import { formatRupiah } from '../lib/format'
import {
  DEFAULT_XTRA_PCT,
  adminPctOf,
  adminRatesLabel,
  XTRA_ADS_PROMO_PCT,
  XTRA_RATES_LABEL,
  findShopeeCategory,
  matchingType,
  searchShopeeCategories,
  shopeeCategoryLabel,
  xtraRateOf,
  type SellerType,
  type ShopeeCategory,
  type XtraRate,
} from '../lib/shopeeCategories'

export const DEFAULTS = {
  adminPct: 8.25,
  xtra: true,
  processFee: 1250,
  packaging: 0,
  realisticRoas: 5.5,
}

export const TOO_THIN = 'tidak mungkin, untung per barang terlalu tipis'

export const decimal = (v: number, digits = 2) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(v)

/** ROAS 2 desimal: 7.1276 → "7,13". */
export const formatRoas = (v: number) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)

/** Target dibulatkan ke atas (lebih aman): 10.711 → 10,72. */
export const roundUp2 = (v: number) => Math.ceil(v * 100 - 1e-9) / 100


export function Field({
  label,
  hint,
  note,
  children,
}: {
  label: string
  hint?: ReactNode
  /** Asal angka yang terisi otomatis dari produk yang dipilih. */
  note?: string
  children: ReactNode
}) {
  return (
    <div>
      <p className="mb-1.5 font-semibold">{label}</p>
      {children}
      {note && (
        <p className="mt-1.5 flex gap-1.5 text-sm font-medium text-ink-2">
          <IconCornerDownRight size={16} className="mt-0.5 shrink-0 text-accent" />
          {note}
        </p>
      )}
      {hint && <div className="mt-1 text-sm text-ink-3">{hint}</div>}
    </div>
  )
}

export function Result({
  label,
  value,
  hint,
  strong,
  bad,
}: {
  label: string
  value: string
  hint?: string
  strong?: boolean
  bad?: boolean
}) {
  return (
    <div className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <dt className="font-medium text-ink">{label}</dt>
        <dd
          className={`${bad ? 'font-medium text-loss' : strong ? 'num font-display text-2xl font-extrabold' : 'num text-xl font-semibold'}`}
        >
          {value}
        </dd>
      </div>
      {hint && <p className="mt-1 text-sm text-ink-3">{hint}</p>}
    </div>
  )
}

/** Input angka desimal (koma atau titik), mis. "8,25" atau "5.5". Diperbarui saat kolom ditinggalkan / Enter. */
export function DecimalInput({
  value,
  onCommit,
  ariaLabel,
  suffix,
  optional,
  placeholder,
  disabled,
}: {
  value: number | null
  onCommit: (value: number | null) => void
  ariaLabel: string
  suffix?: string
  optional?: boolean
  placeholder?: string
  disabled?: boolean
}) {
  const format = (n: number | null) => (n === null ? '' : decimal(n, 4))
  const [text, setText] = useState(format(value))
  const [lastValue, setLastValue] = useState(value)
  const [invalid, setInvalid] = useState(false)

  // Sinkronkan kalau nilai dari luar berubah (mis. setelah memilih produk).
  if (value !== lastValue) {
    setLastValue(value)
    setText(format(value))
    setInvalid(false)
  }

  const commit = () => {
    const t = text.trim()
    if (t === '') {
      setInvalid(false)
      onCommit(null)
      return
    }
    const n = Number(t.replace(',', '.'))
    if (!/^\d+([.,]\d+)?$/.test(t) || !Number.isFinite(n) || n < 0) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setText(format(n))
    onCommit(n)
  }

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        aria-invalid={invalid}
        value={text}
        disabled={disabled}
        placeholder={placeholder ?? (optional ? 'boleh dikosongkan' : 'belum diisi')}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
        }}
        // Ruang kanan selebar akhiran ("%", "poin"), supaya angkanya tidak menabrak akhiran.
        style={suffix ? { paddingRight: `calc(1.25rem + ${suffix.length}ch)` } : undefined}
        className={`num min-h-11 w-full rounded-xl border px-3 text-right text-base text-ink transition-colors placeholder:font-sans placeholder:text-ink-3 focus:outline-none focus:ring-[3px] ${invalid ? 'border-loss bg-paper ring-loss/20' : 'border-control bg-paper hover:border-ink focus:border-accent focus:ring-accent/25'} ${
          disabled ? 'cursor-not-allowed bg-tint text-ink-2 hover:border-control' : ''
        }`}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3">{suffix}</span>
      )}
      {invalid && <p className="mt-1 text-sm text-loss">Isi angka saja, mis. 8,25</p>}
    </div>
  )
}

// --- Biaya tambahan -------------------------------------------------------------
// Biaya lain yang diisi sendiri (mis. komisi affiliate %, biaya layanan Rp per order).
// Disimpan di browser ini per toko, bukan di database.

export { extraFeeLabel, extraFeeTotals, type ExtraFee } from '../lib/extraFees'

const extraKey = (storeId: number | null) => `sim-extra-fees:${storeId ?? 'none'}`

function readExtraFees(storeId: number | null): ExtraFee[] {
  try {
    const raw = localStorage.getItem(extraKey(storeId))
    const list: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(list)) return []
    return list.filter(
      (f): f is ExtraFee =>
        typeof f?.id === 'string' &&
        typeof f?.name === 'string' &&
        (f.value === null || typeof f.value === 'number') &&
        (f.unit === 'pct' || f.unit === 'rp'),
    )
  } catch {
    return []
  }
}

/** Daftar biaya tambahan untuk satu toko, diingat di browser ini. */
export function useExtraFees(storeId: number | null): [ExtraFee[], (next: ExtraFee[]) => void] {
  const [state, setState] = useState(() => ({ storeId, fees: readExtraFees(storeId) }))
  // Ganti toko: muat daftar milik toko itu.
  const current = state.storeId === storeId ? state : { storeId, fees: readExtraFees(storeId) }
  if (current !== state) setState(current)
  const update = (fees: ExtraFee[]) => {
    setState({ storeId, fees })
    try {
      localStorage.setItem(extraKey(storeId), JSON.stringify(fees))
    } catch {
      // Penyimpanan browser tidak tersedia: tetap berlaku selama halaman terbuka.
    }
  }
  return [current.fees, update]
}

let nextId = 0
const newId = () => `${Date.now().toString(36)}-${(nextId++).toString(36)}`

export function ExtraFeesEditor({ fees, onChange }: { fees: ExtraFee[]; onChange: (next: ExtraFee[]) => void }) {
  const patch = (id: string, p: Partial<ExtraFee>) => onChange(fees.map((f) => (f.id === id ? { ...f, ...p } : f)))
  return (
    <div>
      {fees.length > 0 && (
        <>
          <p className="mb-1.5 font-semibold">Biaya tambahan</p>
          <ul className="space-y-3">
            {fees.map((f, i) => (
              <li key={f.id} className="rounded-xl bg-tint p-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={f.name}
                    onChange={(e) => patch(f.id, { name: e.target.value })}
                    placeholder="Nama biaya, mis. Komisi affiliate"
                    aria-label={`Nama biaya tambahan ${i + 1}`}
                    maxLength={60}
                    className={`${inputClass} min-w-0 flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => onChange(fees.filter((x) => x.id !== f.id))}
                    aria-label={`Hapus ${extraFeeLabel(f)}`}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-paper hover:text-loss"
                  >
                    <IconX size={18} />
                  </button>
                </div>
                <div className="mt-2 flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    {f.unit === 'pct' ? (
                      <DecimalInput
                        value={f.value}
                        onCommit={(v) => patch(f.id, { value: v })}
                        ariaLabel={`${extraFeeLabel(f)} (persen)`}
                        suffix="%"
                      />
                    ) : (
                      <RupiahInput
                        value={f.value}
                        onCommit={(v) => patch(f.id, { value: v })}
                        ariaLabel={`${extraFeeLabel(f)} (rupiah per order)`}
                      />
                    )}
                  </div>
                  <div
                    role="radiogroup"
                    aria-label={`Satuan ${extraFeeLabel(f)}`}
                    className="flex shrink-0 gap-1 rounded-full bg-paper p-1 ring-1 ring-line"
                  >
                    {(
                      [
                        ['pct', '%'],
                        ['rp', 'Rp'],
                      ] as const
                    ).map(([unit, label]) => (
                      <button
                        key={unit}
                        type="button"
                        role="radio"
                        aria-checked={f.unit === unit}
                        // Ganti satuan: angkanya dikosongkan supaya 2% tidak terbaca Rp2.
                        onClick={() => f.unit !== unit && patch(f.id, { unit, value: null })}
                        className={`min-h-9 min-w-11 rounded-full px-3 font-semibold transition-colors duration-150 ${
                          f.unit === unit ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-1 text-sm text-ink-3">{f.unit === 'pct' ? 'Persen dari harga jual.' : 'Rupiah per order.'}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      <button
        type="button"
        onClick={() => onChange([...fees, { id: newId(), name: '', value: null, unit: 'pct' }])}
        className={`${fees.length > 0 ? 'mt-3' : ''} flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-control px-3 font-semibold text-ink-2 transition-colors hover:border-ink hover:text-ink`}
      >
        <IconPlus size={18} />
        Tambah biaya lain
      </button>
      {fees.length > 0 && (
        <p className="mt-1 text-sm text-ink-3">Diingat di browser ini untuk semua produk di toko ini.</p>
      )}
    </div>
  )
}

// --- Kategori produk Shopee, biaya admin, Gratis Ongkir XTRA -------------------------------

export interface XtraChoice {
  on: boolean
  /** Kunci kategori produk Shopee (src/lib/shopeeCategories.ts); null = belum dipilih. Juga menentukan admin. */
  category: string | null
  large: boolean
}

/** Isian XTRA untuk simulatePrice / simulateAdGroup. `discount` = selisih tarif toko (pecahan). */
export function xtraInputs(c: XtraChoice, discount = 0): { xtra: boolean; xtraRate: number; xtraCap: number | null } {
  const r = xtraRateOf(findShopeeCategory(c.category), c.large, discount)
  return { xtra: c.on, xtraRate: r.rate, xtraCap: r.cap }
}

/** "9% × harga jual, maks Rp60.000 per barang". */
export function xtraRateText(r: XtraRate): string {
  return `${decimal(r.rate * 100)}% × harga jual${r.cap !== null ? `, maks ${formatRupiah(r.cap)} per barang` : ''}`
}

/**
 * Ikon ⓘ dengan keterangan: terbuka saat kursor di atasnya (laptop) atau diketuk (HP/iPad, tidak ada hover).
 * Tertutup lagi dengan ketuk di luar atau Esc. Kotaknya selebar baris induk (induk harus `relative`).
 */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const open = hover || pinned
  useEffect(() => {
    if (!open) return
    const shut = () => {
      setPinned(false)
      setHover(false)
    }
    const outside = (e: Event) => ref.current && !ref.current.contains(e.target as Node) && shut()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && shut()
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <span ref={ref} className="shrink-0" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setPinned((v) => !v)}
        className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:text-accent ${
          open ? 'text-accent' : 'text-ink-3'
        }`}
      >
        <IconInfo size={18} />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute left-0 right-0 top-full z-20 mt-1 block rounded-xl bg-ink p-3 text-sm leading-relaxed text-paper shadow-sheet"
        >
          {children}
        </span>
      )}
    </span>
  )
}

const MAX_RESULTS = 60

/**
 * Pilih kategori produk Shopee dengan mengetik: nama kategori, sub kategori, atau jenis produk (mis. "sabun").
 * Tiap pilihan menampilkan biaya admin dan XTRA-nya.
 */
export function CategoryCombobox({
  value,
  onChange,
  ariaLabel,
  discount = 0,
  large = false,
  seller = 'non_mall',
}: {
  value: string | null
  onChange: (key: string | null) => void
  ariaLabel: string
  /** Jenis penjual toko: menentukan biaya admin yang ditampilkan. */
  seller?: SellerType
  /** Selisih tarif XTRA toko (pecahan), supaya persen XTRA di daftar sama dengan yang dihitung. */
  discount?: number
  large?: boolean
}) {
  const cat = findShopeeCategory(value)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()
  const listRef = useRef<HTMLUListElement>(null)
  const results = useMemo(() => searchShopeeCategories(query), [query])
  const shown = results.slice(0, MAX_RESULTS)

  const choose = (c: ShopeeCategory) => {
    onChange(c.key)
    setOpen(false)
    setQuery('')
  }
  const move = (to: number) => {
    const next = Math.max(0, Math.min(shown.length - 1, to))
    setActive(next)
    listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
  }
  const xtraPct = (c: ShopeeCategory) => decimal(xtraRateOf(c, large, discount).rate * 100)

  return (
    <div className="relative">
      <div className="relative">
        <IconSearch size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
        <input
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={open ? query : cat ? shopeeCategoryLabel(cat) : ''}
          title={cat && !open ? `${cat.group} › ${shopeeCategoryLabel(cat, 500)}` : undefined}
          placeholder={open ? 'Ketik, mis. sabun, serum, kaos…' : 'Belum dipilih: cari kategori produk'}
          onFocus={() => {
            setOpen(true)
            setQuery('')
            setActive(0)
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              if (!open) setOpen(true)
              else move(active + 1)
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              move(active - 1)
            } else if (e.key === 'Enter' && open && shown[active]) {
              e.preventDefault()
              choose(shown[active])
              ;(e.target as HTMLInputElement).blur()
            } else if (e.key === 'Escape') {
              setOpen(false)
              ;(e.target as HTMLInputElement).blur()
            }
          }}
          className={`${inputClass} truncate pl-10 ${cat && !open ? 'pr-11' : ''}`}
        />
        {cat && !open && (
          <button
            type="button"
            aria-label={`Hapus kategori ${cat.sub}`}
            onClick={() => onChange(null)}
            className="absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:text-loss"
          >
            <IconX size={18} />
          </button>
        )}
      </div>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-xl bg-paper py-1 shadow-sheet ring-1 ring-line"
        >
          {shown.length === 0 ? (
            <li className="px-4 py-3 text-ink-3">Tidak ada kategori yang cocok. Coba kata lain.</li>
          ) : (
            shown.map((c, i) => {
              const hit = matchingType(c, query)
              return (
                <li
                  key={c.key}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  // mousedown, bukan click: supaya terpilih sebelum kotak ketik kehilangan fokus.
                  onMouseDown={(e) => {
                    e.preventDefault()
                    choose(c)
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={`cursor-pointer px-4 py-2 ${i === active ? 'bg-tint' : ''} ${c.key === cat?.key ? 'font-semibold' : ''}`}
                >
                  <span className="block">{shopeeCategoryLabel(c)}</span>
                  <span className="block text-sm text-ink-3">
                    {c.group}
                    {hit && <> · {hit}</>} · admin <span className="num">{decimal(adminPctOf(c, seller))}%</span> · XTRA{' '}
                    <span className="num">{xtraPct(c)}%</span>
                  </span>
                </li>
              )
            })
          )}
          {results.length > MAX_RESULTS && (
            <li className="px-4 py-2 text-sm text-ink-3">
              {results.length - MAX_RESULTS} kategori lagi. Ketik lebih spesifik untuk mempersempit.
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

/** Ikut Gratis Ongkir XTRA + ukuran khusus. Persennya mengikuti kategori produk (`value.category`). */
export function XtraPicker({
  value,
  onChange,
  name,
  discount = 0,
  promo = false,
  seller = 'non_mall',
}: {
  value: XtraChoice
  onChange: (next: XtraChoice) => void
  /** Nama produk untuk label aksesibilitas (Grup iklan: satu pemilih per baris). */
  name?: string
  /** Total potongan dari tabel Shopee (pecahan): potongan iklan kalau `promo` + selisih tarif toko lainnya. */
  discount?: number
  /** Potongan pengguna iklan ikut di `discount`; hanya untuk rincian keterangan. */
  promo?: boolean
  seller?: SellerType
}) {
  const cat = findShopeeCategory(value.category)
  const rate = xtraRateOf(cat, value.large, discount)
  const tablePct = xtraRateOf(cat, value.large).rate * 100
  const pctOf = (large: boolean) => decimal(xtraRateOf(cat, large, discount).rate * 100)
  const suffix = name ? ` ${name}` : ''
  const usesDefault = !cat || cat.xtraPct === null
  const otherDiscount = Math.round((discount * 100 - (promo ? XTRA_ADS_PROMO_PCT : 0)) * 100) / 100
  return (
    <div className="space-y-1">
      <div className="relative flex items-center gap-1">
        <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-xl border border-control px-3 transition-colors hover:border-ink">
          <input
            type="checkbox"
            checked={value.on}
            onChange={(e) => onChange({ ...value, on: e.target.checked })}
            className="h-5 w-5"
            aria-label={name ? `Ikut Gratis Ongkir XTRA${suffix}` : undefined}
          />
          <span>
            Ikut Gratis Ongkir XTRA{' '}
            {value.on && <span className="num text-ink-3">({pctOf(value.large)}%)</span>}
          </span>
        </label>
        <InfoTip label={`Tentang biaya Gratis Ongkir XTRA${suffix}`}>
          {usesDefault && (
            <>
              {cat ? 'Kategori ini tidak ada di tabel XTRA Shopee' : 'Kategori produk belum dipilih'}: dihitung seperti
              Perawatan & Kecantikan (tabel {decimal(DEFAULT_XTRA_PCT)}%).{' '}
            </>
          )}
          {discount > 0 && (
            <>
              Tabel Shopee {decimal(tablePct)}%
              {promo && <> − {decimal(XTRA_ADS_PROMO_PCT)} poin potongan pengguna iklan</>}
              {otherDiscount > 0 && <> − {decimal(otherDiscount)} poin selisih tarif lain tokomu (Akun → Pengaturan hitungan)</>}
              .{' '}
            </>
          )}
          {xtraRateText(rate)}. Sesuai {XTRA_RATES_LABEL}.
          {seller === 'mall' && (
            <>
              {' '}
              Shopee Mall sampai 31 Des 2026 masih tarif lama (umumnya 3 poin lebih rendah, maks Rp40.000 per barang).
            </>
          )}
        </InfoTip>
      </div>
      {value.on && (
        <div className="relative flex items-center gap-1">
          <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 px-3">
            <input
              type="checkbox"
              checked={value.large}
              onChange={(e) => onChange({ ...value, large: e.target.checked })}
              className="h-5 w-5"
              aria-label={name ? `Produk ukuran khusus${suffix}` : undefined}
            />
            <span>
              Produk ukuran khusus <span className="num text-ink-3">({pctOf(true)}%)</span>
            </span>
          </label>
          <InfoTip label={`Apa itu produk ukuran khusus${suffix}`}>
            Berat 5 kg atau lebih, atau panjang/lebar/tinggi 60 cm atau lebih, atau volume 20.000 cm³ atau lebih.
            Biaya XTRA-nya lebih tinggi, maks Rp80.000 per barang.
          </InfoTip>
        </div>
      )}
    </div>
  )
}

/**
 * Centang potongan Gratis Ongkir XTRA pengguna iklan untuk simulasi. Nilai awalnya dari selisih tarif toko
 * (≥ 1,5 poin = sudah dapat, `storeHasAdsPromo`); mengubahnya di sini hanya untuk coba-coba (tidak disimpan).
 */
export function AdsPromoToggle({ value, onChange, saved }: { value: boolean; onChange: (v: boolean) => void; saved: boolean }) {
  return (
    <div className="relative flex items-center gap-1">
      <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-xl border border-control px-3 transition-colors hover:border-ink">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5" />
        <span>
          Dapat potongan XTRA pengguna iklan <span className="num text-ink-3">(−{decimal(XTRA_ADS_PROMO_PCT)} poin)</span>
        </span>
      </label>
      <InfoTip label="Tentang potongan XTRA pengguna iklan">
        Program Shopee: biaya Gratis Ongkir XTRA turun sampai {decimal(XTRA_ADS_PROMO_PCT)} poin selama penggunaan iklan
        minimal {decimal(AD_USAGE_MIN_PCT)}% dari penjualan (cek statusnya di Seller Centre). Centang/hapus centang untuk
        melihat untung kalau syaratnya terpenuhi atau tidak. Berlaku untuk semua produk yang ikut XTRA.{' '}
        {saved
          ? `Tercentang karena selisih tarif XTRA tokomu (Akun → Pengaturan hitungan) sudah ${decimal(XTRA_ADS_PROMO_PCT)} poin atau lebih: pesananmu sudah dapat potongan ini.`
          : `Selisih tarif XTRA tokomu (Akun → Pengaturan hitungan) di bawah ${decimal(XTRA_ADS_PROMO_PCT)} poin, jadi awalnya tidak dicentang.`}
        {value !== saved && ' Perubahan ini hanya untuk simulasi, tidak disimpan.'}
      </InfoTip>
    </div>
  )
}

/** Keterangan sumber biaya admin dari kategori produk Shopee. */
export const adminSourceText = (seller: SellerType) =>
  `Sesuai ${adminRatesLabel(seller)} (jenis penjual diatur di Akun → Pengaturan hitungan).`

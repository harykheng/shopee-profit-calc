// Keterangan tarif Gratis Ongkir XTRA baru di analisis iklan: produk mana yang potongannya sudah dari pesanan
// bertarif baru, mana yang masih tarif lama, dan mana yang perkiraan (lihat src/lib/productFees.ts).
// Kotak buka-tutup (mulai tertutup): judul = jawaban (berapa produk sudah tarif baru), di dalamnya apa yang harus
// dilakukan dan daftar produk per kelompok.
import type { AdProductResult } from '../lib/adsMath'
import { feeTariffSummary, tariffPct, xtraChangeLabel, type ProductFees } from '../lib/productFees'
import { Alert } from './ui'

/** Nama listing tanpa label depan seperti "[HARGA GROSIR]" supaya nama produknya terbaca dulu. */
const shortName = (name: string) => name.replace(/^(\s*\[[^\]]*\]\s*)+/, '').trim() || name

function NameList({ names }: { names: string[] }) {
  return (
    <ul className="mt-1 divide-y divide-line">
      {names.map((n, i) => (
        <li key={`${n}-${i}`} className="truncate py-1.5" title={n}>
          {shortName(n)}
        </li>
      ))}
    </ul>
  )
}

export function FeeTariffNote({ products, fees }: { products: AdProductResult[]; fees: ProductFees | null | undefined }) {
  const s = feeTariffSummary(
    products.filter((p) => p.spend > 0),
    fees,
  )
  if (!s) return null
  const date = xtraChangeLabel(s.from)
  const total = s.actual.length + s.category.length + s.oldTariff.length + s.estimate.length
  const pending = s.category.length + s.oldTariff.length + s.estimate.length

  const title =
    s.actual.length === 0
      ? `Tarif Gratis Ongkir XTRA baru (mulai ${date}) belum terbaca`
      : pending > 0
        ? `${s.actual.length} dari ${total} produk sudah memakai tarif Gratis Ongkir XTRA baru`
        : `Semua ${total} produk sudah memakai tarif Gratis Ongkir XTRA baru`

  const counts = [
    s.actual.length > 0 && `${s.actual.length} tarif baru`,
    s.category.length > 0 && `${s.category.length} dari kategori`,
    s.oldTariff.length > 0 && `${s.oldTariff.length} tarif lama`,
    s.estimate.length > 0 && `${s.estimate.length} perkiraan`,
  ].filter(Boolean)

  return (
    <Alert tone={pending > 0 ? 'warning' : 'info'} title={title} hint={counts.join(' · ')} collapsible>
      {pending > 0 ? (
        <p>
          {s.actual.length === 0
            ? `Laporan penghasilan yang sudah di-upload belum berisi pesanan yang dibuat sejak ${date}. `
            : `Produk lain belum punya pesanan sejak ${date}. `}
          {s.category.length > 0 &&
            'Yang kategori produknya sudah dipilih di Simulasi Harga memakai Gratis Ongkir XTRA kategori itu. '}
          {s.oldTariff.length > 0 &&
            'Yang belum dipilih masih tarif lama, jadi untungnya bisa lebih kecil dari yang tertulis: pilih kategorinya di Simulasi Harga. '}
          Upload Excel <strong>Sudah Dilepas</strong> terbaru supaya tarif aslinya terbaca.
        </p>
      ) : (
        <p>Potongan tiap produk diambil dari pesanan sejak {date} di laporan penghasilan.</p>
      )}

      {s.actual.length > 0 && (
        <section className="mt-3">
          <h4 className="font-semibold text-ink">Sudah tarif baru ({s.actual.length})</h4>
          <ul className="mt-1 divide-y divide-line">
            {s.actual.map((a, i) => (
              <li key={`${a.name}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-1.5">
                <span className="min-w-0 flex-1 truncate" title={a.name}>
                  {shortName(a.name)}
                </span>
                <span className="num whitespace-nowrap text-ink-2">
                  admin {tariffPct(a.adminPct)} · XTRA {tariffPct(a.xtraPct)} · {a.newLines} pesanan
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {s.category.length > 0 && (
        <section className="mt-3">
          <h4 className="font-semibold text-ink">Perkiraan dari kategori ({s.category.length})</h4>
          <p className="text-sm">XTRA dari kategori di Simulasi Harga; admin, proses, dan biaya lain dari pesanan lama.</p>
          <ul className="mt-1 divide-y divide-line">
            {s.category.map((a, i) => (
              <li key={`${a.name}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-1.5">
                <span className="min-w-0 flex-1 truncate" title={a.name}>
                  {shortName(a.name)}
                </span>
                <span className="num whitespace-nowrap text-ink-2">
                  admin {tariffPct(a.adminPct)} · XTRA {tariffPct(a.xtraPct)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {s.oldTariff.length > 0 && (
        <section className="mt-3">
          <h4 className="font-semibold text-ink">Masih tarif lama ({s.oldTariff.length})</h4>
          <p className="text-sm">
            Belum ada pesanan sejak {date} dan kategori belum dipilih di Simulasi Harga; potongan sebenarnya bisa lebih
            besar.
          </p>
          <NameList names={s.oldTariff} />
        </section>
      )}

      {s.estimate.length > 0 && (
        <section className="mt-3">
          <h4 className="font-semibold text-ink">Perkiraan ({s.estimate.length})</h4>
          <p className="text-sm">Belum ada potongan asli produk ini; pakai rata-rata toko.</p>
          <NameList names={s.estimate} />
        </section>
      )}
    </Alert>
  )
}

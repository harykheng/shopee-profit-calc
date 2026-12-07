// Posisi penggunaan iklan terhadap syarat diskon Gratis Ongkir XTRA dari program Shopee "Hemat Biaya Layanan"
// (lihat src/lib/adUsage.ts). Hanya tampil kalau toko memakai selisih tarif XTRA.
import { AD_USAGE_MIN_PCT, type AdUsage } from '../lib/adUsage'
import { formatPercent, formatRupiah } from '../lib/format'
import { Alert } from './ui'

const poin = (n: number) => `${formatPercent(n).slice(0, -1)} poin`

export function AdUsageNote({ usage: u, discountPct }: { usage: AdUsage | null; discountPct: number }) {
  if (!u || discountPct <= 0) return null
  const pct = formatPercent(u.pct)
  const min = formatPercent(AD_USAGE_MIN_PCT)
  const source = (
    <p className="mt-2 text-sm">
      Selisih tarif XTRA {poin(discountPct)} di Pengaturan hitungan berasal dari program Shopee{' '}
      <strong>Hemat Biaya Layanan</strong>, dengan syarat penggunaan saldo iklan minimal {min}. Angka di sini perkiraan
      (biaya iklan ÷ penjualan pesanan yang tidak batal di periode ini); angka resmi ada di Seller Centre.
    </p>
  )

  if (u.status === 'aman') {
    return (
      <Alert
        tone="info"
        collapsible
        title={`Biaya iklan ±${pct} dari penjualan toko`}
        hint={`Syarat diskon Gratis Ongkir XTRA minimal ${min}: tercapai`}
      >
        <p>
          Biaya iklan periode ini masih bisa turun sampai ±<span className="num">{formatRupiah(u.minSpend)}</span>{' '}
          (dari <span className="num">{formatRupiah(u.spend)}</span>) sebelum di bawah {min}. Di bawah itu, Gratis Ongkir
          XTRA <strong>semua produk</strong> bisa naik {poin(discountPct)}, termasuk yang tidak diiklankan. Hati-hati
          mematikan banyak iklan sekaligus.
        </p>
        {source}
      </Alert>
    )
  }

  const below = u.status === 'di_bawah'
  return (
    <Alert
      tone={below ? 'error' : 'warning'}
      title={
        below
          ? `Biaya iklan ±${pct} dari penjualan, di bawah syarat ${min} diskon Gratis Ongkir XTRA`
          : `Biaya iklan ±${pct} dari penjualan, dekat batas ${min} diskon Gratis Ongkir XTRA`
      }
    >
      <p>
        {below ? (
          <>
            Kalau Shopee menilai sama, diskon {poin(discountPct)} bisa hilang dan Gratis Ongkir XTRA semua produk naik.
            Supaya tetap {min}, biaya iklan periode ini perlu ±
            <span className="num">{formatRupiah(u.minSpend)}</span> (sekarang{' '}
            <span className="num">{formatRupiah(u.spend)}</span>).
          </>
        ) : (
          <>
            Biaya iklan hanya bisa turun sampai ±<span className="num">{formatRupiah(u.minSpend)}</span> (sekarang{' '}
            <span className="num">{formatRupiah(u.spend)}</span>). Kalau lebih kecil, Gratis Ongkir XTRA semua produk bisa
            naik {poin(discountPct)}. Pertimbangkan ini sebelum mematikan iklan yang berlabel Takedown.
          </>
        )}
      </p>
      {source}
    </Alert>
  )
}

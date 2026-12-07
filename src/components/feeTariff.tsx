// Keterangan tarif Gratis Ongkir XTRA baru di analisis iklan: produk mana yang potongannya sudah dari pesanan
// bertarif baru, mana yang masih tarif lama, dan mana yang perkiraan (lihat src/lib/productFees.ts).
import type { AdProductResult } from '../lib/adsMath'
import { feeTariffSummary, xtraChangeLabel, type ProductFees } from '../lib/productFees'
import { Alert } from './ui'

export function FeeTariffNote({ products, fees }: { products: AdProductResult[]; fees: ProductFees | null | undefined }) {
  const s = feeTariffSummary(
    products.filter((p) => p.spend > 0),
    fees,
  )
  if (!s) return null
  const date = xtraChangeLabel(s.from)
  const pending = s.oldTariff.length + s.estimate.length
  return (
    <Alert
      tone={pending > 0 ? 'warning' : 'info'}
      title={`Tarif Gratis Ongkir XTRA baru mulai ${date}`}
    >
      <p>Potongan per produk diambil dari laporan penghasilan per pesanan, tanpa tambahan angka rata-rata.</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        <li>
          Sudah tarif asli sejak {date}: {s.actual.length > 0 ? s.actual.join('; ') : 'belum ada'}.
        </li>
        {s.oldTariff.length > 0 && (
          <li>
            Masih tarif lama (tarif baru belum terbaca, potongan sebenarnya bisa lebih besar): {s.oldTariff.join('; ')}.
          </li>
        )}
        {s.estimate.length > 0 && <li>Perkiraan (rata-rata toko): {s.estimate.join('; ')}.</li>}
      </ul>
      {s.oldTariff.length > 0 && (
        <p className="mt-1">Upload laporan penghasilan terbaru supaya pesanan sejak {date} ikut terbaca.</p>
      )}
    </Alert>
  )
}

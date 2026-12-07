// Saran selisih tarif Gratis Ongkir XTRA toko dengan satu tombol (lihat src/lib/xtraDiscountSuggest.ts).
// Pemilik yang memutuskan: tidak ada yang disimpan sebelum tombol ditekan.
import { useState } from 'react'
import { formatNumber, formatPercent } from '../lib/format'
import { xtraChangeLabel } from '../lib/productFees'
import type { XtraDiscountSuggestion } from '../lib/xtraDiscountSuggest'
import { Alert, Button, ErrorBox } from './ui'

const poin = (n: number) => `${formatPercent(n).slice(0, -1)} poin`

/** Pesan setelah selisih disimpan (halaman yang menghitung ulang menampilkannya sendiri). */
export function XtraDiscountSaved({ pct, recalculated = true }: { pct: number; recalculated?: boolean }) {
  return (
    <Alert tone="success" title={`Selisih tarif XTRA ${poin(pct)} tersimpan.`}>
      {recalculated && 'Angka di halaman ini sudah dihitung ulang. '}Simulasi Harga dan perkiraan dari kategori kini
      memakai Gratis Ongkir XTRA seperti pesanan asli tokomu.
    </Alert>
  )
}

export function XtraDiscountSuggest({
  suggestion: s,
  onApply,
  disabled = false,
}: {
  suggestion: XtraDiscountSuggestion
  /** Simpan selisih (poin persen); halaman lalu menghitung ulang. */
  onApply: (pct: number) => Promise<void>
  disabled?: boolean
}) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<unknown>(null)

  const apply = async () => {
    setState('saving')
    setError(null)
    try {
      await onApply(s.suggestedPct)
      setState('saved')
    } catch (e) {
      setError(e)
      setState('idle')
    }
  }

  if (state === 'saved') return <XtraDiscountSaved pct={s.suggestedPct} />

  const date = xtraChangeLabel(s.from)
  const lower = s.suggestedPct > 0
  return (
    <Alert
      tone="info"
      title={`Pesananmu dipotong Gratis Ongkir XTRA ${formatPercent(s.actualPct)}, tabel Shopee ${formatPercent(s.tablePct)}`}
    >
      <p>
        Dari {formatNumber(s.orders)} pesanan ({formatNumber(s.products)} produk) yang dibuat sejak {date} di laporan
        penghasilan.{' '}
        {lower
          ? `Pakai selisih ${poin(s.suggestedPct)} supaya Simulasi Harga dan perkiraan dari kategori memakai tarif yang sama dengan pesananmu.`
          : 'Pesananmu dipotong sesuai tabel, jadi selisih sebaiknya 0.'}{' '}
        {s.currentPct !== 0 && `Sekarang tersimpan ${poin(s.currentPct)}.`}
      </p>
      <div className="mt-3">
        <Button onClick={apply} disabled={disabled || state === 'saving'}>
          {state === 'saving' ? 'Menyimpan…' : lower ? `Pakai selisih ${poin(s.suggestedPct)}` : 'Kembalikan selisih ke 0'}
        </Button>
      </div>
      {error ? (
        <div className="mt-3">
          <ErrorBox error={error} />
        </div>
      ) : null}
      <p className="mt-2 text-sm">Bisa diubah lagi kapan saja di Akun → Pengaturan hitungan.</p>
    </Alert>
  )
}

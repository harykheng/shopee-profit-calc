// Pengaturan hitungan per toko (halaman Akun): target untung, nasib barang retur, selisih tarif XTRA.
import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, ErrorBox, Spinner, inputClass } from '../components/ui'
import { XtraDiscountSaved, XtraDiscountSuggest } from '../components/xtraDiscountSuggest'
import { fetchIncomeFeeLines, fetchProducts, fetchStoreSettings, saveStoreSettings, saveXtraDiscount } from '../lib/api'
import { XTRA_CHANGE_DATE, type IncomeFeeLine } from '../lib/productFees'
import { wibToday } from '../lib/subscription'
import { suggestXtraDiscount } from '../lib/xtraDiscountSuggest'
import { AD_USAGE_MIN_PCT } from '../lib/adUsage'
import type { Product } from '../lib/types'
import {
  DEFAULT_SETTINGS,
  MAX_XTRA_DISCOUNT_PCT,
  resolveSettings,
  settingsToPercent,
  validateSettings,
  type SettingsPercent,
} from '../lib/storeSettings'
import { SELLER_TYPE_LABEL, type SellerType } from '../lib/shopeeCategories'
import { DecimalInput, Field } from './simShared'

const DEFAULT_PERCENT = settingsToPercent(DEFAULT_SETTINGS)

export function StoreSettingsCard({
  storeId,
  storeName,
  showStoreName,
  readOnly,
}: {
  storeId: number
  storeName: string
  showStoreName: boolean
  readOnly: boolean
}) {
  const [values, setValues] = useState<SettingsPercent | null>(null)
  const [saved, setSaved] = useState<SettingsPercent | null>(null)
  const [loadError, setLoadError] = useState<unknown>(null)
  const [saveError, setSaveError] = useState<unknown>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  // Kolom selisih XTRA sudah ada di database (SQL 20261201010000); belum ada → hanya dikirim kalau bukan 0.
  const [xtraColumn, setXtraColumn] = useState(false)
  // Kolom jenis penjual (SQL 20261201020000); sama seperti selisih XTRA.
  const [sellerColumn, setSellerColumn] = useState(false)
  // Untuk saran selisih XTRA: pesanan sejak tarif baru di laporan penghasilan + kategori produk. Gagal = tanpa saran.
  const [xtraData, setXtraData] = useState<{ lines: IncomeFeeLine[]; products: Product[] } | null>(null)
  const [appliedXtra, setAppliedXtra] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    setValues(null)
    setLoadError(null)
    setDone(false)
    fetchStoreSettings(storeId)
      .then((row) => {
        if (cancelled) return
        const v = settingsToPercent(resolveSettings(row))
        setXtraColumn(Boolean(row && 'xtra_discount_pct' in row))
        setSellerColumn(Boolean(row && 'seller_type' in row))
        setValues(v)
        setSaved(v)
      })
      .catch((e) => !cancelled && setLoadError(e))
    setXtraData(null)
    setAppliedXtra(null)
    // Tanggal paling awal (Non-Mall); pesanan Mall sebelum tanggalnya disaring di suggestXtraDiscount.
    Promise.all([fetchIncomeFeeLines(storeId, XTRA_CHANGE_DATE.non_mall, wibToday()), fetchProducts(storeId)])
      .then(([lines, products]) => !cancelled && setXtraData({ lines, products }))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [storeId])

  const xtraSuggestion = useMemo(
    () =>
      xtraData && saved
        ? suggestXtraDiscount({ ...xtraData, seller: saved.sellerType, currentPct: saved.xtraDiscountPct })
        : null,
    [xtraData, saved],
  )

  // Tombol saran: simpan selisih XTRA saja; isian lain yang belum disimpan tidak ikut.
  const applyXtraDiscount = async (pct: number) => {
    await saveXtraDiscount(storeId, pct)
    setXtraColumn(true)
    setSaved((s) => (s ? { ...s, xtraDiscountPct: pct } : s))
    setValues((v) => (v ? { ...v, xtraDiscountPct: pct } : v))
    setAppliedXtra(pct)
  }

  const set = (patch: Partial<SettingsPercent>) => {
    setValues((v) => (v ? { ...v, ...patch } : v))
    setDone(false)
  }

  const save = async (next: SettingsPercent) => {
    setSaveError(null)
    const problem = validateSettings(next)
    setFormError(problem)
    if (problem) return
    setBusy(true)
    try {
      await saveStoreSettings(storeId, next, { xtraDiscount: xtraColumn, sellerType: sellerColumn })
      if (next.xtraDiscountPct !== 0) setXtraColumn(true)
      if (next.sellerType !== 'non_mall') setSellerColumn(true)
      setValues(next)
      setSaved(next)
      setDone(true)
    } catch (e) {
      setSaveError(e)
    } finally {
      setBusy(false)
    }
  }

  const dirty = values !== null && saved !== null && JSON.stringify(values) !== JSON.stringify(saved)
  const isDefault = values !== null && JSON.stringify(values) === JSON.stringify(DEFAULT_PERCENT)

  return (
    <Card title={showStoreName ? `Pengaturan hitungan: ${storeName}` : 'Pengaturan hitungan'} className="mb-8 max-w-3xl">
      {loadError ? (
        <ErrorBox error={loadError} />
      ) : !values ? (
        <Spinner />
      ) : (
        <>
          {readOnly && (
            <div className="mb-5">
              <Alert tone="warning" title="Langganan habis, pengaturan tidak bisa diubah.">
                Pengaturan aktif lagi setelah langganan diperpanjang.
              </Alert>
            </div>
          )}
          <div className="space-y-5">
            <Field
              label="Jenis penjual"
              hint="Menentukan tabel biaya admin per kategori produk di Simulasi Harga dan halaman Iklan. Shopee Mall juga kena Biaya Pembayaran 1,8% (maks Rp50.000 per barang)."
            >
              <select
                value={values.sellerType}
                onChange={(e) => set({ sellerType: e.target.value as SellerType })}
                aria-label="Jenis penjual"
                disabled={readOnly}
                className={inputClass}
              >
                {(Object.keys(SELLER_TYPE_LABEL) as SellerType[]).map((k) => (
                  <option key={k} value={k}>
                    {SELLER_TYPE_LABEL[k]}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Target untung setelah iklan"
              hint="Dari harga jual, setelah dikurangi potongan Shopee, modal, dan biaya iklan. Dipakai untuk saran target ROAS (Simulasi Harga) dan label Hero/Aman/Takedown di halaman Iklan. Bawaan 5%."
            >
              <DecimalInput
                value={values.adsTargetProfitPct}
                onCommit={(v) => set({ adsTargetProfitPct: v ?? DEFAULT_PERCENT.adsTargetProfitPct })}
                ariaLabel="Target untung setelah iklan (persen)"
                suffix="%"
                disabled={readOnly}
              />
            </Field>
            <Field
              label="Target untung harga jual (sebelum iklan)"
              hint="Dipakai untuk saran harga jual. Produk yang untungnya di bawah angka ini diberi saran menaikkan harga. Bawaan 20%."
            >
              <DecimalInput
                value={values.priceTargetMarginPct}
                onCommit={(v) => set({ priceTargetMarginPct: v ?? DEFAULT_PERCENT.priceTargetMarginPct })}
                ariaLabel="Target untung harga jual (persen)"
                suffix="%"
                disabled={readOnly}
              />
            </Field>
            <Field
              label="Barang retur yang bisa dijual lagi"
              hint="100% = barang yang diretur kembali ke stok, jadi modalnya tidak dihitung hilang (bawaan). Kalau barang retur biasanya rusak atau tidak bisa dijual lagi, turunkan angkanya: 0% berarti seluruh modal barang retur dihitung sebagai kerugian."
            >
              <DecimalInput
                value={values.returnRecoveryPct}
                onCommit={(v) => set({ returnRecoveryPct: v ?? DEFAULT_PERCENT.returnRecoveryPct })}
                ariaLabel="Barang retur yang bisa dijual lagi (persen)"
                suffix="%"
                disabled={readOnly}
              />
            </Field>
            <Field
              label="Tarif Gratis Ongkir XTRA tokomu lebih rendah dari tabel Shopee"
              hint={
                <>
                  Dalam poin persen. Contoh: tabel Shopee Perawatan Tubuh 9%, di pesananmu 7,5% → isi 1,5. Berlaku untuk
                  semua kategori XTRA di Simulasi Harga dan halaman Iklan. Bawaan 0 (sama dengan tabel), maks{' '}
                  {MAX_XTRA_DISCOUNT_PCT}.
                  <span className="mt-2 block">
                    <strong>Dari mana selisih ini?</strong> Biasanya dari program Shopee{' '}
                    <strong>Hemat Biaya Layanan s.d. 1,5% dengan Tingkatkan Penggunaan Saldo Iklan</strong>: selama
                    penggunaan saldo iklan minimal {AD_USAGE_MIN_PCT}% dari penjualan, biaya layanan Gratis Ongkir XTRA
                    lebih rendah. Kalau iklan dikurangi di bawah batas itu, selisihnya bisa hilang. Halaman Iklan dan
                    Cek cepat menunjukkan posisimu terhadap batas ini. Cek angkanya di satu pesanan: Seller Centre →
                    Pesanan Saya → Periksa Rincian → Informasi Pembayaran.
                  </span>
                </>
              }
            >
              <DecimalInput
                value={values.xtraDiscountPct}
                onCommit={(v) => set({ xtraDiscountPct: v ?? DEFAULT_PERCENT.xtraDiscountPct })}
                ariaLabel="Selisih tarif Gratis Ongkir XTRA (poin persen)"
                suffix="poin"
                disabled={readOnly}
              />
            </Field>
            {xtraSuggestion && !readOnly ? (
              <XtraDiscountSuggest suggestion={xtraSuggestion} onApply={applyXtraDiscount} />
            ) : (
              appliedXtra !== null && <XtraDiscountSaved pct={appliedXtra} recalculated={false} />
            )}
          </div>

          <p className="mt-4 text-sm text-ink-3">
            Pengaturan retur berlaku untuk <strong>semua bulan</strong> (angka Rekap bulan-bulan lama ikut berubah).
            Harga jual dan HPP yang tersimpan tidak berubah.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => save(values)} disabled={busy || readOnly || !dirty}>
              {busy ? 'Menyimpan…' : 'Simpan pengaturan'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setValues(DEFAULT_PERCENT)
                void save(DEFAULT_PERCENT)
              }}
              disabled={busy || readOnly || isDefault}
            >
              Kembalikan ke bawaan
            </Button>
          </div>

          {/* Pesan di BAWAH tombol, supaya tombol tidak bergeser. */}
          {formError && (
            <div className="mt-4">
              <Alert tone="error">{formError}</Alert>
            </div>
          )}
          {saveError ? <div className="mt-4"><ErrorBox error={saveError} /></div> : null}
          {done && (
            <div className="mt-4">
              <Alert tone="success">Pengaturan tersimpan. Halaman Rekap, Iklan, dan Simulasi memakainya mulai sekarang.</Alert>
            </div>
          )}
        </>
      )}
    </Card>
  )
}

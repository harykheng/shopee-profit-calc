// Kategori produk Shopee: biaya admin dan biaya Gratis Ongkir XTRA per kategori. Fungsi murni + data
// (tanpa Supabase). Satu pilihan kategori mengisi keduanya.
//
// Sumber (Seller Centre → Pusat Edukasi Penjual):
// - Biaya admin: "Rincian Biaya Penjual Shopee per Kategori Produk" (seller.shopee.co.id/edu/article/15965,
//   16-11-2026): tabel penjual Non-Star dan Star/Star+ (tarifnya sama) dan tabel Shopee Mall.
// - Biaya Pembayaran Shopee Mall: "Ketentuan Biaya untuk Penjual Shopee Mall" (article/6756): 1,8% semua
//   kategori, maks Rp50.000 per barang.
// - XTRA: "Kategori Produk Gratis Ongkir XTRA" (seller.shopee.co.id/edu/article/24877), tabel "biaya mulai
//   1 Desember 2026" (Non-Shopee Mall mulai 1 Des 2026, Shopee Mall mulai 1 Jan 2027).
// Kedua tabel digabung per jenis produk; satu sub kategori dipecah kalau tarifnya berbeda antar jenis produk.
// Di halaman Shopee, sub kategori motor/mobil/handphone kadang tertulis di bawah kategori lain (sel tabel
// bergeser); di sini dipakai nama kategori dari tabel XTRA. Kalau Shopee mengubah tarif, buat ulang tabel ini;
// produk yang sudah memilih kategori ikut (yang disimpan hanya kuncinya).
//
// Biaya = harga jual (setelah diskon & voucher yang ditanggung penjual) × persen. XTRA maksimal Rp60.000 per
// barang (ukuran biasa) / Rp80.000 (ukuran khusus); admin tanpa batas.

export const XTRA_RATES_LABEL = 'tarif Shopee mulai 1 Des 2026 (Shopee Mall: mulai 1 Jan 2027)'
/** Jenis penjual (Akun → Pengaturan hitungan): menentukan tabel biaya admin dan Biaya Pembayaran. */
export type SellerType = 'non_mall' | 'mall'
export const SELLER_TYPE_LABEL: Record<SellerType, string> = {
  non_mall: 'Non-Star, Star, atau Star+',
  mall: 'Shopee Mall',
}
export const adminRatesLabel = (seller: SellerType) => `tabel biaya admin Shopee untuk penjual ${SELLER_TYPE_LABEL[seller]}`

/** Biaya Pembayaran Shopee Mall: semua kategori, per barang. */
export const MALL_PAYMENT_PCT = 1.8
export const MALL_PAYMENT_CAP = 50_000
/** Batas biaya XTRA per barang (Rp). */
export const XTRA_CAP = 60_000
export const XTRA_CAP_LARGE = 80_000

/**
 * XTRA kalau kategori belum dipilih atau kategorinya tidak ada di tabel XTRA: seperti kelompok E (9% / 11%),
 * tarif semua sub kategori Perawatan & Kecantikan dan kira-kira tengah tabel. 4% lama kini terlalu rendah.
 */
export const DEFAULT_XTRA_PCT = 9
export const DEFAULT_XTRA_PCT_LARGE = 11

export interface ShopeeCategory {
  /** Kunci tetap yang disimpan di products.xtra_category. */
  key: string
  /** Kategori utama, mis. "Perawatan & Kecantikan". */
  group: string
  /** Sub kategori, mis. "Perawatan Tubuh". */
  sub: string
  /** Biaya admin penjual Non-Star / Star / Star+ (persen). */
  adminPct: number
  /** Biaya admin penjual Shopee Mall (persen). */
  adminPctMall: number
  /** Biaya XTRA ukuran biasa / khusus (persen); null = tidak tercantum di tabel XTRA (pakai bawaan). */
  xtraPct: number | null
  xtraPctLarge: number | null
  /** true = sub kategori ini dipecah karena tarifnya berbeda antar jenis produk. */
  split: boolean
  /** Jenis produk (untuk pencarian, dan nama pilihan kalau `split`). */
  types: string
}

type Row = [
  key: string,
  group: string,
  sub: string,
  adminPct: number,
  adminPctMall: number,
  xtraPct: number | null,
  xtraPctLarge: number | null,
  split: 0 | 1,
  types: string,
]

const ROWS: Row[] = [
  ['aksesoris-fashion-aksesoris-fashion-lainnya', 'Aksesoris Fashion', 'Aksesoris Fashion Lainnya', 9, 10.2, 9, 11, 0, 'Aksesoris Fashion Lainnya'],
  ['aksesoris-fashion-aksesoris-rambut', 'Aksesoris Fashion', 'Aksesoris Rambut', 9, 10.2, 11, 13, 0, 'Bando & Bandana, Ikat Rambut, Pita & Scrunchie, Jepitan & Pin Rambut, Rambut Palsu & Extension, Hiasan Kepala, Tiara & Mahkota Bunga, Aksesoris Rambut Lainnya'],
  ['aksesoris-fashion-aksesoris-tambahan--bros-pin', 'Aksesoris Fashion', 'Aksesoris Tambahan', 9, 7.7, 11, 13, 1, 'Bros & Pin, Bordir, Liontin, Kancing Manset'],
  ['aksesoris-fashion-aksesoris-tambahan--tato-temporer', 'Aksesoris Fashion', 'Aksesoris Tambahan', 9, 9.95, 11, 13, 1, 'Tato Temporer, Sapu Tangan, Aksesoris Tambahan Lainnya'],
  ['aksesoris-fashion-aksesoris-tambahan--masker', 'Aksesoris Fashion', 'Aksesoris Tambahan', 8.25, 10.45, 9.5, 11.5, 1, 'Masker'],
  ['aksesoris-fashion-anting', 'Aksesoris Fashion', 'Anting', 9, 7.7, 11, 13, 0, 'Anting'],
  ['aksesoris-fashion-cincin', 'Aksesoris Fashion', 'Cincin', 9, 7.7, 11, 13, 0, 'Cincin'],
  ['aksesoris-fashion-dasi', 'Aksesoris Fashion', 'Dasi', 9, 10.2, 11, 13, 0, 'Dasi'],
  ['aksesoris-fashion-gelang-kaki', 'Aksesoris Fashion', 'Gelang Kaki', 9, 7.7, 11, 13, 0, 'Gelang Kaki'],
  ['aksesoris-fashion-gelang-tangan-bangle', 'Aksesoris Fashion', 'Gelang Tangan & Bangle', 9, 7.7, 11, 13, 0, 'Gelang Tangan & Bangle'],
  ['aksesoris-fashion-ikat-pinggang', 'Aksesoris Fashion', 'Ikat Pinggang', 9, 10.2, 11, 13, 0, 'Ikat Pinggang'],
  ['aksesoris-fashion-kacamata-aksesoris', 'Aksesoris Fashion', 'Kacamata & Aksesoris', 9, 10.2, 11, 13, 0, 'Kacamata Hitam, Frame & Lensa Kacamata, Tempat Kacamata & Aksesoris, Aksesoris Kacamata Lainnya'],
  ['aksesoris-fashion-kalung', 'Aksesoris Fashion', 'Kalung', 9, 7.7, 11, 13, 0, 'Kalung'],
  ['aksesoris-fashion-logam-mulia', 'Aksesoris Fashion', 'Logam Mulia', 4.25, 3.2, 6.5, 8.5, 0, 'Platinum & Emas, Perak, Berlian, Permata, Logam Mulia Lainnya'],
  ['aksesoris-fashion-perhiasan-berharga', 'Aksesoris Fashion', 'Perhiasan Berharga', 4.25, 3.2, 6.5, 8.5, 0, 'Kalung, Gelang Tangan, Cincin, Anting, Gelang Kaki, Liontin, Bros & Pin, Set Perhiasan, Perhiasan Berharga Lainnya'],
  ['aksesoris-fashion-sarung-tangan', 'Aksesoris Fashion', 'Sarung Tangan', 9, 10.2, 11, 13, 0, 'Sarung Tangan'],
  ['aksesoris-fashion-set-paket-aksesoris', 'Aksesoris Fashion', 'Set & Paket Aksesoris', 9, 7.7, 11, 13, 0, 'Set & Paket Aksesoris'],
  ['aksesoris-fashion-syal-selendang', 'Aksesoris Fashion', 'Syal & Selendang', 9, 10.2, 11, 13, 0, 'Syal & Selendang'],
  ['aksesoris-fashion-topi', 'Aksesoris Fashion', 'Topi', 9, 10.2, 11, 13, 0, 'Topi'],
  ['audio-amplifier-mixer', 'Audio', 'Amplifier & Mixer', 9, 7.2, 8.5, 10.5, 0, 'Amplifier & Mixer'],
  ['audio-audio-lainnya', 'Audio', 'Audio Lainnya', 9, 7.2, 8.5, 10.5, 0, 'Audio Lainnya'],
  ['audio-earphone-headphone-headset', 'Audio', 'Earphone, Headphone, & Headset', 6.75, 7.2, 8.5, 10.5, 0, 'Earphone, Headphone, & Headset'],
  ['audio-kabel-konverter-audio-video', 'Audio', 'Kabel & Konverter Audio & Video', 9, 9.95, null, null, 0, 'Kabel & Konverter Audio & Video'],
  ['audio-media-player', 'Audio', 'Media Player', 9.5, 7.7, 8.5, 10.5, 0, 'MP3 & MP4 Player, CD, DVD, & Blu-ray Player, Voice Recorders, Radio & Pemutar Kaset, Media Player Lainnya'],
  ['audio-mikrofon-aksesoris', 'Audio', 'Mikrofon & Aksesoris', 9, 7.2, 8.5, 10.5, 0, 'Mikrofon & Aksesoris'],
  ['audio-perangkat-audio-speaker', 'Audio', 'Perangkat Audio & Speaker', 9, 7.2, 8.5, 10.5, 0, 'Speaker, Home Theater & Karaoke, AV Receiver, Perangkat Audio & Speaker Lainnya'],
  ['buku-alat-tulis-alat-tulis', 'Buku & Alat Tulis', 'Alat Tulis', 9, 7.2, 9, 11, 0, 'Pulpen & Tinta, Pensil, Penghapus & Tipe X, Spidol, Highlighter, Alat Tulis Lainnya'],
  ['buku-alat-tulis-buku-alat-tulis-lainnya', 'Buku & Alat Tulis', 'Buku & Alat Tulis Lainnya', 10, 11.7, 9.5, 11.5, 0, 'Buku & Alat Tulis Lainnya'],
  ['buku-alat-tulis-buku-tulis-kertas--pembatas-buku', 'Buku & Alat Tulis', 'Buku Tulis & Kertas', 9, 7.2, 9.5, 11.5, 1, 'Pembatas Buku, Sampul Buku, Kertas Termal & Continuous Paper, Kertas Print & Fotocopy, Kertas Binder, Memo & Sticky Notes, Notebook & Notepad, Label & Stiker, Buku Tulis & Kertas Lainnya'],
  ['buku-alat-tulis-buku-tulis-kertas--art-paper-art-board', 'Buku & Alat Tulis', 'Buku Tulis & Kertas', 9, 9.95, 9.5, 11.5, 1, 'Art Paper & Art Board'],
  ['buku-alat-tulis-pembungkus-kado-kemasan--kertas-kado', 'Buku & Alat Tulis', 'Pembungkus Kado & Kemasan', 9, 7.2, 11, 13, 1, 'Kertas Kado, Kotak Kado, Tas Kado, Pita Kado, Kardus, Bungkus Kado Lainnya'],
  ['buku-alat-tulis-pembungkus-kado-kemasan--bubble-wrap', 'Buku & Alat Tulis', 'Pembungkus Kado & Kemasan', 9.5, 7.7, 9, 11, 1, 'Bubble Wrap'],
  ['buku-alat-tulis-perlengkapan-menggambar', 'Buku & Alat Tulis', 'Perlengkapan Menggambar', 10, 11.7, 9, 11, 0, 'Pensil Warna, Krayon & Pastel, Cat Air & Cat Poster, Cat Minyak, Cat Akrilik, Kuas Lukis, Palet Lukis, Kanvas Lukis & Easel, Buku Gambar & Sketsa, Perlengkapan Menggambar Lainnya'],
  ['buku-alat-tulis-perlengkapan-sekolah-kantor--kalkulator', 'Buku & Alat Tulis', 'Perlengkapan Sekolah & Kantor', 9.5, 7.7, 9, 11, 1, 'Kalkulator, Pisau Ukir & Cutter, Tali & Selotip, Lem, Printer Label, Lanyard & Name Tag, Klip Kertas, Push Pin, & Paku Payung, Pembolong Kertas, Gunting, Stempel & Bak Stempel, Stapler & Staples, Kalender, Folder, Organizer Kertas, & Aksesoris'],
  ['buku-alat-tulis-perlengkapan-sekolah-kantor--papan-tulis-papan-jalan', 'Buku & Alat Tulis', 'Perlengkapan Sekolah & Kantor', 9, 7.2, 9, 11, 1, 'Papan Tulis & Papan Jalan, Penggaris, Busur Derajat, & Stensil, Rautan, Tempat Pensil, Perlengkapan Sekolah & Kantor Lainnya'],
  ['buku-alat-tulis-surat-menyurat', 'Buku & Alat Tulis', 'Surat-Menyurat', 9, 7.2, 9, 11, 0, 'Amplop & Angpau, Kartu Pos, Materai & Perangko, Surat-Menyurat Lainnya'],
  ['buku-majalah-buku-majalah-lainnya', 'Buku & Majalah', 'Buku & Majalah Lainnya', 9.5, 7.7, 9.5, 11.5, 0, 'Buku & Majalah Lainnya'],
  ['buku-majalah-buku-bacaan--buku-anak-anak', 'Buku & Majalah', 'Buku Bacaan', 9, 7.2, 9.5, 11.5, 1, 'Buku Anak-Anak, Stiker & Buku Mewarnai, Pertanian, Kehutanan, & Perikanan, Kamus, Sains & Matematika, Kedokteran, Pendidikan, Seni, Desain, & Fotografi, Hobi, Musik, Buku Resep & Masak, Kesehatan, Kebugaran, & Diet, Wisata & Turisme, Parenting & Keluarga, Politik, Hukum, & Ilmu Sosial, Biografi & Memoar, Sejarah & Budaya, Agama & Filsafat, Psikologi & Hubungan, Pengembangan Diri & Karir, Bisnis & Investasi, Komputer & Teknologi, Literatur Klasik, Fantasi, Action, Crime, & Thrillers, Romansa'],
  ['buku-majalah-buku-bacaan--buku-audio', 'Buku & Majalah', 'Buku Bacaan', 9.5, 7.7, 9.5, 11.5, 1, 'Buku Audio, Buku Bacaan Lainnya'],
  ['buku-majalah-buku-bacaan--komik', 'Buku & Majalah', 'Buku Bacaan', 9.5, 7.7, 9, 11, 1, 'Komik'],
  ['buku-majalah-buku-bacaan--buku-bayi', 'Buku & Majalah', 'Buku Bacaan', 8.25, 7.2, 11, 13, 1, 'Buku Bayi'],
  ['buku-majalah-e-book', 'Buku & Majalah', 'E-Book', 9, 7.2, 9, 11, 0, 'E-Book'],
  ['buku-majalah-majalah-koran', 'Buku & Majalah', 'Majalah & Koran', 10, 11.7, 9, 11, 0, 'Bisnis, Gaya Hidup, Remaja, Majalah & Koran Lainnya'],
  ['elektronik-baterai', 'Elektronik', 'Baterai', 9.5, 7.7, 8.5, 10.5, 0, 'Baterai'],
  ['elektronik-elektronik-lainnya', 'Elektronik', 'Elektronik Lainnya', 9, 7.2, 8.5, 10.5, 0, 'Elektronik Lainnya'],
  ['elektronik-kelistrikan', 'Elektronik', 'Kelistrikan', 10, 10.2, 9.5, 11.5, 0, 'Stop Kontak & Sambungan Kabel, Pengaman Stop Kontak, Penghemat Listrik, Bel, Saklar, Alarm, Anti Petir, Kelistrikan Lainnya'],
  ['elektronik-peralatan-listrik-besar--mesin-cuci', 'Elektronik', 'Peralatan Listrik Besar', 6.5, 7.2, 8.5, 10.5, 1, 'Mesin Cuci, Pengering Pakaian, Mesin Cuci & Pengering Lainnya, AC, AC Portable, Kipas Angin, Pendingin Ruangan Lainnya'],
  ['elektronik-peralatan-listrik-besar--pengering-sepatu', 'Elektronik', 'Peralatan Listrik Besar', 9, 7.2, 8.5, 10.5, 1, 'Pengering Sepatu, Penghangat Ruangan, Peralatan Listrik Besar Lainnya'],
  ['elektronik-peralatan-listrik-besar--water-heater', 'Elektronik', 'Peralatan Listrik Besar', 9.5, 7.7, 8.5, 10.5, 1, 'Water Heater'],
  ['elektronik-peralatan-listrik-kecil--telepon-kabel', 'Elektronik', 'Peralatan Listrik Kecil', 9, 7.2, 8.5, 10.5, 1, 'Telepon Kabel, Telepon Wireless, Mesin Fax, Telepon Lainnya, Perlengkapan Listrik Kecil Lainnya'],
  ['elektronik-peralatan-listrik-kecil--mesin-jahit-aksesoris', 'Elektronik', 'Peralatan Listrik Kecil', 6.5, 6.2, 8.5, 10.5, 1, 'Mesin Jahit & Aksesoris, Setrika & Mesin Uap, Purifier, Dehumidifier, Purifier & Humidifier Lainnya'],
  ['elektronik-peralatan-listrik-kecil--foot-bath-spa', 'Elektronik', 'Peralatan Listrik Kecil', 9.5, 10.2, 8.5, 10.5, 1, 'Foot Bath & Spa'],
  ['elektronik-peralatan-listrik-kecil--flosser-elektrik', 'Elektronik', 'Peralatan Listrik Kecil', 9, 7.2, 9, 11, 1, 'Flosser Elektrik'],
  ['elektronik-peralatan-listrik-kecil--penyedot-debu-peralatan-perawatan-lantai', 'Elektronik', 'Peralatan Listrik Kecil', 6.5, 7.2, 8.5, 10.5, 1, 'Penyedot Debu & Peralatan Perawatan Lantai'],
  ['elektronik-perangkat-dapur', 'Elektronik', 'Perangkat Dapur', 6.5, 7.2, 8.5, 10.5, 0, 'Dispenser & Filter Air, Kompor & Regulator Gas, Pemanas Air, Kulkas Wine, Juicer, Blender & Mesin Kacang Kedelai, Mesin Kopi & Aksesoris, Mixer, Dishwashers, Air Fryer, Deep Fryer, Microwave, Oven, Pemanggang Roti, Food Processor & Penggiling Daging, Alat Masak Serbaguna, Panci Presto, Slow Cooker & Mesin Sous Vide, Penanak Nasi, Pembuat Waffle & Crepe, Perebus Telur, Pembuat Roti, Pembuat Takoyaki, Pembuat Dessert, Pembuat Soda, Peralatan Masak Khusus Lainnya, Kulkas, Freezer, Penghisap Asap Dapur, Perangkat Dapur Lainnya'],
  ['elektronik-proyektor-aksesoris', 'Elektronik', 'Proyektor & Aksesoris', 5.25, 4.2, 6.5, 8.5, 0, 'Proyektor & Layar Proyektor, Pointer, Proyektor & Aksesoris Lainnya'],
  ['elektronik-remot-kontrol', 'Elektronik', 'Remot Kontrol', 9, 7.2, 8.5, 10.5, 0, 'Remot Kontrol'],
  ['elektronik-rokok-elektronik-shisha', 'Elektronik', 'Rokok Elektronik & Shisha', 9, 7.2, 8.5, 10.5, 0, 'Pods, Mods, & Hookah, Liquid & Perasa Rokok Elektronik/Shisha, Aksesoris Rokok Elektronik/Shisha, Perlengkapan Rokok Elektronik/Shisha, Rokok Elektronik Lainnya'],
  ['elektronik-tv-aksesoris', 'Elektronik', 'TV & Aksesoris', 6.5, 7.2, 8.5, 10.5, 0, 'TV, Antena TV, TV Box & Receiver TV, Bracket TV, TV & Aksesoris Lainnya'],
  ['fashion-bayi-anak-aksesoris-bayi-anak--ransel', 'Fashion Bayi & Anak', 'Aksesoris Bayi & Anak', 9, 10.2, 9, 11, 1, 'Ransel, Tas Selempang & Bahu, Tas Troli, Dompet, Tas & Koper Lainnya, Jam Tangan, Topi, Kacamata, Aksesoris Rambut, Sarung Tangan, Ikat Pinggang, Kaos Kaki, Syal, Alat Penutup Telinga, Aksesoris Bayi & Anak Lainnya'],
  ['fashion-bayi-anak-aksesoris-bayi-anak--gelang', 'Fashion Bayi & Anak', 'Aksesoris Bayi & Anak', 4.25, 9.95, 5, 7, 1, 'Gelang, Anting, Kalung, Cincin, Perhiasan Lainnya'],
  ['fashion-bayi-anak-aksesoris-bayi-anak--jas-hujan', 'Fashion Bayi & Anak', 'Aksesoris Bayi & Anak', 9, 10.2, 11, 13, 1, 'Jas Hujan, Sepatu Boot Hujan, Perlengkapan Hujan Lainnya'],
  ['fashion-bayi-anak-fashion-bayi-anak-lainnya', 'Fashion Bayi & Anak', 'Fashion Bayi & Anak Lainnya', 9, 10.2, 9, 11, 0, 'Fashion Bayi & Anak Lainnya'],
  ['fashion-bayi-anak-pakaian-anak-laki-laki', 'Fashion Bayi & Anak', 'Pakaian Anak Laki-Laki', 9, 10.2, 9, 11, 0, 'Kostum, Pakaian Dalam, Pakaian Tidur, Baju Renang, Kaos, Kaos Polo, Kemeja, Jaket & Coat Reguler, Outerwear Musim Dingin, Rompi, Sweater & Kardigan, Blazer, Hoodie, Outerwear Lainnya, Jeans, Celana, Celana Pendek, Overall, Jas & Setelan, Pakaian Anak Laki-Laki Lainnya, Atasan Lainnya, Bawahan Lainnya'],
  ['fashion-bayi-anak-pakaian-anak-perempuan', 'Fashion Bayi & Anak', 'Pakaian Anak Perempuan', 9, 10.2, 9, 11, 0, 'Kostum, Pakaian Dalam, Baju Tidur, Baju Renang, Kaos, Kaos Polo, Kemeja & Blouse, Jaket & Coat Reguler, Outerwear Musim Dingin, Rompi, Sweater & Kardigan, Blazer, Hoodie, Outerwear Lainnya, Jeans, Celana Panjang, Celana Pendek, Rok, Legging, Romper, Jumpsuit & Overall, Dress, Jas & Setelan, Pakaian Anak Perempuan Lainnya, Atasan Lainnya, Bawahan Lainnya'],
  ['fashion-bayi-anak-pakaian-bayi', 'Fashion Bayi & Anak', 'Pakaian Bayi', 9, 10.2, 9, 11, 0, 'Outerwear Reguler, Outerwear Musim Dingin, Dress, Celana Panjang & Legging, Celana Pendek, Rok, Bawahan Lainnya, Baju Tidur, Atasan, Bodysuit & Jumper, Set, Baju Renang, Pakaian Bayi Lainnya'],
  ['fashion-bayi-anak-sepatu-anak-laki-laki', 'Fashion Bayi & Anak', 'Sepatu Anak Laki-Laki', 9, 10.2, 9, 11, 0, 'Sepatu Boot, Sandal, Sepatu Sneaker, Flip Flop, Sepatu Formal, Loafers, Sepatu Anak Laki-Laki Lainnya'],
  ['fashion-bayi-anak-sepatu-anak-perempuan', 'Fashion Bayi & Anak', 'Sepatu Anak Perempuan', 9, 10.2, 9, 11, 0, 'Sepatu Boot, Sandal, Sepatu Sneaker, Loafers, Flip Flop, Flats, Sepatu Anak Perempuan Lainnya'],
  ['fashion-bayi-anak-sepatu-bayi', 'Fashion Bayi & Anak', 'Sepatu Bayi', 9, 10.2, 9, 11, 0, 'Sepatu Bayi'],
  ['fashion-muslim-fashion-muslim-lainnya', 'Fashion Muslim', 'Fashion Muslim Lainnya', 8.25, 9.95, 9, 11, 0, 'Fashion Muslim Lainnya'],
  ['fashion-muslim-mukena-perlengkapan-sholat', 'Fashion Muslim', 'Mukena & Perlengkapan Sholat', 8.25, 9.95, 9, 11, 0, 'Set Perlengkapan Sholat, Sajadah, Peci, Songkok & Kopiah, Mukena, Mukena Travel, Mukena & Perlengkapan Sholat Lainnya'],
  ['fashion-muslim-outerwear', 'Fashion Muslim', 'Outerwear', 8.25, 9.95, 9, 11, 0, 'Rompi, Jaket, Mantel, Cardigan, Outerwear Lainnya'],
  ['fashion-muslim-pakaian-muslim-anak', 'Fashion Muslim', 'Pakaian Muslim Anak', 8.25, 9.95, 9, 11, 0, 'Mukena, Hijab, Pakaian & Set Muslim, Pakaian Muslim Anak Perempuan Lainnya, Pakaian Muslim Anak Laki-Laki, Pakaian Muslim Anak Lainnya'],
  ['fashion-muslim-pakaian-muslim-pria', 'Fashion Muslim', 'Pakaian Muslim Pria', 8.25, 9.95, 9, 11, 0, 'Atasan, Gamis Pria, Celana, Sarung, Baju Melayu, Pakaian Muslim Pria Lainnya'],
  ['fashion-muslim-pakaian-muslim-wanita--khimar', 'Fashion Muslim', 'Pakaian Muslim Wanita', 8.25, 9.95, 9, 11, 1, 'Khimar, Hijab Instan, Hijab Segi Empat, Pashmina, Ciput, Pin Hijab, Hijab Lainnya, Aksesoris Hijab Lainnya, Kaos Kaki, Handsock, Aksesoris Lainnya, Tunik, Kemeja, Blus, & Inner, Atasan Menyusui, Atasan Muslim Lainnya, Gamis, Abaya, Dress Menyusui, Kaftan, Baju Kelelawar, Baju Kurung, Set Baju Muslim, Jumpsuit, Dress Lainnya, Rok, Celana Panjang, Legging, Celana Palazzo, Bawahan Lainnya, Pakaian Muslim Wanita Lainnya'],
  ['fashion-muslim-pakaian-muslim-wanita--baju-olahraga-muslim', 'Fashion Muslim', 'Pakaian Muslim Wanita', 10, 11.7, 9, 11, 1, 'Baju Olahraga Muslim, Baju Renang Muslim'],
  ['fashion-muslim-set', 'Fashion Muslim', 'Set', 8.25, 9.95, 9, 11, 0, 'Set'],
  ['gaming-konsol-aksesoris-konsol', 'Gaming & Konsol', 'Aksesoris Konsol', 9, 7.2, 8.5, 10.5, 0, 'Aksesoris Konsol'],
  ['gaming-konsol-gaming-konsol-lainnya', 'Gaming & Konsol', 'Gaming & Konsol Lainnya', 9, 7.2, 8.5, 10.5, 0, 'Gaming & Konsol Lainnya'],
  ['gaming-konsol-konsol-game', 'Gaming & Konsol', 'Konsol Game', 9.5, 7.7, 8.5, 10.5, 0, 'Playstation, Xbox, Wii, Nintendo 3DS & DS, Gameboy, Switch, PS Vita, PSP, Konsol Game Lainnya'],
  ['gaming-konsol-video-game', 'Gaming & Konsol', 'Video Game', 9.5, 7.7, 8.5, 10.5, 0, 'Playstation, Xbox, Wii, Nintendo 3DS & DS, Gameboy, Switch, PS Vita, PSP, Game PC, Video Game Lainnya'],
  ['handphone-aksesoris-aksesoris--tongsis', 'Handphone & Aksesoris', 'Aksesoris', 10, 10.2, 8.5, 10.5, 1, 'Tongsis, Tomsis, Flash & Lampu Selfie Handphone, Aksesoris Selfie Lainnya, Lensa Tambahan Handphone, Lazypod, Phone Holder, Tali & Gantungan Handphone, Pouch Handphone, Aksesoris Lainnya, Casing, Penggulung, & Pengikat Kabel, Travel Adaptor, Kabel & Adaptor Handphone, Charger, Charger Docking, Kabel, Charger & Adaptor Lainnya, Casing & Skin Tablet, Casing & Skin Handphone, Pelindung Layar Handphone, Casing & Skin Lainnya, Casing & Skin Earphone'],
  ['handphone-aksesoris-aksesoris--aksesoris-perangkat-wearable', 'Handphone & Aksesoris', 'Aksesoris', 9.5, 7.7, 8.5, 10.5, 1, 'Aksesoris Perangkat Wearable, Kipas USB, Stylus, Baterai, Powerbank, Powercase, Powerbank & Baterai Lainnya'],
  ['handphone-aksesoris-aksesoris--alat-casting', 'Handphone & Aksesoris', 'Aksesoris', 9, 7.2, 8.5, 10.5, 1, 'Alat Casting, Kartu Memori'],
  ['handphone-aksesoris-aksesoris--modem', 'Handphone & Aksesoris', 'Aksesoris', 6.75, 7.7, 8.5, 10.5, 1, 'Modem, USB & Lampu Handphone'],
  ['handphone-aksesoris-handphone', 'Handphone & Aksesoris', 'Handphone', 5.25, 4.7, 1.5, 3.5, 0, 'Handphone'],
  ['handphone-aksesoris-handphone-aksesoris-lainnya', 'Handphone & Aksesoris', 'Handphone & Aksesoris Lainnya', 10, 10.2, 8.5, 10.5, 0, 'Handphone & Aksesoris Lainnya'],
  ['handphone-aksesoris-kartu-perdana', 'Handphone & Aksesoris', 'Kartu Perdana', 9, 7.2, 8.5, 10.5, 0, 'Kartu Perdana'],
  ['handphone-aksesoris-perangkat-wearable--pelacak-gps', 'Handphone & Aksesoris', 'Perangkat Wearable', 9.5, 9.95, 8.5, 10.5, 1, 'Pelacak GPS, Perangkat Wearable Lainnya'],
  ['handphone-aksesoris-perangkat-wearable--perangkat-vr', 'Handphone & Aksesoris', 'Perangkat Wearable', 10, 10.2, 8.5, 10.5, 1, 'Perangkat VR'],
  ['handphone-aksesoris-perangkat-wearable--smartwatch-fitness-tracker', 'Handphone & Aksesoris', 'Perangkat Wearable', 9.5, 7.7, 8.5, 10.5, 1, 'Smartwatch & Fitness Tracker'],
  ['handphone-aksesoris-tablet', 'Handphone & Aksesoris', 'Tablet', 5.25, 4.7, 1.5, 3.5, 0, 'Tablet'],
  ['handphone-aksesoris-walkie-talkie', 'Handphone & Aksesoris', 'Walkie Talkie', 9, 7.2, 8.5, 10.5, 0, 'Walkie Talkie'],
  ['hewan-peliharaan-aksesoris-hewan-peliharaan', 'Hewan Peliharaan', 'Aksesoris Hewan Peliharaan', 9.5, 7.7, 11, 13, 0, 'Mangkuk & Feeder, Perlengkapan Travelling, Kalung, Tali, Harness & Brangus, Stick & Chaser, Chew, Tulang & Bola, Frisbee, Mainan Anjing & Kucing Lainnya, Mainan Hewan Peliharaan Kecil, Mainan Burung, Mainan Lainnya, Tempat Tidur & Matras, Rumah, Habitat & Aksesoris, Kandang & Crate, Scratching Pad & Post, Kebutuhan Akuarium, Furniture Hewan Lainnya, Aksesoris Hewan Peliharaan Lainnya'],
  ['hewan-peliharaan-grooming-hewan', 'Hewan Peliharaan', 'Grooming Hewan', 9.5, 7.7, 11, 13, 0, 'Perawatan Rambut, Perawatan Mulut, Perawatan Kuku, Grooming Hewan Lainnya'],
  ['hewan-peliharaan-hewan-peliharaan-lainnya', 'Hewan Peliharaan', 'Hewan Peliharaan Lainnya', 9.5, 7.7, 9, 11, 0, 'Hewan Peliharaan Lainnya'],
  ['hewan-peliharaan-litter-toilet', 'Hewan Peliharaan', 'Litter & Toilet', 9.5, 7.7, 11, 13, 0, 'Litter Box Kucing, Tempat Tidur & Litter Hewan Peliharaan Kecil, Popok, Training Pad & Tray Anjing, Plastik & Sekop Kotoran, Litter & Toilet Lainnya'],
  ['hewan-peliharaan-makanan-hewan', 'Hewan Peliharaan', 'Makanan Hewan', 9.5, 7.7, 11, 13, 0, 'Makanan Anjing, Cemilan Anjing, Makanan Kucing, Snack Kucing, Makanan Hewan Peliharaan Kecil, Snack Hewan Peliharaan Kecil, Makanan Hewan Air, Pakan Burung, Makanan Reptil, Makanan Hewan Lainnya'],
  ['hewan-peliharaan-pakaian-aksesoris-hewan', 'Hewan Peliharaan', 'Pakaian & Aksesoris Hewan', 9.5, 7.7, 11, 13, 0, 'Pakaian Hewan, Perlengkapan Hujan, Sepatu Boot, Kaos Kaki & Pelindung Kaki Hewan, Aksesoris Leher, Kacamata, Aksesoris Rambut, Topi, Pakaian & Aksesoris Hewan Lainnya'],
  ['hewan-peliharaan-perawatan-kesehatan-hewan', 'Hewan Peliharaan', 'Perawatan Kesehatan Hewan', 9.5, 7.7, 11, 13, 0, 'Anti Kutu, Obat, Perawatan Kesehatan Hewan Lainnya, Vitamin & Suplemen'],
  ['hobi-koleksi-alat-aksesoris-musik', 'Hobi & Koleksi', 'Alat & Aksesoris Musik', 9.5, 7.7, 9, 11, 0, 'Keyboard & Piano, Alat Musik Perkusi, Alat Musik Tiup, Ukulele, Gitar & Gitar Bass, Aksesoris Musik, Alat & Aksesoris Musik Lainnnya, Alat Musik Petik Lainnya'],
  ['hobi-koleksi-album-foto', 'Hobi & Koleksi', 'Album Foto', 9.5, 7.7, 9, 11, 0, 'Album Foto'],
  ['hobi-koleksi-cd-dvd-bluray', 'Hobi & Koleksi', 'CD, DVD & Bluray', 9.5, 7.7, 11, 13, 0, 'CD, DVD & Bluray'],
  ['hobi-koleksi-hobi-koleksi-lainnya', 'Hobi & Koleksi', 'Hobi & Koleksi Lainnya', 9.5, 7.7, 9, 11, 0, 'Hobi & Koleksi Lainnya'],
  ['hobi-koleksi-koleksi', 'Hobi & Koleksi', 'Koleksi', 9.5, 7.7, 11, 13, 0, 'Action Figure, Patung, Mecha Model & Diecast, Vehicle Model & Diecast, Batu Akik & Alam, Koleksi Penggemar, Koleksi Olahraga, Koleksi Anime & Manga, Koin & Uang Kertas, Koleksi Lainnya'],
  ['hobi-koleksi-mainan-games', 'Hobi & Koleksi', 'Mainan & Games', 9.5, 7.7, 11, 13, 0, 'Dadu, Board Game & Mainan Kartu, Mainan Sulap, Mainan Prank, Kubus Rubik, Gangsing, Kendama, Yo-yo, Mainan & Aksesoris Remote Control, Mainan Kapsul, Mainan & Games Lainnya'],
  ['hobi-koleksi-perlengkapan-menjahit', 'Hobi & Koleksi', 'Perlengkapan Menjahit', 9.5, 7.7, 9.5, 11.5, 0, 'Perlengkapan Menjahit'],
  ['hobi-koleksi-piringan-hitam', 'Hobi & Koleksi', 'Piringan Hitam', 9.5, 7.7, 11, 13, 0, 'Piringan Hitam'],
  ['hobi-koleksi-souvenir-hadiah', 'Hobi & Koleksi', 'Souvenir & Hadiah', 9, 10.45, 11, 13, 0, 'Kipas Tangan, Gantungan Kunci, Celengan, Magnet Kulkas, Souvenir Lainnya'],
  ['ibu-bayi-ibu-bayi-lainnya', 'Ibu & Bayi', 'Ibu & Bayi Lainnya', 8.25, 10.2, 9, 11, 0, 'Ibu & Bayi Lainnya'],
  ['ibu-bayi-kamar-bayi', 'Ibu & Bayi', 'Kamar Bayi', 8.25, 10.2, 9, 11, 0, 'Boks & Matras Tidur Bayi, Ayunan Bayi, Baby Walker, Selimut & Bedong, Bantal & Guling, Sprei, Tempat Penyimpanan, Kamar Bayi Lainnya, Matras & Sprei Lainnya'],
  ['ibu-bayi-keamanan-bayi', 'Ibu & Bayi', 'Keamanan Bayi', 9.5, 10.2, 9, 11, 0, 'Baby Monitor, Kelambu, Bumper, Rail, & Guard, Pelindung Sudut, Pintu & Pagar Bayi, Pengaman Laci & Lemari, Alat Keamanan Bayi Lainnya'],
  ['ibu-bayi-kesehatan-bayi--perawatan-hidung-pernafasan', 'Ibu & Bayi', 'Kesehatan Bayi', 8.25, 7.2, 9, 11, 1, 'Perawatan Hidung & Pernafasan, Baby Lotion & Cream, Minyak, Bedak, Perawatan Mulut Bayi, Sun Care Bayi, Kesehatan Bayi Lainnya, Perawatan Kulit Bayi Lainnya'],
  ['ibu-bayi-kesehatan-bayi--vitamin-suplemen-bayi', 'Ibu & Bayi', 'Kesehatan Bayi', 6.5, 7.2, 9, 11, 1, 'Vitamin & Suplemen Bayi'],
  ['ibu-bayi-kesehatan-kehamilan', 'Ibu & Bayi', 'Kesehatan Kehamilan', 9.5, 10.2, 9, 11, 0, 'Susu Ibu Hamil, Vitamin & Suplemen Ibu Hamil, Pelembab & Cream, Kesehatan Kehamilan Lainnya'],
  ['ibu-bayi-mainan--mainan-playmat-bayi', 'Ibu & Bayi', 'Mainan', 8.25, 10.2, 11, 13, 1, 'Mainan & Playmat Bayi, Pagar Mainan Bayi, Mainan Saat Mandi, Crib Mobile & Rattle, Gigitan Bayi, Boneka & Aksesoris, Rumah Boneka & Aksesoris, Mainan Boneka, Mainan Peran, Kendaraan Mainan, Sepeda, Skuter, & Ride-On, Tenda Mainan, Terowongan Mainan, & Ball Pit, Kolam, Pelampung, & Mainan Pasir, Mainan Olahraga, Mainan Terbang, Layang-layang, & Kincir Angin, Pistol Mainan, Mainan Matematika, Mainan Ilmu Pengetahuan Alam & Teknologi, Shape Sorter, Mainan Musik, Mainan Tablet & Komputer, Seni & Kerajinan, Kartu Edukasi Anak, Poster Edukatif, Mainan Robot, Mainan Lainnya, Mainan Bayi & Anak Lainnya, Mainan Outdoor Lainnya, Mainan Edukatif Lainnya, Boneka & Mainan Boneka Lainnya'],
  ['ibu-bayi-mainan--mainan-balok', 'Ibu & Bayi', 'Mainan', 9.5, 7.7, 11, 13, 1, 'Mainan Balok, Puzzle, Mainan Slime & Squishy'],
  ['ibu-bayi-mainan--inflatable-perosotan', 'Ibu & Bayi', 'Mainan', 10, 11.7, 11, 13, 1, 'Inflatable & Perosotan'],
  ['ibu-bayi-perlengkapan-ibu-hamil', 'Ibu & Bayi', 'Perlengkapan Ibu Hamil', 9.5, 10.2, 9, 11, 0, 'Penyangga Perut, Bantal Ibu Hamil, Perlengkapan Ibu Hamil Lainnya'],
  ['ibu-bayi-perlengkapan-makan-bayi--kursi-makan-bayi', 'Ibu & Bayi', 'Perlengkapan Makan Bayi', 8.25, 10.2, 9, 11, 1, 'Kursi Makan Bayi, Celemek Bayi, Dot Bayi, Food Processor, Gelas Bayi, Peralatan Makan Bayi, Tempat Makan Bayi, Peralatan Makan Lainnya, Perlengkapan Makan Bayi Lainnya, Tas Pendingin Botol Susu, Botol Susu & Aksesoris, Penghangat Botol, Sterilizer, Perlengkapan Botol Susu Lainnya'],
  ['ibu-bayi-perlengkapan-makan-bayi--pompa-asi-aksesoris', 'Ibu & Bayi', 'Perlengkapan Makan Bayi', 9.5, 10.2, 9, 11, 1, 'Pompa ASI & Aksesoris, Breast Pad, Shell, & Shield, Apron Menyusui, Kantong ASI, Perlengkapan Menyusui Lainnya'],
  ['ibu-bayi-perlengkapan-makan-bayi--pembersih-botol-susu', 'Ibu & Bayi', 'Perlengkapan Makan Bayi', 8.25, 9.95, 9, 11, 1, 'Pembersih Botol Susu'],
  ['ibu-bayi-perlengkapan-mandi--bak-mandi-dudukan', 'Ibu & Bayi', 'Perlengkapan Mandi', 8.25, 10.2, 9, 11, 1, 'Bak Mandi & Dudukan, Jas Mandi, Handuk, & Lap Mandi, Penutup Rambut, Alat & Aksesoris Mandi, Perlengkapan Mandi Lainnya'],
  ['ibu-bayi-perlengkapan-mandi--perawatan-rambut-sabun-mandi', 'Ibu & Bayi', 'Perlengkapan Mandi', 8.25, 7.2, 9, 11, 1, 'Perawatan Rambut & Sabun Mandi, Parfum Bayi, Tisu, Detergen Pakaian Bayi'],
  ['ibu-bayi-perlengkapan-mandi--alat-perawatan-bayi', 'Ibu & Bayi', 'Perlengkapan Mandi', 8.25, 7.7, 9, 11, 1, 'Alat Perawatan Bayi'],
  ['ibu-bayi-perlengkapan-travelling-bayi', 'Ibu & Bayi', 'Perlengkapan Travelling Bayi', 9.5, 10.2, 9, 11, 0, 'Gendongan Bayi, Stroller & Perlengkapan Travelling, Aksesoris Stroller, Dudukan Mobil & Motor, Aksesoris Dudukan Mobil & Motor, Tas Perlengkapan Bayi, Sabuk Pengaman Anak, Perlengkapan Travelling Bayi Lainnya'],
  ['ibu-bayi-popok-pispot--perlak', 'Ibu & Bayi', 'Popok & Pispot', 9, 9.95, 9, 11, 1, 'Perlak, Pispot, Popok & Pispot Lainnya'],
  ['ibu-bayi-popok-pispot--popok-sekali-pakai', 'Ibu & Bayi', 'Popok & Pispot', 9, 7.2, 9, 11, 1, 'Popok Sekali Pakai, Popok Kain & Aksesoris'],
  ['ibu-bayi-set-paket-hadiah', 'Ibu & Bayi', 'Set & Paket Hadiah', 8.25, 10.2, 9, 11, 0, 'Set & Paket Hadiah'],
  ['ibu-bayi-susu-formula-makanan-bayi', 'Ibu & Bayi', 'Susu Formula & Makanan Bayi', 6.75, 7.7, 9, 11, 0, 'Susu Formula, Bubur & Sereal Bayi, Camilan Bayi, Susu Formula & Makanan Bayi Lainnya'],
  ['jam-tangan-aksesoris-jam-tangan', 'Jam Tangan', 'Aksesoris Jam Tangan', 9, 10.2, 11, 13, 0, 'Strap, Alat Servis Jam Tangan, Pengait Jam Tangan, Baterai Jam Tangan, Kotak Jam Tangan, Aksesoris Jam Tangan lainnya'],
  ['jam-tangan-jam-tangan-couple', 'Jam Tangan', 'Jam Tangan Couple', 9, 10.2, 11, 13, 0, 'Jam Tangan Couple'],
  ['jam-tangan-jam-tangan-lainnya', 'Jam Tangan', 'Jam Tangan Lainnya', 9, 10.2, 11, 13, 0, 'Jam Tangan Lainnya'],
  ['jam-tangan-jam-tangan-pria', 'Jam Tangan', 'Jam Tangan Pria', 9, 10.2, 11, 13, 0, 'Jam Tangan Pria'],
  ['jam-tangan-jam-tangan-wanita', 'Jam Tangan', 'Jam Tangan Wanita', 9, 10.2, 11, 13, 0, 'Jam Tangan Wanita'],
  ['kamera-drone-aksesoris-drone', 'Kamera & Drone', 'Aksesoris Drone', 6.5, 7.2, 8.5, 10.5, 0, 'Aksesoris Drone'],
  ['kamera-drone-aksesoris-kamera--lighting-perlengkapan-studio-foto', 'Kamera & Drone', 'Aksesoris Kamera', 9.5, 10.2, 8.5, 10.5, 1, 'Lighting & Perlengkapan Studio Foto, Roll Film & Kertas Foto, Printer Foto, Charger Baterai, Baterai & Battery Grip, Tripod, Monopod, & Aksesoris, Aksesoris Kamera Lainnya, Gimbal & Stabilizer'],
  ['kamera-drone-aksesoris-kamera--flash', 'Kamera & Drone', 'Aksesoris Kamera', 6.5, 10.2, 8.5, 10.5, 1, 'Flash, Flash Trigger, Flash Diffuser, Aksesoris Flash Lainnya, Tas & Casing Kamera'],
  ['kamera-drone-aksesoris-lensa', 'Kamera & Drone', 'Aksesoris Lensa', 6.5, 7.2, 8.5, 10.5, 0, 'Mount & Adaptor Lensa, Cap Lensa, Filter Lensa, Hood Lensa, Aksesoris Lensa Lainnya'],
  ['kamera-drone-drone', 'Kamera & Drone', 'Drone', 6.5, 7.2, 8.5, 10.5, 0, 'Drone'],
  ['kamera-drone-kamera', 'Kamera & Drone', 'Kamera', 6.5, 7.2, 5, 7, 0, 'Kamera Pocket, Kamera Mirrorless, Kamera Action, Camcorder, Kamera Instan, Kamera Analog, DSLR, Kamera Lainnya'],
  ['kamera-drone-kamera-drone-lainnya', 'Kamera & Drone', 'Kamera & Drone Lainnya', 9.5, 10.2, 8.5, 10.5, 0, 'Kamera & Drone Lainnya'],
  ['kamera-drone-kamera-keamanan', 'Kamera & Drone', 'Kamera Keamanan', 9.5, 7.7, 8.5, 10.5, 0, 'Kamera CCTV, DVR, Kamera Dummy, Kamera Pengintai, Kamera Keamanan Lainnya'],
  ['kamera-drone-lensa', 'Kamera & Drone', 'Lensa', 6.5, 7.2, 8.5, 10.5, 0, 'Lensa'],
  ['kamera-drone-perawatan-kamera', 'Kamera & Drone', 'Perawatan Kamera', 9.5, 7.7, 8.5, 10.5, 0, 'Dry Box & Cabinet, Cleaning Kit, Silica Gel, Blower, Lenspen & Brush, Perawatan Kamera Lainnya'],
  ['kesehatan-kesehatan-lainnya', 'Kesehatan', 'Kesehatan Lainnya', 9, 7.2, 9, 11, 0, 'Kesehatan Lainnya'],
  ['kesehatan-kesehatan-seksual', 'Kesehatan', 'Kesehatan Seksual', 9, 7.7, 8.5, 10.5, 0, 'Kondom, Pelumas, Penunjang Performa, Kesehatan Seksual Lainnya'],
  ['kesehatan-obat-obatan-alat-kesehatan--obat-bebas-otc', 'Kesehatan', 'Obat-obatan & Alat Kesehatan', 9.5, 7.7, 9, 11, 1, 'Obat Bebas (OTC), Obat Tradisional, Timbangan & Alat Ukur Kadar Lemak, Stetoskop, Obat Pereda Nyeri, Alat Laboratorium, Sarung Tangan & Masker Medis, Alat Medis Lainnya, Plester & Perban, Alat P3K, Salep & Krim, Antiseptik & Disinfektan, P3K Lainnya, Obat Resep'],
  ['kesehatan-obat-obatan-alat-kesehatan--alat-ukur-tekanan-darah', 'Kesehatan', 'Obat-obatan & Alat Kesehatan', 9, 7.2, 9, 11, 1, 'Alat Ukur Tekanan Darah, Alat Ukur Gula Darah, Oximeter, Termometer, Alat Tes & Monitor Lainnya, Alat Bantu Jalan, Kursi Roda, Alat Penopang Tubuh, Alat Bantu Dengar, Alat Bantu Cedera & Disabilitas Lainnya, Perawatan Hidung & Pernafasan'],
  ['kesehatan-perawatan-diri--anti-nyamuk-serangga', 'Kesehatan', 'Perawatan Diri', 9, 7.2, 9, 11, 1, 'Anti Nyamuk & Serangga, Sikat Gigi, Sikat Gigi Elektrik, Pasta Gigi, Dental Floss, Obat Kumur, Perawatan Gigi Palsu, Pemutih Gigi, Alat Ortodontik, Kesehatan Mulut Lainnya, Menstrual Cup, Pembersih Kewanitaan, Cream Kewanitaan, Kewanitaan Lainnya, Perawatan Diri Lainnya'],
  ['kesehatan-perawatan-diri--pembalut-panty-liner', 'Kesehatan', 'Perawatan Diri', 9, 9.95, 9, 11, 1, 'Pembalut & Panty Liner, Tampon, Tes Kehamilan & Kesuburan'],
  ['kesehatan-perawatan-diri--alat-pijat-terapi', 'Kesehatan', 'Perawatan Diri', 9.5, 7.7, 9, 11, 1, 'Alat Pijat & Terapi, Perawatan Telinga'],
  ['kesehatan-perawatan-diri--popok-dewasa', 'Kesehatan', 'Perawatan Diri', 9.5, 7.7, 8.5, 10.5, 1, 'Popok Dewasa, Cairan Lensa & Obat Tetes Mata'],
  ['kesehatan-perawatan-diri--lensa-kontak', 'Kesehatan', 'Perawatan Diri', 9, 7.7, 11, 13, 1, 'Lensa Kontak, Kesehatan Mata Lainnya'],
  ['kesehatan-perawatan-diri--hand-sanitizer', 'Kesehatan', 'Perawatan Diri', 10, 10.2, 9, 11, 1, 'Hand Sanitizer'],
  ['kesehatan-suplemen-makanan', 'Kesehatan', 'Suplemen Makanan', 9, 7.2, 9, 11, 0, 'Diet & Detoks, Suplemen Kecantikan, Kebugaran, Kesejahteraan, Suplemen Makanan Lainnya'],
  ['komputer-aksesoris-aksesoris-desktop-laptop--usb-hub-card-reader', 'Komputer & Aksesoris', 'Aksesoris Desktop & Laptop', 6.75, 10.2, 8.5, 10.5, 1, 'USB HUB & Card Reader, Webcam, Pelindung Laptop & Skin Laptop, Cooling Pad, Meja & Stand Laptop, Pelindung Keyboard & Trackpad, Baterai Laptop, Charger & Adaptor Laptop, Perangkat Video Conference, Aksesoris Desktop & Laptop Lainnya'],
  ['komputer-aksesoris-aksesoris-desktop-laptop--mouse-pad', 'Komputer & Aksesoris', 'Aksesoris Desktop & Laptop', 6.75, 7.2, 8.5, 10.5, 1, 'Mouse Pad'],
  ['komputer-aksesoris-desktop', 'Komputer & Aksesoris', 'Desktop', 5.25, 4.2, 1.5, 3.5, 0, 'PC Desktop, PC Mini, Server PC, All-in-One Desktop, Desktop Lainnya'],
  ['komputer-aksesoris-keyboard-mouse', 'Komputer & Aksesoris', 'Keyboard & Mouse', 6.75, 7.2, 8.5, 10.5, 0, 'Mouse, Keyboard, Drawing Tablet, Keyboard & Mouse Lainnya'],
  ['komputer-aksesoris-komponen-desktop-laptop--fan-heatsink', 'Komputer & Aksesoris', 'Komponen Desktop & Laptop', 5.25, 4.2, 5, 7, 1, 'Fan & Heatsink, Processor, Motherboard, VGA Card, Thermal Paste, Power Supply, Memory RAM, UPS & Stabilizer, Casing Komputer, Optical Drive, Komponen Desktop & Laptop Lainnya'],
  ['komputer-aksesoris-komponen-desktop-laptop--sound-card', 'Komputer & Aksesoris', 'Komponen Desktop & Laptop', 6.5, 4.7, 8.5, 10.5, 1, 'Sound Card'],
  ['komputer-aksesoris-komponen-network', 'Komputer & Aksesoris', 'Komponen Network', 6.75, 7.7, 8.5, 10.5, 0, 'Modem & Router Wireless, Repeater, Wireless Adapter & Kartu Network, Powerline Adapter, Switch Internet & PoE, Kabel Network & Konektor, KVM Switch, Print Server, Komponen Network Lainnya'],
  ['komputer-aksesoris-komputer-aksesoris-lainnya', 'Komputer & Aksesoris', 'Komputer & Aksesoris Lainnya', 6.75, 10.2, 8.5, 10.5, 0, 'Komputer & Aksesoris Lainnya'],
  ['komputer-aksesoris-laptop', 'Komputer & Aksesoris', 'Laptop', 5.25, 4.2, 1.5, 3.5, 0, 'Laptop'],
  ['komputer-aksesoris-monitor', 'Komputer & Aksesoris', 'Monitor', 5.25, 4.2, 1.5, 3.5, 0, 'Monitor'],
  ['komputer-aksesoris-penyimpanan-data', 'Komputer & Aksesoris', 'Penyimpanan Data', 5.25, 4.2, 6.5, 8.5, 0, 'SSD, Hard Disk, Network Attached Storage (NAS), Flashdisk & Flashdisk OTG, Casing Hard Disk & Docking, Compact Disc (CD), Penyimpanan Data Lainnya'],
  ['komputer-aksesoris-peralatan-kantor', 'Komputer & Aksesoris', 'Peralatan Kantor', 5.25, 4.2, 6.5, 8.5, 0, 'Mesin Ketik, Mesin Absensi, Penghancur Kertas, Penghitung Uang, Peralatan Kantor Lainnya'],
  ['komputer-aksesoris-printer-scanner', 'Komputer & Aksesoris', 'Printer & Scanner', 5.25, 4.2, 5, 7, 0, 'Printer, Scanner & Mesin Fotokopi, Printer Thermal & Barcode, Tinta Printer, 3D Printer, Printer & Scanner Lainnya'],
  ['komputer-aksesoris-software', 'Komputer & Aksesoris', 'Software', 6.75, 10.2, 8.5, 10.5, 0, 'Software'],
  ['koper-tas-travel-aksesoris-travel', 'Koper & Tas Travel', 'Aksesoris Travel', 9, 10.2, 11, 13, 0, 'Passport Cover, Organizer Travel, Pelindung & Sarung Koper, Tag Koper, Strap Koper, Gembok Koper, Timbangan Koper, Bantal Leher & Penutup Mata, Botol & Wadah Isi Ulang, Aksesoris Travel Lainnya'],
  ['koper-tas-travel-koper', 'Koper & Tas Travel', 'Koper', 9, 10.2, 11, 13, 0, 'Koper'],
  ['koper-tas-travel-koper-tas-travel-lainnya', 'Koper & Tas Travel', 'Koper & Tas Travel Lainnya', 9, 10.2, 11, 13, 0, 'Koper & Tas Travel Lainnya'],
  ['koper-tas-travel-tas-travel--tas-serut', 'Koper & Tas Travel', 'Tas Travel', 9, 10.2, 11, 13, 1, 'Tas Serut, Tas Lipat, Tas Travel Lainnya'],
  ['koper-tas-travel-tas-travel--tas-duffel', 'Koper & Tas Travel', 'Tas Travel', 10, 11.7, 11, 13, 1, 'Tas Duffel'],
  ['makanan-minuman-bahan-baking', 'Makanan & Minuman', 'Bahan Baking', 6.75, 6.2, 9.5, 11.5, 0, 'Tepung Premix Instan, Tepung, Penyedap Kue, Baking Powder & Soda Kue, Bahan Baking Lainnya, Pewarna Makanan, Bahan Dekorasi Kue'],
  ['makanan-minuman-bahan-pokok--biji-bijian-kacang-kacangan', 'Makanan & Minuman', 'Bahan Pokok', 6.75, 6.2, null, null, 1, 'Biji-bijian & Kacang-kacangan, Seafood Kering, Makanan Herbal & Tradisional, Mie, Beras, Pasta, Acar Sayuran, Makanan Kering Lainnya, Bahan Pokok Lainnya'],
  ['makanan-minuman-bahan-pokok--buah-kaleng', 'Makanan & Minuman', 'Bahan Pokok', 9.5, 10.2, null, null, 1, 'Buah Kaleng, Daging Kaleng, Seafood Kaleng, Sayur Kaleng, Sup Kaleng, Makanan Kaleng Lainnya'],
  ['makanan-minuman-kebutuhan-memasak--minyak', 'Makanan & Minuman', 'Kebutuhan Memasak', 6.75, 6.2, 9.5, 11.5, 1, 'Minyak, Lada, Garam, Rempah-rempah, Kecap & Saus Lainnya, Dressing, Saus Cabai & Sambal, Cuka, Anggur Masak, Gula, Pemanis, Penambah Rasa, Tepung Bumbu, Bumbu Masak Lainnya, Kebutuhan Memasak Lainnya'],
  ['makanan-minuman-kebutuhan-memasak--kaldu', 'Makanan & Minuman', 'Kebutuhan Memasak', 6.75, 7.2, 9.5, 11.5, 1, 'Kaldu, Saus, & Sup Instan, Bumbu Masak Instan'],
  ['makanan-minuman-makanan-minuman-lainnya', 'Makanan & Minuman', 'Makanan & Minuman Lainnya', 9.5, 10.2, 9.5, 11.5, 0, 'Makanan & Minuman Lainnya'],
  ['makanan-minuman-makanan-instan', 'Makanan & Minuman', 'Makanan Instan', 9, 7.2, 9.5, 11.5, 0, 'Makanan Siap Saji, Nasi & Bubur Instan, Hotpot Instan, Mie & Pasta Instan, Makanan Instan Lainnya'],
  ['makanan-minuman-makanan-ringan--biskuit', 'Makanan & Minuman', 'Makanan Ringan', 10, 10.2, 9.5, 11.5, 1, 'Biskuit, Kue, & Wafer, Keripik & Kerupuk, Biji-bijian, Popcorn, Rumput Laut, Kacang, Puding, Jeli, & Marshmallow, Dendeng, Buah Kering, Snack Seafood, Makanan Ringan Kering Lainnya, Abon, Makanan Ringan Lainnya'],
  ['makanan-minuman-makanan-ringan--permen', 'Makanan & Minuman', 'Makanan Ringan', 9.5, 10.2, 9.5, 11.5, 1, 'Permen, Cokelat'],
  ['makanan-minuman-makanan-segar-beku--daging-sapi', 'Makanan & Minuman', 'Makanan Segar & Beku', 6.75, 6.2, 9.5, 11.5, 1, 'Daging Sapi, Daging Ayam, Daging Babi, Daging Kambing, Ikan, Udang, Kepiting, Kol & Kubis, Rempah Segar, Sayuran Daun, Terong & Labu, Brokoli & Kembang Kol, Cabai & Paprika, Bawang & Jahe, Kacang-kacangan & Jagung, Umbi-umbian & Sayuran Batang, Kecambah, Sayuran Salad, Sayur Potong & Paket Aneka Sayur, Sayuran Lainnya, Apel & Pir, Pisang, Buah Beri, Jeruk, Lemon & Limau, Anggur, Melon & Semangka, Buah Berbiji Tengah (Alpukat, Kurma, Ceri, dll), Buah Tropis & Eksotis, Buah Potong & Paket Aneka Buah, Buah Lainnya, Jamur, Daging Lainnya, Seafood Lainnya'],
  ['makanan-minuman-makanan-segar-beku--daging-vegetarian', 'Makanan & Minuman', 'Makanan Segar & Beku', 6.75, 9.95, 9.5, 11.5, 1, 'Daging Vegetarian, Makanan Beku Olahan, Daging & Seafood Beku, Makanan Segar & Beku Lainnya'],
  ['makanan-minuman-menu-sarapan', 'Makanan & Minuman', 'Menu Sarapan', 6.75, 10.2, 9.5, 11.5, 0, 'Madu & Olesan, Selai & Olesan, Sereal, Granola, & Oat, Bar Sereal, Menu Sarapan Lainnya'],
  ['makanan-minuman-minuman', 'Makanan & Minuman', 'Minuman', 9.5, 10.2, 9.5, 11.5, 0, 'Kopi, Teh, Minuman Cokelat, Minuman Energi & Isotonik, Air Mineral, Jus & Sirup, Cordial & Sirup, Minuman Bersoda, Minuman Bubuk Instan, Minuman Pencuci Mulut, Minuman Tradisional & Herbal, Topping Minuman, Susu Non-Dairy, Minuman Lainnya'],
  ['makanan-minuman-minuman-alkohol', 'Makanan & Minuman', 'Minuman Alkohol', 9.5, 10.2, 9.5, 11.5, 0, 'Bir & Cider, Wine & Champagne, Liquor & Spirits, Sake, Soju, & Umeshu, Minuman Alkohol Lainnya'],
  ['makanan-minuman-roti-kue', 'Makanan & Minuman', 'Roti & Kue', 9, 10.2, 9.5, 11.5, 0, 'Roti, Kue & Pie, Pastry, Roti & Kue Lainnya'],
  ['makanan-minuman-set-hadiah-hampers', 'Makanan & Minuman', 'Set Hadiah & Hampers', 9.5, 10.2, 9.5, 11.5, 0, 'Set Hadiah & Hampers'],
  ['makanan-minuman-susu-olahan--susu-segar', 'Makanan & Minuman', 'Susu & Olahan', 8.25, 10.2, 9.5, 11.5, 1, 'Susu Segar, Susu UHT, Susu Kental Manis & Evaporasi, Susu Bubuk, Yoghurt, Krimer, Mentega & Margarin, Keju, Susu & Olahan Lainnya, Susu Lainnya'],
  ['makanan-minuman-susu-olahan--tahu', 'Makanan & Minuman', 'Susu & Olahan', 8.25, 7.2, 9.5, 11.5, 1, 'Tahu'],
  ['makanan-minuman-susu-olahan--es-krim', 'Makanan & Minuman', 'Susu & Olahan', 6.75, 9.95, 9.5, 11.5, 1, 'Es Krim'],
  ['makanan-minuman-susu-olahan--telur', 'Makanan & Minuman', 'Susu & Olahan', 6.5, 6.2, 9.5, 11.5, 1, 'Telur'],
  ['mobil-aksesoris-eksterior-mobil', 'Mobil', 'Aksesoris Eksterior Mobil', 8.25, 10.45, 9.5, 11.5, 0, 'Hiasan Mobil, Antena Mobil, Sarung Mobil, Stiker, Logo, & Emblem Mobil, Karpet Lumpur, Sill Plate Mobil, Talang Air, Klakson & Aksesoris, Spion & Aksesoris, Aksesoris Plat Nomor Mobil, Aksesoris Eksterior Mobil Lainnya'],
  ['mobil-aksesoris-interior-mobil', 'Mobil', 'Aksesoris Interior Mobil', 8.25, 10.45, 9.5, 11.5, 0, 'Navigasi & AV Receiver, Amplifier, Speaker, & Subwoofer, Organizer & Kompartemen Mobil, Parfum Mobil, Karpet Mobil, Penyangga Leher & Punggung, Matras Mobil, Setir & Sarung Setir Mobil, Jok & Sarung Jok Mobil, Holder Handphone, Pengisi Daya USB & Bluetooth Transmitter, Pedal & Stik Persneling, Sunshield & Pelindung Dashboard, Kunci Stir, Kamera Parkir, HUD, Speedometer, & Gauge, Aksesoris Interior Mobil Lainnya'],
  ['mobil-gantungan-sarung-kunci-kendaraan', 'Mobil', 'Gantungan & Sarung Kunci Kendaraan', 8.25, 10.45, 9.5, 11.5, 0, 'Gantungan & Sarung Kunci Kendaraan'],
  ['mobil-mobil', 'Mobil', 'Mobil', 2.5, 2.5, 9.5, 11.5, 0, 'Mobil'],
  ['mobil-mobil-lainnya', 'Mobil', 'Mobil Lainnya', 8.25, 10.45, 9.5, 11.5, 0, 'Mobil Lainnya'],
  ['mobil-oli-pelumas-kendaraan', 'Mobil', 'Oli & Pelumas Kendaraan', 9, 10.45, 9.5, 11.5, 0, 'Oli, Aditif & Penghemat Bahan Bakar, Gemuk & Pelumas, Coolant, Pelumas Rem, Pelumas Transmisi, Perawatan Kendaraan Lainnya, Cairan Otomotif Lainnya'],
  ['mobil-perawatan-kendaraan', 'Mobil', 'Perawatan Kendaraan', 8.25, 10.45, 9.5, 11.5, 0, 'Sabun Cuci & Wax, Pembersih Kaca & Anti-Air, Perawatan Interior, Perawatan Ban & Velg, Poles, Coating, & Sealant Mobil, Perawatan Kendaraan Lainnya'],
  ['mobil-perkakas-perlengkapan-kendaraan', 'Mobil', 'Perkakas & Perlengkapan Kendaraan', 8.25, 10.45, 9.5, 11.5, 0, 'Peralatan Uji, Diagnosa, & Servis, Pengukur Tekanan Udara Ban, Perkakas & Perlengkapan Kendaraan Lainnya'],
  ['mobil-suku-cadang-mobil', 'Mobil', 'Suku Cadang Mobil', 9.5, 10.45, 9.5, 11.5, 0, 'Bodi, Rangka, & Bemper Mobil, Wiper & Penyemprot Wiper Mobil, Knalpot Mobil, Roda, Velg, & Aksesoris, Ban Mobil & Aksesoris, Shock, Strutbar, & Suspensi Mobil, Radiator & Sistem Pendingin Mobil, Rantai, Transmisi, & Kopling, Bearing Roda & Seal Mobil, Piston Mobil, Filter Udara, Filter Oli, Sistem Pengereman Mobil, Fan Belt, Selang, & Pulley Mobil, Kumparan Pengapian, Busi, Aki & Aksesoris, Lampu Mobil, Sistem Bahan Bakar, Suku Cadang Mobil Lainnya, Suku Cadang Mesin Lainnya, Kelistrikan Lainnya, Pengapian Lainnya'],
  ['olahraga-outdoor-aksesoris-olahraga-aktivitas-outdoor--payung', 'Olahraga & Outdoor', 'Aksesoris Olahraga & Aktivitas Outdoor', 10, 11.7, 11, 13, 1, 'Payung, Pelindung Mulut & Sport Tape, Stopwatch & Pedometer, Tas Sepatu, Gelang Olahraga, Ikat Kepala Olahraga, Topi Olahraga & Aktivitas Outdoor, Tas Anti Air, Alat Training, Alat Pelindung Gym, Aksesoris Olahraga & Aktivitas Outdoor Lainnya'],
  ['olahraga-outdoor-aksesoris-olahraga-aktivitas-outdoor--jas-hujan', 'Olahraga & Outdoor', 'Aksesoris Olahraga & Aktivitas Outdoor', 8.25, 10.45, 9.5, 11.5, 1, 'Jas Hujan'],
  ['olahraga-outdoor-alat-rekreasi-olahraga-aktivitas-outdoor', 'Olahraga & Outdoor', 'Alat Rekreasi Olahraga & Aktivitas Outdoor', 10, 11.7, 11, 13, 0, 'Sepeda, Komponen & Aksesoris Sepeda, Helm Sepeda, Bersepeda Lainnya, Alat Masak Camping, Lampu & Senter Camping, Aksesoris Tenda, Sleeping Bag, Teropong, Monokuler, & Teleskop, Kompas, Pisau Camping & Peralatan Survival, Tempat Tidur Gantung, Tongkat Hiking, Matras & Keranjang Piknik, Camping & Hiking Lainnya, Panjat Tebing, Busur Panah, Anak Panah, Panahan Lainnya, Bola Kaki, Sarung Tangan & Deker, Tiang Gawang & Net, Sepak Bola, Futsal, & Sepak Takraw Lainnya, Bola Basket, Ring Basket, Basket Lainnya, Bola Voli, Net Voli, Voli Lainnya, Raket Bulu Tangkis, Kok Bulu Tangkis, Net Bulu Tangkis, Bulu Tangkis Lainnya, Raket Tenis, Bola Tenis, Net Tenis, Tenis Lainnya, Bola Tenis Meja, Bet Tenis Meja, Net Tenis Meja, Tenis Meja Lainnya, Samsak & Bantalan Tinju, Sabuk Bela Diri, Sarung Tangan, Hand Wrap, & Helm, Tinju & Bela Diri Lainnya, Bola Golf, Stik Golf, Alat Pelindung & Training, Tas Golf, Golf Lainnya, Baseball & Softball, Squash, Rugbi, Billiard, Selancar & Wakeboard, Ice Skating & Olahraga Musim Dingin, Topi Renang, Kacamata Renang, Papan Pelampung, Senter Diving, Masker Diving, Kaki Katak, Jaket Pelampung, Diving & Renang Lainnya, Boating, Matras Yoga, Balok, Ring, & Foam Roller Yoga, Resistance Band, Yoga & Pilates Lainnya, Latihan Beban, Tali Skipping, Bola Gym, Alat Fitness, Ab Roller, Pull Up & Push Up Bar, Fitness Lainnya, Dart, Alat Rekreasi Olahraga & Aktivitas Outdoor Lainnya, Kail Pancing, Joran & Gulungan Pancing, Alat Pelacak Ikan, Senar Pancing, Umpan Pancing, Tas Pancing, Jaring Ikan, Alat Pancing Lainnya, Skateboard & Sepatu Roda, Skuter & Sepeda Roda Satu, Segway & Hoverboard, Helm & Alat Pelindung, Boardsport Lainnya, Piringan Pemutar Pinggang, Alat Olahraga Otot Tangan'],
  ['olahraga-outdoor-olahraga-outdoor-lainnya', 'Olahraga & Outdoor', 'Olahraga & Outdoor Lainnya', 10, 11.7, 11, 13, 0, 'Olahraga & Outdoor Lainnya'],
  ['olahraga-outdoor-pakaian-olahraga-aktivitas-outdoor--jaket-olahraga', 'Olahraga & Outdoor', 'Pakaian Olahraga & Aktivitas Outdoor', 10, 11.7, 11, 13, 1, 'Jaket Olahraga, Set Pakaian Olahraga & Aktivitas Outdoor, Atasan Olahraga, Jersey, Bawahan Olahraga, Celana Renang Pria, Bikini, Baju Renang Wanita, Rash Guard, Pakaian Renang Lainnya, Sports Bra, Pakaian Olahraga & Aktivitas Outdoor Lainnya'],
  ['olahraga-outdoor-pakaian-olahraga-aktivitas-outdoor--pakaian-olahraga-anak', 'Olahraga & Outdoor', 'Pakaian Olahraga & Aktivitas Outdoor', 10, 11.7, 9.5, 11.5, 1, 'Pakaian Olahraga Anak'],
  ['olahraga-outdoor-sepatu-olahraga', 'Olahraga & Outdoor', 'Sepatu Olahraga', 10, 11.7, 11, 13, 0, 'Sepatu Basket, Sepatu Lari, Sepatu Training, Sepatu Tenis, Sepatu Voli, Sepatu Bulu Tangkis, Sepatu Futsal, Sepatu Hiking, Sepatu Sepak Bola, Sepatu Olahraga Anak, Sepatu Olahraga Lainnya'],
  ['pakaian-pria-atasan', 'Pakaian Pria', 'Atasan', 8.25, 9.95, 9.5, 11.5, 0, 'Kemeja, Kaos Polo, Kaos, Tanktop, Atasan Lainnya'],
  ['pakaian-pria-celana-panjang', 'Pakaian Pria', 'Celana Panjang', 8.25, 9.95, 9.5, 11.5, 0, 'Celana Panjang, Celana Panjang Lainnya, Cargo, Jogger'],
  ['pakaian-pria-celana-panjang-jeans', 'Pakaian Pria', 'Celana Panjang Jeans', 8.25, 9.95, 9.5, 11.5, 0, 'Celana Panjang Jeans'],
  ['pakaian-pria-celana-pendek', 'Pakaian Pria', 'Celana Pendek', 8.25, 9.95, 9.5, 11.5, 0, 'Celana Pendek'],
  ['pakaian-pria-hoodie-sweatshirt', 'Pakaian Pria', 'Hoodie & Sweatshirt', 8.25, 9.95, 9.5, 11.5, 0, 'Hoodie, Sweatshirt, Hoodie & Sweatshirt Lainnya'],
  ['pakaian-pria-jaket-mantel-rompi', 'Pakaian Pria', 'Jaket, Mantel, & Rompi', 8.25, 9.95, 9.5, 11.5, 0, 'Jaket, Rompi, Jaket & Mantel Musim Dingin, Mantel, & Rompi Lainnya'],
  ['pakaian-pria-jas-formal', 'Pakaian Pria', 'Jas Formal', 8.25, 9.95, 9.5, 11.5, 0, 'Set Jas Formal, Jas & Blazer Formal, Celana Formal, Rompi Formal, Jas Formal Lainnya'],
  ['pakaian-pria-kaos-kaki', 'Pakaian Pria', 'Kaos Kaki', 10, 10.2, 10.5, 12, 0, 'Kaos Kaki'],
  ['pakaian-pria-kostum', 'Pakaian Pria', 'Kostum', 8.25, 9.95, 9.5, 11.5, 0, 'Kostum'],
  ['pakaian-pria-pakaian-dalam', 'Pakaian Pria', 'Pakaian Dalam', 8.25, 9.95, 9.5, 11.5, 0, 'Celana Dalam, Kaos Dalam, Pakaian Dalam Termal, Pakaian Dalam Lainnya'],
  ['pakaian-pria-pakaian-kerja', 'Pakaian Pria', 'Pakaian Kerja', 8.25, 9.95, 9.5, 11.5, 0, 'Pakaian Kerja'],
  ['pakaian-pria-pakaian-pria-lainnya', 'Pakaian Pria', 'Pakaian Pria Lainnya', 8.25, 9.95, 9.5, 11.5, 0, 'Pakaian Pria Lainnya'],
  ['pakaian-pria-pakaian-tidur', 'Pakaian Pria', 'Pakaian Tidur', 8.25, 9.95, 9.5, 11.5, 0, 'Pakaian Tidur'],
  ['pakaian-pria-pakaian-tradisional', 'Pakaian Pria', 'Pakaian Tradisional', 8.25, 9.95, 9.5, 11.5, 0, 'Atasan Tradisional, Bawahan Tradisional, Set Pakaian Tradisional, Pakaian Tradisional Lainnya'],
  ['pakaian-pria-set-pakaian-pria', 'Pakaian Pria', 'Set Pakaian Pria', 8.25, 9.95, 9.5, 11.5, 0, 'Set Pakaian Pria'],
  ['pakaian-pria-sweater-cardigan', 'Pakaian Pria', 'Sweater & Cardigan', 8.25, 9.95, 9.5, 11.5, 0, 'Sweater & Cardigan'],
  ['pakaian-wanita-atasan', 'Pakaian Wanita', 'Atasan', 8.25, 9.95, 9, 11, 0, 'Tanktop & Kamisol, Kemben, Kaos, Kemeja & Blouse, Kaus Polo, Bodysuit, Atasan Lainnya'],
  ['pakaian-wanita-baju-hamil', 'Pakaian Wanita', 'Baju Hamil', 8.25, 9.95, 9, 11, 0, 'Bra Menyusui, Dress Hamil, Atasan Hamil, Baju Menyusui, Set Baju Hamil, Celana Hamil, Baju Hamil Lainnya'],
  ['pakaian-wanita-celana-jeans', 'Pakaian Wanita', 'Celana Jeans', 8.25, 9.95, 9, 11, 0, 'Celana Jeans'],
  ['pakaian-wanita-celana-panjang-legging', 'Pakaian Wanita', 'Celana Panjang & Legging', 8.25, 9.95, 9, 11, 0, 'Legging & Tregging, Celana Panjang, Celana Panjang & Legging Lainnya'],
  ['pakaian-wanita-celana-pendek', 'Pakaian Wanita', 'Celana Pendek', 8.25, 9.95, 9, 11, 0, 'Celana Pendek, Rok Celana, Celana Pendek Lainnya'],
  ['pakaian-wanita-dress', 'Pakaian Wanita', 'Dress', 8.25, 9.95, 9, 11, 0, 'Dress'],
  ['pakaian-wanita-hoodie-sweatshirt', 'Pakaian Wanita', 'Hoodie & Sweatshirt', 8.25, 9.95, 9, 11, 0, 'Sweatshirt, Hoodie, Hoodie & Sweatshirt Lainnya'],
  ['pakaian-wanita-jaket-mantel-rompi', 'Pakaian Wanita', 'Jaket, Mantel, & Rompi', 8.25, 9.95, 9, 11, 0, 'Jaket & Mantel Musim Dingin, Cape, Blazer, Jaket, Rompi, Mantel, & Rompi Lainnya'],
  ['pakaian-wanita-jumpsuit-playsuit-overall', 'Pakaian Wanita', 'Jumpsuit, Playsuit, & Overall', 8.25, 9.95, 9, 11, 0, 'Jumpsuit, Playsuit, Overall, & Overall Lainnya'],
  ['pakaian-wanita-kain', 'Pakaian Wanita', 'Kain', 8.25, 9.95, 9, 11, 0, 'Batik, Kebaya, Katun, Wol, Beludru, Sutra, & Satin, Kulit, Vinil & Nilon, Denim, Kanvas, Songket, Kain Lainnya'],
  ['pakaian-wanita-kaos-kaki-stocking--stocking', 'Pakaian Wanita', 'Kaos Kaki & Stocking', 9, 10.2, 10.5, 12.5, 1, 'Stocking, Kaos Kaki & Stocking Lainnya'],
  ['pakaian-wanita-kaos-kaki-stocking--kaos-kaki', 'Pakaian Wanita', 'Kaos Kaki & Stocking', 10, 10.2, 10.5, 12.5, 1, 'Kaos Kaki'],
  ['pakaian-wanita-kostum', 'Pakaian Wanita', 'Kostum', 8.25, 9.95, 9, 11, 0, 'Kostum'],
  ['pakaian-wanita-pakaian-dalam', 'Pakaian Wanita', 'Pakaian Dalam', 8.25, 9.95, 9, 11, 0, 'Set Pakaian Dalam, Bra, Celana Dalam, Pakaian Dalam Termal, Strap, Padding, Stiker Nipple, Aksesoris Bra Lainnya, Korset, Celana Stretch, Sexy Lingerie, Pakaian Dalam Lainnya'],
  ['pakaian-wanita-pakaian-tidur-piyama', 'Pakaian Wanita', 'Pakaian Tidur & Piyama', 8.25, 9.95, 9, 11, 0, 'Piyama, Daster, Kimono, Pakaian Tidur & Piyama Lainnya'],
  ['pakaian-wanita-pakaian-tradisional', 'Pakaian Wanita', 'Pakaian Tradisional', 8.25, 9.95, 9, 11, 0, 'Atasan Tradisional, Bawahan Tradisional, Set Pakaian Tradisional, Dress Tradisional, Pakaian Tradisional Lainnya'],
  ['pakaian-wanita-pakaian-wanita-lainnya', 'Pakaian Wanita', 'Pakaian Wanita Lainnya', 8.25, 9.95, 9, 11, 0, 'Pakaian Wanita Lainnya'],
  ['pakaian-wanita-rok', 'Pakaian Wanita', 'Rok', 8.25, 9.95, 9, 11, 0, 'Rok'],
  ['pakaian-wanita-set', 'Pakaian Wanita', 'Set', 8.25, 9.95, 9, 11, 0, 'Set Pakaian Couple, Set Pakaian Keluarga, Set Wanita, Set Lainnya'],
  ['pakaian-wanita-sweater-cardigan', 'Pakaian Wanita', 'Sweater & Cardigan', 8.25, 9.95, 9, 11, 0, 'Sweater & Cardigan'],
  ['pakaian-wanita-wedding-dress', 'Pakaian Wanita', 'Wedding Dress', 8.25, 9.95, 9, 11, 0, 'Wedding Dress'],
  ['perawatan-kecantikan-alat-kecantikan', 'Perawatan & Kecantikan', 'Alat Kecantikan', 8.25, 9.95, 9, 11, 0, 'Aksesoris Make Up Lainnya, Kapas, Tas Make Up, Kaca / Cermin, Pembersih Make Up Brush, Make Up Brush, Make Up Sponge & Applicator, Penjepit Bulu Mata, Eyebrow Template, Bulu Mata Palsu, Skot Mata, Rautan, Facial Steamer, Alat Pelangsing & Pijat Wajah, Alat Pembersih Wajah, Alat Perawatan Wajah Lainnya, Alat Pelangsing Tubuh, Alat Penghilang Bulu Rambut, Sisir, Hair Dryer, Peralatan Styling Rambut, Alat Styling Heatless, Alat Rambut Lainnya, Alat Kecantikan Lainnya'],
  ['perawatan-kecantikan-kosmetik', 'Perawatan & Kecantikan', 'Kosmetik', 8.25, 9.95, 9, 11, 0, 'Make Up Base & Primer, Foundation, BB & CC Cream, Bedak, Concealer & Corrector, Bronzer, Contour & Highlighter, Setting & Finishing Spray, Blush, Kosmetik Wajah Lainnya, Eyeshadow, Primer Mata, Eyeliner, Maskara, Eyebrow, Kosmetik Mata Lainnya, Lipstik, Lip Gloss, Lip Liner, Lip Tint, Lip Plumper, Kosmetik Bibir Lainnya, Pembersih Make Up, Kosmetik Lainnya'],
  ['perawatan-kecantikan-paket-set-kecantikan', 'Perawatan & Kecantikan', 'Paket & Set Kecantikan', 8.25, 9.95, 9, 11, 0, 'Paket & Set Kecantikan'],
  ['perawatan-kecantikan-parfum-wewangian', 'Perawatan & Kecantikan', 'Parfum & Wewangian', 8.25, 9.95, 9, 11, 0, 'Parfum & Wewangian'],
  ['perawatan-kecantikan-perawatan-kecantikan-lainnya', 'Perawatan & Kecantikan', 'Perawatan & Kecantikan Lainnya', 8.25, 9.95, 9, 11, 0, 'Perawatan & Kecantikan Lainnya'],
  ['perawatan-kecantikan-perawatan-pria', 'Perawatan & Kecantikan', 'Perawatan Pria', 8.25, 9.95, 9, 11, 0, 'Perawatan Tubuh, Pembersih Wajah, Pelembab & Treatment, Perawatan Setelah Bercukur, Cream, Foam & Gel, Pisau Cukur, Alat Cukur, Sikat Cukur, Trimmers, Gunting & Groomer Multi-fungsi, Aksesoris Cukur, Perawatan Rambut, Perawatan Pria Lainnya, Perawatan Wajah Lainnya, Shaving & Grooming Lainnya'],
  ['perawatan-kecantikan-perawatan-rambut', 'Perawatan & Kecantikan', 'Perawatan Rambut', 8.25, 9.95, 9, 11, 0, 'Shampo, Pewarna Rambut, Treatment Rambut, Kondisioner Rambut dan Kulit Kepala, Hair Styling, Perawatan Rambut Lainnya'],
  ['perawatan-kecantikan-perawatan-tangan-kaki-kuku', 'Perawatan & Kecantikan', 'Perawatan Tangan, Kaki & Kuku', 8.25, 9.95, 9, 11, 0, 'Masker Tangan, Lotion, Cream & Scrub, Sabun Cuci Tangan, Perawatan Tangan Lainnya, Deodoran Kaki, Masker Kaki, Perawatan Kaki Lainnya, Base & Top Coat, Cat Kuku, Pembersih Cat Kuku, Treatment Kuku, Kuku Palsu, Nail Art & Sticker, Alat & Mesin Manicure, Perawatan Kuku Lainnya, Perawatan Tangan, Kaki & Kuku Lainnya'],
  ['perawatan-kecantikan-perawatan-tubuh', 'Perawatan & Kecantikan', 'Perawatan Tubuh', 8.25, 9.95, 9, 11, 0, 'Sabun Mandi, Scrub & Peel Tubuh, Masker Tubuh, Minyak Tubuh, Body Cream, Body Lotion & Body Butter, Deodoran, Minyak Pijat, Cream & Wax Penghilang Bulu Rambut, Sunscreen & Aftersun Tubuh, Tanning Oil & Self Tanners, Perawatan Payudara, Perawatan Tubuh Lainnya, Sun Care Lainnya'],
  ['perawatan-kecantikan-perawatan-wajah', 'Perawatan & Kecantikan', 'Perawatan Wajah', 8.25, 9.95, 9, 11, 0, 'Pembersih Wajah, Toner, Pelembab Wajah, Minyak Wajah, Facial Mist, Serum & Essence Wajah, Scrub & Peel Wajah, Masker Wajah, Sunscreen Wajah, Perawatan Wajah After Sun, Kertas Minyak, Treatment Jerawat, Perawatan Wajah Lainnya, Cream Mata, Masker Mata, Serum Alis & Bulu Mata, Treatment Mata Lainnya, Pelembab Bibir, Scrub & Exfoliator Bibir, Masker Bibir, Treatment Bibir Lainnya'],
  ['perlengkapan-rumah-alat-pengaman', 'Perlengkapan Rumah', 'Alat Pengaman', 10, 11.7, 11, 13, 0, 'Brankas, Pemadam Api, Perangkat Pintu & Gembok, Alat Pengaman Lainnya'],
  ['perlengkapan-rumah-alat-pertukangan-renovasi-rumah', 'Perlengkapan Rumah', 'Alat Pertukangan & Renovasi Rumah', 10, 11.7, 11, 13, 0, 'Perekat & Tape, Sarung Tangan, Kacamata, & Masker Pelindung, Bak Cuci Piring & Kran Air, Atap & Lantai, Cat & Pelapis Dinding, Pompa Air & Aksesoris, Pompa Udara & Aksesoris, Tangga, Troli, Tenda & Terpal, Material Konstruksi, Pintu & Jendela, Alat Pemeliharaan Rumah Lainnya, Tool Box, Kunci Set, Palu, Tang, Paku, Sekrup, & Fastener, Amplas, Mesin Amplas, & Aksesoris, Meteran, Meteran Jalan, Bor, Obeng & Aksesoris, Gergaji, Mesin Pemotong, & Gerinda, Pressure Washer, Power Generator, Electrical Tester & Multimeter, Pengukur Jarak, Kompresor Udara, Perlengkapan Las, Blower, Perkakas Lainnya'],
  ['perlengkapan-rumah-dekorasi--tirai-tirai-gulung', 'Perlengkapan Rumah', 'Dekorasi', 10, 11.7, 11, 13, 1, 'Tirai & Tirai Gulung, Bingkai Foto & Pajangan Dinding, Wallpaper & Stiker Dinding, Jam Dinding, Keset, Karpet & Tikar, Vas & Bejana, Lilin & Tempat Lilin, Cermin, Taplak Meja, Dekorasi Lainnya'],
  ['perlengkapan-rumah-dekorasi--furniture-pelindung-furniture', 'Perlengkapan Rumah', 'Dekorasi', 10, 11.7, 9.5, 11.5, 1, 'Furniture & Pelindung Furniture'],
  ['perlengkapan-rumah-dekorasi--bunga', 'Perlengkapan Rumah', 'Dekorasi', 9, 10.45, 11, 13, 1, 'Bunga'],
  ['perlengkapan-rumah-furniture--bantal-sofa', 'Perlengkapan Rumah', 'Furniture', 10, 11.7, 9.5, 11.5, 1, 'Bantal Sofa, Penahan Pintu, Rangka & Sandaran Tempat Tidur, Lemari Pakaian, Sofa, Lemari & Kabinet, Rak & Rak Gantung, Meja & Meja Tulis, Furniture Lainnya'],
  ['perlengkapan-rumah-furniture--kursi-bangku', 'Perlengkapan Rumah', 'Furniture', 9, 7.2, 9.5, 11.5, 1, 'Kursi & Bangku'],
  ['perlengkapan-rumah-kamar-mandi', 'Perlengkapan Rumah', 'Kamar Mandi', 10, 11.7, 11, 13, 0, 'Kloset & Alas Dudukan Kloset, Tempat Sikat Gigi & Dispenser Odol, Dispenser, Tempat, & Kotak Sabun, Rak & Kabinet Kamar Mandi, Bak Mandi & Bathtub, Handuk Mandi, Handuk Wajah & Lap Tangan, Handuk Kimono, Handuk Mandi & Kimono Lainnya, Kepala Shower & Spray Bidet, Sikat & Spons Badan, Tirai Shower, Tempat Duduk Mandi & Pispot, Pegangan Kamar Mandi, Shower Cap, Kamar Mandi Lainnya'],
  ['perlengkapan-rumah-kamar-tidur', 'Perlengkapan Rumah', 'Kamar Tidur', 10, 11.7, 9.5, 11.5, 0, 'Matras Pendingin, Pelindung Matras, Selimut, Bantal, Sprei, Sarung Bantal, & Sarung Guling, Matras, Kelambu, Guling, Kamar Tidur Lainnya'],
  ['perlengkapan-rumah-lampu', 'Perlengkapan Rumah', 'Lampu', 9.5, 7.7, 9.5, 11.5, 0, 'Lampu'],
  ['perlengkapan-rumah-organizer-rumah', 'Perlengkapan Rumah', 'Organizer Rumah', 10, 11.7, 11, 13, 0, 'Gantungan, Box, Tas, & Keranjang Penyimpanan, Box Penyimpanan Sepatu, Pengait, Tas & Keranjang Laundry, Organizer Meja, Organizer Lemari Pakaian, Organizer Perhiasan, Tempat Tisu, Organizer Rumah Lainnya'],
  ['perlengkapan-rumah-penghangat-tangan-kantong-kompres', 'Perlengkapan Rumah', 'Penghangat Tangan & Kantong Kompres', 10, 11.7, 11, 13, 0, 'Penghangat Tangan & Kantong Kompres'],
  ['perlengkapan-rumah-pengharum-ruangan-aromaterapi--diffuser', 'Perlengkapan Rumah', 'Pengharum Ruangan & Aromaterapi', 10, 11.7, 9, 10.5, 1, 'Diffuser, Humidifier, & Oil Burner, Pengharum Ruangan & Aromaterapi Lainnya'],
  ['perlengkapan-rumah-pengharum-ruangan-aromaterapi--minyak-esensial', 'Perlengkapan Rumah', 'Pengharum Ruangan & Aromaterapi', 9, 7.2, 8.5, 10.5, 1, 'Minyak Esensial'],
  ['perlengkapan-rumah-pengharum-ruangan-aromaterapi--pengharum-ruangan', 'Perlengkapan Rumah', 'Pengharum Ruangan & Aromaterapi', 9, 11.7, 9, 10.5, 1, 'Pengharum Ruangan'],
  ['perlengkapan-rumah-peralatan-makan', 'Perlengkapan Rumah', 'Peralatan Makan', 10, 11.7, 9, 10.5, 0, 'Jug, Pitcher, & Aksesoris, Kantong & Set Teh, Cangkir, Mug, & Gelas, Botol Minum & Aksesoris, Mangkuk, Piring, Alat Makan, Sedotan, Tudung Saji & Penutup Makanan, Tatakan Piring & Gelas, Peralatan Makan Lainnya'],
  ['perlengkapan-rumah-perawatan-rumah--tali-jemuran-rak-pengering', 'Perlengkapan Rumah', 'Perawatan Rumah', 10, 11.7, 11, 13, 1, 'Tali Jemuran & Rak Pengering, Sikat Pembersih, Sapu, Kemoceng, Kain Pel, Basin, Ember, & Gayung Air, Spons & Scouring Pad, Tempat Sampah, Kantong Plastik & Kantong Sampah, Lap'],
  ['perlengkapan-rumah-perawatan-rumah--pembasmi-hama-gulma', 'Perlengkapan Rumah', 'Perawatan Rumah', 9, 11.7, 11, 13, 1, 'Pembasmi Hama & Gulma, Tisu & Tisu Kertas, Tisu Toilet, Pembersih, Pengharum Pakaian, Conditioner & Pelembut Pakaian, Detergen, Perawatan Rumah Lainnya, Perawatan Pakaian Lainnya'],
  ['perlengkapan-rumah-perlengkapan-dapur--tempat-penyimpanan-makanan', 'Perlengkapan Rumah', 'Perlengkapan Dapur', 10, 11.7, 11, 13, 1, 'Tempat Penyimpanan Makanan, Cling Wrap, Aluminium Foil, Peralatan Teh, Kopi, & Bartending, Rak Dapur, Celemek & Pelindung Tangan, Pembuka Tutup Kaleng & Botol, Korek Api & Pemantik, Timbangan Dapur, Perlengkapan Dapur Lainnya'],
  ['perlengkapan-rumah-perlengkapan-dapur--alat-aksesoris-pemanggang', 'Perlengkapan Rumah', 'Perlengkapan Dapur', 10, 11.7, 9, 10.5, 1, 'Alat & Aksesoris Pemanggang, Alat & Dekorasi Baking, Penggorengan, Panci, Spatula & Capitan, Talenan, Pengocok Telur, Gelas & Sendok Takar, Saringan, Parutan & Peeler, Pisau & Gunting Dapur'],
  ['perlengkapan-rumah-perlengkapan-dapur--sealer', 'Perlengkapan Rumah', 'Perlengkapan Dapur', 6.5, 7.2, 8.5, 10.5, 1, 'Sealer'],
  ['perlengkapan-rumah-perlengkapan-keagamaan', 'Perlengkapan Rumah', 'Perlengkapan Keagamaan', 10, 11.7, 9, 10.5, 0, 'Perlengkapan Keagamaan'],
  ['perlengkapan-rumah-perlengkapan-pesta', 'Perlengkapan Rumah', 'Perlengkapan Pesta', 9, 10.45, 11, 13, 0, 'Balon, Wooden Clip, Backdrop & Spanduk, Kartu Ucapan, Peralatan Makan Sekali Pakai, Topi & Topeng Pesta, Selempang/Sash, Perlengkapan Pesta Lainnya'],
  ['perlengkapan-rumah-perlengkapan-rumah-lainnya', 'Perlengkapan Rumah', 'Perlengkapan Rumah Lainnya', 10, 11.7, 9, 10.5, 0, 'Perlengkapan Rumah Lainnya'],
  ['perlengkapan-rumah-taman', 'Perlengkapan Rumah', 'Taman', 10, 11.7, 11, 13, 0, 'Tanaman, Dekorasi Taman, Tanah & Media Tanam, Pupuk, Bibit & Umbi, Pot & Planter, Sistem Pengairan, Peralatan Berkebun, Taman Lainnya, Mesin Pemotong Rumput'],
  ['sepatu-pria-aksesoris-perawatan-sepatu', 'Sepatu Pria', 'Aksesoris & Perawatan Sepatu', 9, 10.2, 10.5, 12.5, 0, 'Alat Perawatan & Pembersih Sepatu, Parfum Sepatu, Shoe Tree & Horns, Insole Sepatu, Aksesoris & Perawatan Sepatu Lainnya, Tali Sepatu'],
  ['sepatu-pria-boot', 'Sepatu Pria', 'Boot', 9, 10.2, 10.5, 12.5, 0, 'Boot Fashion, Sepatu Boot Hujan, Safety Boot, Boot Lainnya'],
  ['sepatu-pria-loafer', 'Sepatu Pria', 'Loafer', 9, 10.2, 10.5, 12.5, 0, 'Loafer'],
  ['sepatu-pria-oxford', 'Sepatu Pria', 'Oxford', 9, 10.2, 10.5, 12.5, 0, 'Oxford'],
  ['sepatu-pria-sandal', 'Sepatu Pria', 'Sandal', 9, 10.2, 10.5, 12.5, 0, 'Sandal Jepit, Sandal Slide, Sandal Rumah, Sandal Kesehatan, Sandal Lainnya'],
  ['sepatu-pria-sepatu-pria-lainnya', 'Sepatu Pria', 'Sepatu Pria Lainnya', 9, 10.2, 10.5, 12.5, 0, 'Sepatu Pria Lainnya'],
  ['sepatu-pria-slip-on-mules', 'Sepatu Pria', 'Slip-On & Mules', 9, 10.2, 10.5, 12.5, 0, 'Slip-On & Mules'],
  ['sepatu-pria-sneakers', 'Sepatu Pria', 'Sneakers', 9, 10.2, 10.5, 12.5, 0, 'Sneakers'],
  ['sepatu-wanita-aksesoris-perawatan-sepatu', 'Sepatu Wanita', 'Aksesoris & Perawatan Sepatu', 9, 10.2, 10.5, 12.5, 0, 'Parfum Sepatu, Sol Dalam Sepatu, Shoe Tree & Horns, Perawatan Sepatu, Tali Sepatu, Aksesoris & Perawatan Sepatu Lainnya'],
  ['sepatu-wanita-boots', 'Sepatu Wanita', 'Boots', 9, 10.2, 10.5, 12.5, 0, 'Sepatu Boot Hujan, Sepatu Boot Fashion, Boots Lainnya'],
  ['sepatu-wanita-heels', 'Sepatu Wanita', 'Heels', 9, 10.2, 10.5, 12.5, 0, 'Heels'],
  ['sepatu-wanita-sandal-jepit-sandal-lainnya', 'Sepatu Wanita', 'Sandal Jepit & Sandal Lainnya', 9, 10.2, 10.5, 12.5, 0, 'Sandal Flat, Sandal Jepit, Sandal Kesehatan, Sandal Rumah, Sandal Lainnya'],
  ['sepatu-wanita-sepatu-flat', 'Sepatu Wanita', 'Sepatu Flat', 9, 10.2, 10.5, 12.5, 0, 'Flat & Ballerina, Loafer, Sepatu Oxford, Slip-On, Mules & Mary Janes, Sepatu Flat Lainnya'],
  ['sepatu-wanita-sepatu-wanita-lainnya', 'Sepatu Wanita', 'Sepatu Wanita Lainnya', 9, 10.2, 10.5, 12.5, 0, 'Sepatu Wanita Lainnya'],
  ['sepatu-wanita-sneakers', 'Sepatu Wanita', 'Sneakers', 9, 10.2, 10.5, 12.5, 0, 'Sneakers'],
  ['sepatu-wanita-wedges', 'Sepatu Wanita', 'Wedges', 9, 10.2, 10.5, 12.5, 0, 'Wedges'],
  ['sepeda-motor-aksesoris-sepeda-motor', 'Sepeda Motor', 'Aksesoris Sepeda Motor', 8.25, 10.45, 9.5, 11.5, 0, 'Karpet Motor, Speedometer, Odometer, & Gauge Motor, Sarung Motor, Stiker, Logo, & Emblem, Jok & Sarung Jok Motor, Spion Motor & Aksesoris, Kunci & Keamanan, Box Motor, Dudukan Handphone, Karpet Lumpur, Aksesoris Sepeda Motor Lainnya'],
  ['sepeda-motor-helm-aksesoris-pengendara-motor', 'Sepeda Motor', 'Helm & Aksesoris Pengendara Motor', 8.25, 10.45, 9.5, 11.5, 0, 'Helm & Aksesoris Pengendara Motor'],
  ['sepeda-motor-sepeda-motor', 'Sepeda Motor', 'Sepeda Motor', 2.5, 2.5, 9.5, 11.5, 0, 'Sepeda Motor'],
  ['sepeda-motor-sepeda-motor-lainnya', 'Sepeda Motor', 'Sepeda Motor Lainnya', 8.25, 10.45, 9.5, 11.5, 0, 'Sepeda Motor Lainnya'],
  ['sepeda-motor-suku-cadang-motor', 'Sepeda Motor', 'Suku Cadang Motor', 8.25, 10.45, 9.5, 11.5, 0, 'Radiator, Piston, CDI & ECU, Busi, Kumparan Pengapian, V-Belt, Filter Udara, Sistem Bahan Bakar, Sistem Pengereman, Shock, Strut, & Suspensi Motor, Rantai & Gir, Kopling, Bearing, Aki & Aksesoris, Klakson & Aksesoris, Kabel & Selang, Bodi & Rangka Motor, Knalpot Motor, Roda, Velg, & Aksesoris, Ban Motor & Aksesoris, Lampu Motor, Suku Cadang Motor Lainnya, Pengapian & Suku Cadang Mesin Lainnya, Rantai, Transmisi, & Kopling Lainnya'],
  ['tas-pria-clutch', 'Tas Pria', 'Clutch', 9, 10.2, 11, 13, 0, 'Clutch'],
  ['tas-pria-dompet', 'Tas Pria', 'Dompet', 9, 10.2, 11, 13, 0, 'Dompet Kartu, Dompet Koin, Dompet Kunci & Handphone, Dompet Lipat, Dompet Panjang, Dompet Lainnya'],
  ['tas-pria-ransel-pria', 'Tas Pria', 'Ransel Pria', 9, 10.2, 11, 13, 0, 'Ransel Pria'],
  ['tas-pria-tas-kerja', 'Tas Pria', 'Tas Kerja', 9, 10.2, 11, 13, 0, 'Tas Kerja'],
  ['tas-pria-tas-laptop', 'Tas Pria', 'Tas Laptop', 9, 10.2, 11, 13, 0, 'Tas & Case Laptop, Sarung Laptop, Ransel Laptop, Tas Laptop Lainnya'],
  ['tas-pria-tas-pinggang-pria', 'Tas Pria', 'Tas Pinggang Pria', 9, 10.2, 11, 13, 0, 'Tas Pinggang Pria'],
  ['tas-pria-tas-pria-lainnya', 'Tas Pria', 'Tas Pria Lainnya', 9, 10.2, null, null, 0, 'Tas Pria Lainnya'],
  ['tas-pria-tas-selempang-bahu-pria', 'Tas Pria', 'Tas Selempang & Bahu Pria', 9, 10.2, 11, 13, 0, 'Tas Selempang & Bahu Pria'],
  ['tas-pria-tote-bag', 'Tas Pria', 'Tote Bag', 9, 10.2, 11, 13, 0, 'Tote Bag'],
  ['tas-wanita-aksesoris-tas', 'Tas Wanita', 'Aksesoris Tas', 9, 10.2, 11, 13, 0, 'Tali Tas, Gantungan Tas, Hiasan & Gantungan Kunci, Organizer Tas, Produk Perawatan & Pembersih Tas, Aksesoris Tas Wanita Lainnya'],
  ['tas-wanita-clutch', 'Tas Wanita', 'Clutch', 9, 10.2, 11, 13, 0, 'Clutch'],
  ['tas-wanita-dompet-wanita', 'Tas Wanita', 'Dompet Wanita', 9, 10.2, 11, 13, 0, 'Dompet Kartu, Dompet Koin, Dompet Kunci & Handphone, Dompet Lipat, Dompet Panjang, Dompet Wanita Lainnya'],
  ['tas-wanita-ransel-wanita', 'Tas Wanita', 'Ransel Wanita', 9, 10.2, 11, 13, 0, 'Ransel Wanita'],
  ['tas-wanita-tas-laptop', 'Tas Wanita', 'Tas Laptop', 9, 10.2, 11, 13, 0, 'Tas & Case Laptop, Sarung Laptop, Ransel Laptop, Tas Laptop Lainnya'],
  ['tas-wanita-tas-pinggang-wanita', 'Tas Wanita', 'Tas Pinggang Wanita', 9, 10.2, 11, 13, 0, 'Tas Pinggang Wanita'],
  ['tas-wanita-tas-selempang-bahu-wanita', 'Tas Wanita', 'Tas Selempang & Bahu Wanita', 9, 10.2, 11, 13, 0, 'Tas Selempang & Bahu Wanita'],
  ['tas-wanita-tas-wanita-lainnya', 'Tas Wanita', 'Tas Wanita Lainnya', 9, 10.2, 11, 13, 0, 'Tas Wanita Lainnya'],
  ['tas-wanita-top-handle-bag', 'Tas Wanita', 'Top Handle Bag', 9, 10.2, 11, 13, 0, 'Top Handle Bag'],
  ['tas-wanita-tote-bag', 'Tas Wanita', 'Tote Bag', 9, 10.2, 11, 13, 0, 'Tote Bag'],
  ['tiket-voucher-layanan-belanja', 'Tiket, Voucher, & Layanan', 'Belanja', 9.5, 7.7, null, null, 0, 'Ritel'],
  ['tiket-voucher-layanan-e-money', 'Tiket, Voucher, & Layanan', 'E-Money', 8.25, 7.7, null, null, 0, 'E-Money'],
  ['tiket-voucher-layanan-gaming', 'Tiket, Voucher, & Layanan', 'Gaming', 9, 7.2, null, null, 0, 'Gaming'],
  ['tiket-voucher-layanan-layanan', 'Tiket, Voucher, & Layanan', 'Layanan', 9.5, 7.7, null, null, 0, 'Layanan'],
  ['tiket-voucher-layanan-listrik-gas-air', 'Tiket, Voucher, & Layanan', 'Listrik, Gas, & Air', 9.5, 7.7, null, null, 0, 'Listrik, Gas, & Air'],
  ['tiket-voucher-layanan-makanan-minuman', 'Tiket, Voucher, & Layanan', 'Makanan & Minuman', 9.5, 7.7, null, null, 0, 'Dine-in & Takeaway'],
  ['tiket-voucher-layanan-shopee', 'Tiket, Voucher, & Layanan', 'Shopee', 9.5, 7.7, null, null, 0, 'Shopee Official, Saldo Iklan Shopee'],
  ['tiket-voucher-layanan-streaming', 'Tiket, Voucher, & Layanan', 'Streaming', 9.5, 7.7, null, null, 0, 'Streaming'],
  ['tiket-voucher-layanan-telco', 'Tiket, Voucher, & Layanan', 'Telco', 9.5, 7.7, null, null, 0, 'Data, Pulsa'],
  ['tiket-voucher-layanan-tiket-event', 'Tiket, Voucher, & Layanan', 'Tiket Event', 9.5, 7.7, null, null, 0, 'Hiburan, Acara, Pameran, & Konferensi, Konser & Pertunjukan'],
  ['tiket-voucher-layanan-travel-tour', 'Tiket, Voucher, & Layanan', 'Travel & Tour', 9.5, 7.7, null, null, 0, 'Voucher Hotel, Penerbangan, Paket Tour'],
]

export const SHOPEE_CATEGORIES: ShopeeCategory[] = ROWS.map(
  ([key, group, sub, adminPct, adminPctMall, xtraPct, xtraPctLarge, split, types]) => ({
  key,
  group,
  sub,
  adminPct,
  adminPctMall,
  xtraPct,
  xtraPctLarge,
  split: split === 1,
  types,
  }),
)

const BY_KEY = new Map(SHOPEE_CATEGORIES.map((c) => [c.key, c]))

export function findShopeeCategory(key: string | null | undefined): ShopeeCategory | null {
  return key ? (BY_KEY.get(key) ?? null) : null
}

/** Nama pilihan: "Perawatan Tubuh", atau "Bahan Pokok: Buah Kaleng, Daging Kaleng, dll." kalau dipecah. */
export function shopeeCategoryLabel(c: ShopeeCategory, maxDetail = 48): string {
  if (!c.split) return c.sub
  const d = c.types.length > maxDetail ? `${c.types.slice(0, maxDetail).replace(/[\s,]+\S*$/, '')}, dll.` : c.types
  return `${c.sub}: ${d}`
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const SEARCH = SHOPEE_CATEGORIES.map((c) => ({ c, sub: fold(c.sub), all: fold(`${c.group} ${c.sub} ${c.types}`) }))

/**
 * Cari kategori dari kata yang diketik (nama kategori, sub kategori, atau jenis produk, mis. "sabun").
 * Semua kata harus ada. Yang cocok di nama sub kategori ditaruh di atas. Kosong = semua.
 */
export function searchShopeeCategories(query: string): ShopeeCategory[] {
  const words = fold(query).split(' ').filter(Boolean)
  if (words.length === 0) return SHOPEE_CATEGORIES
  const hits = SEARCH.filter((s) => words.every((w) => s.all.includes(w)))
  const inSub = (s: (typeof SEARCH)[number]) => words.every((w) => s.sub.includes(w))
  return [...hits.filter(inSub), ...hits.filter((s) => !inSub(s))].map((s) => s.c)
}

/**
 * Jenis produk yang cocok dengan kata yang diketik, kalau yang cocok bukan nama sub kategorinya
 * (mis. "sabun" → "Sabun Mandi" di Perawatan Tubuh). null kalau tidak perlu ditampilkan.
 */
export function matchingType(c: ShopeeCategory, query: string): string | null {
  const words = fold(query).split(' ').filter(Boolean)
  if (words.length === 0 || words.every((w) => fold(c.sub).includes(w))) return null
  const hit = c.types.split(', ').find((t) => words.some((w) => fold(t).includes(w)))
  return hit ? hit.replace(/^&\s*/, '') : null
}

/** Biaya admin kategori ini untuk jenis penjual toko (persen). */
export function adminPctOf(c: ShopeeCategory, seller: SellerType): number {
  return seller === 'mall' ? c.adminPctMall : c.adminPct
}

/** Biaya Pembayaran (pecahan + batas per barang): hanya Shopee Mall. */
export function paymentRateOf(seller: SellerType): { rate: number; cap: number | null } {
  return seller === 'mall' ? { rate: Math.round(MALL_PAYMENT_PCT * 1e4) / 1e6, cap: MALL_PAYMENT_CAP } : { rate: 0, cap: null }
}

/** Persen (pecahan) dan batas per barang. */
export interface XtraRate {
  rate: number
  cap: number | null
}

/**
 * Tarif XTRA yang berlaku. `discount` = selisih tarif toko dari tabel Shopee (pecahan, Pengaturan hitungan).
 * Kategori belum dipilih / tidak ada di tabel XTRA = DEFAULT_XTRA_PCT, ikut dikurangi selisih toko.
 */
export function xtraRateOf(category: ShopeeCategory | null, large: boolean, discount = 0): XtraRate {
  const pct = large
    ? (category?.xtraPctLarge ?? DEFAULT_XTRA_PCT_LARGE)
    : (category?.xtraPct ?? DEFAULT_XTRA_PCT)
  // Dibulatkan supaya 9 − 1,5 tidak jadi 0.07500000000000001.
  const rate = Math.max(0, Math.round((pct / 100 - discount) * 1e6) / 1e6)
  return { rate, cap: large ? XTRA_CAP_LARGE : XTRA_CAP }
}

/**
 * Potongan biaya XTRA (poin persen) dari program Shopee "Hemat Biaya Layanan s.d. 1,5% dengan Tingkatkan
 * Penggunaan Saldo Iklan" (syarat penggunaan iklan: AD_USAGE_MIN_PCT di src/lib/adUsage.ts).
 */
export const XTRA_ADS_PROMO_PCT = 1.5

/**
 * Selisih tarif toko (Pengaturan hitungan) minimal 1,5 poin dianggap sudah termasuk potongan iklan: selisih itu
 * diukur dari pesanan asli (lihat xtraDiscountSuggest), yang sudah memuat potongan iklan kalau syaratnya terpenuhi.
 */
export function storeHasAdsPromo(storeDiscount: number): boolean {
  return storeDiscount >= XTRA_ADS_PROMO_PCT / 100 - 1e-9
}

/**
 * Potongan dari tabel XTRA (pecahan) untuk simulasi "syarat iklan terpenuhi / tidak": bagian selisih toko di luar
 * potongan iklan, ditambah potongan iklan kalau `adsPromo`. Tidak pernah menghitung potongan iklan dua kali.
 */
export function xtraDiscountOf(storeDiscount: number, adsPromo: boolean): number {
  const promo = XTRA_ADS_PROMO_PCT / 100
  const other = storeHasAdsPromo(storeDiscount) ? storeDiscount - promo : storeDiscount
  return Math.round((Math.max(0, other) + (adsPromo ? promo : 0)) * 1e6) / 1e6
}

/** Biaya XTRA satu barang: harga × persen, tidak lebih dari batasnya. */
export function xtraFeeFor(price: number, r: XtraRate): number {
  const fee = price * r.rate
  return r.cap !== null ? Math.min(fee, r.cap) : fee
}

// Biaya Program Gratis Ongkir XTRA per kategori produk Shopee. Fungsi murni + data (tanpa Supabase).
//
// Sumber: Seller Centre → Pusat Edukasi Penjual, artikel "Kategori Produk Gratis Ongkir XTRA"
// (seller.shopee.co.id/edu/article/24877), tabel "biaya mulai 1 Desember 2026": berlaku untuk penjual
// Non-Shopee Mall mulai 1 Des 2026 dan penjual Shopee Mall mulai 1 Jan 2027. Kalau Shopee mengubah
// tarifnya, ganti tabel di bawah (dan XTRA_RATES_LABEL); produk yang sudah memilih kategori ikut.
//
// Biaya = harga jual (setelah diskon yang ditanggung penjual) × persen kategori,
// maksimal Rp60.000 per barang (ukuran biasa) / Rp80.000 per barang (ukuran khusus).
export const XTRA_RATES_LABEL = 'tarif Shopee mulai 1 Des 2026 (Shopee Mall: mulai 1 Jan 2027)'
/** Batas biaya XTRA per barang (Rp). */
export const XTRA_CAP = 60_000
export const XTRA_CAP_LARGE = 80_000

/**
 * Kategori belum dipilih: dihitung seperti kelompok E (9% / 11%), tarif semua sub kategori
 * Perawatan & Kecantikan dan kira-kira tengah tabel. Lebih aman daripada 4% lama yang kini terlalu rendah.
 */
export const DEFAULT_XTRA_CODE = 'E'
export const DEFAULT_XTRA_PCT = 9
export const DEFAULT_XTRA_PCT_LARGE = 11

export interface XtraCategory {
  /** Kunci tetap yang disimpan di products.xtra_category. */
  key: string
  /** Kategori utama di Shopee, mis. "Perawatan & Kecantikan". */
  group: string
  /** Sub kategori, mis. "Perawatan Wajah". */
  sub: string
  /** Huruf kelompok tarif Shopee (A–H). */
  code: string
  /** Persen untuk produk ukuran biasa dan ukuran khusus. */
  pct: number
  pctLarge: number
  /** Jenis produk; hanya diisi kalau satu sub kategori punya lebih dari satu tarif. */
  detail: string | null
}

type Row = [key: string, group: string, sub: string, code: string, pct: number, pctLarge: number, detail?: string]

const ROWS: Row[] = [
  ['aksesoris-fashion-aksesoris-fashion-lainnya', 'Aksesoris Fashion', 'Aksesoris Fashion Lainnya', 'E', 9, 11],
  ['aksesoris-fashion-aksesoris-rambut', 'Aksesoris Fashion', 'Aksesoris Rambut', 'H', 11, 13],
  ['aksesoris-fashion-aksesoris-tambahan-f', 'Aksesoris Fashion', 'Aksesoris Tambahan', 'F', 9.5, 11.5, 'Masker'],
  ['aksesoris-fashion-aksesoris-tambahan-h', 'Aksesoris Fashion', 'Aksesoris Tambahan', 'H', 11, 13, 'Aksesoris Tambahan Lainnya, Bordir, Bros & Pin, Kancing Manset, Liontin, Sapu Tangan, Tato Temporer'],
  ['aksesoris-fashion-anting', 'Aksesoris Fashion', 'Anting', 'H', 11, 13],
  ['aksesoris-fashion-cincin', 'Aksesoris Fashion', 'Cincin', 'H', 11, 13],
  ['aksesoris-fashion-dasi', 'Aksesoris Fashion', 'Dasi', 'H', 11, 13],
  ['aksesoris-fashion-gelang-kaki', 'Aksesoris Fashion', 'Gelang Kaki', 'H', 11, 13],
  ['aksesoris-fashion-gelang-tangan-bangle', 'Aksesoris Fashion', 'Gelang Tangan & Bangle', 'H', 11, 13],
  ['aksesoris-fashion-ikat-pinggang', 'Aksesoris Fashion', 'Ikat Pinggang', 'H', 11, 13],
  ['aksesoris-fashion-kacamata-aksesoris', 'Aksesoris Fashion', 'Kacamata & Aksesoris', 'H', 11, 13],
  ['aksesoris-fashion-kalung', 'Aksesoris Fashion', 'Kalung', 'H', 11, 13],
  ['aksesoris-fashion-logam-mulia', 'Aksesoris Fashion', 'Logam Mulia', 'C', 6.5, 8.5],
  ['aksesoris-fashion-perhiasan-berharga', 'Aksesoris Fashion', 'Perhiasan Berharga', 'C', 6.5, 8.5],
  ['aksesoris-fashion-sarung-tangan', 'Aksesoris Fashion', 'Sarung Tangan', 'H', 11, 13],
  ['aksesoris-fashion-set-paket-aksesoris', 'Aksesoris Fashion', 'Set & Paket Aksesoris', 'H', 11, 13],
  ['aksesoris-fashion-syal-selendang', 'Aksesoris Fashion', 'Syal & Selendang', 'H', 11, 13],
  ['aksesoris-fashion-topi', 'Aksesoris Fashion', 'Topi', 'H', 11, 13],
  ['audio-amplifier-mixer', 'Audio', 'Amplifier & Mixer', 'D', 8.5, 10.5],
  ['audio-audio-lainnya', 'Audio', 'Audio Lainnya', 'D', 8.5, 10.5],
  ['audio-earphone-headphone-headset', 'Audio', 'Earphone, Headphone, & Headset', 'D', 8.5, 10.5],
  ['audio-media-player', 'Audio', 'Media Player', 'D', 8.5, 10.5],
  ['audio-mikrofon-aksesoris', 'Audio', 'Mikrofon & Aksesoris', 'D', 8.5, 10.5],
  ['audio-perangkat-audio-speaker', 'Audio', 'Perangkat Audio & Speaker', 'D', 8.5, 10.5],
  ['buku-alat-tulis-alat-tulis', 'Buku & Alat Tulis', 'Alat Tulis', 'E', 9, 11],
  ['buku-alat-tulis-buku-alat-tulis-lainnya', 'Buku & Alat Tulis', 'Buku & Alat Tulis Lainnya', 'F', 9.5, 11.5],
  ['buku-alat-tulis-buku-tulis-kertas', 'Buku & Alat Tulis', 'Buku Tulis & Kertas', 'F', 9.5, 11.5],
  ['buku-alat-tulis-pembungkus-kado-kemasan-e', 'Buku & Alat Tulis', 'Pembungkus Kado & Kemasan', 'E', 9, 11, 'Bubble Wrap'],
  ['buku-alat-tulis-pembungkus-kado-kemasan-h', 'Buku & Alat Tulis', 'Pembungkus Kado & Kemasan', 'H', 11, 13, 'Bungkus Kado Lainnya, Kardus, Kertas Kado, Kotak Kado, Pita Kado, Tas Kado'],
  ['buku-alat-tulis-perlengkapan-menggambar', 'Buku & Alat Tulis', 'Perlengkapan Menggambar', 'E', 9, 11],
  ['buku-alat-tulis-perlengkapan-sekolah-kantor', 'Buku & Alat Tulis', 'Perlengkapan Sekolah & Kantor', 'E', 9, 11],
  ['buku-alat-tulis-surat-menyurat', 'Buku & Alat Tulis', 'Surat-Menyurat', 'E', 9, 11],
  ['buku-majalah-buku-majalah-lainnya', 'Buku & Majalah', 'Buku & Majalah Lainnya', 'F', 9.5, 11.5],
  ['buku-majalah-buku-bacaan-e', 'Buku & Majalah', 'Buku Bacaan', 'E', 9, 11, 'Komik'],
  ['buku-majalah-buku-bacaan-f', 'Buku & Majalah', 'Buku Bacaan', 'F', 9.5, 11.5, 'Action, Crime, & Thrillers, Agama & Filsafat, Biografi & Memoar, Bisnis & Investasi, Buku Anak-Anak, Buku Audio, Buku Bacaan Lainnya, Buku Resep & Masak, Fantasi, Hobi, Kamus, Kedokteran, Kesehatan, Kebugaran, & Diet, Komputer & Teknologi, Literatur Klasik, Musik, Parenting & Keluarga, Pendidikan, Pengembangan Diri & Karir, Pertanian, Kehutanan, & Perikanan, Politik, Hukum, & Ilmu Sosial, Psikologi & Hubungan, Romansa, Sains & Matematika, Sejarah & Budaya, Seni, Desain, & Fotografi, Stiker & Buku Mewarnai, Wisata & Turisme'],
  ['buku-majalah-buku-bacaan-h', 'Buku & Majalah', 'Buku Bacaan', 'H', 11, 13, 'Buku Bayi'],
  ['buku-majalah-e-book', 'Buku & Majalah', 'E-Book', 'E', 9, 11],
  ['buku-majalah-majalah-koran', 'Buku & Majalah', 'Majalah & Koran', 'E', 9, 11],
  ['elektronik-baterai', 'Elektronik', 'Baterai', 'D', 8.5, 10.5],
  ['elektronik-elektronik-lainnya', 'Elektronik', 'Elektronik Lainnya', 'D', 8.5, 10.5],
  ['elektronik-kelistrikan', 'Elektronik', 'Kelistrikan', 'F', 9.5, 11.5],
  ['elektronik-peralatan-listrik-besar', 'Elektronik', 'Peralatan Listrik Besar', 'D', 8.5, 10.5],
  ['elektronik-peralatan-listrik-kecil-d', 'Elektronik', 'Peralatan Listrik Kecil', 'D', 8.5, 10.5, 'Dehumidifier, Foot Bath & Spa, Mesin Fax, Mesin Jahit & Aksesoris, Penyedot Debu & Peralatan Perawatan Lantai, Perlengkapan Listrik Kecil Lainnya, Purifier, Purifier & Humidifier Lainnya, Setrika & Mesin Uap, Telepon Kabel, Telepon Lainnya, Telepon Wireless'],
  ['elektronik-peralatan-listrik-kecil-e', 'Elektronik', 'Peralatan Listrik Kecil', 'E', 9, 11, 'Flosser Elektrik'],
  ['elektronik-perangkat-dapur', 'Elektronik', 'Perangkat Dapur', 'D', 8.5, 10.5],
  ['elektronik-proyektor-aksesoris', 'Elektronik', 'Proyektor & Aksesoris', 'C', 6.5, 8.5],
  ['elektronik-remot-kontrol', 'Elektronik', 'Remot Kontrol', 'D', 8.5, 10.5],
  ['elektronik-rokok-elektronik-shisha', 'Elektronik', 'Rokok Elektronik & Shisha', 'D', 8.5, 10.5],
  ['elektronik-tv-aksesoris', 'Elektronik', 'TV & Aksesoris', 'D', 8.5, 10.5],
  ['fashion-bayi-anak-aksesoris-bayi-anak-b', 'Fashion Bayi & Anak', 'Aksesoris Bayi & Anak', 'B', 5, 7, 'Anting, Cincin, Gelang, Kalung, Perhiasan Lainnya'],
  ['fashion-bayi-anak-aksesoris-bayi-anak-e', 'Fashion Bayi & Anak', 'Aksesoris Bayi & Anak', 'E', 9, 11, 'Aksesoris Bayi & Anak Lainnya, Aksesoris Rambut, Alat Penutup Telinga, Dompet, Ikat Pinggang, Jam Tangan, Kacamata, Kaos Kaki, Ransel, Sarung Tangan, Syal, Tas & Koper Lainnya, Tas Selempang & Bahu, Tas Troli, Topi'],
  ['fashion-bayi-anak-aksesoris-bayi-anak-h', 'Fashion Bayi & Anak', 'Aksesoris Bayi & Anak', 'H', 11, 13, 'Jas Hujan, Perlengkapan Hujan Lainnya, Sepatu Boot Hujan'],
  ['fashion-bayi-anak-fashion-bayi-anak-lainnya', 'Fashion Bayi & Anak', 'Fashion Bayi & Anak Lainnya', 'E', 9, 11],
  ['fashion-bayi-anak-pakaian-anak-laki-laki', 'Fashion Bayi & Anak', 'Pakaian Anak Laki-Laki', 'E', 9, 11],
  ['fashion-bayi-anak-pakaian-anak-perempuan', 'Fashion Bayi & Anak', 'Pakaian Anak Perempuan', 'E', 9, 11],
  ['fashion-bayi-anak-pakaian-bayi', 'Fashion Bayi & Anak', 'Pakaian Bayi', 'E', 9, 11],
  ['fashion-bayi-anak-sepatu-anak-laki-laki', 'Fashion Bayi & Anak', 'Sepatu Anak Laki-Laki', 'E', 9, 11],
  ['fashion-bayi-anak-sepatu-anak-perempuan', 'Fashion Bayi & Anak', 'Sepatu Anak Perempuan', 'E', 9, 11],
  ['fashion-bayi-anak-sepatu-bayi', 'Fashion Bayi & Anak', 'Sepatu Bayi', 'E', 9, 11],
  ['fashion-muslim-fashion-muslim-lainnya', 'Fashion Muslim', 'Fashion Muslim Lainnya', 'E', 9, 11],
  ['fashion-muslim-mukena-perlengkapan-sholat', 'Fashion Muslim', 'Mukena & Perlengkapan Sholat', 'E', 9, 11],
  ['fashion-muslim-outerwear', 'Fashion Muslim', 'Outerwear', 'E', 9, 11],
  ['fashion-muslim-pakaian-muslim-anak', 'Fashion Muslim', 'Pakaian Muslim Anak', 'E', 9, 11],
  ['fashion-muslim-pakaian-muslim-pria', 'Fashion Muslim', 'Pakaian Muslim Pria', 'E', 9, 11],
  ['fashion-muslim-pakaian-muslim-wanita', 'Fashion Muslim', 'Pakaian Muslim Wanita', 'E', 9, 11],
  ['fashion-muslim-set', 'Fashion Muslim', 'Set', 'E', 9, 11],
  ['gaming-konsol-aksesoris-konsol', 'Gaming & Konsol', 'Aksesoris Konsol', 'D', 8.5, 10.5],
  ['gaming-konsol-gaming-konsol-lainnya', 'Gaming & Konsol', 'Gaming & Konsol Lainnya', 'D', 8.5, 10.5],
  ['gaming-konsol-konsol-game', 'Gaming & Konsol', 'Konsol Game', 'D', 8.5, 10.5],
  ['gaming-konsol-video-game', 'Gaming & Konsol', 'Video Game', 'D', 8.5, 10.5],
  ['handphone-aksesoris-aksesoris', 'Handphone & Aksesoris', 'Aksesoris', 'D', 8.5, 10.5],
  ['handphone-aksesoris-handphone', 'Handphone & Aksesoris', 'Handphone', 'A', 1.5, 3.5],
  ['handphone-aksesoris-handphone-aksesoris-lainnya', 'Handphone & Aksesoris', 'Handphone & Aksesoris Lainnya', 'D', 8.5, 10.5],
  ['handphone-aksesoris-kartu-perdana', 'Handphone & Aksesoris', 'Kartu Perdana', 'D', 8.5, 10.5],
  ['handphone-aksesoris-perangkat-wearable', 'Handphone & Aksesoris', 'Perangkat Wearable', 'D', 8.5, 10.5],
  ['handphone-aksesoris-tablet', 'Handphone & Aksesoris', 'Tablet', 'A', 1.5, 3.5],
  ['handphone-aksesoris-walkie-talkie', 'Handphone & Aksesoris', 'Walkie Talkie', 'D', 8.5, 10.5],
  ['hewan-peliharaan-aksesoris-hewan-peliharaan', 'Hewan Peliharaan', 'Aksesoris Hewan Peliharaan', 'H', 11, 13],
  ['hewan-peliharaan-grooming-hewan', 'Hewan Peliharaan', 'Grooming Hewan', 'H', 11, 13],
  ['hewan-peliharaan-hewan-peliharaan-lainnya', 'Hewan Peliharaan', 'Hewan Peliharaan Lainnya', 'E', 9, 11],
  ['hewan-peliharaan-litter-toilet', 'Hewan Peliharaan', 'Litter & Toilet', 'H', 11, 13],
  ['hewan-peliharaan-makanan-hewan', 'Hewan Peliharaan', 'Makanan Hewan', 'H', 11, 13],
  ['hewan-peliharaan-pakaian-aksesoris-hewan', 'Hewan Peliharaan', 'Pakaian & Aksesoris Hewan', 'H', 11, 13],
  ['hewan-peliharaan-perawatan-kesehatan-hewan', 'Hewan Peliharaan', 'Perawatan Kesehatan Hewan', 'H', 11, 13],
  ['hobi-koleksi-alat-aksesoris-musik', 'Hobi & Koleksi', 'Alat & Aksesoris Musik', 'E', 9, 11],
  ['hobi-koleksi-album-foto', 'Hobi & Koleksi', 'Album Foto', 'E', 9, 11],
  ['hobi-koleksi-cd-dvd-bluray', 'Hobi & Koleksi', 'CD, DVD & Bluray', 'H', 11, 13],
  ['hobi-koleksi-hobi-koleksi-lainnya', 'Hobi & Koleksi', 'Hobi & Koleksi Lainnya', 'E', 9, 11],
  ['hobi-koleksi-koleksi', 'Hobi & Koleksi', 'Koleksi', 'H', 11, 13],
  ['hobi-koleksi-mainan-games', 'Hobi & Koleksi', 'Mainan & Games', 'H', 11, 13],
  ['hobi-koleksi-perlengkapan-menjahit', 'Hobi & Koleksi', 'Perlengkapan Menjahit', 'F', 9.5, 11.5],
  ['hobi-koleksi-piringan-hitam', 'Hobi & Koleksi', 'Piringan Hitam', 'H', 11, 13],
  ['hobi-koleksi-souvenir-hadiah', 'Hobi & Koleksi', 'Souvenir & Hadiah', 'H', 11, 13],
  ['ibu-bayi-ibu-bayi-lainnya', 'Ibu & Bayi', 'Ibu & Bayi Lainnya', 'E', 9, 11],
  ['ibu-bayi-kamar-bayi', 'Ibu & Bayi', 'Kamar Bayi', 'E', 9, 11],
  ['ibu-bayi-keamanan-bayi', 'Ibu & Bayi', 'Keamanan Bayi', 'E', 9, 11],
  ['ibu-bayi-kesehatan-bayi', 'Ibu & Bayi', 'Kesehatan Bayi', 'E', 9, 11],
  ['ibu-bayi-kesehatan-kehamilan', 'Ibu & Bayi', 'Kesehatan Kehamilan', 'E', 9, 11],
  ['ibu-bayi-mainan', 'Ibu & Bayi', 'Mainan', 'H', 11, 13],
  ['ibu-bayi-perlengkapan-ibu-hamil', 'Ibu & Bayi', 'Perlengkapan Ibu Hamil', 'E', 9, 11],
  ['ibu-bayi-perlengkapan-makan-bayi', 'Ibu & Bayi', 'Perlengkapan Makan Bayi', 'E', 9, 11],
  ['ibu-bayi-perlengkapan-mandi', 'Ibu & Bayi', 'Perlengkapan Mandi', 'E', 9, 11],
  ['ibu-bayi-perlengkapan-travelling-bayi', 'Ibu & Bayi', 'Perlengkapan Travelling Bayi', 'E', 9, 11],
  ['ibu-bayi-popok-pispot', 'Ibu & Bayi', 'Popok & Pispot', 'E', 9, 11],
  ['ibu-bayi-set-paket-hadiah', 'Ibu & Bayi', 'Set & Paket Hadiah', 'E', 9, 11],
  ['ibu-bayi-susu-formula-makanan-bayi', 'Ibu & Bayi', 'Susu Formula & Makanan Bayi', 'E', 9, 11],
  ['jam-tangan-aksesoris-jam-tangan', 'Jam Tangan', 'Aksesoris Jam Tangan', 'H', 11, 13],
  ['jam-tangan-jam-tangan-couple', 'Jam Tangan', 'Jam Tangan Couple', 'H', 11, 13],
  ['jam-tangan-jam-tangan-lainnya', 'Jam Tangan', 'Jam Tangan Lainnya', 'H', 11, 13],
  ['jam-tangan-jam-tangan-pria', 'Jam Tangan', 'Jam Tangan Pria', 'H', 11, 13],
  ['jam-tangan-jam-tangan-wanita', 'Jam Tangan', 'Jam Tangan Wanita', 'H', 11, 13],
  ['kamera-drone-aksesoris-drone', 'Kamera & Drone', 'Aksesoris Drone', 'D', 8.5, 10.5],
  ['kamera-drone-aksesoris-kamera', 'Kamera & Drone', 'Aksesoris Kamera', 'D', 8.5, 10.5],
  ['kamera-drone-aksesoris-lensa', 'Kamera & Drone', 'Aksesoris Lensa', 'D', 8.5, 10.5],
  ['kamera-drone-drone', 'Kamera & Drone', 'Drone', 'D', 8.5, 10.5],
  ['kamera-drone-kamera', 'Kamera & Drone', 'Kamera', 'B', 5, 7],
  ['kamera-drone-kamera-drone-lainnya', 'Kamera & Drone', 'Kamera & Drone Lainnya', 'D', 8.5, 10.5],
  ['kamera-drone-kamera-keamanan', 'Kamera & Drone', 'Kamera Keamanan', 'D', 8.5, 10.5],
  ['kamera-drone-lensa', 'Kamera & Drone', 'Lensa', 'D', 8.5, 10.5],
  ['kamera-drone-perawatan-kamera', 'Kamera & Drone', 'Perawatan Kamera', 'D', 8.5, 10.5],
  ['kesehatan-kesehatan-lainnya', 'Kesehatan', 'Kesehatan Lainnya', 'E', 9, 11],
  ['kesehatan-kesehatan-seksual', 'Kesehatan', 'Kesehatan Seksual', 'D', 8.5, 10.5],
  ['kesehatan-obat-obatan-alat-kesehatan', 'Kesehatan', 'Obat-obatan & Alat Kesehatan', 'E', 9, 11],
  ['kesehatan-perawatan-diri-d', 'Kesehatan', 'Perawatan Diri', 'D', 8.5, 10.5, 'Cairan Lensa & Obat Tetes Mata, Popok Dewasa'],
  ['kesehatan-perawatan-diri-e', 'Kesehatan', 'Perawatan Diri', 'E', 9, 11, 'Alat Ortodontik, Alat Pijat & Terapi, Anti Nyamuk & Serangga, Cream Kewanitaan, Dental Floss, Hand Sanitizer, Kesehatan Mulut Lainnya, Kewanitaan Lainnya, Menstrual Cup, Obat Kumur, Pasta Gigi, Pembalut & Panty Liner, Pembersih Kewanitaan, Pemutih Gigi, Perawatan Diri Lainnya, Perawatan Gigi Palsu, Perawatan Telinga, Sikat Gigi, Sikat Gigi Elektrik, Tampon, Tes Kehamilan & Kesuburan'],
  ['kesehatan-perawatan-diri-h', 'Kesehatan', 'Perawatan Diri', 'H', 11, 13, 'Kesehatan Mata Lainnya, Lensa Kontak'],
  ['kesehatan-suplemen-makanan', 'Kesehatan', 'Suplemen Makanan', 'E', 9, 11],
  ['komputer-aksesoris-aksesoris-desktop-laptop', 'Komputer & Aksesoris', 'Aksesoris Desktop & Laptop', 'D', 8.5, 10.5],
  ['komputer-aksesoris-desktop', 'Komputer & Aksesoris', 'Desktop', 'A', 1.5, 3.5],
  ['komputer-aksesoris-keyboard-mouse', 'Komputer & Aksesoris', 'Keyboard & Mouse', 'D', 8.5, 10.5],
  ['komputer-aksesoris-komponen-desktop-laptop-b', 'Komputer & Aksesoris', 'Komponen Desktop & Laptop', 'B', 5, 7, 'Casing Komputer, Fan & Heatsink, Komponen Desktop & Laptop Lainnya, Memory RAM, Motherboard, Optical Drive, Power Supply, Processor, Thermal Paste, UPS & Stabilizer, VGA Card'],
  ['komputer-aksesoris-komponen-desktop-laptop-d', 'Komputer & Aksesoris', 'Komponen Desktop & Laptop', 'D', 8.5, 10.5, 'Sound Card'],
  ['komputer-aksesoris-komponen-network', 'Komputer & Aksesoris', 'Komponen Network', 'D', 8.5, 10.5],
  ['komputer-aksesoris-komputer-aksesoris-lainnya', 'Komputer & Aksesoris', 'Komputer & Aksesoris Lainnya', 'D', 8.5, 10.5],
  ['komputer-aksesoris-laptop', 'Komputer & Aksesoris', 'Laptop', 'A', 1.5, 3.5],
  ['komputer-aksesoris-monitor', 'Komputer & Aksesoris', 'Monitor', 'A', 1.5, 3.5],
  ['komputer-aksesoris-penyimpanan-data', 'Komputer & Aksesoris', 'Penyimpanan Data', 'C', 6.5, 8.5],
  ['komputer-aksesoris-peralatan-kantor', 'Komputer & Aksesoris', 'Peralatan Kantor', 'C', 6.5, 8.5],
  ['komputer-aksesoris-printer-scanner', 'Komputer & Aksesoris', 'Printer & Scanner', 'B', 5, 7],
  ['komputer-aksesoris-software', 'Komputer & Aksesoris', 'Software', 'D', 8.5, 10.5],
  ['koper-tas-travel-aksesoris-travel', 'Koper & Tas Travel', 'Aksesoris Travel', 'H', 11, 13],
  ['koper-tas-travel-koper', 'Koper & Tas Travel', 'Koper', 'H', 11, 13],
  ['koper-tas-travel-koper-tas-travel-lainnya', 'Koper & Tas Travel', 'Koper & Tas Travel Lainnya', 'H', 11, 13],
  ['koper-tas-travel-tas-travel', 'Koper & Tas Travel', 'Tas Travel', 'H', 11, 13],
  ['makanan-minuman-bahan-baking', 'Makanan & Minuman', 'Bahan Baking', 'F', 9.5, 11.5],
  ['makanan-minuman-kebutuhan-memasak', 'Makanan & Minuman', 'Kebutuhan Memasak', 'F', 9.5, 11.5],
  ['makanan-minuman-makanan-minuman-lainnya', 'Makanan & Minuman', 'Makanan & Minuman Lainnya', 'F', 9.5, 11.5],
  ['makanan-minuman-makanan-instan', 'Makanan & Minuman', 'Makanan Instan', 'F', 9.5, 11.5],
  ['makanan-minuman-makanan-ringan', 'Makanan & Minuman', 'Makanan Ringan', 'F', 9.5, 11.5],
  ['makanan-minuman-makanan-segar-beku', 'Makanan & Minuman', 'Makanan Segar & Beku', 'F', 9.5, 11.5],
  ['makanan-minuman-menu-sarapan', 'Makanan & Minuman', 'Menu Sarapan', 'F', 9.5, 11.5],
  ['makanan-minuman-minuman', 'Makanan & Minuman', 'Minuman', 'F', 9.5, 11.5],
  ['makanan-minuman-minuman-alkohol', 'Makanan & Minuman', 'Minuman Alkohol', 'F', 9.5, 11.5],
  ['makanan-minuman-roti-kue', 'Makanan & Minuman', 'Roti & Kue', 'F', 9.5, 11.5],
  ['makanan-minuman-set-hadiah-hampers', 'Makanan & Minuman', 'Set Hadiah & Hampers', 'F', 9.5, 11.5],
  ['makanan-minuman-susu-olahan', 'Makanan & Minuman', 'Susu & Olahan', 'F', 9.5, 11.5],
  ['mobil-aksesoris-eksterior-mobil', 'Mobil', 'Aksesoris Eksterior Mobil', 'F', 9.5, 11.5],
  ['mobil-aksesoris-interior-mobil', 'Mobil', 'Aksesoris Interior Mobil', 'F', 9.5, 11.5],
  ['mobil-gantungan-sarung-kunci-kendaraan', 'Mobil', 'Gantungan & Sarung Kunci Kendaraan', 'F', 9.5, 11.5],
  ['mobil-mobil', 'Mobil', 'Mobil', 'F', 9.5, 11.5],
  ['mobil-mobil-lainnya', 'Mobil', 'Mobil Lainnya', 'F', 9.5, 11.5],
  ['mobil-oli-pelumas-kendaraan', 'Mobil', 'Oli & Pelumas Kendaraan', 'F', 9.5, 11.5],
  ['mobil-perawatan-kendaraan', 'Mobil', 'Perawatan Kendaraan', 'F', 9.5, 11.5],
  ['mobil-perkakas-perlengkapan-kendaraan', 'Mobil', 'Perkakas & Perlengkapan Kendaraan', 'F', 9.5, 11.5],
  ['mobil-suku-cadang-mobil', 'Mobil', 'Suku Cadang Mobil', 'F', 9.5, 11.5],
  ['olahraga-outdoor-aksesoris-olahraga-aktivitas-outdoor-f', 'Olahraga & Outdoor', 'Aksesoris Olahraga & Aktivitas Outdoor', 'F', 9.5, 11.5, 'Jas Hujan'],
  ['olahraga-outdoor-aksesoris-olahraga-aktivitas-outdoor-h', 'Olahraga & Outdoor', 'Aksesoris Olahraga & Aktivitas Outdoor', 'H', 11, 13, 'Aksesoris Olahraga & Aktivitas Outdoor Lainnya, Alat Pelindung Gym, Alat Training, Gelang Olahraga, Ikat Kepala Olahraga, Payung, Pelindung Mulut & Sport Tape, Stopwatch & Pedometer, Tas Anti Air, Tas Sepatu, Topi Olahraga & Aktivitas Outdoor'],
  ['olahraga-outdoor-alat-rekreasi-olahraga-aktivitas-outdoor', 'Olahraga & Outdoor', 'Alat Rekreasi Olahraga & Aktivitas Outdoor', 'H', 11, 13],
  ['olahraga-outdoor-olahraga-outdoor-lainnya', 'Olahraga & Outdoor', 'Olahraga & Outdoor Lainnya', 'H', 11, 13],
  ['olahraga-outdoor-pakaian-olahraga-aktivitas-outdoor-f', 'Olahraga & Outdoor', 'Pakaian Olahraga & Aktivitas Outdoor', 'F', 9.5, 11.5, 'Pakaian Olahraga Anak'],
  ['olahraga-outdoor-pakaian-olahraga-aktivitas-outdoor-h', 'Olahraga & Outdoor', 'Pakaian Olahraga & Aktivitas Outdoor', 'H', 11, 13, 'Atasan Olahraga, Baju Renang Wanita, Bawahan Olahraga, Bikini, Celana Renang Pria, Jaket Olahraga, Jersey, Pakaian Olahraga & Aktivitas Outdoor Lainnya, Pakaian Renang Lainnya, Rash Guard, Set Pakaian Olahraga & Aktivitas Outdoor, Sports Bra'],
  ['olahraga-outdoor-sepatu-olahraga', 'Olahraga & Outdoor', 'Sepatu Olahraga', 'H', 11, 13],
  ['pakaian-pria-atasan', 'Pakaian Pria', 'Atasan', 'F', 9.5, 11.5],
  ['pakaian-pria-celana-panjang', 'Pakaian Pria', 'Celana Panjang', 'F', 9.5, 11.5],
  ['pakaian-pria-celana-panjang-jeans', 'Pakaian Pria', 'Celana Panjang Jeans', 'F', 9.5, 11.5],
  ['pakaian-pria-celana-pendek', 'Pakaian Pria', 'Celana Pendek', 'F', 9.5, 11.5],
  ['pakaian-pria-hoodie-sweatshirt', 'Pakaian Pria', 'Hoodie & Sweatshirt', 'F', 9.5, 11.5],
  ['pakaian-pria-jaket-mantel-rompi', 'Pakaian Pria', 'Jaket, Mantel, & Rompi', 'F', 9.5, 11.5],
  ['pakaian-pria-jas-formal', 'Pakaian Pria', 'Jas Formal', 'F', 9.5, 11.5],
  ['pakaian-pria-kaos-kaki', 'Pakaian Pria', 'Kaos Kaki', 'G', 10.5, 12],
  ['pakaian-pria-kostum', 'Pakaian Pria', 'Kostum', 'F', 9.5, 11.5],
  ['pakaian-pria-pakaian-dalam', 'Pakaian Pria', 'Pakaian Dalam', 'F', 9.5, 11.5],
  ['pakaian-pria-pakaian-kerja', 'Pakaian Pria', 'Pakaian Kerja', 'F', 9.5, 11.5],
  ['pakaian-pria-pakaian-pria-lainnya', 'Pakaian Pria', 'Pakaian Pria Lainnya', 'F', 9.5, 11.5],
  ['pakaian-pria-pakaian-tidur', 'Pakaian Pria', 'Pakaian Tidur', 'F', 9.5, 11.5],
  ['pakaian-pria-pakaian-tradisional', 'Pakaian Pria', 'Pakaian Tradisional', 'F', 9.5, 11.5],
  ['pakaian-pria-set-pakaian-pria', 'Pakaian Pria', 'Set Pakaian Pria', 'F', 9.5, 11.5],
  ['pakaian-pria-sweater-cardigan', 'Pakaian Pria', 'Sweater & Cardigan', 'F', 9.5, 11.5],
  ['pakaian-wanita-atasan', 'Pakaian Wanita', 'Atasan', 'E', 9, 11],
  ['pakaian-wanita-baju-hamil', 'Pakaian Wanita', 'Baju Hamil', 'E', 9, 11],
  ['pakaian-wanita-celana-jeans', 'Pakaian Wanita', 'Celana Jeans', 'E', 9, 11],
  ['pakaian-wanita-celana-panjang-legging', 'Pakaian Wanita', 'Celana Panjang & Legging', 'E', 9, 11],
  ['pakaian-wanita-celana-pendek', 'Pakaian Wanita', 'Celana Pendek', 'E', 9, 11],
  ['pakaian-wanita-dress', 'Pakaian Wanita', 'Dress', 'E', 9, 11],
  ['pakaian-wanita-hoodie-sweatshirt', 'Pakaian Wanita', 'Hoodie & Sweatshirt', 'E', 9, 11],
  ['pakaian-wanita-jaket-mantel-rompi', 'Pakaian Wanita', 'Jaket, Mantel, & Rompi', 'E', 9, 11],
  ['pakaian-wanita-jumpsuit-playsuit-overall', 'Pakaian Wanita', 'Jumpsuit, Playsuit, & Overall', 'E', 9, 11],
  ['pakaian-wanita-kain', 'Pakaian Wanita', 'Kain', 'E', 9, 11],
  ['pakaian-wanita-kaos-kaki-stocking', 'Pakaian Wanita', 'Kaos Kaki & Stocking', 'G', 10.5, 12.5],
  ['pakaian-wanita-kostum', 'Pakaian Wanita', 'Kostum', 'E', 9, 11],
  ['pakaian-wanita-pakaian-dalam', 'Pakaian Wanita', 'Pakaian Dalam', 'E', 9, 11],
  ['pakaian-wanita-pakaian-tidur-piyama', 'Pakaian Wanita', 'Pakaian Tidur & Piyama', 'E', 9, 11],
  ['pakaian-wanita-pakaian-tradisional', 'Pakaian Wanita', 'Pakaian Tradisional', 'E', 9, 11],
  ['pakaian-wanita-pakaian-wanita-lainnya', 'Pakaian Wanita', 'Pakaian Wanita Lainnya', 'E', 9, 11],
  ['pakaian-wanita-rok', 'Pakaian Wanita', 'Rok', 'E', 9, 11],
  ['pakaian-wanita-set', 'Pakaian Wanita', 'Set', 'E', 9, 11],
  ['pakaian-wanita-sweater-cardigan', 'Pakaian Wanita', 'Sweater & Cardigan', 'E', 9, 11],
  ['pakaian-wanita-wedding-dress', 'Pakaian Wanita', 'Wedding Dress', 'E', 9, 11],
  ['perawatan-kecantikan-alat-kecantikan', 'Perawatan & Kecantikan', 'Alat Kecantikan', 'E', 9, 11],
  ['perawatan-kecantikan-kosmetik', 'Perawatan & Kecantikan', 'Kosmetik', 'E', 9, 11],
  ['perawatan-kecantikan-paket-set-kecantikan', 'Perawatan & Kecantikan', 'Paket & Set Kecantikan', 'E', 9, 11],
  ['perawatan-kecantikan-parfum-wewangian', 'Perawatan & Kecantikan', 'Parfum & Wewangian', 'E', 9, 11],
  ['perawatan-kecantikan-perawatan-kecantikan-lainnya', 'Perawatan & Kecantikan', 'Perawatan & Kecantikan Lainnya', 'E', 9, 11],
  ['perawatan-kecantikan-perawatan-pria', 'Perawatan & Kecantikan', 'Perawatan Pria', 'E', 9, 11],
  ['perawatan-kecantikan-perawatan-rambut', 'Perawatan & Kecantikan', 'Perawatan Rambut', 'E', 9, 11],
  ['perawatan-kecantikan-perawatan-tangan-kaki-kuku', 'Perawatan & Kecantikan', 'Perawatan Tangan, Kaki & Kuku', 'E', 9, 11],
  ['perawatan-kecantikan-perawatan-tubuh', 'Perawatan & Kecantikan', 'Perawatan Tubuh', 'E', 9, 11],
  ['perawatan-kecantikan-perawatan-wajah', 'Perawatan & Kecantikan', 'Perawatan Wajah', 'E', 9, 11],
  ['perlengkapan-rumah-alat-pengaman', 'Perlengkapan Rumah', 'Alat Pengaman', 'H', 11, 13],
  ['perlengkapan-rumah-alat-pertukangan-renovasi-rumah', 'Perlengkapan Rumah', 'Alat Pertukangan & Renovasi Rumah', 'H', 11, 13],
  ['perlengkapan-rumah-dekorasi-f', 'Perlengkapan Rumah', 'Dekorasi', 'F', 9.5, 11.5, 'Furniture & Pelindung Furniture'],
  ['perlengkapan-rumah-dekorasi-h', 'Perlengkapan Rumah', 'Dekorasi', 'H', 11, 13, 'Bingkai Foto & Pajangan Dinding, Bunga, Cermin, Dekorasi Lainnya, Jam Dinding, Karpet & Tikar, Keset, Lilin & Tempat Lilin, Taplak Meja, Tirai & Tirai Gulung, Vas & Bejana, Wallpaper & Stiker Dinding'],
  ['perlengkapan-rumah-furniture', 'Perlengkapan Rumah', 'Furniture', 'F', 9.5, 11.5],
  ['perlengkapan-rumah-kamar-mandi', 'Perlengkapan Rumah', 'Kamar Mandi', 'H', 11, 13],
  ['perlengkapan-rumah-kamar-tidur', 'Perlengkapan Rumah', 'Kamar Tidur', 'F', 9.5, 11.5],
  ['perlengkapan-rumah-lampu', 'Perlengkapan Rumah', 'Lampu', 'F', 9.5, 11.5],
  ['perlengkapan-rumah-organizer-rumah', 'Perlengkapan Rumah', 'Organizer Rumah', 'H', 11, 13],
  ['perlengkapan-rumah-penghangat-tangan-kantong-kompres', 'Perlengkapan Rumah', 'Penghangat Tangan & Kantong Kompres', 'H', 11, 13],
  ['perlengkapan-rumah-pengharum-ruangan-aromaterapi-d', 'Perlengkapan Rumah', 'Pengharum Ruangan & Aromaterapi', 'D', 8.5, 10.5, 'Minyak Esensial'],
  ['perlengkapan-rumah-pengharum-ruangan-aromaterapi-e', 'Perlengkapan Rumah', 'Pengharum Ruangan & Aromaterapi', 'E', 9, 10.5, 'Diffuser, Humidifier, & Oil Burner, Pengharum Ruangan, Pengharum Ruangan & Aromaterapi Lainnya'],
  ['perlengkapan-rumah-peralatan-makan', 'Perlengkapan Rumah', 'Peralatan Makan', 'E', 9, 10.5],
  ['perlengkapan-rumah-perawatan-rumah', 'Perlengkapan Rumah', 'Perawatan Rumah', 'H', 11, 13],
  ['perlengkapan-rumah-perlengkapan-dapur-d', 'Perlengkapan Rumah', 'Perlengkapan Dapur', 'D', 8.5, 10.5, 'Sealer'],
  ['perlengkapan-rumah-perlengkapan-dapur-e', 'Perlengkapan Rumah', 'Perlengkapan Dapur', 'E', 9, 10.5, 'Alat & Aksesoris Pemanggang, Alat & Dekorasi Baking, Gelas & Sendok Takar, Panci, Parutan & Peeler, Penggorengan, Pengocok Telur, Pisau & Gunting Dapur, Saringan, Spatula & Capitan, Talenan'],
  ['perlengkapan-rumah-perlengkapan-dapur-h', 'Perlengkapan Rumah', 'Perlengkapan Dapur', 'H', 11, 13, 'Aluminium Foil, Celemek & Pelindung Tangan, Cling Wrap, Korek Api & Pemantik, Pembuka Tutup Kaleng & Botol, Peralatan Teh, Kopi, & Bartending, Perlengkapan Dapur Lainnya, Rak Dapur, Tempat Penyimpanan Makanan, Timbangan Dapur'],
  ['perlengkapan-rumah-perlengkapan-keagamaan', 'Perlengkapan Rumah', 'Perlengkapan Keagamaan', 'E', 9, 10.5],
  ['perlengkapan-rumah-perlengkapan-pesta', 'Perlengkapan Rumah', 'Perlengkapan Pesta', 'H', 11, 13],
  ['perlengkapan-rumah-perlengkapan-rumah-lainnya', 'Perlengkapan Rumah', 'Perlengkapan Rumah Lainnya', 'E', 9, 10.5],
  ['perlengkapan-rumah-taman', 'Perlengkapan Rumah', 'Taman', 'H', 11, 13],
  ['sepatu-pria-aksesoris-perawatan-sepatu', 'Sepatu Pria', 'Aksesoris & Perawatan Sepatu', 'G', 10.5, 12.5],
  ['sepatu-pria-boot', 'Sepatu Pria', 'Boot', 'G', 10.5, 12.5],
  ['sepatu-pria-loafer', 'Sepatu Pria', 'Loafer', 'G', 10.5, 12.5],
  ['sepatu-pria-oxford', 'Sepatu Pria', 'Oxford', 'G', 10.5, 12.5],
  ['sepatu-pria-sandal', 'Sepatu Pria', 'Sandal', 'G', 10.5, 12.5],
  ['sepatu-pria-sepatu-pria-lainnya', 'Sepatu Pria', 'Sepatu Pria Lainnya', 'G', 10.5, 12.5],
  ['sepatu-pria-slip-on-mules', 'Sepatu Pria', 'Slip-On & Mules', 'G', 10.5, 12.5],
  ['sepatu-pria-sneakers', 'Sepatu Pria', 'Sneakers', 'G', 10.5, 12.5],
  ['sepatu-wanita-aksesoris-perawatan-sepatu', 'Sepatu Wanita', 'Aksesoris & Perawatan Sepatu', 'G', 10.5, 12.5],
  ['sepatu-wanita-boots', 'Sepatu Wanita', 'Boots', 'G', 10.5, 12.5],
  ['sepatu-wanita-heels', 'Sepatu Wanita', 'Heels', 'G', 10.5, 12.5],
  ['sepatu-wanita-sandal-jepit-sandal-lainnya', 'Sepatu Wanita', 'Sandal Jepit & Sandal Lainnya', 'G', 10.5, 12.5],
  ['sepatu-wanita-sepatu-flat', 'Sepatu Wanita', 'Sepatu Flat', 'G', 10.5, 12.5],
  ['sepatu-wanita-sepatu-wanita-lainnya', 'Sepatu Wanita', 'Sepatu Wanita Lainnya', 'G', 10.5, 12.5],
  ['sepatu-wanita-sneakers', 'Sepatu Wanita', 'Sneakers', 'G', 10.5, 12.5],
  ['sepatu-wanita-wedges', 'Sepatu Wanita', 'Wedges', 'G', 10.5, 12.5],
  ['sepeda-motor-aksesoris-sepeda-motor', 'Sepeda Motor', 'Aksesoris Sepeda Motor', 'F', 9.5, 11.5],
  ['sepeda-motor-helm-aksesoris-pengendara-motor', 'Sepeda Motor', 'Helm & Aksesoris Pengendara Motor', 'F', 9.5, 11.5],
  ['sepeda-motor-sepeda-motor', 'Sepeda Motor', 'Sepeda Motor', 'F', 9.5, 11.5],
  ['sepeda-motor-sepeda-motor-lainnya', 'Sepeda Motor', 'Sepeda Motor Lainnya', 'F', 9.5, 11.5],
  ['sepeda-motor-suku-cadang-motor', 'Sepeda Motor', 'Suku Cadang Motor', 'F', 9.5, 11.5],
  ['tas-pria-clutch', 'Tas Pria', 'Clutch', 'H', 11, 13],
  ['tas-pria-dompet', 'Tas Pria', 'Dompet', 'H', 11, 13],
  ['tas-pria-ransel-pria', 'Tas Pria', 'Ransel Pria', 'H', 11, 13],
  ['tas-pria-tas-kerja', 'Tas Pria', 'Tas Kerja', 'H', 11, 13],
  ['tas-pria-tas-laptop', 'Tas Pria', 'Tas Laptop', 'H', 11, 13],
  ['tas-pria-tas-pinggang-pria', 'Tas Pria', 'Tas Pinggang Pria', 'H', 11, 13],
  ['tas-pria-tas-selempang-bahu-pria', 'Tas Pria', 'Tas Selempang & Bahu Pria', 'H', 11, 13],
  ['tas-pria-tote-bag', 'Tas Pria', 'Tote Bag', 'H', 11, 13],
  ['tas-wanita-aksesoris-tas', 'Tas Wanita', 'Aksesoris Tas', 'H', 11, 13],
  ['tas-wanita-clutch', 'Tas Wanita', 'Clutch', 'H', 11, 13],
  ['tas-wanita-dompet-wanita', 'Tas Wanita', 'Dompet Wanita', 'H', 11, 13],
  ['tas-wanita-ransel-wanita', 'Tas Wanita', 'Ransel Wanita', 'H', 11, 13],
  ['tas-wanita-tas-laptop', 'Tas Wanita', 'Tas Laptop', 'H', 11, 13],
  ['tas-wanita-tas-pinggang-wanita', 'Tas Wanita', 'Tas Pinggang Wanita', 'H', 11, 13],
  ['tas-wanita-tas-selempang-bahu-wanita', 'Tas Wanita', 'Tas Selempang & Bahu Wanita', 'H', 11, 13],
  ['tas-wanita-tas-wanita-lainnya', 'Tas Wanita', 'Tas Wanita Lainnya', 'H', 11, 13],
  ['tas-wanita-top-handle-bag', 'Tas Wanita', 'Top Handle Bag', 'H', 11, 13],
  ['tas-wanita-tote-bag', 'Tas Wanita', 'Tote Bag', 'H', 11, 13],
]

export const XTRA_CATEGORIES: XtraCategory[] = ROWS.map(([key, group, sub, code, pct, pctLarge, detail]) => ({
  key,
  group,
  sub,
  code,
  pct,
  pctLarge,
  detail: detail ?? null,
}))

const BY_KEY = new Map(XTRA_CATEGORIES.map((c) => [c.key, c]))

export function findXtraCategory(key: string | null | undefined): XtraCategory | null {
  return key ? (BY_KEY.get(key) ?? null) : null
}

/** Kategori utama berurutan, masing-masing dengan sub kategorinya (untuk dropdown). */
export function xtraCategoryGroups(): { group: string; items: XtraCategory[] }[] {
  const map = new Map<string, XtraCategory[]>()
  for (const c of XTRA_CATEGORIES) map.set(c.group, [...(map.get(c.group) ?? []), c])
  return [...map].map(([group, items]) => ({ group, items }))
}

/** Nama pilihan di dropdown: "Perawatan Wajah" atau "Perawatan Diri: Popok Dewasa, …" kalau tarifnya dibedakan. */
export function xtraCategoryLabel(c: XtraCategory, maxDetail = 48): string {
  if (!c.detail) return c.sub
  const d = c.detail.length > maxDetail ? `${c.detail.slice(0, maxDetail).replace(/[\s,]+\S*$/, '')}, dll.` : c.detail
  return `${c.sub}: ${d}`
}

/** Persen (pecahan) dan batas per barang. */
export interface XtraRate {
  rate: number
  cap: number | null
}

/**
 * Tarif XTRA yang berlaku. `discount` = selisih tarif toko dari tabel Shopee (pecahan, Pengaturan hitungan).
 * Kategori belum dipilih (null) = kelompok E (DEFAULT_XTRA_PCT), ikut dikurangi selisih toko.
 */
export function xtraRateOf(category: XtraCategory | null, large: boolean, discount = 0): XtraRate {
  const pct = category
    ? large
      ? category.pctLarge
      : category.pct
    : large
      ? DEFAULT_XTRA_PCT_LARGE
      : DEFAULT_XTRA_PCT
  // Dibulatkan supaya 9 − 1,5 tidak jadi 0.07500000000000001.
  const rate = Math.max(0, Math.round((pct / 100 - discount) * 1e6) / 1e6)
  return { rate, cap: large ? XTRA_CAP_LARGE : XTRA_CAP }
}

/** Biaya XTRA satu barang: harga × persen, tidak lebih dari batasnya. */
export function xtraFeeFor(price: number, r: XtraRate): number {
  const fee = price * r.rate
  return r.cap !== null ? Math.min(fee, r.cap) : fee
}

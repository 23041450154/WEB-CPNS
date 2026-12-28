import type { BankKind } from "./types";

export type Bagian = { judul: string; isi: string[] };
export type Materi = {
  slug: string;
  kind: Exclude<BankKind, "SKB">;
  /** Harus sama dengan kolom topic pada bank soal. */
  topic: string;
  kelompok?: string;
  ringkas: string;
  bagian: Bagian[];
  contoh: { soal: string; jawaban: string };
};

export const MATERI: Materi[] = [
  {
    slug: "nasionalisme", kind: "TWK", topic: "Nasionalisme",
    ringkas: "Cinta tanah air, kesadaran berbangsa, menghargai keberagaman, dan menjaga persatuan dengan identitas nasional.",
    bagian: [
      { judul: "Gagasan pokok", isi: ["Nasionalisme Indonesia berlandaskan Pancasila: mencintai bangsa sendiri tanpa merendahkan bangsa lain.", "Chauvinisme adalah cinta bangsa yang berlebihan. Primordialisme sempit mendahulukan suku atau daerah di atas kepentingan bersama. Keduanya bertentangan dengan nasionalisme Indonesia.", "Nasionalisme bersifat terbuka. Pengaruh luar disaring dengan nilai Pancasila, tidak ditolak atau diterima seluruhnya."] },
      { judul: "Tonggak sejarah", isi: ["1908: Budi Utomo berdiri pada 20 Mei dan mengawali perjuangan lewat organisasi modern.", "1912: Indische Partij didirikan Douwes Dekker, Tjipto Mangoenkoesoemo, dan Soewardi Soerjaningrat.", "1925: Manifesto Politik Perhimpunan Indonesia memuat persatuan, kesetaraan, dan kemerdekaan.", "1928: Sumpah Pemuda menegaskan satu tanah air, satu bangsa, dan bahasa persatuan.", "1945: Sidang BPUPKI merumuskan dasar negara, lalu PPKI mengesahkan UUD pada 18 Agustus."] },
      { judul: "Cara menjawab soal kasus", isi: ["Cari pilihan yang memuat tindakan nyata bagi kepentingan bersama.", "Coret pilihan yang ekstrem, misalnya menolak semua yang asing.", "Coret pilihan yang motifnya keuntungan pribadi atau kelompok."] },
    ],
    contoh: { soal: "Perusahaan rintisan memilih perajin lokal dan membina mutunya sampai layak ekspor. Mengapa ini menunjukkan nasionalisme?", jawaban: "Karena tindakannya memperkuat kemampuan ekonomi bangsa. Perdagangan dengan negara lain tetap berjalan, jadi sikap ini tidak menutup diri." },
  },
  {
    slug: "integritas", kind: "TWK", topic: "Integritas",
    ringkas: "Keselarasan pikiran, perkataan, sikap, dan tindakan berdasarkan kejujuran, tanggung jawab, dan keteguhan moral.",
    bagian: [
      { judul: "Gagasan pokok", isi: ["Integritas tetap dijalankan meskipun tidak ada yang mengawasi. Itu bedanya dengan kepatuhan karena takut sanksi.", "Nilai dasar ASN dirangkum dalam BerAKHLAK: Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, dan Kolaboratif."] },
      { judul: "Jenis korupsi yang perlu dibedakan", isi: ["Suap: pemberian agar pejabat berbuat atau tidak berbuat sesuatu dalam jabatannya.", "Gratifikasi: pemberian dalam arti luas kepada penyelenggara negara. Laporannya disampaikan ke KPK paling lambat 30 hari kerja sejak diterima.", "Pemerasan: pejabat memaksa orang memberikan sesuatu.", "Penggelapan dalam jabatan: menguasai uang atau barang yang dipercayakan kepadanya.", "Benturan kepentingan dalam pengadaan: terlibat dalam pengadaan yang ia urus atau awasi sendiri."] },
      { judul: "Cara menjawab soal kasus", isi: ["Urutan tindakan yang aman: akui atau temukan fakta, sampaikan lewat jalur resmi, sertakan bukti, lalu perbaiki.", "Niat baik tidak membenarkan cara yang melanggar aturan.", "Mundur dari keputusan lebih tepat daripada berjanji akan objektif saat ada hubungan keluarga."] },
    ],
    contoh: { soal: "Anda panitia lelang dan mengetahui salah satu peserta adalah perusahaan milik kakak Anda. Apa yang dilakukan?", jawaban: "Menyatakan benturan kepentingan secara tertulis dan mundur dari penilaian. Tetap menilai dengan janji objektif masih menyisakan benturan kepentingan." },
  },
  {
    slug: "bela-negara", kind: "TWK", topic: "Bela Negara",
    ringkas: "Nilai dasar dan kemampuan awal bela negara sesuai peran, tanggung jawab, dan peraturan.",
    bagian: [
      { judul: "Dasar hukum", isi: ["Pasal 27 ayat (3) UUD 1945: setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.", "Pasal 30 ayat (1): hak dan kewajiban ikut serta dalam usaha pertahanan dan keamanan negara.", "Pasal 30 ayat (2): TNI dan Polri sebagai kekuatan utama, rakyat sebagai kekuatan pendukung.", "UU Nomor 23 Tahun 2019: komponen cadangan bagi warga negara bersifat sukarela."] },
      { judul: "Lima nilai dasar", isi: ["Cinta tanah air.", "Sadar berbangsa dan bernegara.", "Setia pada Pancasila sebagai ideologi negara.", "Rela berkorban untuk bangsa dan negara.", "Memiliki kemampuan awal bela negara, baik psikis maupun fisik."] },
      { judul: "Yang sering dikelirukan", isi: ["Bela negara tidak selalu berarti mengangkat senjata. Dokter, guru, dan programmer dapat menjalankannya lewat profesi.", "Ancaman militer memakai kekuatan bersenjata. Hoaks, narkotika, dan serangan siber termasuk ancaman nonmiliter atau hibrida.", "Hari Bela Negara diperingati 19 Desember untuk mengenang Pemerintahan Darurat Republik Indonesia pada 1948."] },
    ],
    contoh: { soal: "Nelayan melihat kapal asing mencuri ikan. Apa bentuk bela negara yang tepat?", jawaban: "Mencatat lokasi dan melapor kepada petugas. Penindakan adalah kewenangan aparat, sehingga warga tidak mengambil alih tugas itu." },
  },
  {
    slug: "empat-konsensus-kebangsaan", kind: "TWK", topic: "Empat Konsensus Kebangsaan",
    ringkas: "Memahami dan menerapkan Pancasila, UUD 1945, NKRI, dan Bhinneka Tunggal Ika.",
    bagian: [
      { judul: "Pancasila", isi: ["Sila 1 tentang kebebasan beribadah dan toleransi, sila 2 tentang martabat manusia, sila 3 tentang persatuan, sila 4 tentang musyawarah, dan sila 5 tentang keadilan sosial.", "Pancasila adalah ideologi terbuka: nilai dasarnya tetap, penjabarannya menyesuaikan zaman.", "Pada soal kasus, perhatikan yang ditanyakan. Cara memutuskan mengarah ke sila 4, hasil yang adil mengarah ke sila 5."] },
      { judul: "UUD 1945", isi: ["Diubah empat kali, pada 1999, 2000, 2001, dan 2002.", "Pasal 1 ayat (3): Indonesia adalah negara hukum.", "Pasal 24C: Mahkamah Konstitusi menguji undang-undang terhadap UUD. Mahkamah Agung menguji peraturan di bawah undang-undang.", "Pasal 33 ayat (3): kekayaan alam dipergunakan untuk sebesar-besarnya kemakmuran rakyat."] },
      { judul: "NKRI", isi: ["Pasal 37 ayat (5): bentuk negara kesatuan tidak dapat diubah.", "Mosi Integral Natsir pada 1950 mendorong kembalinya RIS menjadi negara kesatuan.", "Deklarasi Djuanda 1957 menyatukan laut antarpulau sebagai wilayah Indonesia."] },
      { judul: "Bhinneka Tunggal Ika", isi: ["Berasal dari Kakawin Sutasoma karya Mpu Tantular.", "Maknanya berbeda-beda tetapi tetap satu. Perbedaan dihargai, bukan diseragamkan."] },
    ],
    contoh: { soal: "Dua usulan lokasi posyandu dibahas sampai semua pihak didengar, lalu disepakati satu lokasi. Sila mana yang tercermin dalam cara pengambilan keputusannya?", jawaban: "Sila keempat, karena yang ditanyakan adalah proses musyawarah." },
  },
  {
    slug: "bahasa-indonesia", kind: "TWK", topic: "Bahasa Indonesia",
    ringkas: "Pengetahuan kebahasaan dan kemampuan memahami, menggunakan, serta mengevaluasi informasi.",
    bagian: [
      { judul: "Ejaan dan kata baku", isi: ["Bentuk baku: analisis, apotek, risiko, izin, aktivitas, praktik.", "Kata depan ditulis terpisah: di lemari, ke kantor. Imbuhan ditulis serangkai: disimpan, dikirim.", "Koma dipakai bila anak kalimat mendahului induk kalimat: Karena hujan, rapat ditunda.", "Gabungan kata yang mendapat awalan dan akhiran sekaligus ditulis serangkai: menyebarluaskan, pertanggungjawaban."] },
      { judul: "Kalimat efektif", isi: ["Subjek dan predikatnya jelas. Dalam rapat membahas anggaran tidak memiliki subjek, perbaikannya Rapat membahas anggaran.", "Tidak memakai kata yang maknanya berulang, seperti para tamu-tamu atau agar supaya.", "Bagian yang sejajar memakai bentuk yang sama: merencanakan, melaksanakan, dan menilai."] },
      { judul: "Memahami bacaan", isi: ["Gagasan utama biasanya ada di awal atau akhir paragraf. Uji dengan bertanya: apakah kalimat lain menjelaskannya?", "Simpulan harus didukung teks. Coret pilihan yang menambah informasi baru.", "Fakta dapat dibuktikan, sedangkan opini memuat penilaian seperti paling nyaman atau sebaiknya."] },
    ],
    contoh: { soal: "Perbaiki kalimat: Di dalam rapat itu membahas tentang rencana pembangunan.", jawaban: "Rapat itu membahas rencana pembangunan. Kata di dalam dihapus agar subjeknya jelas, dan tentang tidak diperlukan setelah membahas." },
  },
  {
    slug: "silogisme", kind: "TIU", topic: "Silogisme", kelompok: "Verbal",
    ringkas: "Menarik satu simpulan yang pasti benar dari premis, tanpa asumsi tambahan.",
    bagian: [
      { judul: "Pola yang wajib dikuasai", isi: ["Semua A adalah B, semua B adalah C. Simpulan: semua A adalah C.", "Semua A adalah B, sebagian C adalah A. Simpulan: sebagian C adalah B.", "Semua A adalah B, sebagian C bukan B. Simpulan: sebagian C bukan A.", "Jika p maka q, ternyata p. Simpulan: q (modus ponens).", "Jika p maka q, ternyata bukan q. Simpulan: bukan p (modus tolens).", "Jika p maka q, jika q maka r. Simpulan: jika p maka r."] },
      { judul: "Jebakan", isi: ["Semua A adalah B tidak berarti semua B adalah A.", "Jika p maka q dan ternyata q, belum tentu p terjadi.", "Jika p maka q dan ternyata bukan p, belum tentu bukan q.", "Dua premis yang sama-sama memakai kata sebagian tidak menghasilkan simpulan pasti."] },
      { judul: "Langkah pengerjaan", isi: ["Ganti kalimat dengan huruf agar isi cerita tidak mengecoh.", "Gambar lingkaran untuk premis yang memakai semua dan sebagian.", "Cari satu contoh yang membantah tiap pilihan. Pilihan yang tidak dapat dibantah adalah jawabannya."] },
    ],
    contoh: { soal: "Semua dosen adalah lulusan magister. Sebagian penulis buku bukan lulusan magister. Apa simpulannya?", jawaban: "Sebagian penulis buku bukan dosen. Penulis yang tidak lulus magister pasti bukan dosen, sedangkan penulis lainnya tidak diketahui." },
  },
  {
    slug: "penalaran-induktif", kind: "TIU", topic: "Penalaran Induktif", kelompok: "Verbal",
    ringkas: "Menemukan pola dari beberapa informasi, lalu menarik generalisasi yang paling mungkin benar.",
    bagian: [
      { judul: "Bedanya dengan silogisme", isi: ["Silogisme bergerak dari aturan umum ke kasus khusus dan hasilnya pasti.", "Penalaran induktif bergerak dari beberapa kasus ke pola umum dan hasilnya berupa kemungkinan.", "Karena itu jawaban yang tepat sering memakai kata cenderung, kemungkinan, atau umumnya."] },
      { judul: "Bentuk soal", isi: ["Generalisasi: beberapa contoh menunjukkan ciri yang sama.", "Perkiraan: pola angka atau kejadian dilanjutkan ke kasus berikutnya.", "Sebab akibat: dua kejadian berulang bersamaan. Periksa apakah ada penyebab lain.", "Memperkuat atau melemahkan: cari informasi yang menambah atau mengurangi keyakinan pada simpulan."] },
      { judul: "Langkah pengerjaan", isi: ["Tulis apa yang sama dan apa yang berbeda dari setiap contoh.", "Batasi simpulan pada kelompok yang diamati.", "Coret pilihan yang memakai kata semua atau pasti bila datanya hanya beberapa contoh.", "Periksa apakah sampelnya mewakili kelompok yang disimpulkan."] },
    ],
    contoh: { soal: "Besi, tembaga, dan aluminium memuai saat dipanaskan. Ketiganya logam. Apa generalisasi terbaik?", jawaban: "Logam umumnya memuai saat dipanaskan. Menyebut semua benda memuai terlalu luas karena contohnya hanya logam." },
  },
  {
    slug: "analitis", kind: "TIU", topic: "Analitis", kelompok: "Verbal",
    ringkas: "Mengurai informasi yang rumit dan menyusun kombinasi yang memenuhi semua syarat.",
    bagian: [
      { judul: "Bentuk soal", isi: ["Urutan: antrean, jadwal, atau lantai gedung.", "Pengelompokan: siapa masuk tim mana.", "Penempatan: posisi duduk berderet atau melingkar."] },
      { judul: "Langkah pengerjaan", isi: ["Buat kotak kosong sebanyak posisi yang ada.", "Isi syarat yang posisinya pasti lebih dahulu.", "Pasang syarat yang berdekatan sebagai satu blok, misalnya B tepat setelah A menjadi AB.", "Gunakan syarat larangan untuk mencoret kemungkinan.", "Bila masih ada dua kemungkinan, tulis keduanya dan uji dengan syarat yang tersisa."] },
      { judul: "Membaca pertanyaan", isi: ["Yang pasti benar: harus berlaku pada semua susunan yang mungkin.", "Yang mungkin benar: cukup berlaku pada satu susunan.", "Lebih awal tidak sama dengan tepat sebelum. Jaraknya bisa lebih dari satu."] },
    ],
    contoh: { soal: "Lima orang piket Senin sampai Jumat. Cahya piket Rabu. Andi tepat sehari setelah Bela. Cahya tepat sehari setelah Andi. Dewi lebih awal daripada Eka. Siapa yang piket Kamis?", jawaban: "Andi Selasa dan Bela Senin. Sisa Kamis dan Jumat untuk Dewi dan Eka, dan Dewi lebih awal. Jadi Dewi piket Kamis." },
  },
  {
    slug: "berhitung", kind: "TIU", topic: "Berhitung", kelompok: "Numerik",
    ringkas: "Operasi hitung, pecahan, dan persen yang dikerjakan dengan cepat dan tepat.",
    bagian: [
      { judul: "Urutan operasi", isi: ["Tanda kurung, lalu pangkat dan akar, lalu kali dan bagi, terakhir tambah dan kurang.", "Kali dan bagi setingkat, dikerjakan dari kiri ke kanan. Begitu juga tambah dan kurang."] },
      { judul: "Jalan pintas", isi: ["Persen dapat ditukar: 16% dari 25 sama dengan 25% dari 16, yaitu 4.", "Dekatkan ke 100: 46 × 99 = 4.600 − 46 = 4.554.", "Selisih kuadrat: 65² − 35² = (65 + 35)(65 − 35) = 3.000.", "Kali 25 sama dengan kali 100 lalu bagi 4. Kali 5 sama dengan kali 10 lalu bagi 2."] },
      { judul: "Nilai yang layak dihafal", isi: ["1/8 = 12,5%, 3/8 = 37,5%, 5/8 = 62,5%, 7/8 = 87,5%.", "1/3 ≈ 33,3%, 2/3 ≈ 66,7%, 1/6 ≈ 16,7%.", "Kuadrat 11 sampai 20: 121, 144, 169, 196, 225, 256, 289, 324, 361, 400."] },
    ],
    contoh: { soal: "Hasil dari 48 + 6 × 7 − 48 : 6?", jawaban: "6 × 7 = 42 dan 48 : 6 = 8. Lalu 48 + 42 − 8 = 82." },
  },
  {
    slug: "deret-angka", kind: "TIU", topic: "Deret Angka", kelompok: "Numerik",
    ringkas: "Menemukan pola hubungan antarangka untuk menentukan suku berikutnya.",
    bagian: [
      { judul: "Pola yang sering muncul", isi: ["Selisih tetap: 4, 9, 14, 19.", "Selisih bertingkat: 3, 5, 10, 18 dengan selisih 2, 5, 8.", "Dikali lalu ditambah: 2, 7, 17, 37 dengan pola × 2 + 3.", "Jumlah dua suku sebelumnya: 2, 5, 7, 12, 19.", "Dua deret berselang-seling: 4, 30, 9, 27, 14, 24.", "Operasi bergantian: 3, 6, 10, 20, 24 dengan pola × 2, + 4."] },
      { judul: "Langkah pengerjaan", isi: ["Tulis selisih antarsuku. Bila belum terlihat, tulis selisih dari selisihnya.", "Angka naik turun menandakan dua deret. Pisahkan suku ganjil dan genap.", "Angka naik cepat menandakan perkalian. Coba bagi suku dengan suku sebelumnya.", "Uji pola pada semua suku sebelum memilih jawaban."] },
    ],
    contoh: { soal: "3, 5, 10, 18, 29, 43, ...", jawaban: "Selisihnya 2, 5, 8, 11, 14 dan selalu bertambah 3. Selisih berikutnya 17, jadi 43 + 17 = 60." },
  },
  {
    slug: "perbandingan-kuantitatif", kind: "TIU", topic: "Perbandingan Kuantitatif", kelompok: "Numerik",
    ringkas: "Menarik simpulan dari dua atau tiga data kuantitatif.",
    bagian: [
      { judul: "Membandingkan x dan y", isi: ["Jangan hitung lebih jauh dari yang diperlukan. Yang dicari hanya hubungan besar, kecil, atau sama.", "Bandingkan pecahan dengan perkalian silang: 5/7 dan 8/11 menjadi 55 dan 56, sehingga 5/7 lebih kecil.", "Ingat bahwa x² = 49 memberi dua nilai, 7 dan −7.", "Bila dua contoh memberi hubungan yang berbeda, jawabannya tidak dapat ditentukan."] },
      { judul: "Kecukupan data", isi: ["Tentukan dulu apa yang ditanyakan dan data apa yang dibutuhkan.", "Uji pernyataan (1) sendiri, lalu lupakan dan uji pernyataan (2) sendiri.", "Gabungkan hanya bila keduanya belum cukup.", "Yang dinilai adalah cukup atau tidaknya data. Hasil akhirnya tidak perlu dihitung."] },
    ],
    contoh: { soal: "Berapa luas persegi panjang? (1) Kelilingnya 30 cm. (2) Panjangnya 10 cm.", jawaban: "Keduanya harus digabung. Dari keliling dan panjang diperoleh lebar 5 cm, sehingga luasnya dapat dihitung." },
  },
  {
    slug: "soal-cerita", kind: "TIU", topic: "Soal Cerita", kelompok: "Numerik",
    ringkas: "Mengubah informasi dalam cerita menjadi hitungan, lalu menyelesaikannya.",
    bagian: [
      { judul: "Rumus inti", isi: ["Kerja bersama: waktu = (a × b) : (a + b).", "Pekerja dan hari: pekerja × hari selalu tetap untuk pekerjaan yang sama.", "Jarak = kecepatan × waktu. Saling mendekat berarti kecepatan dijumlahkan, menyusul berarti dikurangkan.", "Diskon bertingkat dikalikan: 25% lalu 10% berarti bayar 75% × 90% = 67,5%.", "Rata-rata baru: jumlah akhir dikurangi jumlah awal memberi nilai anggota yang bergabung.", "Dua himpunan: gabungan = A + B − keduanya."] },
      { judul: "Langkah pengerjaan", isi: ["Baca pertanyaannya dulu, baru angkanya.", "Samakan satuan, misalnya menit ke jam.", "Perkirakan kisaran jawaban sebelum menghitung untuk mencoret pilihan yang mustahil."] },
    ],
    contoh: { soal: "Hasan mengecat ruang dalam 6 jam, Budi 12 jam. Berapa lama bila bersama?", jawaban: "(6 × 12) : (6 + 12) = 72 : 18 = 4 jam. Hasilnya harus lebih kecil daripada 6 jam, waktu yang tercepat." },
  },
  {
    slug: "serial-gambar", kind: "TIU", topic: "Serial Gambar", kelompok: "Figural",
    ringkas: "Melihat pola perubahan dalam deret gambar.",
    bagian: [
      { judul: "Ciri yang diperiksa", isi: ["Putaran: arah dan besar sudutnya, misalnya 45° atau 90°.", "Jumlah: titik, garis, atau sisi yang bertambah atau berkurang.", "Warna: arsir yang berganti bergiliran.", "Bentuk: tetap atau berselang-seling.", "Posisi: unsur kecil yang berpindah dari sudut ke sudut."] },
      { judul: "Langkah pengerjaan", isi: ["Ikuti satu ciri dari gambar pertama sampai terakhir, jangan semuanya sekaligus.", "Coret pilihan yang salah pada ciri itu, lalu lanjut ke ciri berikutnya.", "Bila bentuk berselang-seling, bandingkan gambar pertama, ketiga, dan kelima."] },
    ],
    contoh: { soal: "Panah menghadap kanan, kanan bawah, bawah, lalu kiri bawah. Titiknya 1, 2, 3, 4. Bagaimana gambar kelima?", jawaban: "Panah berputar 45° searah jarum jam sehingga menghadap kiri, dan titiknya lima." },
  },
  {
    slug: "analogi-gambar", kind: "TIU", topic: "Analogi Gambar", kelompok: "Figural",
    ringkas: "Menemukan hubungan dua gambar, lalu menerapkannya pada gambar lain.",
    bagian: [
      { judul: "Cara membaca A : B :: C : ?", isi: ["Tentukan apa saja yang berubah dari A ke B.", "Catat juga yang tetap. Ciri yang tetap di A dan B harus tetap pada C.", "Terapkan perubahan yang sama pada C, bukan menyalin bentuk B."] },
      { judul: "Putaran dan pencerminan", isi: ["Putaran mengubah arah tanpa membalik gambar.", "Pencerminan menukar kiri dan kanan. Gambar yang tidak simetris membantu membedakannya.", "Putaran 90° searah jarum jam sama dengan 270° berlawanan arah."] },
      { judul: "Jebakan", isi: ["Pilihan yang mirip B biasanya pengecoh.", "Pilihan yang benar pada tiga ciri tetapi salah pada satu ciri sering muncul. Periksa semuanya."] },
    ],
    contoh: { soal: "Segitiga putih dengan 2 titik menjadi segitiga putih dengan 3 titik dan panahnya berputar 45°. Bagaimana dengan segi lima abu-abu bertitik 3?", jawaban: "Tetap segi lima abu-abu, titiknya menjadi 4, dan panahnya berputar 45° ke arah yang sama." },
  },
  {
    slug: "penalaran-matriks", kind: "TIU", topic: "Penalaran Matriks", kelompok: "Figural",
    ringkas: "Memahami pola dari baris dan kolom untuk melengkapi susunan gambar.",
    bagian: [
      { judul: "Aturan yang sering dipakai", isi: ["Tetap: satu ciri sama sepanjang baris atau kolom.", "Bertahap: jumlah atau putaran berubah secara teratur dari kiri ke kanan.", "Penjumlahan: isi kolom ketiga adalah gabungan kolom pertama dan kedua.", "Lengkap: setiap baris dan kolom memuat tiga bentuk yang sama, masing-masing satu kali."] },
      { judul: "Langkah pengerjaan", isi: ["Baca dua baris yang lengkap untuk menemukan aturannya.", "Uji aturan itu pada kolom.", "Tentukan ciri gambar yang hilang satu per satu: bentuk, warna, arah, jumlah.", "Pilih jawaban yang cocok dengan baris dan kolom sekaligus."] },
    ],
    contoh: { soal: "Titik pada baris pertama 1, 2, 3 dan baris kedua 2, 3, 4. Baris ketiga 3, 4, dan ... ?", jawaban: "Titik bertambah satu ke kanan dan ke bawah, jadi 5. Periksa juga kolom ketiga: 3, 4, 5." },
  },
  {
    slug: "pelayanan-publik", kind: "TKP", topic: "Pelayanan Publik",
    ringkas: "Melayani dengan ramah, cekatan, tanpa pamrih, dan terus memperbaiki mutu layanan.",
    bagian: [
      { judul: "Yang dinilai", isi: ["Mendahulukan kebutuhan warga tanpa melanggar aturan.", "Memperlakukan semua orang secara setara, termasuk teman dan keluarga.", "Memperhatikan kelompok rentan seperti lansia, ibu hamil, dan penyandang disabilitas.", "Memperbaiki penyebab masalah, bukan hanya kejadian hari itu."] },
      { judul: "Ciri jawaban bernilai tinggi", isi: ["Bertindak sekarang, memberi kepastian, dan mencegah masalah terulang.", "Mengakui kesalahan sebelum memberi penjelasan."] },
      { judul: "Ciri jawaban bernilai rendah", isi: ["Meminta warga datang lagi padahal ada cara lain.", "Menyalahkan keadaan, menunggu perintah, atau membiarkan."] },
    ],
    contoh: { soal: "Teman lama meminta didahulukan dalam antrean. Apa sikap terbaik?", jawaban: "Menjelaskan dengan ramah bahwa semua mengikuti antrean, lalu menawarkan layanan daring yang sah. Kesetaraan terjaga dan kebutuhannya tetap dibantu." },
  },
  {
    slug: "jejaring-kerja", kind: "TKP", topic: "Jejaring Kerja",
    ringkas: "Membangun dan memelihara kerja sama di dalam dan di luar organisasi.",
    bagian: [
      { judul: "Yang dinilai", isi: ["Memulai komunikasi lebih dulu.", "Menyepakati tujuan, pembagian peran, dan penanggung jawab.", "Berbagi informasi sesuai izin dan mengakui kontribusi orang lain.", "Memelihara hubungan setelah pekerjaan selesai."] },
      { judul: "Ciri jawaban bernilai tinggi", isi: ["Mencari solusi yang menguntungkan kedua pihak.", "Mendukung keputusan bersama walaupun usulan sendiri ditolak."] },
      { judul: "Ciri jawaban bernilai rendah", isi: ["Bekerja sendiri padahal ada pihak yang lebih tepat.", "Langsung menegur atau mengganti mitra tanpa menanyakan kendalanya."] },
    ],
    contoh: { soal: "Instansi mitra sering terlambat mengirim laporan. Apa sikap terbaik?", jawaban: "Menanyakan kendalanya, lalu menyepakati jadwal dan format yang lebih mudah. Teguran saja tidak menyelesaikan penyebabnya." },
  },
  {
    slug: "sosial-budaya", kind: "TKP", topic: "Sosial Budaya",
    ringkas: "Bergaul dan bekerja dengan baik di tengah perbedaan suku, agama, usia, dan kebiasaan.",
    bagian: [
      { judul: "Yang dinilai", isi: ["Mempelajari dan menghormati kebiasaan setempat.", "Memberi kesempatan yang setara kepada semua anggota.", "Menjadi penengah yang tidak memihak saat ada perselisihan."] },
      { judul: "Ciri jawaban bernilai tinggi", isi: ["Aktif merangkul, bukan sekadar menoleransi.", "Menyesuaikan cara penyampaian tanpa mengubah tujuan atau melanggar aturan."] },
      { judul: "Ciri jawaban bernilai rendah", isi: ["Mengikuti mayoritas dan mengabaikan kelompok kecil.", "Menganggap candaan tentang suku atau logat sebagai hal biasa."] },
    ],
    contoh: { soal: "Warga menolak program kesehatan karena dianggap bertentangan dengan kebiasaan. Apa sikap terbaik?", jawaban: "Berdialog dengan tokoh masyarakat dan menyesuaikan cara penyampaian. Tujuan program tetap, tetapi jalannya menghormati warga." },
  },
  {
    slug: "adaptasi-tik", kind: "TKP", topic: "Adaptasi TIK",
    ringkas: "Menyesuaikan diri dengan teknologi informasi dan komunikasi serta memakainya secara bijak dan etis.",
    bagian: [
      { judul: "Yang dinilai", isi: ["Mau belajar teknologi baru dan membantu rekan yang tertinggal.", "Menjaga kata sandi, data pribadi warga, dan informasi yang belum resmi.", "Memakai teknologi untuk mempercepat pekerjaan, lalu memeriksa hasilnya."] },
      { judul: "Ciri jawaban bernilai tinggi", isi: ["Belajar, menerapkan, lalu membagikan caranya kepada tim.", "Memastikan kebenaran informasi lewat sumber resmi."] },
      { judul: "Ciri jawaban bernilai rendah", isi: ["Bertahan dengan cara lama karena sudah terbiasa.", "Mengunggah data warga ke layanan yang tidak diizinkan instansi."] },
    ],
    contoh: { soal: "Surel yang mengatasnamakan bagian TI meminta kata sandi. Apa sikap terbaik?", jawaban: "Tidak mengisinya, memeriksa ke bagian TI lewat jalur resmi, dan mengingatkan rekan agar tidak ada yang tertipu." },
  },
  {
    slug: "profesionalisme", kind: "TKP", topic: "Profesionalisme",
    ringkas: "Bekerja dengan keahlian, tanggung jawab, integritas, dan komitmen.",
    bagian: [
      { judul: "Yang dinilai", isi: ["Mengatur prioritas dan menyampaikan kendala sebelum tenggat.", "Mengakui dan memperbaiki kesalahan sendiri.", "Menerima kritik berdasarkan isinya, bukan nada penyampaiannya.", "Menghindari benturan kepentingan."] },
      { judul: "Ciri jawaban bernilai tinggi", isi: ["Memuat tindakan, komunikasi, dan pencegahan sekaligus.", "Menjaga mutu tanpa mengorbankan aturan."] },
      { judul: "Ciri jawaban bernilai rendah", isi: ["Menyalahkan unit lain atau menunggu ditanya.", "Mengubah data agar target terlihat tercapai."] },
    ],
    contoh: { soal: "Laporan yang sudah dibaca pimpinan ternyata memuat data keliru. Apa sikap terbaik?", jawaban: "Segera menyampaikan kesalahan, mengirim perbaikan, dan memperbaiki cara pemeriksaan agar tidak terulang." },
  },
  {
    slug: "anti-radikalisme", kind: "TKP", topic: "Anti Radikalisme",
    ringkas: "Menolak kekerasan dan pemaksaan keyakinan, serta menerima perbedaan sesuai ideologi bangsa.",
    bagian: [
      { judul: "Yang dinilai", isi: ["Setia pada Pancasila dan menolak ajakan yang menentangnya.", "Menolak kekerasan, diskriminasi, dan pemaksaan kehendak.", "Berani bertindak saat melihat gejalanya di keluarga, kantor, atau lingkungan."] },
      { judul: "Ciri jawaban bernilai tinggi", isi: ["Berdialog sejak awal, lalu melapor bila ada risiko nyata.", "Menerima kembali orang yang telah menjalani pembinaan."] },
      { judul: "Ciri jawaban bernilai rendah", isi: ["Membiarkan dengan alasan hak pribadi.", "Membalas kebencian dengan kebencian atau mempermalukan orang di depan umum."] },
    ],
    contoh: { soal: "Undangan diskusi ternyata berisi ajakan menolak dasar negara. Apa sikap terbaik?", jawaban: "Meninggalkan acara dan melaporkannya kepada pihak berwenang dengan informasi yang jelas." },
  },
];

export const KIND_NAMES = { TWK: "Tes Wawasan Kebangsaan", TIU: "Tes Intelegensia Umum", TKP: "Tes Karakteristik Pribadi" } as const;
export const findMateri = (slug: string) => MATERI.find((m) => m.slug === slug);

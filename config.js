/* =========================================================
   PENGATURAN UTAMA WEBSITE (EDIT BAGIAN INI SAJA)
   ========================================================= */
window.SITE_CONFIG = {
  // Nama pasangan & pengirim
  partnerName: "Bunga Widhya",
  senderName: "Andika Tampan",

  // Tanggal Jadian (dipakai untuk Password Login & Live Counter)
  // Format password bisa diketik: 20-01-2026 atau 20012026
  anniversaryDateISO: "2026-01-20T00:00:00",
  acceptedPasswords: ["20-01-2026", "20012026", "20/01/2026"],

  // Teks Halaman Login
  loginTitle: "Untuk Bunga Widhya pacarku tercintaa🥰",
  loginSubtitle: "Passwordnya apa sayang?",
  loginHint: "", // Hint login dihilangkan atas permintaan Andika
  wrongPasswordMessages: [
    "Hehe, masa lupa sih sayang? Coba lagi yaa 🥺",
    "Ups, belum pas nih. Inget-inget lagi dong hari paling manis itu 💕",
    "Dikit lagi! Tulisnya tanggal-bulan-tahun ya sayang ✨"
  ],

  // Teks Hero / Pembuka
  heroEyebrow: "Happy Anniversary Buby!",
  heroTitle: "Buat Bunga Widhya, tempat pulang favoritku",
  heroDesc:
    "Makasih yaa udah hadir dan selalu ada. Hari-hari yang tadinya biasa aja jadi jauh lebih seru gara-gara kamu. Ini cerita kecil kita, aku simpen di sini biar bisa kita buka lagi kapan pun.",

  // Pengaturan Lagu Latar — "Daylight" - Taylor Swift (dari file v4)
  // File MP3 milik Andika sudah dimasukkan: assets/audio/daylight-taylor-swift.mp3
  // Jika file belum ada, otomatis memutar melodi kotak musik lembut!
  musicPath: "assets/audio/daylight-taylor-swift.mp3",
  musicTitle: "♪ Daylight — Taylor Swift",
  // Playlist: lagu diputar bergantian, selesai satu lanjut berikutnya.
  // Cover Daylight & Lover sama: album "Lover".
  // Cover ILYSB: mawar merah dari halaman ILYSB di LANY Wiki (fandom).
  playlist: [
    { title: "♪ Daylight — Taylor Swift", src: "assets/audio/daylight-taylor-swift.mp3", cover: "assets/images/lover-cover.jpg" },
    { title: "♪ Lover — Taylor Swift", src: "assets/audio/lover-taylor-swift.mp3", cover: "assets/images/lover-cover.jpg" },
    { title: "♪ ILYSB — LANY", src: "assets/audio/ilysb-lany.mp3", cover: "assets/images/ilysb-cover.jpg" }
  ],

  // Ambang volume tiupan mic (0-1). 0.12 = cukup sensitif.
  // Naikkan ke 0.20 kalau terlalu mudah padam, turunkan ke 0.08 kalau susah.
  blowThreshold: 0.15,

  // Volume awal lagu (0-100), tersimpan di perangkat (dari file v4)
  defaultVolume: 40,

  // VIDEO PERAYAAN — muncul & diputar otomatis setelah lilin ditiup
  // File video milik Andika sudah dimasukkan: assets/videos/celebration.mp4
  // Kalau file diganti / dihapus,
  // bagian video disembunyikan otomatis dan website tetap jalan.
  // Format paling aman di iPhone/iPad: .mp4 (H.264), 720p, < 20 MB.
  celebrationVideo: "assets/videos/celebration.mp4",
  celebrationVideoTitle: "🎬 Video buat kamu",
  celebrationVideoCaption: "Video kecil buat kamu. Happy anniversary yaa sayang ❤️",

  // Footer
  footerText: "Dibuat pakai sepenuh hati, khusus buat kita ❤️"
};

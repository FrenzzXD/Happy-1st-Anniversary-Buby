/* =========================================================
   DATA KONTEN WEBSITE (MUDAH DITAMBAH / DIEDIT)
   ========================================================= */
window.SITE_DATA = {
  // 1. Statistik Lucu di Bawah Counter
  funStats: [
    { value: "∞", label: "Cintaku" },
    { value: "100%", label: "Sayang Bunga" },
    { value: "24/7", label: "Kangen Bunga" }
  ],

  // 2. Timeline Memoriam (Setiap momen tampil 1 foto terbaik, klik untuk galeri lengkap)
  // Album foto — 5 momen dari Andika.
  // Foto asli dari Andika sudah dimasukkan ke assets/images/album/
  // (dikompres buat web, metadata EXIF/GPS dibuang).
  // CATATAN: hanya "The Official Day" (20 Januari 2026) yang tanggalnya
  // sudah dikonfirmasi, tanggal momen lain masih contoh.
  timeline: [
    {
      date: "11 Desember 2025",
      title: "Our first meet",
      shortDesc: "Pertemuan pertama kita yang kelihatannya biasa aja, eh ternyata jadi awal semuanya.",
      cover: "assets/images/album/moment-1-2.jpg",
      photos: [
        { src: "assets/images/album/moment-1-2.jpg", caption: "Pertama kali kita bertemu di sini, Immortal ✨" },
        { src: "assets/images/album/moment-1-1.jpg", caption: "Ditemani dimsum, masih agak canggung tapi langsung nyaman ☕" }
      ]
    },
    {
      date: "20 Januari 2026",
      title: "The official day",
      shortDesc: "Hari ini nih, 'aku' sama 'kamu' akhirnya resmi jadi 'kita'.",
      cover: "assets/images/album/moment-2-1.jpg",
      photos: [
        { src: "assets/images/album/moment-2-1.jpg", caption: "Buket lily buat Bunga, di hari resmi kita 💐" },
        { src: "assets/images/album/moment-2-2.jpg", caption: "Tanggal yang selalu punya tempat spesial di hati 💍" },
        { src: "assets/images/album/moment-2-3.jpg", caption: "Foto pertama kita setelah resmi jadian 📸" }
      ]
    },
    {
      date: "23 Januari 2026",
      title: "2nd Date",
      shortDesc: "Kencan kedua kita. Deg-degannya masih sama, senyumnya malah makin lebar.",
      cover: "assets/images/album/moment-3-1.jpg",
      photos: [
        { src: "assets/images/album/moment-3-1.jpg", caption: "Kencan kedua yang tidak kalah manis 🌷" },
        { src: "assets/images/album/moment-3-2.jpg", caption: "Makan berdua, semua terasa lebih enak 🍝" },
        { src: "assets/images/album/moment-3-3.jpg", caption: "Berharap hari itu tidak cepat selesai 🌇" }
      ]
    },
    {
      date: "07 Februari 2026",
      title: "Pertama kali kencan di Surabaya",
      shortDesc: "Pertama kali kencan di Surabaya. Kotanya baru, ceritanya baru, orangnya tetap kamu.",
      cover: "assets/images/album/moment-4-1.jpg",
      photos: [
        { src: "assets/images/album/moment-4-1.jpg", caption: "Pertama kali kencan di Surabaya 🏙️" },
        { src: "assets/images/album/moment-4-2.jpg", caption: "Jalan-jalan berdua di kota orang, rasanya seperti rumah 🌆" },
        { src: "assets/images/album/moment-4-3.jpg", caption: "Playlist favorit + cerita random sepanjang jalan 🗺️" }
      ]
    },
    {
      date: "Hari Ini & Seterusnya",
      title: "Photobox",
      shortDesc: "Pose-pose lucu, ketawa lepas, hasilnya strip foto kecil yang gemas banget.",
      cover: "assets/images/album/moment-5-1.jpg",
      photos: [
        { src: "assets/images/album/moment-5-1.jpg", caption: "Photobox pertama kita 📸" },
        { src: "assets/images/album/moment-5-2.jpg", caption: "Pose paling lucu versi kita 😆" },
        { src: "assets/images/album/moment-5-3.jpg", caption: "Untuk semua mimpi yang akan kita wujudkan bersama 🌟" }
      ]
    }
  ],

  // 3. Alasan Aku Sayang Kamu (Kartu Bolak-Balik)
  reasons: [
    "Senyum kamu. Serius, hariku yang lagi berantakan aja bisa langsung membaik gara-gara itu.",
    "Kamu selalu cerita apapun ke aku, aku selalu menanti cerita barumu.",
    "Kamu sabar kok sayang, dan di dekat kamu aku bisa jadi diri sendiri tanpa jaim-jaiman.",
    "Hal-hal kecil tentang aku selalu kamu inget, padahal aku nggak pernah minta diingetin.",
    "Ketawa kamu nular banget. Suasana yang tadinya sepi langsung jadi hangat.",
    "Karena sama kamu, aku nggak perlu pura-pura jadi orang lain."
  ],

  // 4. Fun Game Panahan Hati (pengaturan bisa diubah di sini)
  archery: {
    arrows: 10,          // jumlah panah per permainan
    // Poin dari lingkaran hati terluar sampai tengahnya:
    ringScores: [10, 30, 50, 100]
  },

  // 5. Bucket List / Impian Bersama
  bucketList: [
    { id: "b1", text: "Nonton sunset bareng di pantai 🌅", done: false },
    { id: "b2", text: "Masak bareng di rumah, sok-sokan romantis 🍳", done: false },
    { id: "b3", text: "Keliling keluar kota dan keluar negeri 🚗", done: false },
    { id: "b4", text: "Foto studio atau photobox dengan pose paling lucu 📸", done: true },
    { id: "b5", text: "Piknik sore di taman dan foto foto lucuu 🧺", done: false },
    { id: "b6", text: "Rayain anniversary berikutnya, dan berikutnya lagi ❤️", done: false }
  ],

  // 6. Surat Rahasia (Muncul setelah lilin ditiup)
  secretLetter: {
    heading: "Buat kamu, sayang,",
    paragraphs: [
      "Happy anniversary, sayang! Rasanya baru kemarin kita kenalan, eh ternyata udah sejauh ini aja kita jalan bareng.",
      "Makasiii yaa buat semua ketawa, pelukan, kesabaran, dan dukungan kamu selama ini. Makasih juga udah tetap di sini, bahkan pas hari-harinya lagi nggak gampang.",
      "Aku emang nggak selalu sempurna, tapi aku janji bakal selalu berusaha jadi tempat pulang yang aman dan hangat buat kamu.",
      "Semoga harapan yang barusan kamu ucapin pas niup lilin satu-satu jadi kenyataan yaa. Yuk bikin lebih banyak kenangan seru lagi bareng-bareng."
    ],
    signature: "I Love you so muchhh Buby, — Dika Tampan❤️"
  }
};

/* =========================================================
   KUE ANNIVERSARY, TIUP LILIN (MIC + KLIK), KONFETI & SURAT
   ---------------------------------------------------------
   GABUNGAN DUA FILE REFERENSI:
   - Patokan utama (modular): struktur CakeController, mic-meter,
     konfeti, surat rahasia, tombol nyalakan lagi.
   - Referensi cake (v4): kue CSS 3 tingkat (bukan SVG),
     lilin padam satu per satu (.out), status kue,
     deteksi tiupan pakai RMS + ambang CONFIG.blowThreshold.
   ========================================================= */
window.CakeController = (() => {
  const cakeContainer = document.getElementById("cake-container");
  const candles = Array.from(document.querySelectorAll(".candle"));
  const cakeStatus = document.getElementById("cake-status");
  const btnMic = document.getElementById("btn-mic-blow");
  const btnTap = document.getElementById("btn-tap-blow");
  const btnRelight = document.getElementById("btn-relight");
  const actionsWrap = document.getElementById("cake-actions");
  const micWrap = document.getElementById("mic-meter-wrap");
  const micStatus = document.getElementById("mic-status");
  const micFill = document.getElementById("mic-bar-fill");
  const letterReveal = document.getElementById("letter-reveal");
  const openLetterBtn = document.getElementById("open-letter-btn");
  const letterModal = document.getElementById("letter-modal");
  // Video perayaan
  const videoReveal = document.getElementById("video-reveal");
  const videoEl = document.getElementById("celebration-video");
  const videoTitle = document.getElementById("video-title");
  const videoCaption = document.getElementById("video-caption");
  const videoNote = document.getElementById("video-note");
  const btnPlayVideo = document.getElementById("btn-play-video");
  const btnCloseVideo = document.getElementById("btn-close-video");

  let isBlown = false;
  let videoReady = false; // true kalau file video benar-benar ada
  let videoFailed = false; // true kalau file video tidak ada / tidak didukung
  let musicPausedForVideo = false;
  let micStream = null;
  let micContext = null;
  let rafId = null;
  let micTimeout = null;

  function init() {
    populateLetter();
    updateCakeStatus();
    initVideo();

    btnMic.addEventListener("click", startMicListening);
    btnTap.addEventListener("click", blowOutCandles);
    btnRelight.addEventListener("click", relightCandles);

    openLetterBtn.addEventListener("click", openLetterModal);
    openLetterBtn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLetterModal();
      }
    });
  }

  /* ---------- VIDEO PERAYAAN ----------
     src & teks diambil dari js/config.js (celebrationVideo).
     Kalau file belum ada, blok video disembunyikan otomatis. */
  function initVideo() {
    if (!videoEl) return;
    const cfg = window.SITE_CONFIG || {};
    if (cfg.celebrationVideoTitle) videoTitle.textContent = cfg.celebrationVideoTitle;
    if (cfg.celebrationVideoCaption) videoCaption.textContent = cfg.celebrationVideoCaption;
    videoEl.dataset.src = cfg.celebrationVideo || "assets/videos/celebration.mp4"; // dimuat nanti saat ditampilkan

    videoEl.addEventListener("loadedmetadata", () => {
      videoReady = true;
      videoFailed = false;
      videoNote.hidden = true;
    });
    videoEl.addEventListener("error", () => {
      // File belum ada / format tidak didukung — sembunyikan video,
      // jangan blokir surat & website.
      videoReady = false;
      videoFailed = true;
      videoReveal.classList.add("hidden");
      videoNote.hidden = false;
      videoNote.textContent =
        "Videonya belum ada nih — taruh file di assets/videos/celebration.mp4, terus buka lagi halamannya yaa.";
    });
    videoEl.addEventListener("play", () => {
      // Jeda lagu latar supaya tidak bertabrakan dengan suara video
      if (window.AudioController && window.AudioController.pauseMusic) {
        musicPausedForVideo = window.AudioController.pauseMusic();
      }
      btnPlayVideo.textContent = "⏸ Pause Dulu";
    });
    videoEl.addEventListener("pause", () => {
      btnPlayVideo.textContent = "▶ Putar Videonya";
      if (musicPausedForVideo && window.AudioController && window.AudioController.resumeMusic) {
        window.AudioController.resumeMusic();
        musicPausedForVideo = false;
      }
    });
    videoEl.addEventListener("ended", () => {
      btnPlayVideo.textContent = "↻ Putar Lagi Dong";
    });

    btnPlayVideo.addEventListener("click", () => {
      if (videoEl.paused) videoEl.play().catch(() => {});
      else videoEl.pause();
    });
    btnCloseVideo.addEventListener("click", () => {
      videoEl.pause();
      videoReveal.classList.add("hidden");
    });
  }

  function showVideo() {
    // Tampilkan kecuali sudah terbukti gagal; kalau metadata belum
    // sempat dimuat, play() di bawah akan memuatnya.
    if (!videoEl || videoFailed) return;
    if (!videoEl.src) videoEl.src = videoEl.dataset.src;
    videoReveal.classList.remove("hidden");
    videoReveal.scrollIntoView({ behavior: "smooth", block: "center" });
    // Coba putar otomatis (dipanggil dari gestur tiup, tapi setelah
    // jeda 850ms browser bisa menolak — kalau ditolak, tombol
    // "Putar Video" tetap ada untuk diketuk manual).
    videoEl.play().catch(() => {});
  }

  function hideVideo() {
    if (!videoEl) return;
    videoEl.pause();
    videoEl.currentTime = 0;
    videoReveal.classList.add("hidden");
  }

  function populateLetter() {
    const data = window.SITE_DATA.secretLetter;
    document.getElementById("letter-heading").textContent = data.heading;
    document.getElementById("letter-body").innerHTML = data.paragraphs
      .map((p) => `<p>${p}</p>`)
      .join("");
    document.getElementById("letter-signature").textContent = data.signature;
  }

  /* Status kue ala v4: hitung lilin yang masih menyala */
  function litCount() {
    return candles.filter((c) => !c.classList.contains("out")).length;
  }
  function updateCakeStatus() {
    if (!cakeStatus) return;
    const n = litCount();
    cakeStatus.textContent =
      n === 0
        ? "🎉 Yeay, lilinnya padam semua! Semoga harapanmu terkabul yaa."
        : n === 3
          ? "🔥 Lilinnya nyala nih, siap ditiup!"
          : `🕯️ Masih ada ${n} lilin yang nyala, tiup lagi dong!`;
  }

  /* Deteksi tiupan (v4): RMS dari getByteTimeDomainData.
     Tiupan = suara berisik yang bertahan beberapa frame. */
  async function startMicListening() {
    if (isBlown) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micWrap.classList.remove("hidden");
      micStatus.textContent =
        "Browsernya nggak bisa pakai mic di mode ini. Klik tombolnya aja yaa!";
      return;
    }

    try {
      micWrap.classList.remove("hidden");
      micStatus.textContent = "Sebentar, lagi minta izin mic...";

      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      micContext = new AudioCtx();
      if (micContext.state === "suspended") await micContext.resume();

      const source = micContext.createMediaStreamSource(micStream);
      const analyser = micContext.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const threshold =
        (window.SITE_CONFIG && window.SITE_CONFIG.blowThreshold) || 0.12;
      micStatus.textContent =
        "Mic-nya nyala! Tiup ke arah HP kamu sekarang 🌬️";

      let highFrames = 0;
      function detectBlow() {
        if (isBlown) return;
        analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = (dataArray[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArray.length); // 0 (hening) – ~1 (keras)
        // Isi meter mic (modular) dari RMS
        micFill.style.width = Math.min(100, Math.round((rms / 0.35) * 100)) + "%";

        if (rms > threshold) {
          highFrames++;
          if (highFrames >= 4) {
            blowOutCandles();
            return;
          }
        } else {
          highFrames = Math.max(0, highFrames - 1);
        }
        rafId = requestAnimationFrame(detectBlow);
      }
      detectBlow();

      // Berhenti mendengarkan otomatis setelah 30 detik
      clearTimeout(micTimeout);
      micTimeout = setTimeout(() => {
        if (!isBlown) {
          stopMic();
          micStatus.textContent =
            "Mic-nya aku matiin dulu yaa. Coba tiup lebih dekat, atau klik tombolnya aja 👇";
        }
      }, 30000);
    } catch (err) {
      micWrap.classList.remove("hidden");
      micStatus.textContent =
        "Izin mic-nya ditolak nih, atau butuh HTTPS. Klik tombol di bawah aja yaa 👆";
    }
  }

  function stopMic() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    clearTimeout(micTimeout);
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (micContext) {
      micContext.close().catch(() => {});
      micContext = null;
    }
  }

  function blowOutCandles() {
    if (isBlown) return;
    isBlown = true;
    stopMic();

    // Kue CSS (v4): tiap lilin padam bergiliran, bukan sekaligus
    cakeContainer.classList.add("blown");
    candles.forEach((c, i) => setTimeout(() => c.classList.add("out"), i * 220));

    micWrap.classList.add("hidden");
    actionsWrap.classList.add("hidden");
    btnRelight.classList.remove("hidden");

    launchConfetti();

    setTimeout(() => {
      updateCakeStatus();
      letterReveal.classList.remove("hidden");
      // Video muncul bersamaan dengan surat rahasia
      showVideo();
      if (!videoReady) {
        letterReveal.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 850);
  }

  function relightCandles() {
    isBlown = false;
    cakeContainer.classList.remove("blown");
    candles.forEach((c) => c.classList.remove("out"));
    actionsWrap.classList.remove("hidden");
    btnRelight.classList.add("hidden");
    micFill.style.width = "0%";
    hideVideo();
    updateCakeStatus();
  }

  function openLetterModal() {
    letterModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  // Efek Konfeti Ringan (Tanpa Library Eksternal)
  function launchConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#D4A5A5", "#D4AF37", "#F7CAC9", "#FFE5B4", "#B98383", "#FFF8F0"];
    const particles = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.6,
      w: Math.random() * 9 + 5,
      h: Math.random() * 5 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * 3.5 + 2.2,
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 8,
    }));

    let frame = 0;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      frame++;
      if (frame < 190) {
        requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    draw();
  }

  return { init };
})();

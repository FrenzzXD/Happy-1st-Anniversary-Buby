/* =========================================================
   PEMUTAR MUSIK LATAR (MP3 + FALLBACK MELODI KOTAK MUSIK)
   Dioptimalkan untuk kebijakan autoplay Safari iOS/iPadOS
   ---------------------------------------------------------
   GABUNGAN DUA FILE REFERENSI:
   - Patokan utama (modular): MP3 + synth fallback kotak musik,
     vinyl berputar, start dari gestur user (login).
   - Referensi volume (v4): slider volume + tombol mute,
     nilai tersimpan di localStorage, jeda otomatis saat
     tab disembunyikan lalu pulih lagi.
   ========================================================= */
window.AudioController = (() => {
  const audioEl = document.getElementById("bg-audio");
  const widget = document.getElementById("audio-widget");
  const toggleBtn = document.getElementById("audio-toggle");
  const disc = document.getElementById("vinyl-disc");
  const toggleText = document.getElementById("audio-toggle-text");
  const playIcon = document.getElementById("play-icon");
  const volRange = document.getElementById("vol-range");
  const volIcon = document.getElementById("vol-icon");
  const prevBtn = document.getElementById("btn-prev-track");
  const nextBtn = document.getElementById("btn-next-track");
  const hideBtn = document.getElementById("btn-hide-player");
  const showBtn = document.getElementById("btn-show-player");

  let isPlaying = false;
  let useSynthFallback = false;
  let audioCtx = null;
  let synthTimer = null;
  let noteStep = 0;
  let lastVol = 60;
  let wasPlayingBeforeHidden = false;
  let playlist = [];
  let trackIndex = 0;

  // Melodi lembut kotak musik (C major romantic arpeggio)
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 523.25, 659.25, 783.99, 1046.5];

  function init() {
    const cfg = window.SITE_CONFIG || {};
    playlist =
      cfg.playlist && cfg.playlist.length
        ? cfg.playlist
        : [{ title: cfg.musicTitle, src: cfg.musicPath, cover: "assets/images/lover-cover.jpg" }];
    audioEl.loop = false; // playlist yang mengatur lagu berikutnya
    // Judul & cover saja dulu; file lagunya baru diunduh saat login,
    // biar halaman awal ringan.
    const first = playlist[0];
    if (toggleText && first) toggleText.textContent = first.title.replace(/^♪\s*/, "");
    if (disc && first && first.cover) disc.style.backgroundImage = `url("${first.cover}")`;

    audioEl.addEventListener("ended", () => nextTrack(true));
    audioEl.addEventListener("error", () => {
      // Satu lagu gagal dimuat: coba lagu berikutnya, kalau semua
      // gagal baru pakai melodi kotak musik cadangan.
      if (playlist.length > 1 && isPlaying) nextTrack(true);
      else useSynthFallback = true;
    });

    toggleBtn.addEventListener("click", toggle);
    if (prevBtn) prevBtn.addEventListener("click", () => prevTrack());
    if (nextBtn) nextBtn.addEventListener("click", () => nextTrack(isPlaying));
    if (hideBtn) hideBtn.addEventListener("click", () => setPlayerHidden(true));
    if (showBtn) showBtn.addEventListener("click", () => setPlayerHidden(false));
    initVolume();

    // Jeda musik saat tab disembunyikan, pulihkan jika tadinya menyala (v4)
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        wasPlayingBeforeHidden = isPlaying;
        if (isPlaying) toggle();
      } else if (wasPlayingBeforeHidden && !isPlaying) {
        toggle();
      }
    });
  }

  /* ---------- Sembunyikan / tampilkan menu lagu ----------
     Lagunya TETAP jalan, yang disembunyikan cuma menunya.
     Pilihan diingat di perangkat (localStorage). */
  function setPlayerHidden(hidden) {
    widget.classList.toggle("player-hidden", hidden);
    if (!hidden) {
      // Animasi meluncur masuk dari kanan setiap menu dimunculkan
      widget.classList.remove("player-entering");
      void widget.offsetWidth; // restart animasi
      widget.classList.add("player-entering");
    }
    if (showBtn) showBtn.classList.toggle("hidden", !hidden);
    try { localStorage.setItem("anniv-player-hidden", hidden ? "1" : "0"); } catch (_) {}
  }
  function restorePlayerVisibility() {
    let hidden = false;
    try { hidden = localStorage.getItem("anniv-player-hidden") === "1"; } catch (_) {}
    setPlayerHidden(hidden);
  }

  /* ---------- Playlist: Daylight -> Lover -> ulang ---------- */
  function loadTrack(index, autoplay) {
    trackIndex = (index + playlist.length) % playlist.length;
    const track = playlist[trackIndex];
    useSynthFallback = false;
    audioEl.src = track.src;
    if (toggleText) toggleText.textContent = track.title.replace(/^♪\s*/, "");
    if (disc && track.cover) disc.style.backgroundImage = `url("${track.cover}")`;
    if (autoplay) {
      isPlaying = true;
      updateUI();
      audioEl.play().catch(() => {
        useSynthFallback = true;
        startSynth();
      });
    }
  }
  function nextTrack(autoplay) {
    stopSynth();
    loadTrack(trackIndex + 1, autoplay);
  }
  function prevTrack() {
    // Kalau lagu sudah jalan >3 detik, ulangi dari awal; kalau belum, lagu sebelumnya
    if (audioEl.currentTime > 3) {
      audioEl.currentTime = 0;
      return;
    }
    stopSynth();
    loadTrack(trackIndex - 1, isPlaying);
  }

  /* ---------- Kontrol volume (dari v4) ---------- */
  function initVolume() {
    if (!volRange || !volIcon) return;
    const def = (window.SITE_CONFIG && window.SITE_CONFIG.defaultVolume) || 60;
    let saved = def;
    try {
      const s = localStorage.getItem("anniv-vol");
      if (s !== null) saved = +s;
    } catch (_) {}
    setVolume(saved);

    volRange.addEventListener("input", () => setVolume(volRange.value));
    volIcon.addEventListener("click", () =>
      setVolume(audioEl.volume === 0 ? lastVol : 0)
    );
  }

  function setVolume(v) {
    v = Math.max(0, Math.min(100, +v || 0));
    audioEl.volume = v / 100;
    if (volRange) {
      volRange.value = v;
      volRange.style.setProperty("--v", v + "%");
    }
    if (volIcon) {
      volIcon.textContent = v === 0 ? "🔇" : v < 40 ? "🔈" : "🔊";
    }
    if (v > 0) lastVol = v;
    try {
      localStorage.setItem("anniv-vol", String(v));
    } catch (_) {}
  }

  function playSynthNote() {
    if (!isPlaying || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(melody[noteStep % melody.length], now);

    // Volume synth ikut slider (0.09 = volume 100%)
    const peak = 0.09 * (audioEl.volume || 0.6);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, peak), now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.9);
    noteStep++;
  }

  function startSynth() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    clearInterval(synthTimer);
    playSynthNote();
    synthTimer = setInterval(playSynthNote, 750);
  }

  function stopSynth() {
    clearInterval(synthTimer);
    synthTimer = null;
  }

  function updateUI() {
    if (isPlaying) {
      disc.classList.add("spinning");
      toggleBtn.setAttribute("aria-label", "Jeda lagu " + (toggleText ? toggleText.textContent : ""));
      if (playIcon) playIcon.textContent = "❚❚";
      widget.classList.add("is-playing");
      if (showBtn) showBtn.classList.add("is-playing");
    } else {
      disc.classList.remove("spinning");
      toggleBtn.setAttribute("aria-label", "Putar lagu " + (toggleText ? toggleText.textContent : ""));
      if (playIcon) playIcon.textContent = "▶";
      widget.classList.remove("is-playing");
      if (showBtn) showBtn.classList.remove("is-playing");
    }
  }

  function startFromUserGesture() {
    if (!audioEl.src) loadTrack(trackIndex, false);
    widget.classList.remove("hidden");
    restorePlayerVisibility();
    isPlaying = true;
    updateUI();

    if (useSynthFallback) {
      startSynth();
      return;
    }

    const playPromise = audioEl.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Jika file MP3 belum ada / gagal load, aktifkan kotak musik otomatis
        useSynthFallback = true;
        startSynth();
      });
    }
  }

  function toggle() {
    if (isPlaying) {
      isPlaying = false;
      audioEl.pause();
      stopSynth();
    } else {
      isPlaying = true;
      if (!audioEl.src && !useSynthFallback) loadTrack(trackIndex, false);
      if (useSynthFallback) {
        startSynth();
      } else {
        audioEl.play().catch(() => {
          useSynthFallback = true;
          startSynth();
        });
      }
    }
    updateUI();
  }

  /* Jeda / lanjutkan musik — dipakai saat video perayaan diputar,
     supaya suara lagu dan video tidak bertabrakan. */
  function pauseMusic() {
    if (!isPlaying) return false;
    toggle();
    return true;
  }
  function resumeMusic() {
    if (isPlaying) return;
    toggle();
  }
  function isMusicPlaying() {
    return isPlaying;
  }

  return { init, startFromUserGesture, toggle, setVolume, pauseMusic, resumeMusic, isMusicPlaying, nextTrack, prevTrack };
})();

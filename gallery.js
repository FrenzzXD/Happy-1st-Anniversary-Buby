/* =========================================================
   TIMELINE MEMORIAM & MODAL GALERI (SUPPORT SWIPE IPHONE/IPAD)
   ========================================================= */
window.GalleryController = (() => {
  const timelineList = document.getElementById("timeline-list");
  const modal = document.getElementById("gallery-modal");
  const modalDate = document.getElementById("modal-date");
  const modalTitle = document.getElementById("modal-title");
  const sliderImg = document.getElementById("slider-img");
  const sliderCaption = document.getElementById("slider-caption");
  const sliderDots = document.getElementById("slider-dots");
  const prevBtn = document.getElementById("slider-prev");
  const nextBtn = document.getElementById("slider-next");
  const viewport = document.getElementById("slider-viewport");
  const fullBtn = document.getElementById("btn-photo-full");
  const fullOverlay = document.getElementById("photo-fullscreen");
  const fullImg = document.getElementById("photo-full-img");
  const fullCaption = document.getElementById("photo-full-caption");
  const fullCounter = document.getElementById("photo-full-counter");
  let fullOpen = false;
  let fullZoomed = false;
  let lastTapAt = 0;

  let currentPhotos = [];
  let currentIndex = 0;
  let touchStartX = 0;

  function init() {
    renderTimeline();
    prevBtn.addEventListener("click", () => goTo(currentIndex - 1));
    nextBtn.addEventListener("click", () => goTo(currentIndex + 1));

    // Support swipe sentuh untuk iPhone & iPad
    viewport.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    viewport.addEventListener("touchend", (e) => {
      const diff = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(diff) > 40) {
        goTo(diff > 0 ? currentIndex - 1 : currentIndex + 1);
      }
    }, { passive: true });

    // Tampilan penuh: tombol "Lihat Penuh" atau klik fotonya langsung
    if (fullBtn) fullBtn.addEventListener("click", (e) => { e.stopPropagation(); openFull(); });
    sliderImg.addEventListener("click", openFull);
    document.getElementById("photo-full-close").addEventListener("click", closeFull);
    document.getElementById("photo-full-prev").addEventListener("click", () => goTo(currentIndex - 1));
    document.getElementById("photo-full-next").addEventListener("click", () => goTo(currentIndex + 1));

    // Di tampilan penuh: geser buat ganti foto, ketuk 2x buat zoom
    let fullTouchX = 0;
    fullOverlay.addEventListener("touchstart", (e) => {
      fullTouchX = e.changedTouches[0].screenX;
    }, { passive: true });
    fullOverlay.addEventListener("touchend", (e) => {
      const now = Date.now();
      if (now - lastTapAt < 320) { toggleZoom(e.changedTouches[0]); lastTapAt = 0; return; }
      lastTapAt = now;
      if (fullZoomed) return;
      const diff = e.changedTouches[0].screenX - fullTouchX;
      if (Math.abs(diff) > 48) goTo(diff > 0 ? currentIndex - 1 : currentIndex + 1);
    }, { passive: true });
    fullImg.addEventListener("dblclick", (e) => toggleZoom(e));

    // Navigasi keyboard
    document.addEventListener("keydown", (e) => {
      if (modal.classList.contains("hidden") && !fullOpen) return;
      if (e.key === "ArrowLeft") goTo(currentIndex - 1);
      if (e.key === "ArrowRight") goTo(currentIndex + 1);
      if (e.key === "Escape") { if (fullOpen) closeFull(); else closeModal(); }
    });
  }

  function formatMemoryDate(dateStr) {
    const bulan = { Januari: "JAN", Februari: "FEB", Maret: "MAR", April: "APR", Mei: "MEI", Juni: "JUN", Juli: "JUL", Agustus: "AGU", September: "SEP", Oktober: "OKT", November: "NOV", Desember: "DES" };
    const m = String(dateStr).match(/^(\d+)\s+(\w+)\s+(\d+)$/);
    if (m && bulan[m[2]]) return `${m[1]} ${bulan[m[2]]} ${m[3]}`;
    return String(dateStr).toUpperCase();
  }

  function renderTimeline() {
    timelineList.innerHTML = `
      <svg class="timeline-curve" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="timeline-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E87A9A" />
            <stop offset="50%" stop-color="#B9A4FF" />
            <stop offset="100%" stop-color="#D4AF37" />
          </linearGradient>
        </defs>
        <path id="timeline-curve-path" d="M50,0 C88,110 12,210 50,330 C88,450 12,550 50,670 C88,790 12,890 50,1000"
              fill="none" stroke="url(#timeline-grad)" stroke-width="3.5"
              stroke-linecap="round" stroke-dasharray="1 14" vector-effect="non-scaling-stroke" />
      </svg>
      <div class="paper-plane" id="paper-plane" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" fill="#FFFFFF" stroke="#E87A9A" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>
      </div>`;
    window.SITE_DATA.timeline.forEach((item, idx) => {
      const el = document.createElement("article");
      el.className = "timeline-item reveal";
      el.innerHTML = `
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="memory-card polaroid" role="button" tabindex="0" aria-label="Buka galeri ${item.title}">
          <span class="polaroid-tape" aria-hidden="true"></span>
          <div class="memory-thumb-wrap">
            <img class="memory-thumb" src="${item.cover}" alt="${item.title}" loading="lazy" decoding="async" />
            <span class="thumb-dots" aria-hidden="true">${item.photos.map((_, i) => `<i${item.photos[i].src === item.cover ? ' class="active"' : ""}></i>`).join("")}</span>
          </div>
          <div class="memory-body">
            <span class="memory-date">${formatMemoryDate(item.date)}</span>
            <h3 class="memory-title">${item.title}</h3>
            <p class="memory-desc">${item.shortDesc}</p>
            <span class="memory-more">Lihat ${item.photos.length} foto →</span>
          </div>
        </div>
      `;

      const card = el.querySelector(".memory-card");
      rotateCover(card, item, idx);
      card.addEventListener("click", () => openModal(idx));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openModal(idx);
        }
      });

      timelineList.appendChild(el);
    });
    animatePaperPlane();
  }

  // Cover album berganti gambar otomatis sesuai urutan foto,
  // memudar halus, berhenti saat disentuh/diarahkan kursor.
  function rotateCover(card, item, idx) {
    if (!item.photos || item.photos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const img = card.querySelector(".memory-thumb");
    const dots = card.querySelectorAll(".thumb-dots i");
    const preloadNext = (from) => { const pre = new Image(); pre.src = item.photos[(from + 1) % item.photos.length].src; };
    let pos = Math.max(0, item.photos.findIndex((ph) => ph.src === item.cover));
    preloadNext(pos);
    let paused = false, onScreen = false, timer = null;
    const step = () => {
      if (paused || !onScreen || document.hidden || !modal.classList.contains("hidden")) return;
      pos = (pos + 1) % item.photos.length;
      preloadNext(pos);
      img.classList.add("thumb-fading");
      setTimeout(() => {
        img.src = item.photos[pos].src;
        dots.forEach((d, i) => d.classList.toggle("active", i === pos));
        img.classList.remove("thumb-fading");
      }, 380);
    };
    const start = () => { if (!timer) timer = setInterval(step, 3600); };
    setTimeout(start, idx * 700); // tiap album mulai berganti bergiliran
    ["mouseenter", "focus", "touchstart"].forEach((ev) =>
      card.addEventListener(ev, () => { paused = true; }, { passive: true }));
    ["mouseleave", "blur"].forEach((ev) =>
      card.addEventListener(ev, () => { paused = false; }));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; })
        .observe(card);
    } else { onScreen = true; }
  }

  // Pesawat kertas terbang mengikuti garis meliuk dari foto ke foto
  function animatePaperPlane() {
    const plane = document.getElementById("paper-plane");
    const path = document.getElementById("timeline-curve-path");
    if (!plane || !path) return;
    const len = path.getTotalLength();
    const place = (t) => {
      const pt = path.getPointAtLength(t * len);
      const pt2 = path.getPointAtLength(Math.min(len, t * len + 4));
      const w = timelineList.clientWidth, h = timelineList.clientHeight;
      const x = (pt.x / 100) * w, y = (pt.y / 1000) * h;
      const dx = ((pt2.x - pt.x) / 100) * w, dy = ((pt2.y - pt.y) / 1000) * h;
      const angle = Math.atan2(dy, dx) * 180 / Math.PI + 45;
      plane.style.transform = `translate(${x - 17}px, ${y - 17}px) rotate(${angle}deg)`;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { place(0.02); return; }
    const DURATION = 20000; // 20 detik sekali jalan dari atas ke bawah
    let planeVisible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((e) => { planeVisible = e[0].isIntersecting; }).observe(timelineList);
    }
    function frame(now) {
      if (planeVisible && !document.hidden) place((now % DURATION) / DURATION);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function openModal(timelineIdx) {
    const item = window.SITE_DATA.timeline[timelineIdx];
    currentPhotos = item.photos;
    currentIndex = 0;

    modalDate.textContent = item.date;
    modalTitle.textContent = item.title;
    renderDots();
    updateSlide();

    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    if (fullOpen) closeFull();
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderDots() {
    sliderDots.innerHTML = "";
    currentPhotos.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "slider-dot" + (i === 0 ? " active" : "");
      dot.setAttribute("aria-label", `Lihat foto ${i + 1}`);
      dot.addEventListener("click", () => goTo(i));
      sliderDots.appendChild(dot);
    });
  }

  function goTo(newIndex) {
    if (!currentPhotos.length) return;
    currentIndex = (newIndex + currentPhotos.length) % currentPhotos.length;
    updateSlide();
  }

  /* ---------- Tampilan penuh foto ---------- */
  function openFull() {
    if (!currentPhotos.length) return;
    fullOpen = true;
    fullZoomed = false;
    fullImg.classList.remove("zoomed");
    fullOverlay.classList.remove("hidden");
    updateFull();
    // Minta fullscreen beneran kalau browser mendukung (Android/desktop).
    // Di iPhone Safari tidak didukung, overlay-nya tetap memenuhi layar.
    try {
      const req = fullOverlay.requestFullscreen && fullOverlay.requestFullscreen();
      if (req && req.catch) req.catch(() => {});
    } catch (_) {}
  }

  function closeFull() {
    fullOpen = false;
    fullZoomed = false;
    fullImg.classList.remove("zoomed");
    fullOverlay.classList.add("hidden");
    try {
      if (document.fullscreenElement) document.exitFullscreen();
    } catch (_) {}
  }

  function updateFull() {
    const photo = currentPhotos[currentIndex];
    fullImg.src = photo.src;
    fullImg.alt = photo.caption;
    fullCaption.textContent = photo.caption;
    fullCounter.textContent = `${currentIndex + 1} / ${currentPhotos.length}`;
  }

  function toggleZoom(point) {
    fullZoomed = !fullZoomed;
    if (fullZoomed && point) {
      const r = fullImg.getBoundingClientRect();
      const x = ((point.clientX - r.left) / r.width) * 100;
      const y = ((point.clientY - r.top) / r.height) * 100;
      fullImg.style.transformOrigin = `${x}% ${y}%`;
    }
    fullImg.classList.toggle("zoomed", fullZoomed);
  }

  function updateSlide() {
    const photo = currentPhotos[currentIndex];
    sliderImg.src = photo.src;
    sliderImg.alt = photo.caption;
    sliderCaption.textContent = photo.caption;

    Array.from(sliderDots.children).forEach((dot, i) => {
      dot.classList.toggle("active", i === currentIndex);
    });
    if (fullOpen) updateFull();
  }

  return { init, closeModal };
})();

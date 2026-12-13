/* =========================================================
   FITUR INTERAKTIF TAMBAHAN: FLIP CARDS, PANAHAN HATI, BUCKET LIST
   ========================================================= */
window.InteractiveController = (() => {
  function init() {
    renderStats();
    renderReasons();
    renderArchery();
    renderBucketList();
  }

  // 1. Fun Stats
  function renderStats() {
    const container = document.getElementById("fun-stats");
    if (!container) return; // sudah diganti kartu total hari/jam di hero
    container.innerHTML = window.SITE_DATA.funStats
      .map(
        (s) => `
        <div class="stat-pill">
          <strong>${s.value}</strong>
          <span>${s.label}</span>
        </div>
      `
      )
      .join("");
  }

  // 2. Flip Cards (Alasan Sayang Kamu)
  function renderReasons() {
    const grid = document.getElementById("reasons-grid");
    grid.innerHTML = "";

    window.SITE_DATA.reasons.forEach((text, idx) => {
      const card = document.createElement("div");
      card.className = "flip-card reveal";
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-front">
            <div class="flip-num">#${idx + 1}</div>
            <span>Klik buat baca 💌</span>
          </div>
          <div class="flip-back">
            <p>${text}</p>
          </div>
        </div>
      `;

      const toggleFlip = () => card.classList.toggle("flipped");
      card.addEventListener("click", toggleFlip);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleFlip();
        }
      });
      grid.appendChild(card);
    });
  }

  // 3. Fun Game: Panahan Hati 🏹
  // Bidik hati yang bergerak, klik / sentuh buat nembak.
  // Poin sesuai lingkaran hati yang kena, ada angin yang
  // menggeser panah, skor terbaik disimpan di perangkat.
  function renderArchery() {
    const container = document.getElementById("archery-container");
    if (!container) return;
    const cfg = window.SITE_DATA.archery || {};
    const TOTAL_ARROWS = cfg.arrows || 10;
    const RING_SCORES = cfg.ringScores || [10, 30, 50, 100]; // luar -> tengah
    const RING_COLORS = ["#FFFFFF", "#F8BBD0", "#F48FB1", "#E75480"];
    const RING_SCALES = [1, 0.82, 0.6, 0.38];

    let best = 0;
    try { best = Number(localStorage.getItem("anniv-archery-best") || 0); } catch (_) {}

    container.innerHTML = `
      <div class="archery-hud">
        <div class="archery-stat"><span>Skor</span><strong id="archery-score">0</strong></div>
        <div class="archery-stat"><span>Panah</span><strong id="archery-arrows"></strong></div>
        <div class="archery-stat"><span>Terbaik</span><strong id="archery-best">${best}</strong></div>
      </div>
      <p class="archery-wind" id="archery-wind"></p>
      <canvas id="archery-canvas" aria-label="Game panahan hati, tahan buat membidik, lepas buat nembak"></canvas>
      <p class="archery-msg" id="archery-msg">Tahan buat membidik, geser, terus lepas buat nembak. Targetnya melambat pas ditahan 🏹</p>
      <button type="button" class="btn btn-outline hidden" id="archery-restart">Main Lagi Yuk 🏹</button>
    `;

    const canvas = container.querySelector("#archery-canvas");
    const ctx = canvas.getContext("2d");
    const scoreEl = container.querySelector("#archery-score");
    const arrowsEl = container.querySelector("#archery-arrows");
    const bestEl = container.querySelector("#archery-best");
    const windEl = container.querySelector("#archery-wind");
    const msgEl = container.querySelector("#archery-msg");
    const restartBtn = container.querySelector("#archery-restart");

    let W = 0, H = 0;
    let score = 0, arrowsLeft = TOTAL_ARROWS, wind = 0;
    let shooting = null;       // panah yang lagi terbang
    let hitMarker = null;      // bekas panah terakhir, memudar lalu hilang
    let streak = 0;            // kena berturut-turut buat bonus combo
    let popups = [];           // tulisan +poin melayang
    let particles = [];        // hati kecil beterbangan pas kena
    let aim = null;            // titik bidikan pointer
    let holding = false;       // lagi ditahan buat membidik
    let startedAt = performance.now();
    let targetPhase = 0, lastFrameAt = performance.now();
    let visible = true;

    function newWind() {
      wind = Math.round((Math.random() * 2 - 1) * 12); // -12..12 px, angin lebih pelan
      const arah = wind === 0 ? "tenang 🍃" : (wind > 0 ? "ke kanan " + "→".repeat(Math.ceil(Math.abs(wind) / 9)) : "ke kiri " + "←".repeat(Math.ceil(Math.abs(wind) / 9)));
      windEl.textContent = "Angin: " + arah;
    }
    function updateHud() {
      scoreEl.textContent = score;
      arrowsEl.textContent = "🏹".repeat(Math.min(arrowsLeft, 5)) + (arrowsLeft > 5 ? " ×" + arrowsLeft : "");
      bestEl.textContent = best;
    }
    function reset() {
      score = 0; arrowsLeft = TOTAL_ARROWS;
      shooting = null; hitMarker = null; streak = 0; popups = []; particles = [];
      startedAt = performance.now(); targetPhase = 0; lastFrameAt = performance.now();
      restartBtn.classList.add("hidden");
      msgEl.textContent = "Tahan buat membidik, geser, terus lepas buat nembak. Targetnya melambat pas ditahan 🏹";
      newWind(); updateHud();
    }

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return; // masih tersembunyi di balik login
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);

    // Posisi target hati: gerak kiri-kanan, makin cepat tiap panah terpakai
    function targetPos(now) {
      const used = TOTAL_ARROWS - arrowsLeft;
      // Makin banyak panah ditembakkan, target makin cepat
      const speed = (0.0007 + used * 0.00024) * (holding ? 0.45 : 1);
      targetPhase += Math.min(50, now - lastFrameAt) * speed;
      lastFrameAt = now;
      const amp = Math.max(24, W * (0.24 + used * 0.012));
      return {
        x: W / 2 + Math.sin(targetPhase) * amp,
        y: H * 0.34 + Math.sin((now - startedAt) * 0.0016) * 10,
        r: Math.min(W, H) * 0.24
      };
    }
    function heartPath(x, y, r) {
      const p = new Path2D();
      p.moveTo(x, y + r * 0.85);
      p.bezierCurveTo(x - r * 1.25, y + r * 0.1, x - r * 0.95, y - r * 0.95, x - r * 0.42, y - r * 0.95);
      p.bezierCurveTo(x - r * 0.12, y - r * 0.95, x, y - r * 0.62, x, y - r * 0.42);
      p.bezierCurveTo(x, y - r * 0.62, x + r * 0.12, y - r * 0.95, x + r * 0.42, y - r * 0.95);
      p.bezierCurveTo(x + r * 0.95, y - r * 0.95, x + r * 1.25, y + r * 0.1, x, y + r * 0.85);
      p.closePath();
      return p;
    }
    function bowPos() { return { x: W / 2, y: H - 26 }; }
    function isGolden() { return (TOTAL_ARROWS - arrowsLeft) % 4 === 3; }

    function draw(now) {
      // Ukuran bisa berubah setelah login dibuka / layar diputar
      const r = canvas.getBoundingClientRect();
      if (r.width && (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1)) resize();
      if (!W || !H) return;
      // langit
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#FFF0F5"); sky.addColorStop(0.7, "#FFE3EE"); sky.addColorStop(1, "#FFD9E8");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // hati-hati kecil di latar
      ctx.font = "16px serif"; ctx.globalAlpha = 0.35;
      for (let i = 0; i < 7; i++) {
        const hx = ((i * 97 + now * 0.012) % (W + 40)) - 20;
        const hy = 26 + (i % 3) * 44 + Math.sin(now * 0.001 + i) * 6;
        ctx.fillText(i % 2 ? "💗" : "🤍", hx, hy);
      }
      ctx.globalAlpha = 1;
      // matahari & awan
      ctx.font = "34px serif"; ctx.globalAlpha = 0.9;
      ctx.fillText("☀️", W - 42, 40);
      ctx.globalAlpha = 0.75; ctx.font = "30px serif";
      ctx.fillText("☁️", 44 + Math.sin(now * 0.0004) * 12, 44);
      ctx.fillText("☁️", W * 0.62 + Math.cos(now * 0.0003) * 10, 74);
      ctx.globalAlpha = 1;
      // tanah
      ctx.fillStyle = "#F7C8D8";
      ctx.beginPath(); ctx.ellipse(W / 2, H + 30, W * 0.75, 64, 0, 0, Math.PI * 2); ctx.fill();

      const t = targetPos(now);
      // tiang target
      ctx.strokeStyle = "#B08968"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(t.x, t.y + t.r * 0.7); ctx.lineTo(t.x, H - 34); ctx.stroke();
      // lingkaran hati luar -> tengah
      const GOLD = ["#FFF8E1", "#FFE082", "#FFCA28", "#FF8F00"];
      RING_SCALES.forEach((s, i) => {
        ctx.fillStyle = isGolden() ? GOLD[i] : RING_COLORS[i];
        ctx.strokeStyle = "rgba(194,24,91,0.35)"; ctx.lineWidth = 1.5;
        const p = heartPath(t.x, t.y, t.r * s);
        ctx.fill(p); ctx.stroke(p);
      });
      ctx.font = `${Math.max(14, t.r * 0.3)}px serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(isGolden() ? "⭐" : "💘", t.x, t.y - t.r * 0.08);
      if (isGolden()) {
        ctx.font = "bold 13px Poppins, sans-serif"; ctx.fillStyle = "#E65100";
        ctx.fillText("HATI EMAS ×2", t.x, t.y - t.r - 16);
      }

      // bekas panah terakhir saja, memudar dalam 0,7 detik lalu hilang
      if (hitMarker) {
        const age = now - hitMarker.at;
        if (age < 700) drawArrow(hitMarker.x, hitMarker.y, hitMarker.angle, 0.9 * (1 - age / 700));
        else hitMarker = null;
      }
      // garis bidik + busur
      const b = bowPos();
      if (aim && arrowsLeft > 0 && !shooting) {
        ctx.fillStyle = "rgba(198,93,123,0.6)";
        for (let i = 1; i <= 9; i++) {
          const k = i / 10;
          const px = b.x + (aim.x + wind - b.x) * k;
          const py = (b.y - 18) + (aim.y - (b.y - 18)) * k - Math.sin(k * Math.PI) * 26;
          ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = "#C65D7B"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(aim.x, aim.y, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(aim.x - 16, aim.y); ctx.lineTo(aim.x - 5, aim.y);
        ctx.moveTo(aim.x + 5, aim.y); ctx.lineTo(aim.x + 16, aim.y);
        ctx.moveTo(aim.x, aim.y - 16); ctx.lineTo(aim.x, aim.y - 5);
        ctx.moveTo(aim.x, aim.y + 5); ctx.lineTo(aim.x, aim.y + 16);
        ctx.stroke();
      }
      // busur kayu + panah siap, mengarah ke titik bidikan
      drawBow(b, aim, arrowsLeft > 0 && !shooting);

      // panah terbang
      if (shooting) {
        const k = Math.min(1, (now - shooting.at) / 260);
        const x = shooting.from.x + (shooting.to.x - shooting.from.x) * k;
        const y = shooting.from.y + (shooting.to.y - shooting.from.y) * k - Math.sin(k * Math.PI) * 26;
        ctx.font = "13px serif"; ctx.globalAlpha = 0.55;
        ctx.fillText("💗", x - 14, y + 8); ctx.globalAlpha = 1;
        drawArrow(x, y, Math.atan2(shooting.to.y - shooting.from.y, shooting.to.x - shooting.from.x), 1);
        if (k >= 1) landArrow();
      }
      // partikel hati
      particles = particles.filter((p) => now - p.at < 900);
      particles.forEach((p) => {
        const k = (now - p.at) / 900;
        ctx.globalAlpha = 1 - k; ctx.font = `${13 + k * 10}px serif`;
        ctx.fillText("💗", p.x + p.vx * k * 46, p.y - k * 62);
      });
      ctx.globalAlpha = 1;
      // popup poin
      popups = popups.filter((p) => now - p.at < 1200);
      popups.forEach((p) => {
        const k = (now - p.at) / 1200;
        ctx.globalAlpha = 1 - k;
        ctx.font = "bold 24px Poppins, sans-serif";
        ctx.fillStyle = "#C2185B";
        ctx.fillText(p.text, p.x, p.y - k * 44);
      });
      ctx.globalAlpha = 1;
    }
    function drawBow(b, aimPoint, ready) {
      const ang = aimPoint
        ? Math.atan2(aimPoint.y - b.y, aimPoint.x - b.x)
        : -Math.PI / 2;
      ctx.save();
      ctx.translate(b.x, b.y - 16);
      ctx.rotate(ang + Math.PI / 2); // arah panah = ke atas lokal
      // tali busur (tertarik ke belakang kalau panah siap)
      const pull = ready ? 13 : 2;
      ctx.strokeStyle = "rgba(120, 85, 60, 0.85)";
      ctx.lineWidth = 1.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-36, -4); ctx.lineTo(0, pull); ctx.lineTo(36, -4);
      ctx.stroke();
      // badan busur kayu melengkung, gradasi cokelat
      const wood = ctx.createLinearGradient(-36, 0, 36, 0);
      wood.addColorStop(0, "#8D5A3B"); wood.addColorStop(0.5, "#C08552"); wood.addColorStop(1, "#8D5A3B");
      ctx.strokeStyle = wood; ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-36, -4);
      ctx.quadraticCurveTo(-20, -20, 0, -21);
      ctx.quadraticCurveTo(20, -20, 36, -4);
      ctx.stroke();
      // ujung busur keemasan
      ctx.fillStyle = "#D4AF37";
      [-36, 36].forEach((x) => { ctx.beginPath(); ctx.arc(x, -4, 4, 0, Math.PI * 2); ctx.fill(); });
      // genggaman pink di tengah
      ctx.strokeStyle = "#E87A9A"; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-7, -20.4); ctx.quadraticCurveTo(0, -21.4, 7, -20.4); ctx.stroke();
      // gantungan hati kecil
      ctx.font = "12px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("💗", 30, 6);
      ctx.restore();
      // panah siap terpasang, mengarah ke bidikan
      if (ready) {
        const tipX = b.x + Math.cos(ang) * 34;
        const tipY = (b.y - 16) + Math.sin(ang) * 34;
        drawArrow(tipX, tipY, ang, 1);
      }
    }
    function drawArrow(x, y, angle, alpha) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.globalAlpha = alpha;
      ctx.lineCap = "round";
      // bulu panah (fletching) pink-putih di ekor
      [[-1, "#F8BBD0"], [1, "#FFFFFF"]].forEach(([side, color]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-30, 0);
        ctx.quadraticCurveTo(-38, side * 9, -24, side * 7);
        ctx.quadraticCurveTo(-27, side * 2, -30, 0);
        ctx.fill();
      });
      // batang kayu gradasi
      const shaft = ctx.createLinearGradient(-30, 0, 8, 0);
      shaft.addColorStop(0, "#A9713F"); shaft.addColorStop(1, "#D9A05B");
      ctx.strokeStyle = shaft; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(4, 0); ctx.stroke();
      // cincin emas sebelum mata panah
      ctx.strokeStyle = "#D4AF37"; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(4, 0); ctx.stroke();
      // mata panah berbentuk hati pink metalik
      ctx.fillStyle = "#E75480";
      ctx.strokeStyle = "#B3456A"; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.bezierCurveTo(9, -6, 3, -5, 4.5, -1.5);
      ctx.bezierCurveTo(5.2, 0, 5.2, 0, 4.5, 1.5);
      ctx.bezierCurveTo(3, 5, 9, 6, 14, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
    }


    // Cek titik di dalam bentuk hati pakai poligon kurva yang sama
    // dengan gambarnya, dihitung manual (aman di layar retina/mobile).
    function pointInHeart(px, py, cx, cy, r) {
      const pts = [];
      const bez = (p0, p1, p2, p3) => {
        for (let i = 0; i <= 24; i++) {
          const u = i / 24, v = 1 - u;
          pts.push([
            v*v*v*p0[0] + 3*v*v*u*p1[0] + 3*v*u*u*p2[0] + u*u*u*p3[0],
            v*v*v*p0[1] + 3*v*v*u*p1[1] + 3*v*u*u*p2[1] + u*u*u*p3[1]
          ]);
        }
      };
      bez([cx, cy + r*0.85], [cx - r*1.25, cy + r*0.1], [cx - r*0.95, cy - r*0.95], [cx - r*0.42, cy - r*0.95]);
      bez([cx - r*0.42, cy - r*0.95], [cx - r*0.12, cy - r*0.95], [cx, cy - r*0.62], [cx, cy - r*0.42]);
      bez([cx, cy - r*0.42], [cx + r*0.12, cy - r*0.95], [cx + r*0.42, cy - r*0.95], [cx + r*0.42, cy - r*0.95]);
      bez([cx + r*0.42, cy - r*0.95], [cx + r*0.95, cy - r*0.95], [cx + r*1.25, cy + r*0.1], [cx, cy + r*0.85]);
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }
    function landArrow() {
      const hit = shooting.to;
      // Nilai kena terhadap posisi target saat panah dilepas,
      // bukan setelah targetnya bergeser selama panah terbang.
      const t = shooting.target || targetPos(performance.now());
      shooting = null;
      let gained = 0;
      // cek lingkaran dari yang paling tengah
      for (let i = RING_SCALES.length - 1; i >= 0; i--) {
        if (pointInHeart(hit.x, hit.y, t.x, t.y, t.r * RING_SCALES[i])) {
          gained = RING_SCORES[i]; break;
        }
      }
      hitMarker = { x: hit.x, y: hit.y, angle: -Math.PI / 2 + 0.35, at: performance.now() };
      if (gained > 0) {
        streak++;
        const comboBonus = streak >= 2 ? (streak - 1) * 10 : 0;
        if (isGolden()) gained *= 2;
        gained += comboBonus;
        score += gained;
        popups.push({ x: hit.x, y: hit.y - 14, text: "+" + gained, at: performance.now() });
        for (let i = 0; i < 8; i++) particles.push({ x: hit.x, y: hit.y, vx: Math.random() * 2 - 1, at: performance.now() });
        msgEl.textContent = (streak >= 2 ? `Combo ×${streak}! 🔥 ` : "")
          + (gained >= 100 ? `Kena tengah hatinya! 💘 +${gained}` : `Kena! +${gained} poin 💗`);
      } else {
        streak = 0;
        popups.push({ x: hit.x, y: hit.y - 14, text: "Meleset", at: performance.now() });
        msgEl.textContent = "Yah, meleset. Anginnya jangan dilupain yaa 🍃";
      }
      arrowsLeft--;
      updateHud();
      if (arrowsLeft <= 0) {
        if (score > best) {
          best = score;
          try { localStorage.setItem("anniv-archery-best", String(best)); } catch (_) {}
          updateHud();
        }
        const maxScore = TOTAL_ARROWS * RING_SCORES[RING_SCORES.length - 1];
        msgEl.textContent = score >= maxScore * 0.6
          ? `Selesai! Skor kamu ${score}. Panah cintanya jitu banget, hatiku kena terus 💘`
          : score >= maxScore * 0.3
            ? `Selesai! Skor kamu ${score}. Lumayan, hatiku udah kena beberapa kali 💗`
            : `Selesai! Skor kamu ${score}. Nggak apa-apa, hatiku tetap buat kamu kok ❤️`;
        restartBtn.classList.remove("hidden");
      } else {
        newWind();
      }
    }

    function pointerPos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    canvas.addEventListener("pointermove", (e) => { if (holding || e.pointerType === "mouse") aim = pointerPos(e); });
    canvas.addEventListener("pointerleave", () => { if (!holding) aim = null; });
    // Tahan (sentuh & tahan / klik & tahan) buat membidik sambil
    // menggeser, lepas buat nembak. Target ikut melambat saat ditahan.
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (arrowsLeft <= 0 || shooting) return;
      holding = true;
      aim = pointerPos(e);
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!holding) return;
      holding = false;
      if (arrowsLeft <= 0 || shooting) return;
      const p = pointerPos(e);
      aim = p;
      const b = bowPos();
      shooting = {
        from: { x: b.x, y: b.y - 18 },
        to: { x: p.x + wind, y: p.y },
        target: targetPos(performance.now()),
        at: performance.now()
      };
    });
    canvas.addEventListener("pointercancel", () => { holding = false; });
    restartBtn.addEventListener("click", reset);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(canvas);
    }
    (function loop(now) {
      if (visible && !document.hidden) draw(now || performance.now());
      requestAnimationFrame(loop);
    })(performance.now());

    reset();
  }

  // 4. Bucket List (Simpan status centang di localStorage)
  function renderBucketList() {
    const listEl = document.getElementById("bucket-list-items");
    const progressEl = document.getElementById("bucket-progress");
    const storageKey = "anniversary_bucket_v1";

    let savedState = {};
    try {
      savedState = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (_) {
      savedState = {};
    }

    function updateProgress() {
      const total = window.SITE_DATA.bucketList.length;
      const checkedCount = listEl.querySelectorAll("input:checked").length;
      progressEl.textContent = `${checkedCount} dari ${total} wishlist udah kecentang ✨`;
    }

    listEl.innerHTML = "";
    window.SITE_DATA.bucketList.forEach((item) => {
      const isDone = savedState[item.id] !== undefined ? savedState[item.id] : item.done;
      const li = document.createElement("li");
      li.className = "bucket-item" + (isDone ? " done" : "");
      li.innerHTML = `
        <input type="checkbox" id="cb-${item.id}" ${isDone ? "checked" : ""} />
        <label for="cb-${item.id}"><span>${item.text}</span></label>
      `;

      const cb = li.querySelector("input");
      cb.addEventListener("change", () => {
        li.classList.toggle("done", cb.checked);
        savedState[item.id] = cb.checked;
        try {
          localStorage.setItem(storageKey, JSON.stringify(savedState));
        } catch (_) {}
        updateProgress();
      });

      listEl.appendChild(li);
    });

    updateProgress();
  }

  return { init };
})();

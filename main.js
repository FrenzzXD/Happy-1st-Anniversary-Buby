/* =========================================================
   INISIALISASI UTAMA: LOGIN, LIVE COUNTER, SCROLL REVEAL
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  const cfg = window.SITE_CONFIG;

  // Isi teks dinamis dari config.js
  document.title = `${cfg.heroEyebrow} — ${cfg.partnerName}`;
  document.getElementById("login-title").textContent = cfg.loginTitle;
  const loginSubtitleEl = document.getElementById("login-subtitle");
  if (loginSubtitleEl && cfg.loginSubtitle) loginSubtitleEl.textContent = cfg.loginSubtitle;
  const loginHintEl = document.getElementById("login-hint");
  if (loginHintEl && cfg.loginHint) loginHintEl.textContent = cfg.loginHint;
  document.getElementById("hero-eyebrow").textContent = cfg.heroEyebrow;
  document.getElementById("hero-title").textContent = cfg.heroTitle;
  document.getElementById("hero-desc").textContent = cfg.heroDesc;
  document.getElementById("footer-text").textContent = cfg.footerText;

  initFloatingEmoji();

  // Inisialisasi semua modul
  window.AudioController.init();
  window.GalleryController.init();
  window.InteractiveController.init();
  window.CakeController.init();

  // Handler tutup modal global
  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => {
      const targetId = el.getAttribute("data-close-modal");
      document.getElementById(targetId).classList.add("hidden");
      document.body.style.overflow = "";
    });
  });

  // Login Gate Logic
  const loginGate = document.getElementById("login-gate");
  const loginForm = document.getElementById("login-form");
  const dateInput = document.getElementById("date-input");
  const loginError = document.getElementById("login-error");

  // Auto-format saat mengetik (dari v4): 20012026 -> 20-01-2026
  dateInput.addEventListener("input", () => {
    const digits = dateInput.value.replace(/\D/g, "").slice(0, 8);
    let out = digits;
    if (digits.length > 4) out = `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
    else if (digits.length > 2) out = `${digits.slice(0, 2)}-${digits.slice(2)}`;
    dateInput.value = out;
  });
  const mainContent = document.getElementById("main-content");
  let wrongCount = 0;

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = dateInput.value.trim();

    if (cfg.acceptedPasswords.includes(val)) {
      loginError.textContent = "";
      window.AudioController.startFromUserGesture();

      loginGate.classList.add("fade-out");
      setTimeout(() => {
        loginGate.classList.add("hidden");
        mainContent.classList.remove("hidden");
        mainContent.setAttribute("aria-hidden", "false");
        startLiveCounter();
        setupScrollReveal();
        window.scrollTo({ top: 0, behavior: "instant" });
      }, 650);
    } else {
      const msgs = cfg.wrongPasswordMessages;
      loginError.textContent = msgs[wrongCount % msgs.length];
      wrongCount++;
      dateInput.focus();
    }
  });

  // Emoji melayang di background: love & aneka bunga
  function initFloatingEmoji() {
    const wrap = document.getElementById("floating-emoji");
    if (!wrap) return;
    const emojis = ["❤️", "🌹", "💗", "🌸", "💕", "🌷", "🌻", "💖", "🌼", "🌺", "💐", "🪷"];
    const count = window.innerWidth < 640 ? 12 : 20;
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.textContent = emojis[i % emojis.length];
      s.style.left = Math.random() * 100 + "vw";
      s.style.fontSize = 16 + Math.random() * 20 + "px";
      s.style.opacity = (0.3 + Math.random() * 0.4).toFixed(2);
      s.style.animationDuration = 14 + Math.random() * 16 + "s";
      s.style.animationDelay = -Math.random() * 24 + "s";
      wrap.appendChild(s);
    }
  }

  // Live Counter sejak Tanggal Jadian (format seperti gambar referensi)
  function startLiveCounter() {
    const startDate = new Date(cfg.anniversaryDateISO);
    const sinceEl = document.getElementById("counter-since");
    if (sinceEl) {
      sinceEl.textContent =
        "Sejak " +
        startDate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    }

    function update() {
      const now = new Date();
      let diffMs = Math.max(0, now - startDate);

      let years = now.getFullYear() - startDate.getFullYear();
      let months = now.getMonth() - startDate.getMonth();
      let days = now.getDate() - startDate.getDate();

      if (days < 0) {
        months--;
        const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        days += prevMonthDays;
      }
      if (months < 0) {
        years--;
        months += 12;
      }
      if (years < 0) {
        years = 0;
        months = 0;
        days = 0;
      }

      const totalSec = Math.floor(diffMs / 1000);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;

      document.getElementById("c-years").textContent = years;
      document.getElementById("c-months").textContent = months;
      document.getElementById("c-days").textContent = days;
      document.getElementById("c-hours").textContent = String(hours).padStart(2, "0");
      document.getElementById("c-minutes").textContent = String(minutes).padStart(2, "0");
      document.getElementById("c-seconds").textContent = String(seconds).padStart(2, "0");

      // Kartu di bawah counter: total hari, total jam, hitung mundur
      const fmt = (n) => n.toLocaleString("id-ID");
      const totalDays = Math.floor(diffMs / 86400000);
      const totalHours = Math.floor(diffMs / 3600000);
      const td = document.getElementById("total-days");
      const th = document.getElementById("total-hours");
      if (td) td.textContent = fmt(totalDays);
      if (th) th.textContent = fmt(totalHours);

      let nextNum = years + 1;
      let nextDate = new Date(startDate);
      nextDate.setFullYear(startDate.getFullYear() + nextNum);
      if (now >= nextDate) {
        nextNum++;
        nextDate = new Date(startDate);
        nextDate.setFullYear(startDate.getFullYear() + nextNum);
      }
      const daysLeft = Math.ceil((nextDate - now) / 86400000);
      const dl = document.getElementById("days-to-anniversary");
      const dlLabel = document.getElementById("anniversary-countdown-label");
      if (dl) dl.textContent = daysLeft <= 0 ? "Hari ini! 🎉" : `${fmt(daysLeft)} hari lagi`;
      if (dlLabel) dlLabel.textContent = `menuju anniversary ke-${nextNum}`;
    }

    update();
    setInterval(update, 1000);
  }

  // Animasi Muncul Halus saat Scroll
  function setupScrollReveal() {
    const targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    targets.forEach((el) => observer.observe(el));
  }
});

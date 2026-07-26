/* =====================================================
   IFIC Bank — interactions
   ===================================================== */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Current year ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Mobile navigation ---------- */
  const navToggle = $("#navToggle");
  const navMenu = $("#navMenu");
  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const open = navMenu.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    // Mobile: expand dropdowns on tap
    $$(".has-dropdown > a", navMenu).forEach((link) => {
      link.addEventListener("click", (e) => {
        if (window.matchMedia("(max-width: 860px)").matches) {
          e.preventDefault();
          link.parentElement.classList.toggle("open");
        }
      });
    });

    // Close menu when a real link is clicked
    $$("#navMenu a").forEach((a) => {
      a.addEventListener("click", () => {
        if (!a.closest(".has-dropdown") || !window.matchMedia("(max-width: 860px)").matches) {
          navMenu.classList.remove("open");
          navToggle.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  /* ---------- Hero slider ---------- */
  const track = $("#heroTrack");
  if (track) {
    const slides = $$(".slide", track);
    const dotsWrap = $("#heroDots");
    let index = 0;
    let timer = null;
    const AUTOPLAY = 6000;

    slides.forEach((_, i) => {
      const b = document.createElement("button");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", `Go to slide ${i + 1}`);
      b.addEventListener("click", () => go(i, true));
      dotsWrap.appendChild(b);
    });
    const dots = $$("button", dotsWrap);

    function render() {
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, i) => d.setAttribute("aria-selected", String(i === index)));
    }
    function go(i, user) {
      index = (i + slides.length) % slides.length;
      render();
      if (user) restart();
    }
    const next = () => go(index + 1);
    const prev = () => go(index - 1);

    function start() {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        timer = setInterval(next, AUTOPLAY);
      }
    }
    function restart() { clearInterval(timer); start(); }

    $("#heroNext").addEventListener("click", () => go(index + 1, true));
    $("#heroPrev").addEventListener("click", () => go(index - 1, true));

    const hero = $(".hero");
    hero.addEventListener("mouseenter", () => clearInterval(timer));
    hero.addEventListener("mouseleave", start);

    // Swipe support
    let startX = null;
    track.addEventListener("touchstart", (e) => (startX = e.touches[0].clientX), { passive: true });
    track.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
      startX = null;
      restart();
    });

    render();
    start();
  }

  /* ---------- Animated stats counters ---------- */
  const nums = $$(".stat__num");
  if (nums.length && "IntersectionObserver" in window) {
    const animate = (el) => {
      const target = parseInt(el.dataset.target, 10) || 0;
      const duration = 1600;
      const startTime = performance.now();
      const step = (now) => {
        const p = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.floor(eased * target).toLocaleString("en-US");
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString("en-US");
      };
      requestAnimationFrame(step);
    };
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    nums.forEach((n) => obs.observe(n));
  }

  /* ---------- EMI calculator ---------- */
  const emiForm = $("#emiForm");
  if (emiForm) {
    const amountEl = $("#loanAmount");
    const rateEl = $("#interestRate");
    const tenureEl = $("#tenure");
    const outMonthly = $("#emiMonthly");
    const outInterest = $("#emiInterest");
    const outTotal = $("#emiTotal");

    const fmt = (n) =>
      "Tk. " + Math.round(n).toLocaleString("en-BD", { maximumFractionDigits: 0 });

    function calcEMI() {
      const P = parseFloat(amountEl.value) || 0;
      const annual = parseFloat(rateEl.value) || 0;
      const n = parseInt(tenureEl.value, 10) || 0;
      if (P <= 0 || n <= 0) {
        outMonthly.textContent = fmt(0);
        outInterest.textContent = fmt(0);
        outTotal.textContent = fmt(0);
        return;
      }
      const r = annual / 12 / 100;
      let emi;
      if (r === 0) {
        emi = P / n;
      } else {
        const pow = Math.pow(1 + r, n);
        emi = (P * r * pow) / (pow - 1);
      }
      const total = emi * n;
      outMonthly.textContent = fmt(emi);
      outInterest.textContent = fmt(total - P);
      outTotal.textContent = fmt(total);
    }

    ["input", "change"].forEach((ev) => emiForm.addEventListener(ev, calcEMI));
    emiForm.addEventListener("submit", (e) => e.preventDefault());
    calcEMI();
  }

  /* ---------- Newsletter ---------- */
  const nlForm = $("#newsletterForm");
  if (nlForm) {
    const msg = $("#newsletterMsg");
    nlForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("#newsletterEmail").value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!valid) {
        msg.textContent = "Please enter a valid email address.";
        msg.style.color = "#ffe0de";
        return;
      }
      msg.textContent = "Thank you for subscribing! 🎉";
      msg.style.color = "#fff";
      nlForm.reset();
    });
  }

  /* ---------- Chatbot ---------- */
  const cbToggle = $("#chatbotToggle");
  const cbPanel = $("#chatbotPanel");
  const cbClose = $("#chatbotClose");
  const cbBody = $("#chatbotBody");
  const cbForm = $("#chatbotForm");
  const cbText = $("#chatbotText");

  if (cbToggle && cbPanel) {
    const openChat = (open) => {
      cbPanel.hidden = !open;
      cbToggle.setAttribute("aria-expanded", String(open));
      if (open) cbText && cbText.focus();
    };
    cbToggle.addEventListener("click", () => openChat(cbPanel.hidden));
    cbClose && cbClose.addEventListener("click", () => openChat(false));

    const answer = (q) => {
      const t = q.toLowerCase();
      if (t.includes("account") || t.includes("open"))
        return "You can open an IFIC account online with the 'Apply Now' button, or visit any of our 188 branches. IFIC Aamar Account is our most popular choice!";
      if (t.includes("rate") || t.includes("deposit") || t.includes("interest"))
        return "IFIC Aamar Account offers up to 6.00% interest. Check the Deposit Rates section on this page for the full slab-wise breakdown.";
      if (t.includes("branch") || t.includes("atm") || t.includes("near"))
        return "We have 188 branches, 46 ATMs and over 1,220 Uposhakhas nationwide. Use the 'Branch / ATM' quick link to find the nearest one.";
      if (t.includes("emi") || t.includes("loan"))
        return "Try our EMI Calculator on this page to estimate your monthly instalment. IFIC Aamar Bari is our home-loan product.";
      if (t.includes("card"))
        return "IFIC offers debit and credit cards with QR-based cashless payments through the IFIC Aamar Bank App.";
      if (t.includes("hello") || t.includes("hi") || t.includes("hey"))
        return "Hello! 👋 How can I assist you with your banking needs today?";
      return "Thanks for your message! For detailed help, please call our 24/7 Customer Care at 16255 or email info@ificbankbd.com.";
    };

    const addBubble = (text, who) => {
      const div = document.createElement("div");
      div.className = "bubble bubble--" + who;
      div.textContent = text;
      cbBody.appendChild(div);
      cbBody.scrollTop = cbBody.scrollHeight;
    };

    const send = (text) => {
      if (!text.trim()) return;
      addBubble(text, "user");
      setTimeout(() => addBubble(answer(text), "bot"), 500);
    };

    cbForm.addEventListener("submit", (e) => {
      e.preventDefault();
      send(cbText.value);
      cbText.value = "";
    });

    $$(".chatbot__quick button").forEach((b) =>
      b.addEventListener("click", () => send(b.dataset.q))
    );
  }

  /* ---------- Back to top ---------- */
  const toTop = $("#toTop");
  if (toTop) {
    const onScroll = () => {
      toTop.hidden = window.scrollY < 400;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    toTop.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: "smooth" })
    );
    onScroll();
  }
})();

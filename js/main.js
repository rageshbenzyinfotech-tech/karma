/* =========================================================
   Karma Design Lab — homepage interactions (vanilla JS)
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- text splitting helpers ---------- */
  function splitChars(el, cls = "char") {
    const text = el.textContent;
    el.textContent = "";
    el.setAttribute("aria-label", text);
    [...text].forEach((ch, i) => {
      const s = document.createElement("span");
      s.className = cls;
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--d", i);
      s.textContent = ch === " " ? " " : ch;
      el.appendChild(s);
    });
    return $$("." + cls, el);
  }

  // split into words (kept on one line) made of chars — used by the scroll-scrub paragraph
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.textContent = "";
    const chars = [];
    words.forEach((w, wi) => {
      const ws = document.createElement("span");
      ws.className = "w";
      ws.setAttribute("aria-hidden", "true");
      [...w].forEach((ch) => {
        const c = document.createElement("span");
        c.className = "char";
        c.textContent = ch;
        ws.appendChild(c);
        chars.push(c);
      });
      el.appendChild(ws);
      if (wi < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
    return chars;
  }

  /* ---------- rolling hover text ---------- */
  $$(".roll").forEach((el) => splitChars(el, "roll__l"));

  /* ---------- hero split ---------- */
  $$(".hero__line .split").forEach((el) => splitChars(el));

  /* ---------- section titles: wrap each line for a masked reveal ---------- */
  $$(".title .line").forEach((line) => {
    const inner = document.createElement("span");
    inner.className = "line__in";
    while (line.firstChild) inner.appendChild(line.firstChild);
    line.appendChild(inner);
  });

  /* ---------- footer wordmark ---------- */
  const fit = $(".fit-text");
  if (fit) splitChars(fit);

  /* =========================================================
     LOAD
     ========================================================= */
  const onReady = () => {
    document.body.classList.add("is-loaded");
    startCycler();
    fitText();
  };
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => requestAnimationFrame(onReady));
  } else {
    window.addEventListener("load", onReady);
  }

  /* =========================================================
     HERO — cycling word + stepping asterisk
     ========================================================= */
  const cycler = $(".cycler");
  let cycleTimer;
  function renderWord(word) {
    cycler.textContent = word;
    const chars = splitChars(cycler);
    cycler.setAttribute("aria-label", word);
    return chars;
  }
  function startCycler() {
    if (!cycler) return;
    const words = cycler.dataset.words.split(",");
    let idx = 0;
    let chars = renderWord(words[0]);
    const showIn = () => {
      void cycler.offsetWidth; // flush styles so the entry transition always runs
      chars.forEach((c) => c.classList.add("in"));
    };
    const hold = () => 2300 + chars.length * 45;
    const next = () => {
      chars.forEach((c) => {
        c.classList.remove("in");
        c.classList.add("out");
      });
      cycleTimer = setTimeout(() => {
        idx = (idx + 1) % words.length;
        chars = renderWord(words[idx]);
        showIn();
        cycleTimer = setTimeout(next, hold());
      }, 520);
    };
    cycleTimer = setTimeout(() => {
      showIn();
      if (!reduceMotion) cycleTimer = setTimeout(next, hold() + 400);
    }, 650);
  }

  const heroStar = $(".hero .asterisk");
  if (heroStar && !reduceMotion) {
    let rot = 0;
    setInterval(() => {
      rot += 45;
      heroStar.style.setProperty("--rot", rot + "deg");
    }, 1400);
  }

  /* =========================================================
     REVEAL ON SCROLL
     ========================================================= */
  $$("[data-delay]").forEach((el) => el.style.setProperty("--delay", el.dataset.delay + "s"));
  $$(".bars i").forEach((b, i) => b.style.setProperty("--n", i));

  const revealIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        revealIO.unobserve(e.target);
        if (e.target.matches(".why-card--stat")) runCount(e.target);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
  );
  $$(".reveal, .title, .footer").forEach((el) => revealIO.observe(el));

  /* ---------- count-up ---------- */
  function runCount(scope) {
    $$(".count", scope).forEach((el) => {
      const to = +el.dataset.to;
      const dur = 1600;
      const t0 = performance.now();
      const step = (t) => {
        const p = clamp((t - t0) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(to * eased);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- odometer ---------- */
  const odos = $$(".odometer");
  odos.forEach((el) => {
    const value = String(el.dataset.value);
    const suffix = el.dataset.suffix || "";
    el.textContent = "";
    el.setAttribute("aria-label", value + suffix);
    [...value].forEach((d, i) => {
      const col = document.createElement("span");
      col.className = "odo-col";
      col.setAttribute("aria-hidden", "true");
      const strip = document.createElement("span");
      strip.className = "odo-strip";
      const loops = 1 + (value.length - i); // left digits spin a bit more
      for (let n = 0; n < loops * 10 + 10; n++) {
        const s = document.createElement("span");
        s.textContent = n % 10;
        strip.appendChild(s);
      }
      strip.dataset.target = loops * 10 + +d;
      strip.style.setProperty("--dl", i * 0.12 + "s");
      col.appendChild(strip);
      el.appendChild(col);
    });
    const suf = document.createElement("span");
    suf.textContent = suffix;
    suf.setAttribute("aria-hidden", "true");
    el.appendChild(suf);
  });
  const odoIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        $$(".odo-strip", e.target).forEach((s) => (s.style.transform = `translateY(-${s.dataset.target}em)`));
        odoIO.unobserve(e.target);
      });
    },
    { threshold: 0.6 }
  );
  odos.forEach((o) => odoIO.observe(o));

  /* =========================================================
     MARQUEE — duplicate content for a seamless loop
     ========================================================= */
  $$(".marquee__track").forEach((track) => {
    [...track.children].forEach((c) => {
      const clone = c.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  });

  /* =========================================================
     SCROLL-DRIVEN EFFECTS
     ========================================================= */
  const scrub = $("[data-scrub]");
  const scrubChars = scrub ? splitWords(scrub) : [];
  const cards = $$(".svc");
  const parallaxEls = $$("[data-parallax]");
  const projectEls = $$(".project");
  const impactImg = $(".impact__bg img");
  const curtain = $(".curtain");

  let vh = window.innerHeight;
  let ticking = false;

  function update() {
    ticking = false;
    const isMobile = window.innerWidth < 810;

    // 1. scrub text — letters darken as you scroll through
    if (scrub) {
      const r = scrub.getBoundingClientRect();
      const start = vh * 0.85;
      const end = vh * 0.35;
      const p = clamp((start - r.top) / (start - end + r.height * 0.6), 0, 1);
      const n = Math.round(p * scrubChars.length);
      for (let i = 0; i < scrubChars.length; i++) scrubChars[i].classList.toggle("on", i < n);
    }

    // 2. stacked service cards
    const stickyTop = parseFloat(getComputedStyle(cards[0] || document.body).top) || 110;
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      // contents fade up as the card slides into place
      const o = clamp(1 - (r.top - stickyTop) / (vh * 0.55), 0.12, 1);
      card.style.setProperty("--o", o.toFixed(3));
      const next = cards[i + 1];
      if (!next || isMobile) {
        card.style.setProperty("--s", 1);
        card.style.setProperty("--b", 1);
        return;
      }
      const nr = next.getBoundingClientRect();
      const p = clamp(1 - (nr.top - stickyTop) / r.height, 0, 1);
      card.style.setProperty("--s", (1 - p * 0.07).toFixed(4));
      card.style.setProperty("--b", (1 - p * 0.65).toFixed(3));
    });

    // 3. parallax layers
    if (!reduceMotion) {
      parallaxEls.forEach((el) => {
        const f = parseFloat(el.dataset.parallax);
        const host = el.parentElement.getBoundingClientRect();
        let y;
        if (el.closest(".hero")) y = -host.top * f;
        else y = (host.top + host.height / 2 - vh / 2) * -f;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });

      projectEls.forEach((p) => {
        const r = p.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const y = clamp((r.top + r.height / 2 - vh / 2) * -0.06, -30, 30) - 0.045 * r.height;
        p.style.setProperty("--py", y.toFixed(1) + "px");
      });

      if (impactImg && curtain) {
        const r = curtain.getBoundingClientRect();
        const p = clamp(-r.top / (vh * 1.2), 0, 1);
        impactImg.style.setProperty("--zs", (1.15 - p * 0.15).toFixed(4));
      }
    }
  }
  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", () => {
    vh = window.innerHeight;
    fitText();
    checkFooter();
    requestUpdate();
  });
  update();

  /* =========================================================
     FOOTER — wordmark fit + reveal guard
     ========================================================= */
  function fitText() {
    if (!fit) return;
    const box = fit.parentElement.getBoundingClientRect().width;
    fit.style.fontSize = "100px";
    fit.style.display = "inline-flex";
    const w = fit.getBoundingClientRect().width;
    fit.style.display = "";
    fit.style.fontSize = (100 * box) / w + "px";
  }
  const footer = $(".footer");
  function checkFooter() {
    if (!footer) return;
    footer.classList.toggle("no-reveal", footer.offsetHeight > window.innerHeight);
  }
  checkFooter();
  window.addEventListener("load", () => {
    fitText();
    checkFooter();
  });

  /* =========================================================
     TESTIMONIAL CAROUSEL
     ========================================================= */
  const tCard = $(".t-card--quote");
  if (tCard) {
    const slides = $$(".t-slide", tCard);
    const dotsWrap = $(".t-dots", tCard);
    let cur = 0;
    let timer;
    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", `Show testimonial ${i + 1}`);
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        go(i);
      });
      dotsWrap.appendChild(b);
      return b;
    });
    function go(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle("is-active", k === cur));
      dots.forEach((d, k) => {
        d.classList.toggle("is-active", k === cur);
        d.setAttribute("aria-selected", k === cur);
      });
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(() => go(cur + 1), 5500);
    }
    tCard.addEventListener("click", () => go(cur + 1));
    go(0);
  }

  /* =========================================================
     PRICING SPOTLIGHT
     ========================================================= */
  $$(".plan").forEach((plan) => {
    plan.addEventListener("pointermove", (e) => {
      const r = plan.getBoundingClientRect();
      plan.style.setProperty("--mx", e.clientX - r.left + "px");
      plan.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

  /* =========================================================
     FAQ ACCORDION
     ========================================================= */
  $$(".faq__item").forEach((item) => {
    const btn = $(".faq__q", item);
    btn.addEventListener("click", () => {
      const open = !item.classList.contains("is-open");
      $$(".faq__item.is-open").forEach((o) => {
        o.classList.remove("is-open");
        $(".faq__q", o).setAttribute("aria-expanded", "false");
      });
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  /* =========================================================
     CONTACT FORM — emails enquiries to sales@karmadesignlab.com
     via FormSubmit (no backend needed); falls back to mailto:
     ========================================================= */
  const ENQUIRY_TO = "sales@karmadesignlab.com";
  const form = $(".cta__form");
  if (form) {
    const status = $(".cta__status", form);
    const submitBtn = $('button[type="submit"]', form);

    // honeypot: real visitors never see or fill this field, spam bots do
    const honey = document.createElement("input");
    Object.assign(honey, { type: "text", name: "_honey", tabIndex: -1, autocomplete: "off" });
    honey.setAttribute("aria-hidden", "true");
    honey.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;opacity:0";
    form.appendChild(honey);

    const setStatus = (msg, ok) => {
      status.textContent = msg;
      status.classList.toggle("ok", ok === true);
      status.classList.toggle("err", ok === false);
    };

    // collect the form into readable label/value pairs
    function collect() {
      const fd = new FormData(form);
      const get = (k) => (fd.get(k) || "").toString().trim();
      return {
        Name: get("name"),
        Email: get("email"),
        Company: get("company"),
        Phone: get("phone"),
        Services: fd.getAll("services").join(", "),
        Budget: get("budget"),
        Timeline: get("timeline"),
        Message: get("message"),
        "Wants updates": fd.get("consent") ? "Yes" : "No",
        Page: get("source") || document.title,
        URL: location.href,
      };
    }

    /* ---------- success popup ---------- */
    let modal, lastFocus;
    function buildModal() {
      modal = document.createElement("div");
      modal.className = "modal";
      modal.setAttribute("aria-hidden", "true");
      modal.innerHTML = `
        <div class="modal__backdrop" data-close></div>
        <div class="modal__card" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-text">
          <button class="modal__x" type="button" aria-label="Close" data-close><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
          <div class="modal__icon" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-15" /></svg></div>
          <p class="label">{Enquiry sent}</p>
          <h3 class="modal__title" id="modal-title"></h3>
          <p class="modal__text" id="modal-text">Your enquiry has reached our team at sales@karmadesignlab.com. We'll get back to you within one business day.</p>
          <div class="modal__actions">
            <button type="button" class="btn btn--accent" data-close><span class="roll">Done</span><svg class="btn__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg></button>
            <a href="tel:+919072184148" class="modal__call">Need it sooner? Call +91 90721 84148</a>
          </div>
        </div>`;
      document.body.appendChild(modal);
      splitChars($(".roll", modal), "roll__l");
      modal.addEventListener("click", (e) => {
        if (e.target.closest("[data-close]")) closeModal();
      });
      modal.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeModal();
        if (e.key === "Tab") {
          // keep focus inside the dialog
          const f = $$("button, a", modal);
          const i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      });
    }
    function showSuccess(firstName) {
      if (!modal) buildModal();
      $(".modal__title", modal).textContent = `Thank you, ${firstName}!`;
      lastFocus = document.activeElement;
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      requestAnimationFrame(() => modal.classList.add("is-open"));
      setTimeout(() => $(".btn--accent", modal).focus(), 350);
    }
    function closeModal() {
      if (!modal || !modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }

    function mailtoFallback(data) {
      const body = Object.entries(data)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n");
      const subject = `New enquiry from ${data.Name}`;
      window.location.href = `mailto:${ENQUIRY_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = form.elements.name;
      const email = form.elements.email;
      let ok = true;
      [name, email].forEach((f) => f.classList.remove("invalid"));
      if (!name.value.trim()) {
        name.classList.add("invalid");
        ok = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        email.classList.add("invalid");
        ok = false;
      }
      if (!ok) return setStatus("Please add your name and a valid email address.", false);
      if (honey.value) return; // bot

      const data = collect();
      const first = data.Name.split(" ")[0];
      submitBtn.disabled = true;
      submitBtn.style.opacity = "0.6";
      setStatus("Sending your enquiry…");

      try {
        const res = await fetch(`https://formsubmit.co/ajax/${ENQUIRY_TO}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            ...data,
            _subject: `New enquiry from ${data.Name}${data.Company ? " (" + data.Company + ")" : ""}`,
            _replyto: data.Email,
            _template: "table",
            _captcha: "false",
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.success === false || json.success === "false") throw new Error(json.message || res.status);
        setStatus("");
        form.reset();
        showSuccess(first);
      } catch (err) {
        setStatus(`We couldn't send it automatically, so your email app is opening with the enquiry filled in. Or write to ${ENQUIRY_TO}.`, false);
        mailtoFallback(data);
      } finally {
        submitBtn.disabled = false;
        submitBtn.style.opacity = "";
      }
    });
  }

  /* =========================================================
     MOBILE MENU
     ========================================================= */
  const burger = $(".burger");
  const menu = $(".mobile-menu");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.setAttribute("aria-hidden", String(!open));
    document.documentElement.style.overflow = open ? "hidden" : "";
  }
  if (burger) {
    burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  }

  /* =========================================================
     CUSTOM CURSOR
     ========================================================= */
  const cursor = $(".cursor");
  if (cursor && finePointer && !reduceMotion) {
    const label = $(".cursor__label", cursor);
    let mx = -100, my = -100, cx = -100, cy = -100;
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
      cursor.classList.add("is-visible");
    });
    document.addEventListener("pointerleave", () => cursor.classList.remove("is-visible"));
    document.addEventListener("pointerover", (e) => {
      const big = e.target.closest("[data-cursor]");
      const link = e.target.closest("a, button, input, label");
      if (big) {
        label.textContent = big.dataset.cursor;
        cursor.classList.add("is-big");
        cursor.classList.remove("is-link");
      } else {
        cursor.classList.remove("is-big");
        cursor.classList.toggle("is-link", !!link);
      }
    });
    (function loop() {
      cx += (mx - cx) * 0.2;
      cy += (my - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    })();
  }

  /* =========================================================
     SMOOTH SCROLL (lightweight inertial wheel scrolling)
     ========================================================= */
  const smooth = finePointer && !reduceMotion;
  let target = window.scrollY;
  let current = window.scrollY;
  let animating = false;
  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

  function raf() {
    current += (target - current) * 0.1;
    if (Math.abs(target - current) < 0.5) {
      current = target;
      animating = false;
    }
    window.scrollTo(0, current);
    if (animating) requestAnimationFrame(raf);
  }
  function scrollToY(y) {
    target = clamp(y, 0, maxScroll());
    if (!smooth) {
      window.scrollTo({ top: target, behavior: reduceMotion ? "auto" : "smooth" });
      return;
    }
    if (!animating) {
      current = window.scrollY;
      animating = true;
      requestAnimationFrame(raf);
    }
  }

  if (smooth) {
    document.documentElement.classList.add("has-smooth");
    window.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || document.body.classList.contains("menu-open") || document.body.classList.contains("modal-open")) return;
        e.preventDefault();
        const delta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
        if (!animating) target = window.scrollY;
        scrollToY(target + delta);
      },
      { passive: false }
    );
    // keep in sync with keyboard / scrollbar scrolling
    window.addEventListener(
      "scroll",
      () => {
        if (!animating) target = current = window.scrollY;
      },
      { passive: true }
    );
  }

  // anchor links
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2 && id !== "#") return;
      const el = id === "#" || id === "#top" ? document.body : $(id);
      if (!el) return;
      e.preventDefault();
      const y = id === "#top" ? 0 : el.getBoundingClientRect().top + window.scrollY;
      scrollToY(y);
    });
  });

  /* ---------- misc ---------- */
  const yr = $(".year");
  if (yr) yr.textContent = new Date().getFullYear();
})();

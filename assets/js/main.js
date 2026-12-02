/* Riddhi Potdar — portfolio interactions (no dependencies) */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Toast ---------- */
  const toastEl = $(".toast");
  let toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2200);
  }

  /* ---------- Links from config.js ---------- */
  const LINKS = window.SITE_LINKS || {};
  $$("[data-link]").forEach((a) => {
    const key = a.getAttribute("data-link");
    let url = (LINKS[key] || "").trim();
    if (!url) {
      a.addEventListener("click", (e) => { e.preventDefault(); toast("Link coming soon"); });
      return;
    }
    if (key === "email" && !/^mailto:/i.test(url)) url = "mailto:" + url;
    a.setAttribute("href", url);
    if (key === "email") { a.removeAttribute("target"); a.removeAttribute("rel"); }
  });

  /* ---------- Nav (mobile menu) ---------- */
  const nav = $(".nav");
  const toggle = $(".nav__toggle");
  if (nav && toggle) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    $$(".nav__links a").forEach((a) => a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }));
    document.addEventListener("click", (e) => {
      if (nav.classList.contains("is-open") && !nav.contains(e.target)) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Brand marquee: duplicate group for a seamless loop ---------- */
  $$(".marquee__track").forEach((track) => {
    const group = $(".marquee__group", track);
    if (!group) return;
    const clone = group.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
  });

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Pinboard: draggable photos ---------- */
  const board = $("#board");
  if (board) {
    const BW = 880, BH = 320, PW = 150, PH = 170; // Figma reference sizes
    const photos = $$(".pin-photo", board);
    let z = 10;
    photos.forEach((p) => {
      p.dataset.fx = String(clamp(parseFloat(p.dataset.x) / (BW - PW), 0, 1));
      p.dataset.fy = String(clamp(parseFloat(p.dataset.y) / (BH - PH), 0, 1));
    });
    const layout = () => {
      const bw = board.clientWidth, bh = board.clientHeight;
      photos.forEach((p) => {
        const pw = p.offsetWidth, ph = p.offsetHeight;
        p.style.left = (parseFloat(p.dataset.fx) * (bw - pw)) + "px";
        p.style.top = (parseFloat(p.dataset.fy) * (bh - ph)) + "px";
      });
    };
    layout();
    window.addEventListener("resize", layout);

    photos.forEach((p) => {
      let sx, sy, ox, oy, id = null;
      p.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        id = e.pointerId;
        p.setPointerCapture(id);
        p.classList.add("is-dragging");
        p.style.zIndex = String(++z);
        sx = e.clientX; sy = e.clientY;
        ox = p.offsetLeft; oy = p.offsetTop;
      });
      p.addEventListener("pointermove", (e) => {
        if (e.pointerId !== id) return;
        const bw = board.clientWidth, bh = board.clientHeight;
        const nx = clamp(ox + e.clientX - sx, -20, bw - p.offsetWidth + 20);
        const ny = clamp(oy + e.clientY - sy, -20, bh - p.offsetHeight + 20);
        p.style.left = nx + "px"; p.style.top = ny + "px";
      });
      const end = (e) => {
        if (e.pointerId !== id) return;
        id = null;
        p.classList.remove("is-dragging");
        const bw = board.clientWidth, bh = board.clientHeight;
        p.dataset.fx = String(clamp(p.offsetLeft / (bw - p.offsetWidth), 0, 1));
        p.dataset.fy = String(clamp(p.offsetTop / (bh - p.offsetHeight), 0, 1));
      };
      p.addEventListener("pointerup", end);
      p.addEventListener("pointercancel", end);
    });
  }

  /* ---------- Pan / zoom canvas ---------- */
  function PanZoom(container, opts) {
    const world = $(".pz-world", container);
    const label = $("[data-zoom-label]", container);
    const st = { x: 0, y: 0, s: 1 };
    const o = Object.assign({ min: 0.2, max: 4, W: 1000, H: 1000, wheel: "zoom", labelFactor: 100, keep: 80 }, opts);
    const pointers = new Map();
    let pinch = null, drag = null, animTimer;

    function apply(animate) {
      const cw = container.clientWidth, ch = container.clientHeight;
      st.x = clamp(st.x, o.keep - o.W * st.s, cw - o.keep);
      st.y = clamp(st.y, o.keep - o.H() * st.s, ch - o.keep);
      if (animate && !reduceMotion) {
        world.style.transition = "transform .5s cubic-bezier(.2,.7,.2,1)";
        clearTimeout(animTimer);
        animTimer = setTimeout(() => (world.style.transition = ""), 520);
      }
      world.style.transform = `translate(${st.x}px, ${st.y}px) scale(${st.s})`;
      if (label) label.textContent = Math.max(1, Math.round(st.s * o.labelFactor)) + "%";
    }
    function zoomAt(cx, cy, f, animate) {
      const ns = clamp(st.s * f, o.min, o.max);
      const k = ns / st.s;
      st.x = cx - (cx - st.x) * k;
      st.y = cy - (cy - st.y) * k;
      st.s = ns;
      apply(animate);
    }
    function reset(animate) {
      const t = o.initial(container.clientWidth, container.clientHeight);
      Object.assign(st, t);
      apply(animate);
    }
    function set(t, animate) { Object.assign(st, t); apply(animate); }

    container.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, a")) return;
      container.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y };
        container.classList.add("is-dragging");
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: st.s };
        drag = null;
      }
    });
    container.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const r = container.getBoundingClientRect();
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const target = pinch.s * (d / pinch.d);
        zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, target / st.s);
      } else if (drag) {
        st.x = drag.ox + (e.clientX - drag.x);
        st.y = drag.oy + (e.clientY - drag.y);
        apply();
      }
    });
    const up = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 0) { drag = null; container.classList.remove("is-dragging"); }
    };
    container.addEventListener("pointerup", up);
    container.addEventListener("pointercancel", up);

    container.addEventListener("wheel", (e) => {
      const zoomIntent = o.wheel === "zoom" || e.ctrlKey || e.metaKey;
      if (!zoomIntent) return; // let the page scroll
      e.preventDefault();
      const r = container.getBoundingClientRect();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * 0.0018));
    }, { passive: false });

    $$("[data-zoom]", container).forEach((b) => {
      b.addEventListener("click", () => {
        const a = b.getAttribute("data-zoom");
        const cx = container.clientWidth / 2, cy = container.clientHeight / 2;
        if (a === "in") zoomAt(cx, cy, 1.4, true);
        else if (a === "out") zoomAt(cx, cy, 1 / 1.4, true);
        else if (a === "fit") toggleFullscreen(o.fullscreenEl || container);
      });
    });

    let lastW = 0;
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      if (!w) return;
      if (!lastW) reset(false); else apply(false);
      lastW = w;
    });
    ro.observe(container);
    document.addEventListener("fullscreenchange", () => setTimeout(() => reset(false), 60));

    return { reset, set, zoomAt, state: st, container };
  }

  function toggleFullscreen(el) {
    if (document.fullscreenElement) { document.exitFullscreen && document.exitFullscreen(); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) req.call(el); else toast("Full screen isn’t supported on this device");
  }

  /* ---------- Popup: CRO audits ---------- */
  const modal = $("#modal-audits");
  let auditsPZ = null, lastFocus = null;
  function openModal() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    if (!auditsPZ) {
      const c = $("[data-pz='audits']", modal);
      const IW = 2400, IH = 1185;
      auditsPZ = PanZoom(c, {
        W: IW, H: () => IH, min: 0.15, max: 3, wheel: "zoom", labelFactor: 5, keep: 60,
        fullscreenEl: $(".modal__preview", modal),
        initial: (cw, ch) => {
          const s = Math.min(ch / IH, 0.6 * Math.max(1, cw / 800));
          return { s, x: (cw - IW * s) / 2 + 20, y: (ch - IH * s) / 2 };
        },
      });
    } else {
      auditsPZ.reset(false);
    }
    $$(".modal__thumb", modal).forEach((x, i) => { x.classList.toggle("is-active", i === 0); x.setAttribute("aria-selected", String(i === 0)); });
    setTimeout(() => $(".modal__close", modal).focus(), 50);
  }
  function closeModal() {
    if (!modal || !modal.classList.contains("is-open")) return;
    if (document.fullscreenElement) document.exitFullscreen();
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    if (lastFocus) lastFocus.focus();
  }
  $$("[data-open='audits']").forEach((b) => b.addEventListener("click", openModal));
  if (modal) {
    $$("[data-close]", modal).forEach((b) => b.addEventListener("click", closeModal));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "Tab" && modal.classList.contains("is-open")) {
        const f = $$("button, a[href]", modal).filter((el) => el.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $$(".modal__thumb", modal).forEach((t, i, all) => t.addEventListener("click", () => {
      all.forEach((x) => { x.classList.remove("is-active"); x.setAttribute("aria-selected", "false"); });
      t.classList.add("is-active"); t.setAttribute("aria-selected", "true");
      if (auditsPZ) {
        // pan the canvas to a different part of the audit board per thumbnail
        const c = auditsPZ.container, s = Math.max(auditsPZ.state.s, 0.9);
        const focusX = [600, 1050, 1500, 1900][i], focusY = 380;
        auditsPZ.set({ s, x: c.clientWidth / 2 - focusX * s, y: c.clientHeight / 2 - focusY * s }, true);
      }
    }));
    // deep link: /#audits opens the popup
    if (location.hash === "#audits") openModal();
  }

  /* ---------- Project page: Oslet preview canvas ---------- */
  const canvas = $("#oslet-canvas");
  if (canvas) {
    const frames = $$(".cframe", canvas);
    const worldH = () => Math.max(640, ...frames.map((f) => f.offsetTop + f.offsetHeight + 40));
    const pz = PanZoom(canvas, {
      W: 1256, H: worldH, min: 0.25, max: 5, wheel: "ctrl", labelFactor: 13, keep: 80,
      initial: (cw) => {
        const s = cw >= 1256 ? 1 : Math.max(cw / 1256, 0.5);
        return { s, x: cw >= 1256 ? (cw - 1256) / 2 : 0, y: 0 };
      },
    });
    $$(".cframe img", canvas).forEach((img) => img.addEventListener("load", () => pz.reset(false)));

    const focusFrame = (key) => {
      const f = $(`.cframe[data-key='${key}']`, canvas);
      if (!f) return;
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      const s = clamp(Math.min((cw * 0.42) / f.offsetWidth, 4), 0.5, 4);
      pz.set({ s, x: cw / 2 - (f.offsetLeft + f.offsetWidth / 2) * s, y: 40 - f.offsetTop * s }, true);
    };

    $$(".pthumb").forEach((t, _, all) => t.addEventListener("click", () => {
      all.forEach((x) => x.classList.remove("is-active"));
      t.classList.add("is-active");
      const preview = $("#preview");
      if (preview) preview.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      setTimeout(() => focusFrame(t.dataset.frame), reduceMotion ? 0 : 450);
    }));
    const expand = $(".cexpand");
    if (expand) expand.addEventListener("click", () => toggleFullscreen(canvas));
    const coverExpand = $(".cover__expand");
    if (coverExpand) coverExpand.addEventListener("click", () => toggleFullscreen(canvas));
  }

  /* ---------- Project page: "⋮" menu ---------- */
  const moreBtn = $("[data-menu-toggle]");
  const menu = $(".menu");
  if (moreBtn && menu) {
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = menu.classList.toggle("is-open");
      moreBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.classList.remove("is-open"); });
    const copy = $("[data-copy-link]", menu);
    if (copy) copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(location.href); toast("Link copied"); }
      catch (_) { toast(location.href); }
      menu.classList.remove("is-open");
    });
  }
})();

/**
 * MOTOBOX — Portada (index.html)
 * Banners de la portada, modelos destacados con pestañas (datos del CRM vía data.js),
 * promo editable desde el CRM y entradas suaves al hacer scroll.
 * Los textos que vienen del CRM se cargan con textContent (nunca como HTML).
 */
(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const WA = typeof WHATSAPP_NUMBER !== "undefined" ? WHATSAPP_NUMBER : "5493516312930";
  const waUrl = (msg) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // ---------- Encabezado: línea y sombra apenas se baja ----------
  const header = $("#h-header");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      header && header.classList.toggle("is-scrolled", window.scrollY > 8);
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Banners de la portada ----------
  function initHero() {
    const hero = $("[data-hero]");
    if (!hero) return;
    const slides = $$("[data-slide]", hero);
    const bars = $$(".h-bar", hero);
    const DUR = 6500;
    hero.style.setProperty("--h-dur", DUR + "ms");
    let i = 0, timer = 0, started = 0, left = DUR, paused = false;

    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const on = k === i;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", on ? "false" : "true");
        // Los botones de los banners ocultos no se alcanzan con el tabulador
        $$("a, button", s).forEach((el) => (on ? el.removeAttribute("tabindex") : el.setAttribute("tabindex", "-1")));
        // Las imágenes de los otros banners se cargan recién cuando hacen falta
        const img = $(".h-slide-img", s);
        if (on && img && img.loading === "lazy") img.loading = "eager";
      });
      bars.forEach((b, k) => {
        b.classList.toggle("is-done", k < i);
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", k === i ? "true" : "false");
      });
      // Reinicia la animación de la barra activa
      void bars[i].offsetWidth;
      bars[i].classList.add("is-active");
      schedule(DUR);
    }
    function schedule(ms) {
      clearTimeout(timer);
      left = ms;
      if (reduce || paused) return;
      started = Date.now();
      timer = setTimeout(() => show(i + 1), ms);
    }
    function pause() {
      if (paused) return;
      paused = true;
      hero.classList.add("is-paused");
      clearTimeout(timer);
      left = Math.max(400, left - (Date.now() - started));
    }
    function resume() {
      if (!paused) return;
      paused = false;
      hero.classList.remove("is-paused");
      schedule(left);
    }

    bars.forEach((b, k) => b.addEventListener("click", () => show(k)));
    $("[data-prev]", hero)?.addEventListener("click", () => show(i - 1));
    $("[data-next]", hero)?.addEventListener("click", () => show(i + 1));
    hero.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") pause(); });
    hero.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") resume(); });
    hero.addEventListener("focusin", pause);
    hero.addEventListener("focusout", (e) => { if (!hero.contains(e.relatedTarget)) resume(); });
    document.addEventListener("visibilitychange", () => (document.hidden ? pause() : resume()));

    // Deslizar con el dedo
    let x0 = null, y0 = 0;
    hero.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(i + (dx < 0 ? 1 : -1));
    }, { passive: true });

    if (reduce) bars.forEach((b) => b.classList.add("is-done"));
    show(0);
  }

  // ---------- Modelos destacados ----------
  const grid = $("#h-models");
  const tabs = $$(".h-tab");
  const pill = $(".h-tabs-pill");
  let cat = "todas";

  function movePill(animate) {
    const active = tabs.find((t) => t.classList.contains("is-active"));
    if (!pill || !active) return;
    pill.classList.toggle("no-anim", !animate);
    pill.style.width = active.offsetWidth + "px";
    pill.style.transform = `translateX(${active.offsetLeft}px)`;
  }

  function elegirMotos() {
    const lista = (typeof motos !== "undefined" && Array.isArray(motos)) ? motos : [];
    const filtradas = cat === "todas" ? lista : lista.filter((m) => m.categoria === cat);
    // Primero las destacadas, después el resto; hasta 6
    return filtradas.slice().sort((a, b) => (b.destacada ? 1 : 0) - (a.destacada ? 1 : 0)).slice(0, 6);
  }

  function tarjeta(m, idx) {
    const art = document.createElement("article");
    art.className = "h-model";
    const link = document.createElement("a");
    link.href = `catalogo.html?moto=${encodeURIComponent(m.id)}`;
    link.className = "h-model-link";
    link.setAttribute("aria-label", `${m.marca} ${m.modelo}: ver ficha`);

    const media = document.createElement("div");
    media.className = "h-model-media";
    media.dataset.marca = m.marca || "";
    const img = document.createElement("img");
    img.src = m.imagen;
    img.alt = `${m.marca} ${m.modelo} 0km`;
    img.loading = idx < 3 ? "eager" : "lazy";
    img.decoding = "async";
    img.onerror = () => { img.style.visibility = "hidden"; };
    media.appendChild(img);
    if (m.destacada) {
      const b = document.createElement("span");
      b.className = "h-model-badge";
      b.textContent = "Destacada";
      media.appendChild(b);
    }
    const name = document.createElement("span");
    name.className = "h-model-name";
    name.textContent = m.modelo;
    link.append(media);
    art.append(link);
    const nameLink = document.createElement("a");
    nameLink.href = link.href;
    nameLink.tabIndex = -1;
    nameLink.appendChild(name);
    art.append(nameLink);

    const meta = document.createElement("p");
    meta.className = "h-model-meta";
    const marca = document.createElement("b");
    marca.textContent = m.marca;
    meta.append(marca);
    const datos = [m.cilindrada, m.potencia].filter(Boolean).join(" · ");
    if (datos) meta.append(" · " + datos);
    art.append(meta);

    const wa = document.createElement("a");
    wa.className = "h-model-wa";
    wa.href = waUrl(`Hola Motobox! Quiero más información sobre la ${m.marca} ${m.modelo} 0km.`);
    wa.target = "_blank";
    wa.rel = "noopener";
    wa.innerHTML = '<svg width="15" height="15" aria-hidden="true"><use href="#i-wa"/></svg>';
    wa.append("Consultar precio");
    art.append(wa);
    return art;
  }

  function renderModels(animar) {
    if (!grid) return;
    const lista = elegirMotos();
    const pintar = () => {
      grid.innerHTML = "";
      if (!lista.length) {
        const p = document.createElement("p");
        p.className = "h-models-empty";
        p.textContent = "Ahora no hay motos de este estilo en el showroom. Escribinos y te avisamos cuando entren.";
        grid.appendChild(p);
        return;
      }
      // Escalonado desigual (30–80 ms), como pide la guía de animación
      const delays = [0, 45, 100, 140, 190, 230];
      lista.forEach((m, k) => {
        const card = tarjeta(m, k);
        if (animar && !reduce) {
          card.classList.add("is-entering");
          card.style.setProperty("--d", delays[k] + "ms");
          card.addEventListener("animationend", () => card.classList.remove("is-entering"), { once: true });
        }
        grid.appendChild(card);
      });
    };
    const viejas = $$(".h-model", grid).filter((c) => !c.classList.contains("h-skel"));
    if (animar && viejas.length && !reduce) {
      viejas.forEach((c) => c.classList.add("is-leaving"));
      setTimeout(pintar, 140);
    } else {
      pintar();
    }
  }

  function initTabs() {
    tabs.forEach((t) => t.addEventListener("click", () => {
      if (t.classList.contains("is-active")) return;
      tabs.forEach((x) => { x.classList.toggle("is-active", x === t); x.setAttribute("aria-selected", x === t ? "true" : "false"); });
      cat = t.dataset.cat;
      movePill(true);
      t.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
      renderModels(true);
    }));
    movePill(false);
    window.addEventListener("resize", () => movePill(false));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => movePill(false));
  }

  // ---------- Promo del CRM ----------
  function renderPromo() {
    const box = $("#h-promo");
    if (!box || typeof PROMO_CRM === "undefined" || !PROMO_CRM) return;
    const section = box.closest("section");
    if (PROMO_CRM.activo === false) { section.hidden = true; return; }
    section.hidden = false;
    // Solo usamos la imagen del CRM si tiene resolución para un banner ancho;
    // si es chica (ej. un poster miniatura) queda la foto por defecto.
    if (PROMO_CRM.imagen) {
      const prueba = new Image();
      prueba.onload = () => { if (prueba.naturalWidth >= 900) $("#h-promo-img").src = PROMO_CRM.imagen; };
      prueba.src = PROMO_CRM.imagen;
    }
    if (PROMO_CRM.badge) $("#h-promo-badge").textContent = PROMO_CRM.badge;
    if (PROMO_CRM.titulo) $("#h-promo-title").textContent = PROMO_CRM.titulo;
    if (PROMO_CRM.subtitulo) $("#h-promo-desc").textContent = PROMO_CRM.subtitulo;
    if (PROMO_CRM.textoBoton) $("#h-promo-btn-text").textContent = PROMO_CRM.textoBoton;
    if (PROMO_CRM.mensajeWhatsApp) $("#h-promo-btn").href = waUrl(PROMO_CRM.mensajeWhatsApp);
  }

  // ---------- Entradas al hacer scroll ----------
  function initReveals() {
    const els = $$(".h-reveal");
    if (!("IntersectionObserver" in window) || reduce) { els.forEach((e) => e.classList.add("is-in")); return; }
    // Hermanos que entran juntos: escalonado corto y desigual
    const steps = [0, 60, 110, 170, 220];
    const byParent = new Map();
    els.forEach((e) => {
      const list = byParent.get(e.parentElement) || [];
      list.push(e);
      byParent.set(e.parentElement, list);
    });
    byParent.forEach((list) => list.forEach((e, k) => e.style.setProperty("--d", (steps[k] ?? 220) + "ms")));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach((e) => io.observe(e));
    // Red de seguridad: nada queda invisible si el observador falla
    setTimeout(() => els.forEach((e) => {
      if (e.getBoundingClientRect().top < window.innerHeight) e.classList.add("is-in");
    }), 1500);
  }

  // ---------- Datos del CRM ----------
  async function initData() {
    if (typeof initDataFromCRM !== "function") { renderModels(false); renderPromo(); return; }
    const crm = Promise.resolve().then(initDataFromCRM).catch((e) => console.warn("[MotoBox] CRM:", e));
    // No se espera más de 4 s: con internet lento se dibuja con los datos de respaldo y se actualiza solo
    const tarde = await Promise.race([crm.then(() => false), new Promise((r) => setTimeout(() => r(true), 4000))]);
    renderModels(false);
    renderPromo();
    if (tarde) crm.then(() => { renderModels(false); renderPromo(); });
    document.addEventListener("motobox:motos-updated", () => renderModels(false));
    document.addEventListener("motobox:promo-updated", renderPromo);
  }

  function start() {
    initHero();
    initTabs();
    initReveals();
    initData();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

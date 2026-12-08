/**
 * MOTOBOX — Comportamiento del sitio v2 (todas las páginas)
 * Header (barra superior, mega menú de Modelos, se esconde al bajar), menú de
 * celular tipo hoja, barra fija inferior, entradas al hacer scroll con
 * coordinación por rol, pestañas con indicador clip-path, carrusel con
 * progreso, cinta de marcas oficiales y la lógica de cada página.
 * Datos (motos y promo) del CRM vía data.js. Motion según emilkowalski/skills.
 */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const PAGE = document.body.dataset.page || "";
  const WA = typeof WHATSAPP_NUMBER !== "undefined" ? WHATSAPP_NUMBER : "5493516312930";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const waUrl = (t) => "https://wa.me/" + WA + "?text=" + encodeURIComponent(t);
  const STORAGE = "https://szgencxcwhhjwonubika.supabase.co/storage/v1/object/public/motobox-public/marcas/";

  // ---------- Marcas oficiales (orden pedido por MotoBox) ----------
  // modo: cómo se pinta el logo sobre fondo claro (normal | invert = logo blanco o con fondo oscuro)
  const MARCAS = [
    { id: "honda", nombre: "Honda", logo: STORAGE + "honda.svg", modo: "invert" },
    { id: "cfmoto", nombre: "CFMoto", logo: STORAGE + "cfmoto.webp", modo: "invert" },
    { id: "kove", nombre: "KOVE", logo: STORAGE + "kove.svg" },
    { id: "kawasaki", nombre: "Kawasaki", logo: STORAGE + "kawasaki.jpg" },
    { id: "royal-enfield", nombre: "Royal Enfield", logo: "https://www.royalenfield.com/content/dam/royal-enfield/argentina/logos/logo.svg" },
    { id: "bajaj", nombre: "Bajaj", logo: STORAGE + "bajaj-mark.svg", sq: true },
    { id: "benelli", nombre: "Benelli", logo: STORAGE + "benelli.svg", modo: "invert" },
    { id: "motomel", nombre: "Motomel", logo: STORAGE + "motomel.png" },
    { id: "keller", nombre: "Keller", logo: STORAGE + "keller.png" },
    { id: "gilera", nombre: "Gilera", logo: STORAGE + "gilera.png", sq: true },
    { id: "corven", nombre: "Corven", logo: STORAGE + "corven-logo.png", sq: true },
    { id: "kymco", nombre: "Kymco", logo: STORAGE + "kymco.png" },
  ];
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
  const marcaDe = (txt) => MARCAS.find((b) => norm(b.nombre) === norm(txt) || norm(b.id) === norm(txt));
  window.MOTOBOX_MARCAS = MARCAS;

  function logoImg(b, cls) {
    const img = document.createElement("img");
    img.src = b.logo;
    img.alt = b.nombre;
    img.loading = "lazy";
    img.decoding = "async";
    if (cls) img.className = cls;
    if (b.modo === "invert") img.style.filter = "invert(1) grayscale(1)";
    if (b.sq) img.setAttribute("data-sq", ""); // isotipos casi cuadrados: más alto para igualar peso óptico
    return img;
  }

  // ---------- Textos prolijos aunque el CRM los tenga en MAYÚSCULAS ----------
  const ACENTOS = [[/\belectrico\b/gi, "eléctrico"], [/\bhidraulico\b/gi, "hidráulico"], [/\bdeposito\b/gi, "depósito"], [/\bcaracteristicas\b/gi, "características"]];
  function oracion(v) {
    let t = String(v == null ? "" : v).trim().replace(/\s+/g, " ").replace(/[,;.]+$/, "");
    if (!t) return "";
    const mayus = t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(t);
    const minus = t === t.toLowerCase();
    if (mayus || minus) t = t.toLowerCase();
    ACENTOS.forEach(([re, rep]) => { t = t.replace(re, (m) => (m[0] === m[0].toUpperCase() ? rep[0].toUpperCase() + rep.slice(1) : rep)); });
    t = t.replace(/\b(abs|cbs|ohc|dohc|sohc|efi|hstc|led|ecu|cdi|tft)\b/gi, (m) => m.toUpperCase());
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const conUnidad = (v, u) => (/^\d+([.,]\d+)?$/.test(String(v || "").trim()) ? String(v).trim().replace(".", ",") + " " + u : oracion(v));
  const CATS = {
    economica: { nombre: "Urbanas", uno: "Urbana", img: "img/local-urbanas.jpg", frase: "Ágil, económica y lista para el día a día." },
    diario: { nombre: "Calle y ruta", uno: "Calle y ruta", img: "img/local-calle.jpg", frase: "Más motor para ir más lejos, con estilo." },
    viajar: { nombre: "On-Off", uno: "On-Off", img: "img/local-onoff.jpg", frase: "Hecha para la ciudad y para el camino de tierra." },
  };
  const precioTxt = (p) => { const n = Number(p); return n > 0 ? "$" + n.toLocaleString("es-AR", { maximumFractionDigits: 0 }) : ""; };
  const nombre = (m) => (m.marca + " " + m.modelo).trim();
  const pot = (v) => String(v || "").trim().replace(/[,;.]+$/, "").replace(/\bhp\b/gi, "HP").replace(/\brpm\b/gi, "rpm");
  const fichaUrl = (m) => "moto.html?id=" + encodeURIComponent(m.id);
  const svg = (id, size) => '<svg width="' + (size || 18) + '" height="' + (size || 18) + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>';

  // =========================================================================
  // HEADER
  // =========================================================================
  function initHeader() {
    const header = $(".s-header");
    if (!header) return;
    const tools = $(".s-tools");
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      header.classList.toggle("is-scrolled", y > 4);
      // Se esconde al bajar (después de 360px) y vuelve al subir. Nunca con el menú abierto.
      const open = document.documentElement.classList.contains("s-menu-open") || header.classList.contains("mega-open");
      const hide = !open && y > 360 && y > lastY + 2;
      const show = y < lastY - 2 || y < 360;
      if (hide) header.classList.add("is-hidden");
      else if (show) header.classList.remove("is-hidden");
      if (tools) tools.classList.toggle("is-top", header.classList.contains("is-hidden") && window.innerWidth > 1023);
      lastY = y;
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
    initMega(header);
    initSheet(header);
  }

  function initMega(header) {
    const btn = $("[data-mega-btn]", header);
    const mega = $("[data-mega]", header);
    if (!btn || !mega) return;
    let tOpen = 0, tClose = 0;
    const set = (open) => {
      clearTimeout(tOpen); clearTimeout(tClose);
      mega.classList.toggle("is-open", open);
      header.classList.toggle("mega-open", open);
      btn.setAttribute("aria-expanded", String(open));
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    // Intención de hover: abre a los 120 ms, cierra a los 180 ms (evita aperturas accidentales).
    if (finePointer.matches) {
      [btn, mega].forEach((el) => {
        el.addEventListener("pointerenter", () => { clearTimeout(tClose); tOpen = setTimeout(() => set(true), 120); });
        el.addEventListener("pointerleave", () => { clearTimeout(tOpen); tClose = setTimeout(() => set(false), 180); });
      });
    }
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mega.classList.contains("is-open")) { set(false); btn.focus(); } });
    document.addEventListener("click", (e) => { if (!header.contains(e.target)) set(false); });
    // Marcas dentro del mega menú
    const brands = $("[data-mega-brands]", mega);
    if (brands) {
      MARCAS.forEach((b) => {
        const a = document.createElement("a");
        a.href = "catalogo.html?marca=" + b.id;
        a.setAttribute("aria-label", b.nombre);
        a.appendChild(logoImg(b));
        brands.appendChild(a);
      });
    }
    cargarDatos().then(() => {
      const feat = $("[data-mega-feat]", mega);
      const m = listaMotos().find((x) => x.destacada) || listaMotos()[0];
      if (!feat || !m) return;
      feat.href = fichaUrl(m);
      $("img", feat).src = m.imagen;
      $("img", feat).alt = nombre(m);
      $("b", feat).textContent = nombre(m);
    });
  }

  function initSheet(header) {
    const btn = $(".s-menu-btn", header);
    const sheet = $(".s-sheet");
    if (!btn || !sheet) return;
    const set = (open) => {
      document.documentElement.classList.toggle("s-menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector(".s-menu-txt").textContent = open ? "Cerrar" : "Menú";
      sheet.toggleAttribute("inert", !open);
      if (open) header.classList.remove("is-hidden");
    };
    sheet.setAttribute("inert", "");
    btn.addEventListener("click", () => set(!document.documentElement.classList.contains("s-menu-open")));
    sheet.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.documentElement.classList.contains("s-menu-open")) { set(false); btn.focus(); } });
    window.matchMedia("(min-width: 1024px)").addEventListener("change", (e) => { if (e.matches) set(false); });
  }

  // =========================================================================
  // ENTRADAS AL HACER SCROLL (una vez)
  // =========================================================================
  let revealObs = null;
  const revealMap = new Map();
  function reveal(scope) {
    const items = $$("[data-reveal]:not(.is-in), [data-reveal-group]:not(.is-in)", scope);
    if (!items.length) return;
    if (reduceMotion.matches || !("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("is-in")); return; }
    if (!revealObs) {
      revealObs = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          revealObs.unobserve(en.target);
          (revealMap.get(en.target) || []).forEach((el) => {
            el.classList.add("is-in");
            if (el.hasAttribute("data-count")) contar(el);
          });
          revealMap.delete(en.target);
        });
      }, { rootMargin: "0px 0px -10% 0px", threshold: 0.01 });
    }
    // Chrome aplica el clip-path del propio elemento al IntersectionObserver:
    // un [data-reveal="clip"] (inset 100%) nunca "intersecta". Observamos al padre.
    items.forEach((el) => {
      const t = el.getAttribute("data-reveal") === "clip" && el.parentElement ? el.parentElement : el;
      const arr = revealMap.get(t);
      if (arr) arr.push(el); else { revealMap.set(t, [el]); revealObs.observe(t); }
    });
  }

  // Contadores (marketing, una vez): 0 → valor en 900 ms con ease-out
  function contar(scope) {
    $$("[data-num]", scope).forEach((el) => {
      const fin = Number(el.dataset.num) || 0;
      if (reduceMotion.matches || !fin) { el.textContent = String(fin) + (el.dataset.suf || ""); return; }
      const t0 = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 4);
      const step = (now) => {
        const p = Math.min(1, (now - t0) / 900);
        el.textContent = Math.round(fin * ease(p)) + (el.dataset.suf || "");
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // =========================================================================
  // DATOS
  // =========================================================================
  let datosListos = null;
  function cargarDatos() {
    if (datosListos) return datosListos;
    const espera = new Promise((r) => setTimeout(r, 12000));
    const crm = typeof initDataFromCRM === "function" ? initDataFromCRM().catch(() => {}) : Promise.resolve();
    datosListos = Promise.race([crm, espera]).then(() => listaMotos());
    return datosListos;
  }
  const listaMotos = () => (typeof motos !== "undefined" && Array.isArray(motos) ? motos : []);

  // =========================================================================
  // TARJETA DE MODELO
  // =========================================================================
  // Transiciones entre páginas: al mostrar una página, se limpian nombres de una navegación anterior
  // (volver con el botón atrás) y, si la foto de destino no está lista, se usa el fundido simple.
  window.addEventListener("pagereveal", (e) => {
    const h = document.querySelector(".s-mhero img:not(.s-mhero-logo)");
    if (e.viewTransition && h && h.style.viewTransitionName && !(h.complete && h.naturalWidth)) h.style.viewTransitionName = "";
    const limpiar = () => document.querySelectorAll("[data-vt-foto]").forEach((el) => { el.style.viewTransitionName = ""; el.removeAttribute("data-vt-foto"); });
    if (e.viewTransition) {
      e.viewTransition.ready.catch(() => {});
      e.viewTransition.finished.then(limpiar, limpiar);
    } else limpiar();
  });
  window.addEventListener("pageswap", (e) => {
    // Si se navega a otra cosa que no es la ficha tocada, que no quede una foto con nombre
    if (!e.viewTransition) return;
    const destino = e.activation && e.activation.entry && e.activation.entry.url;
    if (destino && !/moto\.html/.test(destino)) document.querySelectorAll("[data-vt-foto]").forEach((el) => { el.style.viewTransitionName = ""; });
  });

  function miniatura(url) {
    return typeof url === "string" ? url.replace(/(\/motos\/png\/[0-9a-f-]{36})-p1\.png$/, "$1-t1.png") : url;
  }

  function tarjeta(m, i) {
    const card = document.createElement("article");
    card.className = "s-card";
    card.setAttribute("data-reveal", "");
    card.style.setProperty("--d", [0, 60, 110, 150][i % 4] + "ms");

    const link = document.createElement("a");
    link.className = "s-card-link";
    link.href = fichaUrl(m);
    link.setAttribute("aria-label", "Ver " + nombre(m));

    const media = document.createElement("div");
    media.className = "s-card-media";
    if (m.destacada) {
      const b = document.createElement("span");
      b.className = "s-card-badge";
      b.textContent = "Destacada";
      media.appendChild(b);
    }
    const marca = marcaDe(m.marca);
    if (marca) media.appendChild(logoImg(marca, "s-card-logo"));
    const img = document.createElement("img");
    // Tarjetas: versión liviana de 640 px (la ficha usa la foto completa). Si no existe, cae a la original.
    const mini = miniatura(m.imagen);
    img.src = mini;
    img.alt = nombre(m);
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("load", () => img.classList.add("is-loaded"));
    img.addEventListener("error", function fallo() {
      if (img.src !== m.imagen && mini !== m.imagen) { img.src = m.imagen; return; }
      img.style.visibility = "hidden";
      img.removeEventListener("error", fallo);
    });
    // Al tocar la tarjeta, la foto "viaja" hasta la ficha (transición entre páginas)
    link.addEventListener("click", () => {
      document.querySelectorAll("img").forEach((el) => { if (el.style.viewTransitionName) el.style.viewTransitionName = ""; el.removeAttribute("data-vt-foto"); });
      img.style.viewTransitionName = "moto-foto";
      img.setAttribute("data-vt-foto", "");
      try { sessionStorage.setItem("mb:vt", JSON.stringify({ id: String(m.id), src: img.currentSrc || img.src })); } catch (e) { /* sin storage */ }
    });
    media.appendChild(img);

    const label = document.createElement("span");
    label.className = "s-card-label";
    label.textContent = m.modelo;

    const meta = document.createElement("p");
    meta.className = "s-card-meta";
    const b = document.createElement("b");
    b.textContent = m.marca;
    meta.appendChild(b);
    const datos = [m.cilindrada, pot(m.potencia)].filter(Boolean).join(" · ");
    if (datos) meta.appendChild(document.createTextNode(" · " + datos));

    const go = document.createElement("span");
    go.className = "s-card-go";
    go.innerHTML = "Ver ficha " + svg("arrow", 15);

    card.append(link, media, label, meta, go);
    return card;
  }
  function esqueletos(n) {
    const f = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const c = document.createElement("div");
      c.className = "s-card s-card--skel";
      c.setAttribute("aria-hidden", "true");
      c.innerHTML = '<div class="s-card-media"></div><span class="s-card-label">Modelo</span><p class="s-card-meta">Marca</p>';
      f.appendChild(c);
    }
    return f;
  }

  // ---------- Pestañas con indicador por clip-path ----------
  function initTabs(root, onChange) {
    const list = $(".s-tabs-list", root);
    if (!list) return null;
    const copy = list.cloneNode(true);
    copy.className = "s-tabs-copy";
    copy.setAttribute("aria-hidden", "true");
    $$("button", copy).forEach((b) => { b.tabIndex = -1; b.removeAttribute("aria-pressed"); });
    list.parentNode.appendChild(copy);
    const place = () => {
      const act = $(".s-tab[aria-pressed='true']", list) || $(".s-tab", list);
      const w = list.offsetWidth;
      const l = act.offsetLeft;
      const r = w - (l + act.offsetWidth);
      copy.style.left = list.offsetLeft + "px";
      copy.style.width = w + "px";
      copy.style.clipPath = "inset(0 " + r + "px 0 " + l + "px round 999px)";
    };
    $$(".s-tab", list).forEach((b) => b.addEventListener("click", () => {
      $$(".s-tab", list).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      place();
      onChange(b.dataset.cat || "");
    }));
    window.addEventListener("resize", place);
    if (document.fonts) document.fonts.ready.then(place);
    place();
    return { place };
  }

  // ---------- Cambio de contenido con crossfade (sin stagger) ----------
  function swap(el, fn) {
    if (reduceMotion.matches) { fn(); return; }
    el.classList.add("s-swap", "is-swapping");
    setTimeout(() => { fn(); requestAnimationFrame(() => el.classList.remove("is-swapping")); }, 190);
  }

  // ---------- Carrusel con progreso ----------
  function initRail(rail) {
    const track = $(".s-rail-track", rail);
    const prev = $("[data-rail-prev]", rail);
    const next = $("[data-rail-next]", rail);
    const prog = $(".s-rail-prog i", rail);
    if (!track) return;
    const step = () => {
      const first = track.firstElementChild;
      if (!first) return track.clientWidth;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return (first.getBoundingClientRect().width + gap) * (window.innerWidth > 760 ? 3 : 1);
    };
    const sync = () => {
      const max = Math.max(1, track.scrollWidth - track.clientWidth);
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
      if (prog) {
        const vis = Math.min(1, track.clientWidth / track.scrollWidth);
        const p = track.scrollLeft / max;
        prog.style.transform = "translateX(" + (p * (1 - vis) * 100) / vis + "%) scaleX(" + vis + ")";
      }
    };
    const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduceMotion.matches ? "auto" : "smooth" });
    if (prev) prev.addEventListener("click", () => go(-1));
    if (next) next.addEventListener("click", () => go(1));
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    rail._sync = sync;
    sync();
  }

  // ---------- Cinta de marcas ----------
  function initMarquee() {
    $$("[data-marquee]").forEach((mq) => {
      const track = $(".s-marquee-track", mq);
      const group = document.createElement("div");
      group.className = "s-marquee-group";
      MARCAS.forEach((b) => {
        const a = document.createElement("a");
        a.className = "s-brand";
        a.href = "catalogo.html?marca=" + b.id;
        a.setAttribute("aria-label", "Ver modelos " + b.nombre);
        a.appendChild(logoImg(b));
        group.appendChild(a);
      });
      const clone = group.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      $$("a", clone).forEach((a) => (a.tabIndex = -1));
      track.append(group, clone);
    });
    // Grilla de logos (Nosotros)
    $$("[data-logos]").forEach((box) => {
      MARCAS.forEach((b, i) => {
        const a = document.createElement("a");
        a.href = "catalogo.html?marca=" + b.id;
        a.setAttribute("aria-label", "Ver modelos " + b.nombre);
        a.setAttribute("data-reveal", "fade");
        a.style.setProperty("--d", (i % 6) * 40 + "ms");
        a.appendChild(logoImg(b));
        box.appendChild(a);
      });
    });
  }

  // =========================================================================
  // INICIO
  // =========================================================================
  function initHeroVideo() {
    const hero = $("[data-hero]");
    const video = hero && $("video", hero);
    if (!video) return;
    const fill = $(".s-vprog i", hero);
    const btnPlay = $("[data-v-play]", hero);
    const btnSound = $("[data-v-sound]", hero);
    let raf = 0;
    const tick = () => {
      if (video.duration) fill.style.transform = "scaleX(" + video.currentTime / video.duration + ")";
      raf = requestAnimationFrame(tick);
    };
    video.addEventListener("loadeddata", () => hero.classList.add("has-video"));
    video.addEventListener("play", () => { hero.classList.remove("is-paused"); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); });
    video.addEventListener("pause", () => { hero.classList.add("is-paused"); cancelAnimationFrame(raf); });
    video.addEventListener("error", () => hero.classList.remove("has-video"), true);
    if (btnPlay) btnPlay.addEventListener("click", () => {
      if (video.paused) { video.dataset.userPaused = "0"; video.play().catch(() => {}); }
      else { video.dataset.userPaused = "1"; video.pause(); }
    });
    if (btnSound) btnSound.addEventListener("click", () => {
      video.muted = !video.muted;
      hero.classList.toggle("is-sound", !video.muted);
      btnSound.setAttribute("aria-label", video.muted ? "Activar sonido" : "Silenciar");
    });
    if (reduceMotion.matches) { video.removeAttribute("autoplay"); video.pause(); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => {
        if (!hero.classList.contains("has-video") || reduceMotion.matches) return;
        if (en.isIntersecting && video.dataset.userPaused !== "1") video.play().catch(() => {});
        else if (!en.isIntersecting) video.pause();
      }, { threshold: 0.15 }).observe(hero);
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) video.pause(); });
  }

  function destacadas(lista, cat) {
    const base = cat ? lista.filter((m) => m.categoria === cat) : lista;
    const dest = base.filter((m) => m.destacada);
    // Después de las destacadas, una de cada marca oficial en el orden de la cinta.
    const resto = [];
    MARCAS.forEach((b) => { const m = base.find((x) => !x.destacada && norm(x.marca) === norm(b.nombre)); if (m) resto.push(m); });
    base.forEach((m) => { if (!m.destacada && !resto.includes(m)) resto.push(m); });
    return dest.concat(resto).slice(0, 12);
  }

  // =========================================================================
  // PANTALLA DE CARGA DE LA PORTADA
  // Espera a que el video pueda reproducirse de corrido (no hace falta bajarlo entero) y a las fuentes,
  // muestra el porcentaje real y recién ahí entra: el video arranca de cero y las animaciones juntas.
  // =========================================================================
  function initCarga() {
    const html = document.documentElement;
    const caja = $("[data-carga]");
    // Con movimiento reducido el video no arranca solo: no hay nada que esperar.
    if (!html.classList.contains("con-carga") || !caja || reduceMotion.matches) { html.classList.remove("con-carga"); return; }
    const num = $("[data-carga-num]", caja);
    const barra = $("[data-carga-barra]", caja);
    const video = $("[data-hero] video");
    const inicio = performance.now();
    const MINIMO = 700, MAXIMO = 7000; // ms: no parpadea en conexiones rápidas ni deja esperando en las lentas
    let fuentes = 0, cargaVideo = video ? 0 : 1, mostrado = 0, saliendo = false;

    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { fuentes = 1; });
    const medir = () => {
      if (!video || cargaVideo >= 1) return;
      if (video.readyState >= 4) { cargaVideo = 1; return; } // el navegador calcula que llega sin cortes
      const d = video.duration;
      if (d && video.buffered.length) cargaVideo = Math.max(cargaVideo, Math.min(0.97, video.buffered.end(video.buffered.length - 1) / d));
    };
    if (video) {
      ["progress", "loadeddata", "canplay", "canplaythrough"].forEach((ev) => video.addEventListener(ev, medir));
      video.addEventListener("error", () => { cargaVideo = 1; }, true);
    }

    const entrar = () => {
      if (saliendo) return;
      saliendo = true;
      if (video) {
        try { if (video.duration > 1) video.currentTime = 0.5; } catch (e) { /* sin datos todavía */ }
        video.play().catch(() => {});
      }
      html.classList.add("carga-lista");
      try { sessionStorage.setItem("mb:entro", "1"); } catch (e) { /* modo privado */ }
      setTimeout(() => { html.classList.remove("con-carga", "carga-lista"); caja.remove(); }, 600);
    };

    const paso = () => {
      medir();
      const t = performance.now() - inicio;
      const real = 0.12 * fuentes + 0.88 * cargaVideo;
      // Mientras el navegador no informa avance, el número igual se mueve despacio (hasta 60 %).
      const objetivo = Math.max(real, Math.min(0.6, t / MAXIMO));
      const listo = (real >= 1 && t >= MINIMO) || t >= MAXIMO;
      mostrado += ((listo ? 1 : objetivo) - mostrado) * (listo ? 0.25 : 0.08);
      const pct = Math.min(100, Math.round(mostrado * 100));
      num.textContent = pct;
      barra.style.transform = "scaleX(" + mostrado.toFixed(3) + ")";
      if (listo && pct >= 100) { setTimeout(entrar, 160); return; }
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  function initHome() {
    initHeroVideo();
    const sec = $("[data-home-models]");
    if (sec) {
      const rail = $(".s-rail", sec);
      const track = $(".s-rail-track", rail);
      let cat = "";
      track.appendChild(esqueletos(3));
      initRail(rail);
      const pintar = (animar) => {
        const go = () => {
          track.textContent = "";
          destacadas(listaMotos(), cat).forEach((m, i) => {
            const c = tarjeta(m, i);
            if (!animar) c.removeAttribute("data-reveal");
            track.appendChild(c);
          });
          track.scrollLeft = 0;
          reveal(track);
          if (rail._sync) rail._sync();
        };
        if (animar === "swap") swap(track, go); else go();
      };
      initTabs(sec, (c) => { cat = c; pintar("swap"); });
      cargarDatos().then(() => pintar(true));
      document.addEventListener("motobox:motos-updated", () => pintar(false));
    }
    // Números
    const stats = $("[data-stats]");
    if (stats) cargarDatos().then((l) => {
      const n = $("[data-num-motos]", stats);
      if (n) n.dataset.num = String(l.length || 0);
      const mk = $("[data-num-marcas]", stats);
      if (mk) mk.dataset.num = String(MARCAS.length);
      if (stats.classList.contains("is-in")) contar(stats);
    });
    // Promo del CRM
    const promo = $("[data-promo]");
    if (promo) {
      const pintarPromo = () => {
        const P = typeof PROMO_CRM !== "undefined" ? PROMO_CRM : null;
        if (!P || P.activo === false || !P.titulo) { promo.hidden = true; return; }
        promo.hidden = false;
        $("[data-promo-badge]", promo).textContent = P.badge || "Promo";
        $("[data-promo-title]", promo).textContent = P.titulo;
        $("[data-promo-desc]", promo).textContent = P.subtitulo || "";
        $("[data-promo-btn-text]", promo).textContent = P.textoBoton || "Consultar por WhatsApp";
        $("[data-promo-btn]", promo).href = waUrl(P.mensajeWhatsApp || "Hola MotoBox! Vi la promo en la web.");
        if (P.imagen && P.imagen !== "img/local-financiala.jpg") {
          const prueba = new Image();
          prueba.onload = () => { if (prueba.naturalWidth >= 900) $("[data-promo-img]", promo).src = P.imagen; };
          prueba.src = P.imagen;
        }
        reveal(promo.parentNode);
      };
      cargarDatos().then(pintarPromo);
      document.addEventListener("motobox:promo-updated", pintarPromo);
    }
  }

  // =========================================================================
  // MODELOS (catálogo)
  // =========================================================================
  function initCatalogo() {
    const params = new URLSearchParams(location.search);
    if (params.get("moto")) { location.replace("moto.html?id=" + encodeURIComponent(params.get("moto"))); return; }
    const grid = $("[data-grid]");
    const count = $("[data-count]");
    const chips = $("[data-chips]");
    const more = $("[data-more]");
    const q = $("[data-q]");
    const PASO = 24;
    const marcaParam = marcaDe(params.get("marca") || "");
    const estado = { cat: CATS[params.get("cat")] ? params.get("cat") : "", marca: marcaParam ? marcaParam.id : (params.get("marca") || ""), q: params.get("q") || "", n: PASO };
    if (q) q.value = estado.q;
    grid.appendChild(esqueletos(8));

    const syncUrl = () => {
      const p = new URLSearchParams();
      if (estado.cat) p.set("cat", estado.cat);
      if (estado.marca) p.set("marca", estado.marca);
      if (estado.q) p.set("q", estado.q);
      const s = p.toString();
      history.replaceState(null, "", location.pathname + (s ? "?" + s : ""));
    };

    // Chips de marcas: oficiales en orden + otras marcas del stock
    const pintarChips = () => {
      chips.textContent = "";
      const mk = (id, label, b) => {
        const c = document.createElement("button");
        c.type = "button";
        c.className = "s-chip";
        c.dataset.marca = id;
        c.setAttribute("aria-pressed", String(norm(estado.marca) === norm(id)));
        if (b) { c.appendChild(logoImg(b)); c.setAttribute("aria-label", label); c.title = label; }
        else c.textContent = label;
        c.addEventListener("click", () => {
          estado.marca = norm(estado.marca) === norm(id) && id ? "" : id;
          estado.n = PASO;
          syncUrl();
          $$(".s-chip", chips).forEach((x) => x.setAttribute("aria-pressed", String(norm(x.dataset.marca) === norm(estado.marca))));
          swap(grid, pintar);
        });
        chips.appendChild(c);
      };
      mk("", "Todas", null);
      const presentes = new Set(listaMotos().map((m) => norm(m.marca)));
      MARCAS.filter((b) => presentes.has(norm(b.nombre))).forEach((b) => mk(b.id, b.nombre, b));
      Array.from(new Set(listaMotos().map((m) => m.marca))).filter((x) => !marcaDe(x)).sort().forEach((x) => mk(norm(x), x, null));
    };

    const filtrar = () => {
      const texto = norm(estado.q);
      return listaMotos().filter((m) =>
        (!estado.cat || m.categoria === estado.cat) &&
        (!estado.marca || norm(m.marca) === norm(estado.marca) || (marcaDe(estado.marca) && norm(m.marca) === norm(marcaDe(estado.marca).nombre))) &&
        (!texto || norm(nombre(m) + " " + m.cilindrada).includes(texto)));
    };

    const pintar = () => {
      const lista = filtrar();
      grid.textContent = "";
      if (!lista.length) {
        grid.innerHTML = '<div class="s-empty"><h2>No encontramos ese modelo</h2><p>Probá con otra marca o estilo. Si buscás algo puntual, escribinos y te decimos si lo conseguimos.</p></div>';
        const a = document.createElement("a");
        a.className = "s-btn s-btn--red";
        a.href = waUrl("Hola MotoBox! Estoy buscando " + (estado.q || "una moto") + ". ¿La tienen?");
        a.target = "_blank"; a.rel = "noopener";
        a.textContent = "Consultar por WhatsApp";
        grid.firstElementChild.appendChild(a);
      } else {
        lista.slice(0, estado.n).forEach((m, i) => grid.appendChild(tarjeta(m, i)));
      }
      if (count) count.textContent = lista.length === 1 ? "1 modelo" : lista.length + " modelos";
      if (more) more.hidden = lista.length <= estado.n;
      reveal(grid);
    };
    initTabs($(".s-tools"), (c) => { estado.cat = c; estado.n = PASO; syncUrl(); swap(grid, pintar); });
    const act = $(".s-tab[data-cat='" + estado.cat + "']");
    if (act) act.click();
    if (more) more.addEventListener("click", () => {
      const desde = estado.n;
      estado.n += PASO;
      const lista = filtrar();
      lista.slice(desde, estado.n).forEach((m, i) => grid.appendChild(tarjeta(m, i)));
      more.hidden = lista.length <= estado.n;
      reveal(grid);
    });
    // Carga infinita: al acercarse al final se suma la siguiente tanda sola (el botón queda por accesibilidad)
    if (more) {
      let pendiente = false;
      const revisar = () => {
        pendiente = false;
        if (!more.hidden && more.getBoundingClientRect().top < innerHeight + 700) more.click();
      };
      addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); } }, { passive: true });
    }
    let timer = 0;
    if (q) q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { estado.q = q.value.trim(); estado.n = PASO; syncUrl(); pintar(); }, 160); });
    // Volver desde una ficha: se recupera cuántas motos había cargadas y dónde estabas, como en una app
    const CLAVE = "mb:cat:" + location.search;
    let volver = null;
    try { volver = JSON.parse(sessionStorage.getItem(CLAVE) || "null"); } catch (e) { /* sin storage */ }
    if (volver && volver.n > estado.n) estado.n = volver.n;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    addEventListener("pagehide", () => {
      try { sessionStorage.setItem("mb:cat:" + location.search, JSON.stringify({ n: estado.n, y: Math.round(scrollY) })); } catch (e) { /* sin storage */ }
    });
    cargarDatos().then(() => {
      pintarChips(); pintar();
      if (volver && volver.y) requestAnimationFrame(() => scrollTo(0, volver.y));
    });
    document.addEventListener("motobox:motos-updated", () => { pintarChips(); pintar(); });
  }

  // =========================================================================
  // FICHA DE MODELO
  // =========================================================================
  function initMoto() {
    const id = new URLSearchParams(location.search).get("id");
    let pintada = false;
    const intentar = () => {
      if (pintada) return true;
      const lista = listaMotos();
      const m = lista.find((x) => String(x.id) === String(id));
      if (!m) return false;
      pintada = true;
      pintarFicha(m, lista);
      return true;
    };
    const listo = cargarDatos();
    // Con el catálogo en caché la ficha se pinta en el acto (antes del primer cuadro), sin esperar al CRM.
    if (!intentar()) listo.then(() => { if (!intentar()) { $("[data-moto-missing]").hidden = false; $("[data-moto]").hidden = true; } });
  }

  function pintarFicha(m, lista) {
    const cat = CATS[m.categoria] || CATS.economica;
    const n = nombre(m);
    document.title = n + " 0km en Córdoba | MotoBox";
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute("content", n + " 0km en MotoBox Córdoba. " + [m.cilindrada, pot(m.potencia)].filter(Boolean).join(", ") + ". Consultá precio y financiación por WhatsApp.");

    const hero = $(".s-mhero");
    const nm = $("[data-m-name]");
    nm.textContent = m.modelo;
    nm.style.setProperty("--len", String(Math.max(5, m.modelo.length)));
    const marca = marcaDe(m.marca);
    if (marca) hero.appendChild(logoImg(marca, "s-mhero-logo"));
    const img = $("[data-m-img]");
    img.alt = n;
    img.onload = () => {
      // Fotos oficiales chicas (p. ej. Kawasaki publica 300 px): no estirarlas más de 1,8x para que no se vean pixeladas
      if (img.naturalWidth && img.naturalWidth < 700) img.style.maxWidth = Math.round(img.naturalWidth * 1.8) + "px";
      hero.classList.add("is-ready");
    };
    img.onerror = () => hero.classList.add("is-ready");
    // Primero la versión liviana (ya está en caché si venís del catálogo) y después la completa.
    let vt = null;
    try { vt = JSON.parse(sessionStorage.getItem("mb:vt") || "null"); sessionStorage.removeItem("mb:vt"); } catch (e) { /* sin storage */ }
    if (vt && vt.id === String(m.id)) {
      img.style.viewTransitionName = "moto-foto";
      hero.classList.add("is-vt", "is-ready");
    }
    const mini = miniatura(m.imagen);
    if (mini !== m.imagen) {
      img.src = mini;
      const full = new Image();
      full.src = m.imagen;
      (full.decode ? full.decode() : Promise.resolve()).then(() => { img.src = m.imagen; }).catch(() => {});
    } else {
      img.src = m.imagen;
    }

    $("[data-m-crumb]").textContent = n;
    const cl = $("[data-m-cat-link]");
    cl.textContent = cat.nombre;
    cl.href = "catalogo.html?cat=" + m.categoria;
    const h1 = $("[data-m-title]");
    h1.textContent = "";
    h1.append(document.createTextNode(m.marca + " "));
    const b = document.createElement("b");
    b.textContent = m.modelo;
    h1.appendChild(b);
    const tagline = oracion(m.tagline);
    $("[data-m-tag]").textContent = tagline;
    const p = precioTxt(m.precio);
    $("[data-m-price]").textContent = p || "Precio y cuotas: consultanos";
    $$("[data-m-bar-price]").forEach((e) => (e.textContent = p || n));

    const msgPrecio = "Hola MotoBox! Quiero consultar el precio de la " + n + " 0km que vi en la web.";
    $$("[data-m-wa]").forEach((a) => (a.href = waUrl(msgPrecio)));
    $("[data-m-fin]").href = waUrl("Hola MotoBox! Quiero financiar la " + n + ". ¿Qué opciones tengo?");
    $$("[data-pay]").forEach((a) => { a.href = waUrl("Hola MotoBox! Me interesa la " + n + " pagando con " + a.dataset.pay + "."); });

    const hl = [["Cilindrada", m.cilindrada], ["Potencia", pot(m.potencia)], ["Tanque", conUnidad(m.tanque, "L")], ["Consumo", m.consumo]].filter((x) => x[1]);
    const hlBox = $("[data-m-hl]");
    hlBox.textContent = "";
    hl.slice(0, 4).forEach(([k, v], i) => {
      const d = document.createElement("div");
      d.className = "s-hl-item";
      d.setAttribute("data-reveal", "");
      d.style.setProperty("--d", [0, 70, 120, 160][i] + "ms");
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      d.append(dt, dd);
      hlBox.appendChild(d);
    });
    hlBox.hidden = !hl.length;

    $("[data-m-st-img]").src = "img/local-interior.jpg"; // foto real del showroom, no de otra moto
    const big = $("[data-m-st-big]");
    big.textContent = "";
    const sb = document.createElement("b");
    sb.textContent = n + ".";
    big.append(sb, document.createTextNode(" " + cat.frase));
    $("[data-m-st-small]").textContent = tagline || "Consultá disponibilidad, colores y plan de pago con un asesor de MotoBox.";

    const ficha = [
      ["Marca", m.marca], ["Modelo", m.modelo], ["Año", m.anio], ["Estilo", cat.uno],
      ["Cilindrada", m.cilindrada], ["Potencia", pot(m.potencia)], ["Consumo", m.consumo], ["Tanque", conUnidad(m.tanque, "litros")],
      ["Frenos", oracion(m.frenos)], ["Arranque", oracion(m.arranque)], ["Color", oracion(m.color)], ["Condición", "0 km, con garantía oficial"],
    ].filter((x) => x[1]);
    const mitad = Math.ceil(ficha.length / 2);
    const spec = $("[data-m-spec]");
    spec.textContent = "";
    [ficha.slice(0, mitad), ficha.slice(mitad)].forEach((col) => {
      const dl = document.createElement("dl");
      col.forEach(([k, v]) => {
        const row = document.createElement("div");
        row.className = "s-spec-row";
        const dt = document.createElement("dt"); dt.textContent = k;
        const dd = document.createElement("dd"); dd.textContent = String(v);
        row.append(dt, dd);
        dl.appendChild(row);
      });
      spec.appendChild(dl);
    });

    const fotos = (m.imagenes || []).filter((u) => u && u !== m.imagen);
    const gal = $("[data-m-gallery]");
    if (fotos.length) {
      gal.hidden = false;
      const g = $(".s-gallery", gal);
      fotos.slice(0, 6).forEach((u, i) => {
        const w = document.createElement("div");
        w.setAttribute("data-reveal", "clip");
        w.style.setProperty("--d", [0, 90, 160][i % 3] + "ms");
        w.style.overflow = "hidden";
        const im = document.createElement("img"); im.src = u; im.alt = n; im.loading = "lazy";
        im.addEventListener("error", () => w.remove(), { once: true });
        w.appendChild(im);
        g.appendChild(w);
      });
    }

    const mismaMarca = lista.filter((x) => x.id !== m.id && norm(x.marca) === norm(m.marca));
    const mismoEstilo = lista.filter((x) => x.id !== m.id && x.categoria === m.categoria && !mismaMarca.includes(x));
    const otros = mismaMarca.concat(mismoEstilo).slice(0, 12);
    const rail = $("[data-m-rel]");
    const track = $(".s-rail-track", rail);
    track.textContent = "";
    otros.forEach((x, i) => track.appendChild(tarjeta(x, i)));
    initRail(rail);
    $("[data-moto]").hidden = false;
    reveal(document);
  }

  // =========================================================================
  // CONTACTO
  // =========================================================================
  function initContacto() {
    const form = $("[data-contact]");
    if (!form) return;
    const sel = $("[name=modelo]", form);
    const params = new URLSearchParams(location.search);
    cargarDatos().then(() => {
      const grupos = {};
      listaMotos().forEach((m) => { (grupos[m.marca] = grupos[m.marca] || []).push(m); });
      Object.keys(grupos).sort((a, b) => a.localeCompare(b, "es")).forEach((mk) => {
        const og = document.createElement("optgroup");
        og.label = mk;
        grupos[mk].forEach((m) => og.appendChild(new Option(m.modelo, nombre(m))));
        sel.appendChild(og);
      });
      if (params.get("modelo")) sel.value = params.get("modelo");
    });
    const tipo = params.get("tipo");
    if (tipo) { const o = Array.from($("[name=tipo]", form).options).find((x) => x.value === tipo); if (o) o.selected = true; }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const err = $("[data-err]", form);
      const nom = String(f.get("nombre") || "").trim();
      if (!nom) { err.textContent = "Contanos tu nombre así te saludamos bien."; $("[name=nombre]", form).focus(); return; }
      err.textContent = "";
      const partes = ["Hola MotoBox! Soy " + nom + "."];
      if (f.get("tipo")) partes.push("Consulta: " + f.get("tipo") + ".");
      if (f.get("modelo")) partes.push("Modelo: " + f.get("modelo") + ".");
      if (String(f.get("localidad") || "").trim()) partes.push("Soy de " + String(f.get("localidad")).trim() + ".");
      if (String(f.get("mensaje") || "").trim()) partes.push(String(f.get("mensaje")).trim());
      if (String(f.get("telefono") || "").trim()) partes.push("Mi teléfono: " + String(f.get("telefono")).trim());
      window.open(waUrl(partes.join("\n")), "_blank", "noopener");
    });
  }

  // ---------- Arranque ----------
  function init() {
    if (PAGE === "home") initCarga();
    initHeader();
    initMarquee();
    if (PAGE === "home") initHome();
    if (PAGE === "catalogo") initCatalogo();
    if (PAGE === "moto") initMoto();
    if (PAGE === "contacto") initContacto();
    reveal(document);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

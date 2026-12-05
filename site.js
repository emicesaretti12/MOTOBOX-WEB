/**
 * MOTOBOX — Comportamiento del sitio (todas las páginas)
 * Header y menú de celular, entradas al hacer scroll, tarjetas de modelo y
 * la lógica de cada página: inicio, modelos, ficha de modelo y contacto.
 * Los datos (motos y promo) vienen del CRM por data.js.
 */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const PAGE = document.body.dataset.page || "";
  const WA = typeof WHATSAPP_NUMBER !== "undefined" ? WHATSAPP_NUMBER : "5493516312930";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const waUrl = (t) => "https://wa.me/" + WA + "?text=" + encodeURIComponent(t);

  // ---------- Textos prolijos aunque el CRM los tenga en MAYÚSCULAS ----------
  const ACENTOS = [[/\belectrico\b/gi, "eléctrico"], [/\bhidraulico\b/gi, "hidráulico"], [/\bpatada\b/gi, "patada"], [/\bdeposito\b/gi, "depósito"], [/\bcaracteristicas\b/gi, "características"]];
  function oracion(v) {
    let t = String(v == null ? "" : v).trim().replace(/\s+/g, " ").replace(/[,;.]+$/, "");
    if (!t) return "";
    const mayus = t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(t);
    const minus = t === t.toLowerCase();
    if (mayus || minus) t = t.toLowerCase();
    ACENTOS.forEach(([re, rep]) => { t = t.replace(re, (m) => (m[0] === m[0].toUpperCase() ? rep[0].toUpperCase() + rep.slice(1) : rep)); });
    // Siglas de frenos que deben ir en mayúsculas.
    t = t.replace(/\b(abs|cbs|ohc|dohc|efi|hstc|led|ecu)\b/gi, (m) => m.toUpperCase());
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const conUnidad = (v, u) => (/^\d+([.,]\d+)?$/.test(String(v || "").trim()) ? String(v).trim().replace(".", ",") + " " + u : oracion(v));
  const CATS = { economica: { nombre: "Urbanas", uno: "Urbana", img: "img/cat-economicas.jpg" }, diario: { nombre: "Touring", uno: "Touring", img: "img/cat-diario.jpg" }, viajar: { nombre: "On-Off", uno: "On-Off", img: "img/cat-viajar.jpg" } };
  const precioTxt = (p) => {
    const n = Number(p);
    return n > 0 ? "$" + n.toLocaleString("es-AR", { maximumFractionDigits: 0 }) : "";
  };
  const nombre = (m) => (m.marca + " " + m.modelo).trim();
  const pot = (v) => String(v || "").trim().replace(/[,;.]+$/, "").replace(/\bhp\b/gi, "HP").replace(/\brpm\b/gi, "rpm");
  const fichaUrl = (m) => "moto.html?id=" + encodeURIComponent(m.id);

  // ---------- Header ----------
  function initHeader() {
    const header = $(".s-header");
    if (!header) return;
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const burger = $(".s-burger");
    const drawer = $(".s-drawer");
    if (!burger || !drawer) return;
    const setOpen = (open) => {
      document.documentElement.classList.toggle("s-menu-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      drawer.toggleAttribute("inert", !open);
      if (open) {
        const first = $("a", drawer);
        if (first) first.focus({ preventScroll: true });
      }
    };
    drawer.setAttribute("inert", "");
    burger.addEventListener("click", () => setOpen(!document.documentElement.classList.contains("s-menu-open")));
    drawer.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.documentElement.classList.contains("s-menu-open")) { setOpen(false); burger.focus(); }
    });
    window.matchMedia("(min-width: 961px)").addEventListener("change", (e) => { if (e.matches) setOpen(false); });
  }

  // ---------- Entradas suaves al hacer scroll ----------
  let revealObs = null;
  function reveal(scope) {
    const items = $$("[data-reveal]:not(.is-in)", scope);
    if (!items.length) return;
    if (reduceMotion.matches || !("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("is-in")); return; }
    if (!revealObs) {
      revealObs = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("is-in");
          revealObs.unobserve(en.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    }
    items.forEach((el) => revealObs.observe(el));
    // Red de seguridad: si algo no llegó a entrar (pestaña en segundo plano), se muestra igual.
    setTimeout(() => items.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in"); }), 1600);
  }

  // ---------- Datos del CRM ----------
  let datosListos = null;
  function cargarDatos() {
    if (datosListos) return datosListos;
    const espera = new Promise((r) => setTimeout(r, 7000));
    const crm = typeof initDataFromCRM === "function" ? initDataFromCRM().catch(() => {}) : Promise.resolve();
    datosListos = Promise.race([crm, espera]).then(() => (typeof motos !== "undefined" ? motos : []));
    return datosListos;
  }
  const listaMotos = () => (typeof motos !== "undefined" && Array.isArray(motos) ? motos : []);

  // ---------- Tarjeta de modelo (estilo Kove) ----------
  function tarjeta(m, i) {
    const card = document.createElement("article");
    card.className = "s-card";
    card.setAttribute("data-reveal", "");
    card.style.setProperty("--i", String(i % 4));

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
    const img = document.createElement("img");
    img.src = m.imagen;
    img.alt = nombre(m);
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => { img.style.visibility = "hidden"; }, { once: true });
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

    card.append(link, media, label, meta);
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

  // ---------- Carrusel ----------
  function initRail(rail) {
    const track = $(".s-rail-track", rail);
    const prev = $("[data-rail-prev]", rail);
    const next = $("[data-rail-next]", rail);
    if (!track) return;
    const step = () => {
      const first = track.firstElementChild;
      if (!first) return track.clientWidth;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return (first.getBoundingClientRect().width + gap) * (window.innerWidth > 820 ? 3 : 1);
    };
    const sync = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
    };
    const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduceMotion.matches ? "auto" : "smooth" });
    if (prev) prev.addEventListener("click", () => go(-1));
    if (next) next.addEventListener("click", () => go(1));
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    rail._sync = sync;
    sync();
  }

  // =========================================================================
  // INICIO
  // =========================================================================
  function initHeroVideo() {
    const hero = $("[data-hero]");
    const video = hero && $("video", hero);
    if (!video) return;
    const fill = $(".s-vfill", hero);
    const time = $(".s-vtime", hero);
    const btnPlay = $("[data-v-play]", hero);
    const btnSound = $("[data-v-sound]", hero);
    const fmt = (s) => {
      s = Math.max(0, Math.floor(s || 0));
      return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    };
    const tick = () => {
      if (!video.duration) return;
      fill.style.transform = "scaleX(" + (video.currentTime / video.duration) + ")";
      time.textContent = fmt(video.currentTime) + " | " + fmt(video.duration);
    };
    video.addEventListener("loadeddata", () => hero.classList.add("has-video"));
    video.addEventListener("timeupdate", tick);
    video.addEventListener("play", () => hero.classList.remove("is-paused"));
    video.addEventListener("pause", () => hero.classList.add("is-paused"));
    // Si el archivo de video todavía no está, queda la foto (poster) sin controles.
    video.addEventListener("error", () => hero.classList.remove("has-video"), true);
    if (btnPlay) btnPlay.addEventListener("click", () => { if (video.paused) video.play(); else video.pause(); });
    if (btnSound) btnSound.addEventListener("click", () => {
      video.muted = !video.muted;
      hero.classList.toggle("is-sound", !video.muted);
      btnSound.setAttribute("aria-label", video.muted ? "Activar sonido" : "Silenciar");
    });
    if (reduceMotion.matches) { video.removeAttribute("autoplay"); video.pause(); hero.classList.add("is-paused"); }
    // Pausa cuando no se ve (ahorra batería y datos en el celular).
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => {
        if (!hero.classList.contains("has-video") || reduceMotion.matches) return;
        if (en.isIntersecting && video.dataset.userPaused !== "1") video.play().catch(() => {});
        else if (!en.isIntersecting) video.pause();
      }, { threshold: 0.2 }).observe(hero);
    }
    if (btnPlay) btnPlay.addEventListener("click", () => { video.dataset.userPaused = video.paused ? "1" : "0"; });
  }

  function destacadas(lista) {
    const dest = lista.filter((m) => m.destacada);
    const resto = lista.filter((m) => !m.destacada);
    return dest.concat(resto).slice(0, 9);
  }

  function initHome() {
    initHeroVideo();
    const rail = $("[data-home-models]");
    const track = rail && $(".s-rail-track", rail);
    if (track) {
      track.appendChild(esqueletos(3));
      initRail(rail);
      const pintar = () => {
        track.textContent = "";
        destacadas(listaMotos()).forEach((m, i) => track.appendChild(tarjeta(m, i)));
        reveal(track);
        if (rail._sync) rail._sync();
      };
      cargarDatos().then(pintar);
      document.addEventListener("motobox:motos-updated", pintar);
    }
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
        // La imagen del CRM solo se usa si tiene resolución para una franja ancha.
        if (P.imagen && P.imagen !== "img/hero.jpg") {
          const prueba = new Image();
          prueba.onload = () => { if (prueba.naturalWidth >= 900) $("[data-promo-img]", promo).src = P.imagen; };
          prueba.src = P.imagen;
        }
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
    // Links viejos: catalogo.html?moto=<id> abren la ficha nueva.
    if (params.get("moto")) { location.replace("moto.html?id=" + encodeURIComponent(params.get("moto"))); return; }
    const grid = $("[data-grid]");
    const count = $("[data-count]");
    const tabs = $$("[data-cat]");
    const marcaSel = $("[data-marca]");
    const q = $("[data-q]");
    const estado = { cat: CATS[params.get("cat")] ? params.get("cat") : "", marca: params.get("marca") || "", q: params.get("q") || "" };
    if (q) q.value = estado.q;
    grid.appendChild(esqueletos(8));

    const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const syncUrl = () => {
      const p = new URLSearchParams();
      if (estado.cat) p.set("cat", estado.cat);
      if (estado.marca) p.set("marca", estado.marca);
      if (estado.q) p.set("q", estado.q);
      const s = p.toString();
      history.replaceState(null, "", location.pathname + (s ? "?" + s : ""));
    };
    const pintar = () => {
      const lista = listaMotos();
      tabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.cat === estado.cat)));
      // Marcas disponibles (se arma desde el stock real).
      const marcas = Array.from(new Set(lista.map((m) => m.marca).filter(Boolean))).sort((a, b) => a.localeCompare(b, "es"));
      if (marcaSel) {
        const actual = estado.marca;
        marcaSel.textContent = "";
        marcaSel.appendChild(new Option("Todas las marcas", ""));
        marcas.forEach((mk) => marcaSel.appendChild(new Option(mk, mk)));
        marcaSel.value = marcas.some((mk) => norm(mk) === norm(actual)) ? marcas.find((mk) => norm(mk) === norm(actual)) : "";
        estado.marca = marcaSel.value;
      }
      const texto = norm(estado.q);
      const filtradas = lista.filter((m) =>
        (!estado.cat || m.categoria === estado.cat) &&
        (!estado.marca || norm(m.marca) === norm(estado.marca)) &&
        (!texto || norm(nombre(m) + " " + m.cilindrada).includes(texto)));
      grid.textContent = "";
      if (!filtradas.length) {
        grid.innerHTML = '<div class="s-empty"><h2>No encontramos ese modelo</h2><p>Probá con otra marca o estilo. Si buscás algo puntual, escribinos y te decimos si lo conseguimos.</p></div>';
        const a = document.createElement("a");
        a.className = "s-btn s-btn--red";
        a.href = waUrl("Hola MotoBox! Estoy buscando " + (estado.q || "una moto") + ". ¿La tienen?");
        a.target = "_blank"; a.rel = "noopener";
        a.textContent = "Consultar por WhatsApp";
        grid.firstElementChild.appendChild(a);
      } else {
        filtradas.forEach((m, i) => grid.appendChild(tarjeta(m, i)));
      }
      if (count) count.textContent = filtradas.length === 1 ? "1 modelo disponible" : filtradas.length + " modelos disponibles";
      reveal(grid);
    };
    tabs.forEach((t) => t.addEventListener("click", () => { estado.cat = t.dataset.cat; syncUrl(); pintar(); }));
    if (marcaSel) marcaSel.addEventListener("change", () => { estado.marca = marcaSel.value; syncUrl(); pintar(); });
    let timer = 0;
    if (q) q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { estado.q = q.value.trim(); syncUrl(); pintar(); }, 160); });
    cargarDatos().then(pintar);
    document.addEventListener("motobox:motos-updated", pintar);
  }

  // =========================================================================
  // FICHA DE MODELO
  // =========================================================================
  function initMoto() {
    const id = new URLSearchParams(location.search).get("id");
    const root = $("[data-moto]");
    cargarDatos().then(() => {
      const lista = listaMotos();
      const m = lista.find((x) => String(x.id) === String(id));
      if (!m) {
        $("[data-moto-missing]").hidden = false;
        root.hidden = true;
        return;
      }
      pintarFicha(m, lista);
    });
  }

  function pintarFicha(m, lista) {
    const cat = CATS[m.categoria] || CATS.economica;
    const n = nombre(m);
    document.title = n + " 0km en Córdoba | MotoBox";
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute("content", n + " 0km disponible en MotoBox Córdoba. " + [m.cilindrada, m.potencia].filter(Boolean).join(", ") + ". Consultá precio y financiación por WhatsApp.");

    const nm = $("[data-m-name]");
    nm.textContent = m.modelo;
    nm.style.setProperty("--len", String(Math.max(5, m.modelo.length)));
    const img = $("[data-m-img]");
    img.src = m.imagen;
    img.alt = n;
    $("[data-m-crumb]").textContent = n;
    $("[data-m-cat-link]").textContent = cat.nombre;
    $("[data-m-cat-link]").href = "catalogo.html?cat=" + m.categoria;
    const h1 = $("[data-m-title]");
    h1.textContent = "";
    h1.append(document.createTextNode(m.marca + " "));
    const b = document.createElement("b");
    b.textContent = m.modelo;
    h1.appendChild(b);
    const tagline = oracion(m.tagline);
    $("[data-m-tag]").textContent = tagline;
    const p = precioTxt(m.precio);
    const priceEl = $("[data-m-price]");
    priceEl.textContent = p || "Precio y cuotas: consultanos";

    $("[data-m-wa]").href = waUrl("Hola MotoBox! Quiero consultar el precio de la " + n + " 0km que vi en la web.");
    $("[data-m-fin]").href = waUrl("Hola MotoBox! Quiero financiar la " + n + ". ¿Qué opciones tengo?");
    $$("[data-pay]").forEach((a) => { a.href = waUrl("Hola MotoBox! Me interesa la " + n + " pagando con " + a.dataset.pay + "."); });

    // Datos destacados (borde rojo, como en Kove).
    const hl = [
      ["Cilindrada", m.cilindrada],
      ["Potencia", pot(m.potencia)],
      ["Tanque", conUnidad(m.tanque, "L")],
      ["Consumo", m.consumo],
    ].filter((x) => x[1]);
    const hlBox = $("[data-m-hl]");
    hlBox.textContent = "";
    hl.slice(0, 4).forEach(([k, v], i) => {
      const d = document.createElement("div");
      d.className = "s-hl-item";
      d.setAttribute("data-reveal", "");
      d.style.setProperty("--i", String(i));
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      d.append(dt, dd);
      hlBox.appendChild(d);
    });
    hlBox.hidden = !hl.length;

    // Franja con la frase.
    $("[data-m-st-img]").src = cat.img;
    const big = $("[data-m-st-big]");
    big.textContent = "";
    const sb = document.createElement("b");
    sb.textContent = n + ".";
    big.append(sb, document.createTextNode(" " + (cat.uno === "Urbana" ? "Ágil, económica y lista para el día a día." : cat.uno === "On-Off" ? "Hecha para la ciudad y para el camino de tierra." : "Más motor para ir más lejos, con estilo.")));
    $("[data-m-st-small]").textContent = tagline || "Disponible en nuestro showroom de Santa Rosa 4227, lista para patentar.";

    // Ficha técnica.
    const ficha = [
      ["Marca", m.marca], ["Modelo", m.modelo], ["Año", m.anio], ["Estilo", cat.uno],
      ["Cilindrada", m.cilindrada], ["Potencia", pot(m.potencia)], ["Consumo", m.consumo], ["Tanque", conUnidad(m.tanque, "litros")],
      ["Frenos", oracion(m.frenos)], ["Arranque", oracion(m.arranque)], ["Color", oracion(m.color)], ["Condición", "0 km, con garantía oficial"],
    ].filter((x) => x[1]);
    const mitad = Math.ceil(ficha.length / 2);
    const cols = [ficha.slice(0, mitad), ficha.slice(mitad)];
    const spec = $("[data-m-spec]");
    spec.textContent = "";
    cols.forEach((col) => {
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

    // Galería si hay más de una foto.
    const fotos = (m.imagenes || []).filter((u) => u && u !== m.imagen);
    const gal = $("[data-m-gallery]");
    if (fotos.length) {
      gal.hidden = false;
      const g = $(".s-gallery", gal);
      fotos.slice(0, 6).forEach((u) => { const i = document.createElement("img"); i.src = u; i.alt = n; i.loading = "lazy"; g.appendChild(i); });
    }

    // Otros modelos del mismo estilo.
    const otros = lista.filter((x) => x.id !== m.id && x.categoria === m.categoria).concat(lista.filter((x) => x.id !== m.id && x.categoria !== m.categoria)).slice(0, 9);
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
    const pre = new URLSearchParams(location.search).get("modelo");
    cargarDatos().then(() => {
      listaMotos().forEach((m) => sel.appendChild(new Option(nombre(m), nombre(m))));
      if (pre) sel.value = pre;
    });
    const tipo = new URLSearchParams(location.search).get("tipo");
    if (tipo && $("[name=tipo] option[value='" + tipo.replace(/'/g, "") + "']", form)) $("[name=tipo]", form).value = tipo;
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
      if (f.get("localidad")) partes.push("Soy de " + String(f.get("localidad")).trim() + ".");
      if (String(f.get("mensaje") || "").trim()) partes.push(String(f.get("mensaje")).trim());
      if (String(f.get("telefono") || "").trim()) partes.push("Mi teléfono: " + String(f.get("telefono")).trim());
      window.open(waUrl(partes.join("\n")), "_blank", "noopener");
    });
  }

  // ---------- Arranque ----------
  function init() {
    initHeader();
    if (PAGE === "home") initHome();
    if (PAGE === "catalogo") initCatalogo();
    if (PAGE === "moto") initMoto();
    if (PAGE === "contacto") initContacto();
    reveal(document);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

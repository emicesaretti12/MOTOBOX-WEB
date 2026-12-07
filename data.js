/**
 * MOTOBOX — Datos Dinámicos & Sincronización Realtime desde CRM (Supabase)
 * Lee el catálogo de motos y el poster promocional en tiempo real sin refrescar la página.
 */

const SUPABASE_URL = "https://szgencxcwhhjwonubika.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_C4tFvXzQJi_o8TWPpdVg3A_f0X0aGss";
const WHATSAPP_NUMBER = "5493516312930";

const CONFIG = {
  nombreAgencia: "Motobox Córdoba",
  slogan: "Concesionaria Multimarca de Motos 0km",
  direccion: "Santa Rosa 4227, Córdoba Capital",
  horarios: "Lunes a Sábados de 09:00 a 19:00 hs",
  telefono: "(351) 631-2930",
  email: "ventas@motoboxcordoba.com.ar",
  whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}`
};

const CAT_LABELS = {
  economica: "Urbana",
  diario: "Touring",
  viajar: "On-Off"
};

// --- Initialize Supabase Client for REST & Realtime ---
let supabaseClient = null;
if (typeof window !== "undefined" && window.supabase && typeof window.supabase.createClient === "function") {
  try {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false }
    });
  } catch (e) {
    console.warn("[MotoBox] Error initializing Supabase client:", e);
  }
}

// --- Supabase REST helper ---
// Con conexión lenta o si Supabase no responde, el pedido se corta a los 12 s
// (sin esto el navegador podía quedarse esperando minutos).
async function supabaseFetch(table, query = '') {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 12000) : 0;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      signal: ctrl ? ctrl.signal : undefined
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn(`[MotoBox] Error fetching ${table}:`, e.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// --- Limpieza de lo que llega del CRM ---
// Las tarjetas se arman con HTML: un texto con < > o comillas podría inyectar código en la web.
const cleanText = (v) => (v == null ? '' : String(v)).replace(/[<>]/g, '').replace(/"/g, '”');
// Solo imágenes https (o locales); cualquier otra cosa se descarta.
const cleanUrl = (v) => {
  const u = v == null ? '' : String(v).trim();
  return /^https:\/\/[^\s"'<>()]+$/i.test(u) || /^img\/[\w./-]+$/.test(u) ? u : '';
};

// --- Textos prolijos aunque en el CRM se carguen en MAYÚSCULAS o minúsculas ---
// "YAMAHA" → "Yamaha", "XR 300 TORNADO" → "XR 300 Tornado", "bliz" → "Bliz". Siglas cortas y
// palabras con números (TVS, XR, CB300) quedan como están. Si ya viene mezclado, no se toca.
const prettyName = (v) => {
  const t = String(v || '').trim().replace(/\s+/g, ' ');
  if (!t || (t !== t.toUpperCase() && t !== t.toLowerCase())) return t;
  return t.split(' ').map((w) => (/\d/.test(w) || (w.length <= 3 && w === w.toUpperCase()))
    ? w.toUpperCase()
    : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
};
const isNum = (v) => /^\d+([.,]\d+)?$/.test(String(v || '').trim());
// "12" → "12 HP"; si ya trae la unidad, queda igual.
const fmtPotencia = (v) => (isNum(v) ? String(v).trim().replace('.', ',') + ' HP' : String(v || '').trim());
// "2,1" → "2,1 L/100 km"; "40" → "40 km/L" (nadie gasta 40 litros cada 100 km).
const fmtConsumo = (v) => {
  if (!isNum(v)) return String(v || '').trim();
  const n = parseFloat(String(v).replace(',', '.'));
  return String(v).trim().replace('.', ',') + (n > 15 ? ' km/L' : ' L/100 km');
};

// --- Fetch motos from CRM ---
// Solo las columnas que usa la web (antes se bajaba todo, ~250 KB, en cada página).
const MOTO_COLS = 'id,marca,modelo,anio,precio,estado,imagen_url,imagenes,cilindrada,potencia,consumo,frenos,tanque,arranque,tagline,categoria,destacada,visible_web,color,created_at';
async function fetchRawMotos() {
  const data = await supabaseFetch('inventario_motos', `select=${MOTO_COLS}&visible_web=eq.true&order=created_at.desc`);
  return data && data.length ? data : null;
}
async function fetchMotosFromCRM() {
  const data = await fetchRawMotos();
  return data ? mapMotos(data) : null;
}
function mapMotos(data) {

  // Filter visible & available motos, sort featured first
  const visibleList = data
    .filter(m => (m.visible_web !== false) && (!m.estado || m.estado === 'disponible'))
    .sort((a, b) => (b.destacada ? 1 : 0) - (a.destacada ? 1 : 0));

  return visibleList.map((raw, idx) => {
    // Textos sin caracteres peligrosos; números y booleanos tal cual.
    const m = {};
    for (const k in raw) m[k] = typeof raw[k] === 'string' ? cleanText(raw[k]) : raw[k];
    const imagenes = (Array.isArray(raw.imagenes) ? raw.imagenes : []).map(cleanUrl).filter(Boolean);
    const imagenUrl = cleanUrl(raw.imagen_url);
    return {
    id: m.id || idx + 1,
    marca: prettyName(m.marca),
    modelo: prettyName(m.modelo),
    categoria: m.categoria || 'economica',
    categoriaLabel: CAT_LABELS[m.categoria] || m.categoria || 'General',
    imagen: imagenUrl || (imagenes.length ? imagenes[0] : `img/motos/placeholder.jpg`),
    imagenes: imagenes.length ? imagenes : (imagenUrl ? [imagenUrl] : []),
    disponible: m.estado === 'disponible',
    cilindrada: m.cilindrada ? `${m.cilindrada} cc` : '',
    consumo: fmtConsumo(m.consumo),
    potencia: fmtPotencia(m.potencia),
    frenos: m.frenos || '',
    tanque: m.tanque || '',
    arranque: m.arranque || '',
    destacada: Boolean(m.destacada),
    badge: m.destacada ? 'Destacada' : (m.estado === 'reservada' ? 'Reservada' : ''),
    tagline: m.tagline || `${prettyName(m.marca)} ${prettyName(m.modelo)}, disponible en nuestro showroom.`,
    precio: m.precio || null,
    color: m.color || '',
    anio: m.anio || null,
    usosRecomendados: [],
    perfilComprador: ''
    };
  });
}

// --- Fetch promo poster from CRM ---
async function fetchPromoFromCRM() {
  const data = await supabaseFetch('configuracion_web', 'id=eq.1');
  if (!data || data.length === 0) return null;
  const c = data[0];
  return {
    activo: c.poster_activo !== false,
    badge: c.poster_badge || '',
    titulo: c.poster_titulo || '',
    subtitulo: c.poster_subtitulo || '',
    imagen: cleanUrl(c.poster_imagen_url) || 'img/local-financiala.jpg',
    textoBoton: c.poster_boton_texto || 'Consultar por WhatsApp',
    mensajeWhatsApp: c.poster_whatsapp_msg || 'Hola Motobox!'
  };
}

// --- Fallback static data ---
// Sin catálogo de respaldo: nunca mostramos motos ni fotos que no sean del CRM.
const STATIC_MOTOS = [];

const STATIC_PROMO = {
  activo: true,
  badge: "Oportunidad Exclusiva 0KM",
  titulo: "Subite a tu moto 0km hoy con Casco y Patente 100% Bonificados",
  subtitulo: "Válido en nuestro Showroom de Santa Rosa 4227 para todas las marcas oficiales en stock físico.",
  imagen: "img/local-financiala.jpg",
  textoBoton: "Aprovechar Promo por WhatsApp",
  mensajeWhatsApp: "Hola Motobox! Quiero aprovechar la promoción de Casco y Patente Bonificados que vi en la web."
};

// --- Sorteo promocional (popup que aparece al entrar a la web) ---
// Sorteo promocional: se participa comprando el manual y sumando chances extras.
// Las bases completas están en sorteo.html.
// Las inscripciones se guardan en Supabase (tabla sorteo_participantes) y se gestionan
// desde el bloque "Sorteo" del CRM. El pago del manual se coordina por WhatsApp con un
// vendedor (alias y comprobante), que después lo marca como pagado en el CRM.
// Con activo: false el popup no aparece.
const SORTEO_CONFIG = {
  activo: true,
  id: "01",                                   // Se muestra como "Sorteo N.º 01"
  titulo: "Ganate una moto 0km",
  premios: [
    // f_auto,q_auto,w_900: Cloudinary entrega la foto liviana y en el mejor formato para cada equipo.
    { nombre: "Honda Wave S", imagen: "https://res.cloudinary.com/di9j6zwyz/image/upload/f_auto,q_auto,w_900/v1791326578/WhatsApp_Image_2026-10-06_at_7.37.04_PM_kvumvg.jpg" },
    { nombre: "Keller full", imagen: "https://res.cloudinary.com/di9j6zwyz/image/upload/f_auto,q_auto,w_900/v1791326558/WhatsApp_Image_2026-10-06_at_7.37.05_PM_ih5jsw.jpg" }
  ],
  manual: { nombre: "Manual de Cuidado y Mantenimiento", precio: 6500, precioAntes: 10000 },
  // Promo vigente: cartel en el popup del sorteo. Vacío = sin cartel de promo.
  // precioAntes en cada plan = precio original tachado (los combos tienen 30% OFF).
  promo: "Solo por esta semana",
  // Video "Mirá cómo participar" del popup. Vacío = sin video.
  video: "video/sorteo.mp4",
  fechaSorteo: "",                            // Vacío = "a confirmar"
  basesUrl: "sorteo.html",
  paquetesChances: [
    { chances: 2, precio: 10500, precioAntes: 15000 },
    { chances: 4, precio: 17500, precioAntes: 25000 },
    { chances: 6, precio: 24500, precioAntes: 35000 },
    { chances: 10, precio: 31500, precioAntes: 45000, popular: true },
    { chances: 15, precio: 49000, precioAntes: 70000 },
    { chances: 20, precio: 63000, precioAntes: 90000 },
    { chances: 30, precio: 84000, precioAntes: 120000 },
    { chances: 50, precio: 105000, precioAntes: 150000, mejor: true },
    { chances: 200, precio: 210000, precioAntes: 300000, premium: true }
  ]
};

// --- Categorías ---
const categoriasInfo = [
  { slug: "economica", nombre: "Urbana", descripcion: "Bajo consumo, agilidad y repuestos económicos.", imagen: "img/local-urbanas.jpg", badge: "Consumo 2L/100km" },
  { slug: "diario", nombre: "Touring", descripcion: "Potencia superior, refrigeración líquida y diseño deportivo.", imagen: "img/local-calle.jpg", badge: "Hasta 24.5 HP" },
  { slug: "viajar", nombre: "On-Off", descripcion: "Suspensión de largo recorrido y robustez off-road.", imagen: "img/local-onoff.jpg", badge: "Todo Terreno" }
];

// --- Global variables (populated async) ---
let motos = STATIC_MOTOS;
let PROMO_CRM = STATIC_PROMO;

/**
 * Initialize data from CRM and activate Realtime sync.
 * Called by app.js before rendering.
 */
// Caché local del catálogo (stale-while-revalidate): la página se pinta al instante con lo último
// que vio este navegador y, en paralelo, se pide al CRM lo actual; si cambió, se repinta.
const CACHE_KEY = 'mb:catalogo:v2';
function leerCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c && Array.isArray(c.rows) && c.rows.length && Date.now() - c.t < 7 * 864e5) return c;
  } catch (e) { /* sin storage */ }
  return null;
}
function guardarCache(rows, promo) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), rows, promo })); } catch (e) { /* lleno o bloqueado */ }
}

async function initDataFromCRM() {
  const cache = leerCache();
  if (cache) {
    motos = mapMotos(cache.rows);
    if (cache.promo) PROMO_CRM = cache.promo;
  }
  const fresco = Promise.all([fetchRawMotos(), fetchPromoFromCRM()]).then(([rows, crmPromo]) => {
    const cambioMotos = rows && (!cache || JSON.stringify(rows) !== JSON.stringify(cache.rows));
    const cambioPromo = crmPromo && (!cache || JSON.stringify(crmPromo) !== JSON.stringify(cache.promo));
    if (rows) {
      motos = mapMotos(rows);
      console.log(`[MotoBox] ✅ ${rows.length} motos cargadas desde CRM`);
    }
    if (crmPromo) PROMO_CRM = crmPromo;
    if (rows) guardarCache(rows, crmPromo || (cache && cache.promo) || null);
    // Si la página ya se pintó (con caché o porque el CRM tardó), se vuelve a pintar con lo real.
    if (cambioMotos) document.dispatchEvent(new CustomEvent('motobox:motos-updated', { detail: motos }));
    if (cambioPromo && cache) document.dispatchEvent(new CustomEvent('motobox:promo-updated', { detail: PROMO_CRM }));
    setupRealtimeSubscriptions();
  });
  if (cache) { fresco.catch(() => {}); return; }
  await fresco;
}

/**
 * Supabase Realtime Subscriptions
 * Listens for INSERT, UPDATE, DELETE on inventario_motos and configuracion_web
 * and dispatches events to instantly update UI without full page refresh.
 */
let realtimeChannel = null;

function setupRealtimeSubscriptions() {
  if (!supabaseClient || realtimeChannel) return;

  try {
    realtimeChannel = supabaseClient
      .channel('motobox-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventario_motos' }, async (payload) => {
        console.log('[MotoBox Realtime] ⚡ Actualización detectada en inventario:', payload.eventType);
        const updatedMotos = await fetchMotosFromCRM();
        if (updatedMotos) {
          motos = updatedMotos;
          document.dispatchEvent(new CustomEvent('motobox:motos-updated', { detail: motos }));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'configuracion_web' }, async (payload) => {
        console.log('[MotoBox Realtime] ⚡ Actualización detectada en poster web:', payload.eventType);
        const updatedPromo = await fetchPromoFromCRM();
        if (updatedPromo) {
          PROMO_CRM = updatedPromo;
          document.dispatchEvent(new CustomEvent('motobox:promo-updated', { detail: PROMO_CRM }));
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('[MotoBox Realtime] 🟢 Conectado en tiempo real con el CRM');
        }
      });
  } catch (err) {
    console.warn('[MotoBox Realtime] Error configurando suscripciones:', err);
  }
}

// Handle Back-Forward Cache (bfcache) navigation
if (typeof window !== "undefined") {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      initDataFromCRM();
    }
  });
}

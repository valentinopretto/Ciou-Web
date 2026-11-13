// Ciudades que va mostrando la barra del clima (en este orden)
const CITIES = [
  { name: "Córdoba", lat: -31.4201, lon: -64.1888 },
  { name: "Carlos Paz", lat: -31.4241, lon: -64.4978 },
  { name: "Buenos Aires", lat: -34.6037, lon: -58.3816 },
  { name: "Rosario", lat: -32.9442, lon: -60.6505 },
  { name: "Mendoza", lat: -32.8895, lon: -68.8458 },
];

// Canales de YouTube de cada pestaña de videos
const CANALES = {
  ciou: { url: "https://www.youtube.com/@ciou-tv" },
  informes: { url: "https://www.youtube.com/@MatiPretto" },
};

// Videos de respaldo: se usan si /api/videos no responde (por ejemplo, en local).
// En Vercel las listas se actualizan solas desde los canales.
const FALLBACK = {
  ciou: [
    ["BQhZm8RrHHY", "FERIAS DE RÍO DE JANEIRO 🇧🇷 #saara #uruguaiana míra el vlog en el canal @MatiPretto #ferias"],
    ["0ai3N_xU9NQ", "Míralo completo en YouTube @MatiPretto 📺 pasado vs futuro #riodejaneiro #museudoamanha"],
    ["a5uUjAnZ64A", "Vlog en #Chetapys comiendo el #lomito histórico de 50 años! Míralo completo en @MatiPretto"],
    ["qNXlNWrsYMw", "Precios en #CarlosPaz 📺 vlog completo en @MatiPretto #cordoba #villacarlospaz #vlog"],
    ["VcRhbTTfdAk", "De Sudamérica o de Argentina? #infinitowaterpark #parqueacuático #cordoba #argentina #cordoba"],
    ["trqvP6SmxeY", "Video completo en @MatiPretto #safari #reservanatural #tatucarreta #sierrasdecordoba #cordoba"],
    ["qZtTNWC_kuY", "Video completo en @MatiPretto #pizzeria #donluis va #sanluis la historia real"],
    ["VOKKfakr6qg", "🍕 #DonLuis #SanLuis mira el video completo en el canal @MatiPretto"],
    ["irP4TRO27Ys", "Pizzerías #donluis vs #sanluis 🍕 cual te gusta más?"],
    ["9YxfjVWVtns", "Pizzería don Luis vs san Luis 🍕 míralo completo en el canal: Mati Pretto Ciou #pizza #cordoba"],
    ["IfmkmMq9l7o", "Es la mejor intro del verano? 2025/2026? #arcangel #hoyseguaya"],
    ["NV5s7_cMgGY", "INFINITO Water PARK! Vlog completo en canal primario: Mati Pretto Ciou #infinitowaterpark #cordoba"],
  ].map(([id, title]) => ({ id, title, type: "short" })),
  informes: [
    ["ycVv08X7j5k", "EL PAPA EN CÓRDOBA | VLOG en las calles"],
    ["nJDyA_LBzHQ", "CEMENTERIO SAN JERÓNIMO: Las historias y misterios que esconde Córdoba"],
    ["H975ye68wMA", "¿CÓMO VIVEN LOS JUDÍOS? Su cultura y tradiciones | Charla con el Rabino Marcelo Polakoff"],
    ["o-T7B-emZV8", "MUSULMANES EN ARGENTINA ¿Cómo viven? Conociendo el Islam y su cultura"],
    ["HDshC9efMrs", "¿DE DÓNDE VIENEN LOS GITANOS? Una charla sobre su cultura y tradiciones"],
    ["48j3Gz9zZLw", "Fui a una CONFITERÍA DE 1912 QUE VISITARON GARDEL Y MADONNA 🇦🇷 | La Ideal"],
    ["EgmVaCT-mBc", "¿La mejor feria de Buenos Aires? RECORRÍ SAN TELMO 🇦🇷"],
  ].map(([id, title]) => ({ id, title, type: "video" })),
};

const $ = (id) => document.getElementById(id);

// Menú mobile
const nav = $("nav");
const navToggle = $("navToggle");
navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
});
nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

$("year").textContent = new Date().getFullYear();

// ---------- Videos ----------
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const thumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const watchUrl = (v) => (v.type === "short" ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`);

// Los títulos de los shorts traen hashtags y "mirá el video completo en…": se dejan limpios
function cleanTitle(title) {
  const cut = title.split(/\b(m[ií]r[ae]l?o?|video completo|vlog completo)\b/i)[0];
  const clean = cut
    .replace(/(\s*#\S+)+\s*$/u, "") // hashtags del final: fuera
    .replace(/#(\S+)/g, "$1")       // hashtags en medio de la frase: quedan como palabra
    .replace(/@\S+/g, "")
    .replace(/[\s|:·-]+$/u, "")
    .trim();
  return clean.length > 3 ? clean : "";
}

const videoCache = {};
let activeCanal = "ciou";

async function getVideos(canal) {
  if (videoCache[canal]) return videoCache[canal];
  try {
    const res = await fetch(`/api/videos?canal=${canal}`);
    const videos = res.ok ? await res.json() : null;
    if (Array.isArray(videos) && videos.length) return (videoCache[canal] = videos);
  } catch {
    // Sin API (local): se usan los de respaldo
  }
  return FALLBACK[canal];
}

function renderFeatured(video) {
  // Muestra la miniatura y carga el reproductor recién al hacer clic
  $("featured").innerHTML = `
    <button class="featured__media" id="featuredPlay" aria-label="Reproducir: ${escapeHtml(video.title)}">
      <img src="${thumb(video.id)}" alt="">
      <span class="featured__tag">Último video</span>
      <span class="play"><i class="fa-solid fa-play"></i></span>
    </button>
    <h3>${escapeHtml(video.title)}</h3>`;
  $("featuredPlay").addEventListener("click", (e) => {
    e.currentTarget.innerHTML = `<iframe src="https://www.youtube.com/embed/${video.id}?autoplay=1"
      title="${escapeHtml(video.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }, { once: true });
}

const card = (v, i) => {
  const title = v.type === "short" ? cleanTitle(v.title) : v.title;
  return `
    <a class="video reveal${v.type === "short" ? " video--short" : ""}" style="--d:${(i % 4) * 0.06}s" href="${watchUrl(v)}" target="_blank" rel="noopener">
      <div class="video__thumb"><img src="${thumb(v.id)}" alt="" loading="lazy"></div>
      ${title ? `<span class="video__title">${escapeHtml(title)}</span>` : ""}
    </a>`;
};

function renderGrid(videos, canal, skipId) {
  const longs = videos.filter((v) => v.type !== "short" && v.id !== skipId).slice(0, 6);
  const shorts = videos.filter((v) => v.type === "short").slice(0, 12);
  const grid = $("videosGrid");
  grid.innerHTML = [
    longs.length ? `<div class="videos">${longs.map(card).join("")}</div>` : "",
    shorts.length ? `<div class="videos videos--shorts"${longs.length ? ' style="margin-top:2.5rem"' : ""}>${shorts.map(card).join("")}</div>` : "",
  ].join("") || `<p class="videos__empty">Todavía no hay videos.</p>`;
  observeReveals(grid);

  // "Ver todos" apunta al canal de la pestaña activa
  $("videosMore").href = `${CANALES[canal].url}/${longs.length ? "videos" : "shorts"}`;
}

async function showTab(canal) {
  activeCanal = canal;
  document.querySelectorAll(".tab").forEach((t) => {
    const on = t.dataset.canal === canal;
    t.classList.toggle("is-active", on);
    t.setAttribute("aria-selected", on);
  });
  const grid = $("videosGrid");
  grid.classList.add("is-loading");
  const videos = await getVideos(canal);
  if (canal !== activeCanal) return; // el usuario cambió de pestaña mientras cargaba
  grid.classList.remove("is-loading");
  renderGrid(videos, canal, canal === "informes" ? featuredId : null);
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.canal)));

let featuredId = null;
async function loadVideos() {
  $("videosGrid").className = "videos-panel";
  // Destacado: el último video largo de CIOU TV; si todavía no hay, el último video informe
  const [ciou, informes] = await Promise.all([getVideos("ciou"), getVideos("informes")]);
  const latest = ciou.find((v) => v.type !== "short") || informes[0];
  featuredId = latest.id;
  renderFeatured(latest);
  showTab(activeCanal);
}

// ---------- Clima (Open-Meteo, gratis, sin API key) ----------
const WEATHER_CODES = {
  0: ["Despejado", "fa-sun"],
  1: ["Mayormente despejado", "fa-sun"],
  2: ["Parcialmente nublado", "fa-cloud-sun"],
  3: ["Nublado", "fa-cloud"],
  45: ["Niebla", "fa-smog"], 48: ["Niebla", "fa-smog"],
  51: ["Llovizna", "fa-cloud-rain"], 53: ["Llovizna", "fa-cloud-rain"], 55: ["Llovizna", "fa-cloud-rain"],
  61: ["Lluvia leve", "fa-cloud-rain"], 63: ["Lluvia", "fa-cloud-showers-heavy"], 65: ["Lluvia fuerte", "fa-cloud-showers-heavy"],
  71: ["Nieve", "fa-snowflake"], 73: ["Nieve", "fa-snowflake"], 75: ["Nieve", "fa-snowflake"],
  80: ["Chaparrones", "fa-cloud-sun-rain"], 81: ["Chaparrones", "fa-cloud-sun-rain"], 82: ["Chaparrones fuertes", "fa-cloud-showers-heavy"],
  95: ["Tormenta", "fa-cloud-bolt"], 96: ["Tormenta con granizo", "fa-cloud-bolt"], 99: ["Tormenta con granizo", "fa-cloud-bolt"],
};
const NIGHT_ICONS = { "fa-sun": "fa-moon", "fa-cloud-sun": "fa-cloud-moon", "fa-cloud-sun-rain": "fa-cloud-moon-rain" };
function weatherInfo(code, isDay = true) {
  const [desc, icon] = WEATHER_CODES[code] || ["—", "fa-cloud"];
  return [isDay ? desc : desc.replace("Despejado", "Noche despejada"), isDay ? icon : NIGHT_ICONS[icon] || icon];
}

const WIND_DIRS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
const windDir = (deg) => WIND_DIRS[Math.round(deg / 45) % 8];
const round = Math.round;
const hhmm = (iso) => iso.slice(11, 16);
const item = (html, cls = "") => `<span class="wbar__item ${cls}">${html}</span>`;
const WEATHER_REFRESH_MS = 10 * 60 * 1000; // cada 10 minutos, sin recargar la página

async function loadWeather() {
  // Una sola consulta para todas las ciudades
  const url = "https://api.open-meteo.com/v1/forecast"
    + `?latitude=${CITIES.map((c) => c.lat).join(",")}&longitude=${CITIES.map((c) => c.lon).join(",")}`
    + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day"
    + "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max"
    + "&timezone=auto&forecast_days=1";
  try {
    const results = await (await fetch(url)).json();
    const items = results.map(({ current: c, daily: d }, i) => {
      const [desc, icon] = weatherInfo(c.weather_code, c.is_day);
      const rain = d.precipitation_probability_max[0] ?? 0;
      return [
        item(`<span class="wbar__city">${CITIES[i].name}</span> <i class="fa-solid ${icon}"></i> <strong>${round(c.temperature_2m)}°</strong> ${desc}`, "wbar__item--now"),
        item(`Máx <strong>${round(d.temperature_2m_max[0])}°</strong> · Mín ${round(d.temperature_2m_min[0])}°`),
        item(`Sensación <strong>${round(c.apparent_temperature)}°</strong>`),
        item(`<i class="fa-solid fa-droplet"></i> Humedad <strong>${c.relative_humidity_2m}%</strong>`),
        item(`<i class="fa-solid fa-wind"></i> <strong>${round(c.wind_speed_10m)} km/h ${windDir(c.wind_direction_10m)}</strong>`),
        rain >= 10 ? item(`<i class="fa-solid fa-umbrella"></i> Lluvia <strong class="rain">${rain}%</strong>`) : "",
      ].join("");
    }).join("") + item(`Actualizado ${hhmm(results[0].current.time)}`);

    // Se duplica el contenido para que el loop no tenga cortes
    const track = $("wbarItems");
    track.innerHTML = items + items;
    track.style.setProperty("--wbar-dur", `${round(track.scrollWidth / 2 / 45)}s`); // ~45 px por segundo
    // Destello suave para marcar que se actualizó
    const bar = track.parentElement;
    bar.classList.remove("wbar__flash");
    void bar.offsetWidth;
    bar.classList.add("wbar__flash");
  } catch {
    // Si falla un refresco se deja lo último que se mostró
  }
}
loadWeather();
setInterval(loadWeather, WEATHER_REFRESH_MS);
// Al volver a la pestaña después de un rato, refresca enseguida
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (Date.now() - hiddenAt > WEATHER_REFRESH_MS) loadWeather();
});

// ---------- Animaciones al hacer scroll ----------
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-visible");
    revealObserver.unobserve(e.target);
  });
}, { threshold: 0.15 });

function observeReveals(root = document) {
  root.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => revealObserver.observe(el));
}
observeReveals();

loadVideos();

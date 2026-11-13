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
  ciou: { url: "https://www.youtube.com/@ciou-tv", empty: "Todavía no hay videos en el canal de CIOU TV. Mientras tanto, mirá los Video informes." },
  informes: { url: "https://www.youtube.com/@MatiPretto" },
  vivos: { url: "https://www.youtube.com/@ciou-tv", tab: "streams", empty: "Todavía no hay transmisiones. Cuando CIOU TV haga un vivo, va a aparecer acá." },
};
const LIVE_CHECK_MS = 3 * 60 * 1000; // cada cuánto se revisa si CIOU TV está en vivo

// Videos de respaldo: se usan si /api/videos no responde (por ejemplo, en local).
// En Vercel las listas se actualizan solas desde los canales. Solo videos horizontales, sin shorts.
const FALLBACK = {
  ciou: [],
  informes: [
    ["ycVv08X7j5k", "EL PAPA EN CÓRDOBA | VLOG en las calles"],
    ["nJDyA_LBzHQ", "CEMENTERIO SAN JERÓNIMO: Las historias y misterios que esconde Córdoba"],
    ["H975ye68wMA", "¿CÓMO VIVEN LOS JUDÍOS? Su cultura y tradiciones | Charla con el Rabino Marcelo Polakoff"],
    ["o-T7B-emZV8", "MUSULMANES EN ARGENTINA ¿Cómo viven? Conociendo el Islam y su cultura"],
    ["HDshC9efMrs", "¿DE DÓNDE VIENEN LOS GITANOS? Una charla sobre su cultura y tradiciones"],
    ["48j3Gz9zZLw", "Fui a una CONFITERÍA DE 1912 QUE VISITARON GARDEL Y MADONNA 🇦🇷 | La Ideal"],
    ["EgmVaCT-mBc", "¿La mejor feria de Buenos Aires? RECORRÍ SAN TELMO 🇦🇷"],
  ].map(([id, title]) => ({ id, title, type: "video" })),
  vivos: [],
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
const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;

const videoCache = {};
let activeCanal = "ciou";

async function getVideos(canal) {
  if (videoCache[canal]) return videoCache[canal];
  try {
    const res = await fetch(`/api/videos?canal=${canal}`);
    const videos = res.ok ? await res.json() : null;
    if (Array.isArray(videos)) return (videoCache[canal] = videos);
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

const card = (v, i) => `
  <a class="video reveal" style="--d:${(i % 3) * 0.08}s" href="${watchUrl(v.id)}" target="_blank" rel="noopener">
    <div class="video__thumb"><img src="${thumb(v.id)}" alt="" loading="lazy"></div>
    <span class="video__title">${escapeHtml(v.title)}</span>
  </a>`;

function renderGrid(videos, canal) {
  // El video que ya está destacado arriba no se repite (salvo que sea el único)
  const rest = videos.filter((v) => v.id !== featuredId);
  const list = (rest.length ? rest : videos).slice(0, 6);
  const grid = $("videosGrid");
  grid.innerHTML = list.length
    ? `<div class="videos">${list.map(card).join("")}</div>`
    : `<p class="videos__empty">${CANALES[canal].empty || "Todavía no hay videos."}</p>`;
  observeReveals(grid);

  // "Ver todos" apunta al canal de la pestaña activa
  $("videosMore").href = `${CANALES[canal].url}/${CANALES[canal].tab || "videos"}`;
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
  renderGrid(videos, canal);
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.canal)));

let featuredId = null;
let liveId = null;
async function loadVideos() {
  $("videosGrid").className = "videos-panel";
  // Destacado: el último video de CIOU TV; si todavía no hay, el último video informe
  const [ciou, informes] = await Promise.all([getVideos("ciou"), getVideos("informes")]);
  const latestVideo = ciou[0] || informes[0];
  featuredId = latestVideo.id;
  renderFeatured(latestVideo);
  // Mientras CIOU TV no tenga videos, se abre directo en "Video informes"
  showTab(ciou.length ? "ciou" : "informes");
}

// ---------- Vivo ----------
// Si CIOU TV está transmitiendo, aparece un bloque "EN VIVO" arriba de todo
// con el stream ya cargado, y la pestaña "Vivos" muestra un punto rojo
async function checkLive() {
  let live = null;
  try {
    const res = await fetch("/api/live");
    if (res.ok) live = await res.json();
  } catch {
    return; // Sin API (local): no hay vivo
  }
  const nowLive = live?.live ? live.id : null;
  if (nowLive === liveId) return;
  liveId = nowLive;
  document.querySelector(".tab__dot").hidden = !liveId;

  const section = $("live");
  if (liveId) {
    $("liveTitle").textContent = live.title;
    // Arranca solo y sin sonido (los navegadores no permiten autoplay con sonido)
    $("livePlayer").innerHTML = `<iframe src="https://www.youtube.com/embed/${liveId}?autoplay=1&mute=1"
      title="${escapeHtml(live.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    section.hidden = false;
  } else {
    section.hidden = true;
    $("livePlayer").innerHTML = "";
  }
}
checkLive();
setInterval(checkLive, LIVE_CHECK_MS);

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

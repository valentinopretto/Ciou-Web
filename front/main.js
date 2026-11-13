// Ciudad del clima (cambiar coordenadas si hace falta)
const CITY = { name: "Córdoba", lat: -31.4201, lon: -64.1888 };

// Videos de respaldo: se usan si /api/videos no responde (por ejemplo, en local).
// En Vercel la lista se actualiza sola desde el canal.
const FALLBACK_VIDEOS = [
  { id: "ycVv08X7j5k", title: "EL PAPA EN CÓRDOBA | VLOG en las calles" },
  { id: "nJDyA_LBzHQ", title: "CEMENTERIO SAN JERÓNIMO: Las historias y misterios que esconde Córdoba" },
  { id: "H975ye68wMA", title: "¿CÓMO VIVEN LOS JUDÍOS? Su cultura y tradiciones | Charla con el Rabino Marcelo Polakoff" },
  { id: "o-T7B-emZV8", title: "MUSULMANES EN ARGENTINA ¿Cómo viven? Conociendo el Islam y su cultura" },
  { id: "HDshC9efMrs", title: "¿DE DÓNDE VIENEN LOS GITANOS? Una charla sobre su cultura y tradiciones" },
  { id: "48j3Gz9zZLw", title: "Fui a una CONFITERÍA DE 1912 QUE VISITARON GARDEL Y MADONNA 🇦🇷 | La Ideal" },
  { id: "EgmVaCT-mBc", title: "¿La mejor feria de Buenos Aires? RECORRÍ SAN TELMO 🇦🇷" },
];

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

function renderVideos(videos) {
  const [latest, ...rest] = videos;

  // Destacado: muestra la miniatura y carga el reproductor recién al hacer clic
  $("featured").innerHTML = `
    <button class="featured__media" id="featuredPlay" aria-label="Reproducir: ${escapeHtml(latest.title)}">
      <img src="${thumb(latest.id)}" alt="">
      <span class="featured__tag">Último video</span>
      <span class="play"><i class="fa-solid fa-play"></i></span>
    </button>
    <h3>${escapeHtml(latest.title)}</h3>`;
  $("featuredPlay").addEventListener("click", (e) => {
    e.currentTarget.innerHTML = `<iframe src="https://www.youtube.com/embed/${latest.id}?autoplay=1"
      title="${escapeHtml(latest.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }, { once: true });

  $("videosGrid").innerHTML = rest.slice(0, 6).map((v) => `
    <a class="video" href="${watchUrl(v.id)}" target="_blank" rel="noopener">
      <div class="video__thumb"><img src="${thumb(v.id)}" alt="" loading="lazy"></div>
      <span class="video__title">${escapeHtml(v.title)}</span>
    </a>`).join("");
}

async function loadVideos() {
  renderVideos(FALLBACK_VIDEOS);
  try {
    const res = await fetch("/api/videos");
    if (!res.ok) return;
    const videos = await res.json();
    if (Array.isArray(videos) && videos.length > 1) renderVideos(videos);
  } catch {
    // Sin API (local): quedan los de respaldo
  }
}
loadVideos();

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
const weatherInfo = (code) => WEATHER_CODES[code] || ["—", "fa-cloud"];

async function loadWeather() {
  $("wCity").textContent = CITY.name;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${CITY.lat}&longitude=${CITY.lon}`
    + "&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1";
  try {
    const data = await (await fetch(url)).json();
    const [desc, icon] = weatherInfo(data.current.weather_code);
    $("wTemp").textContent = Math.round(data.current.temperature_2m);
    $("wDesc").textContent = desc;
    $("wIcon").className = `fa-solid ${icon}`;
    $("wMax").textContent = Math.round(data.daily.temperature_2m_max[0]);
    $("wMin").textContent = Math.round(data.daily.temperature_2m_min[0]);
  } catch {
    $("wDesc").textContent = "No se pudo cargar el clima";
  }
}
loadWeather();

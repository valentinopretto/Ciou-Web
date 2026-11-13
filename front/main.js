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
const NIGHT_ICONS = { "fa-sun": "fa-moon", "fa-cloud-sun": "fa-cloud-moon", "fa-cloud-sun-rain": "fa-cloud-moon-rain" };
function weatherInfo(code, isDay = true) {
  const [desc, icon] = WEATHER_CODES[code] || ["—", "fa-cloud"];
  return [isDay ? desc : desc.replace("Despejado", "Noche despejada"), isDay ? icon : NIGHT_ICONS[icon] || icon];
}

const WIND_DIRS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
const windDir = (deg) => WIND_DIRS[Math.round(deg / 45) % 8];
const round = Math.round;
const hhmm = (iso) => iso.slice(11, 16);
const setAll = (sel, fn) => document.querySelectorAll(sel).forEach(fn);

async function loadWeather() {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${CITY.lat}&longitude=${CITY.lon}`
    + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day"
    + "&hourly=temperature_2m,weather_code,precipitation_probability,is_day"
    + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max"
    + "&timezone=auto&forecast_days=7";
  try {
    const { current: c, hourly: h, daily: d } = await (await fetch(url)).json();

    // Ahora (también actualiza la píldora del hero)
    const [desc, icon] = weatherInfo(c.weather_code, c.is_day);
    setAll(".js-w-temp", (el) => (el.textContent = round(c.temperature_2m)));
    setAll(".js-w-desc", (el) => (el.textContent = desc));
    setAll(".js-w-icon", (el) => {
      el.classList.remove(...[...el.classList].filter((k) => k.startsWith("fa-") && k !== "fa-solid"));
      el.classList.add(icon);
    });
    $("wFeels").textContent = round(c.apparent_temperature);
    $("wMax").textContent = round(d.temperature_2m_max[0]);
    $("wMin").textContent = round(d.temperature_2m_min[0]);
    $("wHum").textContent = `${c.relative_humidity_2m}%`;
    $("wWind").textContent = `${round(c.wind_speed_10m)} km/h ${windDir(c.wind_direction_10m)}`;
    $("wRain").textContent = `${d.precipitation_probability_max[0] ?? 0}%`;
    $("wUv").textContent = round(d.uv_index_max[0]);
    $("wSunrise").textContent = hhmm(d.sunrise[0]);
    $("wSunset").textContent = hhmm(d.sunset[0]);
    $("wUpdated").textContent = `Actualizado a las ${hhmm(c.time)}`;

    // Próximas 12 horas desde la hora actual
    const start = h.time.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13));
    $("wHours").innerHTML = h.time.slice(start, start + 12).map((t, i) => {
      const k = start + i;
      const [, hIcon] = weatherInfo(h.weather_code[k], h.is_day[k]);
      const rain = h.precipitation_probability[k];
      return `<div class="hour${i === 0 ? " hour--now" : ""}">
        <span class="hour__time">${i === 0 ? "Ahora" : hhmm(t)}</span>
        <i class="fa-solid ${hIcon}"></i>
        <span class="hour__temp">${round(h.temperature_2m[k])}°</span>
        <span class="hour__rain">${rain >= 10 ? `${rain}%` : ""}</span>
      </div>`;
    }).join("");

    // 7 días con barra de mínima a máxima
    const lo = Math.min(...d.temperature_2m_min), hi = Math.max(...d.temperature_2m_max);
    const pct = (t) => ((t - lo) / (hi - lo || 1)) * 100;
    $("wDays").innerHTML = d.time.map((day, i) => {
      const [dDesc, dIcon] = weatherInfo(d.weather_code[i]);
      const name = i === 0 ? "Hoy" : new Date(day + "T12:00").toLocaleDateString("es-AR", { weekday: "long" });
      const rain = d.precipitation_probability_max[i];
      const min = d.temperature_2m_min[i], max = d.temperature_2m_max[i];
      return `<li class="day">
        <span class="day__name">${name}</span>
        <i class="fa-solid ${dIcon}" title="${dDesc}"></i>
        <span class="day__rain">${rain >= 10 ? `<i class="fa-solid fa-droplet"></i> ${rain}%` : ""}</span>
        <span class="day__min">${round(min)}°</span>
        <span class="day__bar"><span style="left:${pct(min)}%; right:${100 - pct(max)}%"></span></span>
        <span class="day__max">${round(max)}°</span>
      </li>`;
    }).join("");
  } catch {
    setAll(".js-w-desc", (el) => (el.textContent = "No se pudo cargar el clima"));
  }
}
loadWeather();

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

  $("videosGrid").innerHTML = rest.slice(0, 6).map((v, i) => `
    <a class="video reveal" style="--d:${(i % 3) * 0.08}s" href="${watchUrl(v.id)}" target="_blank" rel="noopener">
      <div class="video__thumb"><img src="${thumb(v.id)}" alt="" loading="lazy"></div>
      <span class="video__title">${escapeHtml(v.title)}</span>
    </a>`).join("");
  observeReveals($("videosGrid"));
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
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${CITY.lat}&longitude=${CITY.lon}`
    + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day"
    + "&hourly=temperature_2m,weather_code,is_day"
    + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset"
    + "&timezone=auto&forecast_days=5";
  try {
    const { current: c, hourly: h, daily: d } = await (await fetch(url)).json();
    const [desc, icon] = weatherInfo(c.weather_code, c.is_day);

    // Próximas horas: de a 3 horas
    const start = h.time.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13));
    const hours = [3, 6, 9].map((n) => {
      const k = start + n;
      const [, hIcon] = weatherInfo(h.weather_code[k], h.is_day[k]);
      return item(`${hhmm(h.time[k])} <i class="fa-solid ${hIcon}"></i> <strong>${round(h.temperature_2m[k])}°</strong>`);
    });

    const days = d.time.slice(1).map((day, j) => {
      const i = j + 1;
      const [, dIcon] = weatherInfo(d.weather_code[i]);
      const name = new Date(day + "T12:00").toLocaleDateString("es-AR", { weekday: "long" });
      const rain = d.precipitation_probability_max[i];
      return item(`<span style="text-transform:capitalize">${name}</span> <i class="fa-solid ${dIcon}"></i> <strong>${round(d.temperature_2m_max[i])}°</strong> / ${round(d.temperature_2m_min[i])}°${rain >= 30 ? ` <span class="rain"><i class="fa-solid fa-droplet"></i> ${rain}%</span>` : ""}`);
    });

    const items = [
      item(`<i class="fa-solid ${icon}"></i> Ahora <strong>${round(c.temperature_2m)}°</strong> ${desc}`, "wbar__item--now"),
      item(`Sensación <strong>${round(c.apparent_temperature)}°</strong>`),
      item(`Hoy <strong>${round(d.temperature_2m_max[0])}°</strong> / ${round(d.temperature_2m_min[0])}°`),
      item(`<i class="fa-solid fa-droplet"></i> Humedad <strong>${c.relative_humidity_2m}%</strong>`),
      item(`<i class="fa-solid fa-wind"></i> Viento <strong>${round(c.wind_speed_10m)} km/h ${windDir(c.wind_direction_10m)}</strong>`),
      item(`<i class="fa-solid fa-umbrella"></i> Lluvia hoy <strong>${d.precipitation_probability_max[0] ?? 0}%</strong>`),
      ...hours,
      item(`<i class="fa-solid fa-sun"></i> Amanecer <strong>${hhmm(d.sunrise[0])}</strong>`),
      item(`<i class="fa-solid fa-moon"></i> Atardecer <strong>${hhmm(d.sunset[0])}</strong>`),
      ...days,
      item(`Actualizado ${hhmm(c.time)}`),
    ].join("");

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
    const counter = e.target.querySelector(".js-count");
    if (counter) countUp(counter);
  });
}, { threshold: 0.15 });

function observeReveals(root = document) {
  root.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => revealObserver.observe(el));
}
observeReveals();

// Contador de seguidores: de 0 al número final
function countUp(el) {
  const to = Number(el.dataset.to);
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min((t - t0) / 1400, 1);
    el.textContent = round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

loadVideos();

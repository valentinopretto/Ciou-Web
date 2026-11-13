// Ciudad del clima (cambiar coordenadas si hace falta)
const CITY = { name: "Córdoba", lat: -31.4201, lon: -64.1888 };

// Menú mobile
const nav = document.getElementById("nav");
const navToggle = document.getElementById("navToggle");
navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
});
nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

document.getElementById("year").textContent = new Date().getFullYear();

// Clima con Open-Meteo (gratis, sin API key)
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
const $ = (id) => document.getElementById(id);

async function loadWeather() {
  $("wCity").textContent = CITY.name;
  $("wDate").textContent = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "short" });

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${CITY.lat}&longitude=${CITY.lon}`
    + "&current=temperature_2m,weather_code,wind_speed_10m"
    + "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5";
  try {
    const data = await (await fetch(url)).json();
    const [desc, icon] = weatherInfo(data.current.weather_code);
    $("wTemp").textContent = Math.round(data.current.temperature_2m);
    $("wDesc").textContent = desc;
    $("wIcon").className = `fa-solid ${icon} weather__icon`;
    $("wWind").textContent = Math.round(data.current.wind_speed_10m);
    $("wMax").textContent = Math.round(data.daily.temperature_2m_max[0]);
    $("wMin").textContent = Math.round(data.daily.temperature_2m_min[0]);

    $("wDays").innerHTML = data.daily.time.slice(1, 5).map((day, i) => {
      const d = new Date(day + "T12:00");
      const [, dIcon] = weatherInfo(data.daily.weather_code[i + 1]);
      return `<div>
        <span class="d">${d.toLocaleDateString("es-AR", { weekday: "short" })}</span>
        <i class="fa-solid ${dIcon}"></i>
        <span>${Math.round(data.daily.temperature_2m_max[i + 1])}° / ${Math.round(data.daily.temperature_2m_min[i + 1])}°</span>
      </div>`;
    }).join("");
  } catch {
    $("wDesc").textContent = "No se pudo cargar el clima";
  }
}
loadWeather();

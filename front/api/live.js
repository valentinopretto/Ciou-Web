// Función de Vercel: dice si el canal de CIOU TV está transmitiendo en vivo.
// Respuesta: { live: true, id, title } o { live: false }
// Vercel la cachea 2 minutos para no consultar a YouTube en cada visita.
const { fetchHtml } = require("./_youtube");

const LIVE_URL = "https://www.youtube.com/@ciou-tv/live";

module.exports = async (req, res) => {
  try {
    const html = await fetchHtml(LIVE_URL);
    // Si hay un vivo, /live apunta al video y YouTube lo marca como "isLiveNow"
    const id = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/)?.[1];
    const live = Boolean(id) && /"isLiveNow":true/.test(html);
    const title = live ? html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] : null;

    res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=60");
    res.status(200).json(live ? { live, id, title: decodeEntities(title || "En vivo") } : { live: false });
  } catch (err) {
    res.status(502).json({ live: false, error: err.message });
  }
};

function decodeEntities(s) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

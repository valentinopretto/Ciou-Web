// Función de Vercel: devuelve los últimos videos de un canal de YouTube.
// Uso: /api/videos?canal=ciou (por defecto), ?canal=informes o ?canal=vivos
// Lee las páginas públicas del canal y Vercel cachea la respuesta 1 hora,
// así los videos nuevos aparecen solos en la web.
// Solo videos horizontales (los shorts no se muestran). Cada item: { id, title, type: "video" }
const { fetchHtml, initialData, findVideos, selectedTabUrl } = require("./_youtube");

const CHANNELS = {
  ciou: ["https://www.youtube.com/@ciou-tv/videos"],
  informes: ["https://www.youtube.com/@MatiPretto/videos"],
  vivos: ["https://www.youtube.com/@ciou-tv/streams"],
};
const LIMIT = 12;

async function fetchChannelPage(url) {
  const data = initialData(await fetchHtml(url));
  if (!data) return [];
  // Si el canal no tiene esa pestaña, YouTube devuelve otra: se ignora
  const tab = url.slice(url.lastIndexOf("/"));
  if (!(selectedTabUrl(data) || "").endsWith(tab)) return [];
  return findVideos(data);
}

module.exports = async (req, res) => {
  const canal = CHANNELS[req.query?.canal] ? req.query.canal : "ciou";
  try {
    const pages = await Promise.all(CHANNELS[canal].map(fetchChannelPage));
    // Un canal que todavía no subió videos no es un error: devuelve la lista vacía
    const videos = pages.flat().slice(0, LIMIT);

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json(videos);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
};

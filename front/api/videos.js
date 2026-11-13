// Función de Vercel: devuelve los últimos videos del canal de YouTube.
// Lee la página pública del canal y Vercel cachea la respuesta 1 hora,
// así los videos nuevos aparecen solos en la web.
const CHANNEL_URL = "https://www.youtube.com/@MatiPretto/videos";
const LIMIT = 7;

function findVideos(node, out) {
  if (Array.isArray(node)) {
    node.forEach((n) => findVideos(n, out));
  } else if (node && typeof node === "object") {
    const lockup = node.lockupViewModel;
    if (lockup && lockup.contentId) {
      const title = lockup.metadata?.lockupMetadataViewModel?.title?.content;
      if (title && !out.some((v) => v.id === lockup.contentId)) out.push({ id: lockup.contentId, title });
    }
    // Formato anterior de YouTube
    const vr = node.videoRenderer;
    if (vr && vr.videoId) {
      const title = vr.title?.runs?.map((r) => r.text).join("") || vr.title?.simpleText;
      if (title && !out.some((v) => v.id === vr.videoId)) out.push({ id: vr.videoId, title });
    }
    Object.values(node).forEach((n) => findVideos(n, out));
  }
  return out;
}

module.exports = async (req, res) => {
  try {
    const html = await (await fetch(CHANNEL_URL, {
      headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "es-AR,es;q=0.9" },
    })).text();
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    if (!match) throw new Error("No se encontró ytInitialData");

    const videos = findVideos(JSON.parse(match[1]), []).slice(0, LIMIT);
    if (!videos.length) throw new Error("Sin videos");

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json(videos);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
};

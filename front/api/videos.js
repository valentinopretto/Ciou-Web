// Función de Vercel: devuelve los últimos videos de un canal de YouTube.
// Uso: /api/videos?canal=ciou (por defecto) o /api/videos?canal=informes
// Lee las páginas públicas del canal y Vercel cachea la respuesta 1 hora,
// así los videos nuevos aparecen solos en la web.
// Cada item: { id, title, type: "video" | "short" }
const CHANNELS = {
  ciou: ["https://www.youtube.com/@ciou-tv/videos", "https://www.youtube.com/@ciou-tv/shorts"],
  informes: ["https://www.youtube.com/@MatiPretto/videos"],
};
const LIMIT = 12;

function findVideos(node, out) {
  if (Array.isArray(node)) {
    node.forEach((n) => findVideos(n, out));
  } else if (node && typeof node === "object") {
    const add = (id, title, type) => {
      if (id && title && !out.some((v) => v.id === id)) out.push({ id, title, type });
    };
    const lockup = node.lockupViewModel;
    if (lockup && lockup.contentId) {
      add(lockup.contentId, lockup.metadata?.lockupMetadataViewModel?.title?.content, "video");
    }
    // Formato anterior de YouTube
    const vr = node.videoRenderer;
    if (vr && vr.videoId) {
      add(vr.videoId, vr.title?.runs?.map((r) => r.text).join("") || vr.title?.simpleText, "video");
    }
    const short = node.shortsLockupViewModel;
    if (short) {
      add(short.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId, short.overlayMetadata?.primaryText?.content, "short");
    }
    Object.values(node).forEach((n) => findVideos(n, out));
  }
  return out;
}

async function fetchChannelPage(url) {
  const html = await (await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "es-AR,es;q=0.9" },
  })).text();
  const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  return match ? findVideos(JSON.parse(match[1]), []) : [];
}

module.exports = async (req, res) => {
  const urls = CHANNELS[req.query?.canal] || CHANNELS.ciou;
  try {
    const pages = await Promise.all(urls.map(fetchChannelPage));
    // Videos largos primero, después shorts, sin repetidos
    const all = pages.flat().filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i);
    const videos = [...all.filter((v) => v.type === "video"), ...all.filter((v) => v.type === "short")].slice(0, LIMIT);
    if (!videos.length) throw new Error("Sin videos");

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json(videos);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
};

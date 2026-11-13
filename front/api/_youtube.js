// Funciones compartidas para leer páginas públicas de YouTube.
// El "_" del nombre hace que Vercel no lo publique como función.
const HEADERS = { "User-Agent": "Mozilla/5.0", "Accept-Language": "es-AR,es;q=0.9" };

async function fetchHtml(url) {
  return (await fetch(url, { headers: HEADERS })).text();
}

function initialData(html) {
  const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  return match ? JSON.parse(match[1]) : null;
}

// Recorre los datos de la página y junta videos ({ id, title, type: "video" })
function findVideos(node, out = []) {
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
    Object.values(node).forEach((n) => findVideos(n, out));
  }
  return out;
}

// URL de la pestaña que YouTube devolvió realmente (si el canal no tiene
// una pestaña, por ejemplo "En vivo", YouTube devuelve la principal)
function selectedTabUrl(node) {
  if (Array.isArray(node)) {
    for (const n of node) {
      const found = selectedTabUrl(n);
      if (found) return found;
    }
  } else if (node && typeof node === "object") {
    const tab = node.tabRenderer;
    if (tab?.selected) return tab.endpoint?.commandMetadata?.webCommandMetadata?.url || "";
    for (const n of Object.values(node)) {
      const found = selectedTabUrl(n);
      if (found) return found;
    }
  }
  return null;
}

module.exports = { fetchHtml, initialData, findVideos, selectedTabUrl };

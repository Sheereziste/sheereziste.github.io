// Caches only the bundled public exhibition. A new copy waits for previous tabs to close.
const scope = self.registration.scope;
const prefix = "sheereziste:" + scope + ":";
const cacheName = prefix + "20";
const cinematicURLs = ["frame-004-cinematic.webp","frame-004-fullscreen.webp","frame-004-flow-film.webp"].map(path => new URL(path, scope).href);
const files = [
  "index.html",
  "frame-001.html",
  "frame-001.js",
  "frame-001.css",
  "frame-001.config.js",
  "frame-001-thumb.webp",
  "frame-002.config.js",
  "frame-002-thumb.webp",
  "frame-002.html",
  "frame-002.css",
  "frame-002.js",
  "frame-slots.js",
  "frame-studio.js",
  "frame-studio.css",
  "frame-003.html",
  "frame-003.js",
  "frame-003-renderer.js",
  "frame-003.css",
  "frame-003-thumb.webp",
  "frame-003.config.js",
  "frame-004.html",
  "frame-004.js",
  "spring-optics.js",
  "frame-004.css",
  "frame-004-thumb.webp",
  "frame-004-spring.jpg",
  "frame-004-fullscreen.webp",
  "frame-004-flow-film.webp",
  "frame-004.config.js",
  "frame-005.html",
  "autumn-botany.js",
  "woodland.js",
  "forest-materials.js",
  "forest-renderer.js",
  "frame-005.js",
  "frame-005.config.js",
  "frame-005.css",
  "frame-005-thumb.webp",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "gallery.js",
  "gallery.css",
  "river.js",
  "studio-gl.js",
  "mineral-bed.js",
  "river-fish.js",
  "river.css",
  "ink.js",
  "fonts/cormorant-garamond-latin-500-normal.woff2",
  "fonts/cormorant-garamond-latin-500-italic.woff2",
  "fonts/vazirmatn-arabic-400-normal.woff2",
].map((path) => new URL(path, scope).href);
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const responses = await Promise.all(
        files.map(async (url) => {
          const response = await fetch(url, {
            credentials: "omit",
            cache: "no-store",
            redirect: "error",
          });
          const type = response.headers.get("content-type") || "";
          if (
            response.status !== 200 ||
            response.url !== url ||
            /private|no-store/i.test(
              response.headers.get("cache-control") || "",
            ) ||
            (/html/i.test(type) && !url.endsWith("index.html") && !/\/frame-00[1-5]\.html$/.test(url))
          )
            throw Error("Unexpected offline asset");
          if (
            url.endsWith("index.html") &&
            !(await response.clone().text()).includes('id="collection"')
          )
            throw Error("Unexpected document");
          if (url.endsWith("frame-002.html") && !(await response.clone().text()).includes('class="river-studio"')) throw Error("Unexpected studio document");
          const studioMatch=url.match(/\/frame-00([1-5])\.html$/);
          if(studioMatch&&!(await response.clone().text()).includes('data-frame-id="'+studioMatch[1]+'"'))throw Error("Unexpected studio document");
          return response;
        }),
      );
      const cache = await caches.open(cacheName);
      await Promise.all(files.map((url, i) => cache.put(url, responses[i])));
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const target = new URL(req.url);
  target.hash = "";
  const url = target.href === scope ? files[0] : target.href;
  // The optional cinematic plate is cached only after a successful image response.
  // Its absence must not block installation or the archival fallback.
  if (req.method === "GET" && !req.headers.has("authorization") && cinematicURLs.includes(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(req, { cache: "no-cache" });
        if (response.ok && /image\/webp/i.test(response.headers.get("content-type") || "")) {
          await cache.put(url, response.clone());
          return response;
        }
        return (await cache.match(url)) || response;
      } catch (error) {
        const hit = await cache.match(url);
        if (hit) return hit;
        throw error;
      }
    })());
    return;
  }
  if (
    req.method !== "GET" ||
    req.headers.has("authorization") ||
    !files.includes(url)
  )
    return;
  event.respondWith(
    caches
      .open(cacheName)
      .then((cache) => cache.match(url))
      .then((hit) => hit || fetch(req)),
  );
});

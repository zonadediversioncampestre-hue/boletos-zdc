
const CACHE_NAME = "zdc-boletos-v1";

const APP_FILES = [
  "./",
  "./index.html"
];

const QR_LIBRARY =
  "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

// Instalar y guardar los archivos principales
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(APP_FILES);

      // Guardar también la biblioteca que genera los códigos QR
      try {
        const response = await fetch(QR_LIBRARY, {
          mode: "no-cors"
        });
        await cache.put(QR_LIBRARY, response);
      } catch (error) {
        console.log("La biblioteca QR se guardará cuando haya conexión.");
      }
    })
  );

  self.skipWaiting();
});

// Activar la nueva versión
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

// Mostrar los archivos guardados cuando no haya internet
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Biblioteca QR
  if (request.url === QR_LIBRARY) {
    event.respondWith(
      caches.match(QR_LIBRARY).then(cached => {
        return cached || fetch(request);
      })
    );
    return;
  }

  // Archivos de la aplicación
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache =>
              cache.put(request, copy)
            );
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request, { ignoreSearch: true })
          ) || await caches.match("./index.html");
        })
    );
  }
});

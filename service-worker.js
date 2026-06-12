const CACHE_NAME = "parking-v2";

const urlsToCache = [
  "/",
  "/index.html",
  "/login.html",
  "/register.html",
  "/dashboard.html",
  "/admin.html",
  "/search-parking.html",
  "/my-bookings.html",
  "/my-parking.html",
  "/profile.html",
  "/add-parking.html",
  "/app.js",
  "/style.css",

  // ✅ ADD THESE
  "/icon-192.png",
  "/icon-512.png"
];

// INSTALL
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

// ACTIVATE (cleanup old cache)
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    )
  );
});

// FETCH (network-first for dynamic data)
self.addEventListener("fetch", event => {

  event.respondWith(

    fetch(event.request)
      .then(response => {
        return response;
      })
      .catch(() => {
        return caches.match(event.request);
      })

  );

});
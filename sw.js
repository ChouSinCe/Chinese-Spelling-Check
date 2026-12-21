const CACHE = "hanzi-trail-v11";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS.map(function(u){ return new Request(u, {cache: "reload"}); })); }));
  self.skipWaiting();
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function(e){
  if (e.request.method !== "GET") return;
  var isPage = e.request.mode === "navigate" || /\/(index\.html)?$/.test(new URL(e.request.url).pathname);
  if (isPage){
    // Network-first for the page so new builds show up on the next reload;
    // fall back to the cached copy when offline
    e.respondWith(
      fetch(e.request, {cache: "no-cache"}).then(function(res){
        var resClone = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, resClone); });
        return res;
      }).catch(function(){ return caches.match(e.request).then(function(c){ return c || caches.match("./index.html"); }); })
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function(cached){
      return cached || fetch(e.request).then(function(res){
        var resClone = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, resClone); });
        return res;
      }).catch(function(){ return cached; });
    })
  );
});

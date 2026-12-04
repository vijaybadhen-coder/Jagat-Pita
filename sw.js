const CACHE = "grb-launch-v1796353796";

self.addEventListener("install",event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache=>cache.addAll([
        "./index.html",
        "./guru.jpg",
        "./manifest.json",
        "./grb-social.css?v=501",
        "./grb-social.js?v=500",
        "./grb-settings.css?v=600",
        "./grb-settings.js?v=600",
        "./gallery-final.js?v=300",
        "./grb-ultimate.css?v=700",
        "./grb-ultimate.js?v=700"
      ]))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(
        keys.filter(key=>key.startsWith("grb-") && key!==CACHE)
          .map(key=>caches.delete(key))
      ))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",event=>{
  const req = event.request;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);

  if(req.method!=="GET" ||
     url.origin!==self.location.origin ||
     !url.pathname.startsWith(scope.pathname) ||
     req.headers.has("Authorization")) return;

  const path = url.pathname.slice(scope.pathname.length);

  if(!["","index.html","guru.jpg","manifest.json","grb-social.css","grb-social.js","grb-settings.css","grb-settings.js","gallery-final.js","grb-ultimate.css","grb-ultimate.js"].includes(path)){
    return;
  }

  event.respondWith(
    fetch(req).catch(async()=>{
      const cached = await caches.match(req);
      if(cached) return cached;

      if(req.mode==="navigate"){
        const home = await caches.match("./index.html");
        if(home) return home;
      }

      return new Response("Offline",{status:503});
    })
  );
});

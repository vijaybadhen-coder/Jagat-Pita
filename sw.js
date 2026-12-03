const CACHE = "grb-launch-v300";

self.addEventListener("install",event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache=>cache.addAll([
        "./index.html",
        "./guru.jpg",
        "./manifest.json"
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

  if(!["","index.html","guru.jpg","manifest.json"].includes(path)){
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

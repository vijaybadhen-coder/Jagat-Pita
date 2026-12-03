(() => {
  "use strict";

  const keywords = [
    "Guru Ravidas",
    "Guru Ravidass",
    "Sant Ravidas",
    "Satguru Ravidas",
    "Ravidas Maharaj",
    "Shri Guru Ravidas",
    "गुरु रविदास",
    "संत रविदास",
    "गुरु रविदास महाराज",
    "ਗੁਰੂ ਰਵਿਦਾਸ",
    "ਗੁਰੂ ਰਵਿਦਾਸ ਮਹਾਰਾਜ"
  ];

  const library = new Map();
  const imageUrls = new Set();
  const progress = new Map();

  let limit = 40;
  let busy = false;
  let errors = 0;

  function element(tag, text, cls) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function normalize(s) {
    return String(s || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/ravidass/g, "ravidas")
      .replace(/[_-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function clean(s) {
    return new DOMParser()
      .parseFromString(String(s || ""), "text/html")
      .body.textContent.trim();
  }

  function safeURL(s) {
    try {
      const u = new URL(s);
      return u.protocol === "https:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function related(s) {
    return /ravidas|ravidās|रविदास|ਰਵਿਦਾਸ/i.test(
      normalize(s)
    );
  }

  function permitted(s) {
    return /^(public domain|pdm|cc0|cc by(?:-sa)?(?:\s|$)|by|by-sa)$/i
      .test(s.trim()) ||
      /^(public domain|cc0|cc by(?:-sa)?\s+\d)/i
      .test(s.trim());
  }

  function add(item) {
    const title = clean(item.title || "")
      .replace(/^File:/i, "")
      .replace(/\.(jpg|jpeg|png|webp|gif|svg|tiff?)$/i, "");

    const image = safeURL(item.image || item.thumbnail);
    const source = safeURL(item.sourceUrl || item.url);
    const license = clean(item.license || "");

    if (!image || !source || !title) return;
    if (!related(title)) return;
    if (!permitted(license)) return;

    const imageKey = new URL(image);
    imageKey.search = "";
    imageKey.hash = "";

    if (library.has(source) ||
        imageUrls.has(imageKey.href)) return;

    imageUrls.add(imageKey.href);

    library.set(source, {
      title,
      image,
      source,
      license,
      licenseUrl: safeURL(item.licenseUrl),
      artist: clean(item.artist || ""),
      provider: item.provider || "Wikimedia Commons",
      published: String(item.published || "")
    });
  }

  async function json(url) {
    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(), 15000
    );

    try {
      const r = await fetch(url, {
        signal: controller.signal,
        cache: "no-store"
      });

      if (!r.ok)
        throw new Error("HTTP " + r.status);

      return await r.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function saved() {
    const d = await json(
      "./data/photos.json?v=" + Date.now()
    );

    const items = Array.isArray(d)
      ? d : d.items || [];

    items.forEach(item => add({
      ...item,
      provider: "Wikimedia Commons"
    }));
  }

  async function commons(term) {
    const key = "commons:" + term;
    const state = progress.get(key) || {};

    if (state.done) return;

    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: term,
      gsrnamespace: "6",
      gsrlimit: "50",
      prop: "imageinfo",
      iiprop: "url|mime|timestamp|extmetadata",
      iiurlwidth: "640",
      iiextmetadatafilter:
        "Artist|LicenseShortName|LicenseUrl",
      format: "json",
      formatversion: "2",
      origin: "*",
      ...(state.next || {})
    });

    const d = await json(
      "https://commons.wikimedia.org/w/api.php?" +
      params
    );

    if (d.error) throw new Error(d.error.info);

    for (const p of d.query?.pages || []) {
      const i = p.imageinfo?.[0];

      if (!i || !i.mime?.startsWith("image/"))
        continue;

      const m = i.extmetadata || {};

      add({
        title: p.title,
        image: i.thumburl || i.url,
        sourceUrl: i.descriptionurl,
        artist: m.Artist?.value,
        license: m.LicenseShortName?.value,
        licenseUrl: m.LicenseUrl?.value,
        published: i.timestamp,
        provider: "Wikimedia Commons"
      });
    }

    progress.set(key, {
      next: d.continue,
      done: !d.continue
    });
  }

  async function openverse(term) {
    const key = "openverse:" + term;
    const state = progress.get(key) || {
      page: 1
    };

    if (state.done) return;

    const params = new URLSearchParams({
      q: term,
      page: String(state.page),
      page_size: "20",
      license: "cc0,pdm,by,by-sa",
      mature: "false"
    });

    const d = await json(
      "https://api.openverse.org/v1/images/?" +
      params
    );

    for (const p of d.results || []) {
      add({
        title: p.title,
        image: p.thumbnail || p.url,
        sourceUrl: p.foreign_landing_url,
        artist: p.creator,
        license: p.license,
        licenseUrl: p.license_url,
        provider: "Openverse / " +
          String(p.source || "Image library")
      });
    }

    progress.set(key, {
      page: state.page + 1,
      done: !d.results?.length ||
        (d.page_count != null &&
         state.page >= d.page_count)
    });
  }

  function start() {
    const section = document.getElementById("photos");

    if (!section ||
        document.getElementById("grbGlobalGallery"))
      return;

    const style = element("style");

    style.textContent = `
      #photos > :not(#grbGlobalGallery) {
        display:none!important;
      }

      #grbGlobalGallery {
        width:100%;
        box-sizing:border-box;
        padding:16px 4px 120px;
        color:#ffe0a0;
      }

      #grbGlobalGallery h2 {
        color:#ffda91;
        font-size:clamp(28px,7vw,38px);
        margin:10px 0;
      }

      #grbGlobalGallery input {
        width:100%;
        box-sizing:border-box;
        padding:15px;
        border:1px solid #e8bb70;
        border-radius:15px;
        background:#301723;
        color:#fff1cf;
        font-size:16px;
      }

      #grbGlobalGallery button,
      .grb-global-btn {
        border:0;
        border-radius:12px;
        padding:11px 15px;
        background:linear-gradient(
          120deg,#ffdc91,#ff9978
        );
        color:#351323;
        font-weight:700;
        cursor:pointer;
      }

      #grbGlobalGallery button:disabled {
        opacity:.6;
      }

      #grbGlobalGallery [hidden] {
        display:none!important;
      }

      #grbGlobalGrid {
        display:grid;
        grid-template-columns:
          repeat(2,minmax(0,1fr));
        gap:12px;
        margin-top:18px;
      }

      .grb-global-card {
        min-width:0;
        overflow:hidden;
        border:1px solid #815339;
        border-radius:15px;
        background:#391c2b;
      }

      .grb-global-card img {
        display:block;
        width:100%;
        aspect-ratio:1/1;
        object-fit:contain;
        background:#211018;
        cursor:pointer;
      }

      .grb-global-info {
        padding:11px;
        font-size:13px;
        overflow-wrap:anywhere;
      }

      .grb-global-info strong {
        display:block;
        line-height:1.4;
        color:#ffe2a0;
      }

      .grb-global-info p {
        color:#d9b8ad;
        font-size:12px;
        margin:6px 0;
      }

      .grb-global-info a {
        color:#ffda8d;
        display:inline-block;
        margin:6px 8px 6px 0;
      }

      .grb-global-tools {
        display:flex;
        flex-wrap:wrap;
        gap:8px;
        margin:12px 0;
      }

      .grb-global-status {
        margin:14px 0;
        color:#d9b8ad;
        font-size:14px;
      }

      .grb-global-external {
        margin:20px 0;
        padding:14px;
        border:1px solid #815339;
        border-radius:15px;
      }

      .grb-global-external a {
        display:block;
        padding:12px;
        margin:8px 0;
        background:#391c2b;
        border-radius:10px;
        color:#ffda8d;
        text-decoration:none;
      }

      #grbGlobalViewer {
        position:fixed;
        inset:0;
        z-index:2147483647;
        background:#10080e;
        color:#ffe0a0;
        padding:16px;
        box-sizing:border-box;
        overflow:auto;
        display:flex;
        flex-direction:column;
        align-items:center;
        gap:12px;
      }

      #grbGlobalViewer img {
        max-width:100%;
        max-height:70dvh;
        object-fit:contain;
      }

      #grbGlobalViewer a {
        color:#ffda8d;
      }

      @media(min-width:800px) {
        #grbGlobalGrid {
          grid-template-columns:
            repeat(4,minmax(0,1fr));
        }
      }
    `;

    document.head.append(style);

    const root = element("div");
    root.id = "grbGlobalGallery";

    const heading = element("small", "SACRED MOMENTS");
    const title = element("h2", "Divine Gallery");
    const subtitle = element("p", "Guru Ravidas Ji Photos");

    const search = element("input");
    search.placeholder = "Search Guru Ravidas Ji photos...";
    search.setAttribute("aria-label", "Search photos");

    const tools = element("div", "", "grb-global-tools");
    const refresh = element("button", "Refresh Photos");
    const discover = element("button", "Discover More");
    tools.append(refresh, discover);

    const status = element(
      "div", "Loading photos...", "grb-global-status"
    );

    const grid = element("div");
    grid.id = "grbGlobalGrid";

    const more = element("button", "Load More Photos");
    more.hidden = true;

    const external = element(
      "div", "", "grb-global-external"
    );

    root.append(
      heading, title, subtitle, search,
      tools, status, grid, more, external
    );

    section.append(root);

    function link(label, url) {
      const a = element("a", label);
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      return a;
    }

    async function sharePhoto(p) {
      try {
        if (navigator.share) {
          await navigator.share({
            title: p.title,
            url: p.source
          });
        } else {
          await navigator.clipboard.writeText(p.source);
          alert("Photo link copied");
        }
      } catch {}
    }

    function viewer(p) {
      document.getElementById("grbGlobalViewer")?.remove();

      const box = element("div");
      box.id = "grbGlobalViewer";

      const close = element(
        "button", "✕ Close", "grb-global-btn"
      );

      close.onclick = () => box.remove();

      const img = element("img");
      img.src = p.image;
      img.alt = p.title;

      const share = element(
        "button", "Share Photo", "grb-global-btn"
      );

      share.onclick = () => sharePhoto(p);

      box.append(
        close,
        img,
        element("h3", p.title),
        element("p", p.artist || "See original source"),
        element("p", p.license),
        link("Original Source", p.source),
        share
      );

      if (p.licenseUrl)
        box.append(link("License", p.licenseUrl));

      document.body.append(box);
    }

    function renderExternal() {
      external.replaceChildren();

      const q = encodeURIComponent(
        "Guru Ravidas Ji " + search.value.trim()
      );

      external.append(
        element("h3", "Explore More Photos"),
        element("p",
          "Additional photo searches on original websites."
        ),
        link("Google Images",
          "https://www.google.com/search?tbm=isch&q=" + q),
        link("Bing Images",
          "https://www.bing.com/images/search?q=" + q),
        link("Openverse",
          "https://openverse.org/search/image?q=" + q),
        link("Wikimedia Commons",
          "https://commons.wikimedia.org/w/index.php?search=" +
          q + "&title=Special:MediaSearch&type=image"),
        link("Flickr",
          "https://www.flickr.com/search/?text=" + q)
      );
    }

    function render() {
      const query = normalize(search.value)
        .replace(/\b(guru|sant|satguru|ji|photos?|images?)\b/g, "")
        .trim();

      const broad = !query ||
        /^(ravidas|रविदास|गुरु रविदास जी|ਗੁਰੂ ਰਵਿਦਾਸ ਜੀ|ਗੁਰੂ ਰਵਿਦਾਸ)$/
          .test(query);

      const all = [...library.values()]
        .sort((a,b) =>
          b.published.localeCompare(a.published)
        );

      const items = all.filter(p =>
        broad ||
        normalize(p.title + " " + p.artist)
          .includes(query)
      );

      grid.replaceChildren();

      status.textContent =
        items.length + " photos available" +
        (busy ? " · Searching sources..." : "") +
        (errors ? " · Some requests unavailable" : "");

      if (!items.length && !busy)
        status.textContent =
          "No matching photos. Try clearing search.";

      for (const p of items.slice(0, limit)) {
        const card = element(
          "article", "", "grb-global-card"
        );

        const img = element("img");
        img.src = p.image;
        img.alt = p.title;
        img.loading = "lazy";
        img.onclick = () => viewer(p);

        img.onerror = () => {
          img.style.display = "none";
          card.prepend(
            link("Open original photo", p.source)
          );
        };

        const info = element(
          "div", "", "grb-global-info"
        );

        const share = element("button", "Share");
        share.onclick = () => sharePhoto(p);

        info.append(
          element("strong", p.title),
          element("p", p.provider),
          element("p",
            (p.artist || "See source") + " · " + p.license
          ),
          link("Original Source", p.source)
        );

        if (p.licenseUrl)
          info.append(link("License", p.licenseUrl));

        info.append(share);
        card.append(img, info);
        grid.append(card);
      }

      more.hidden = items.length <= limit;
      renderExternal();
    }

    async function update(reset = false) {
      if (busy) return;

      busy = true;
      errors = 0;
      refresh.disabled = true;
      discover.disabled = true;

      if (reset) progress.clear();

      render();

      try {
        await saved();
      } catch {
        errors++;
      }

      render();

      let openverseAvailable = true;

      for (const term of keywords) {
        try {
          await commons(term);
        } catch {
          errors++;
        }

        render();

        if (openverseAvailable) {
          try {
            await openverse(term);
          } catch {
            errors++;
            openverseAvailable = false;
          }
        }

        render();

        await new Promise(r => setTimeout(r, 750));
      }

      busy = false;
      refresh.disabled = false;
      discover.disabled = false;
      render();
    }

    search.addEventListener("input", () => {
      limit = 40;
      render();
    });

    refresh.onclick = () => update(true);

    discover.onclick = () => {
      limit += 40;
      update(false);
    };

    more.onclick = () => {
      limit += 40;
      render();
    };

    update();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

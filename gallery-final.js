(() => {
  "use strict";

  const names = [
    "Ravidas",
    "Ravidass",
    "Guru Ravidas",
    "Sant Ravidas",
    "गुरु रविदास",
    "ਗੁਰੂ ਰਵਿਦਾਸ"
  ];

  const photos = new Map();

  function normalize(value) {
    return String(value || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/ravidass/g, "ravidas")
      .replace(/[_-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function clean(value) {
    const doc = new DOMParser().parseFromString(
      String(value || ""), "text/html"
    );
    return doc.body.textContent.trim();
  }

  function safeUrl(value) {
    try {
      const u = new URL(value);
      return u.protocol === "https:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function addPhoto(item) {
    const image = safeUrl(item.thumbnail || item.image);
    const source = safeUrl(item.url);
    const license = String(item.license || "");

    if (!image || !source) return;

    if (new URL(image).hostname !== "upload.wikimedia.org")
      return;

    if (new URL(source).hostname !== "commons.wikimedia.org")
      return;

    if (!/^(public domain|cc0|cc by(?:-sa)?\s+\d)/i.test(license))
      return;

    const key = source;

    photos.set(key, {
      title: clean(item.title || "Guru Ravidas Ji")
        .replace(/^File:/i, "")
        .replace(/\.(jpg|jpeg|png|webp|gif|svg|tiff?)$/i, ""),
      image,
      source,
      artist: clean(item.artist),
      license,
      licenseUrl: safeUrl(item.licenseUrl),
      published: item.published || ""
    });
  }

  async function getJSON(url) {
    const response = await fetch(url, {
      cache: "no-store"
    });

    if (!response.ok)
      throw new Error("HTTP " + response.status);

    return response.json();
  }

  async function loadSaved() {
    const data = await getJSON(
      "./data/photos.json?v=" + Date.now()
    );

    const items = Array.isArray(data)
      ? data
      : data.items || [];

    items.forEach(addPhoto);
  }

  async function searchCommons(term) {
    let next = {};

    for (let page = 0; page < 4; page++) {
      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: term,
        gsrnamespace: "6",
        gsrlimit: "20",
        prop: "imageinfo",
        iiprop: "url|mime|timestamp|extmetadata",
        iiurlwidth: "640",
        iiextmetadatafilter:
          "Artist|LicenseShortName|LicenseUrl",
        format: "json",
        formatversion: "2",
        origin: "*",
        ...next
      });

      const data = await getJSON(
        "https://commons.wikimedia.org/w/api.php?" + params
      );

      if (data.error)
        throw new Error(data.error.info);

      for (const p of data.query?.pages || []) {
        const info = p.imageinfo?.[0];

        if (!info || !info.mime?.startsWith("image/"))
          continue;

        const meta = info.extmetadata || {};

        addPhoto({
          title: p.title,
          thumbnail: info.thumburl || info.url,
          url: info.descriptionurl,
          artist: meta.Artist?.value,
          license: meta.LicenseShortName?.value,
          licenseUrl: meta.LicenseUrl?.value,
          published: info.timestamp
        });
      }

      if (!data.continue) break;
      next = data.continue;

      await new Promise(r => setTimeout(r, 500));
    }
  }

  function start() {
    const section = document.getElementById("photos");
    if (!section) return;

    if (document.getElementById("grbGalleryFinal"))
      return;

    const style = document.createElement("style");

    style.textContent = `
      #photos > :not(#grbGalleryFinal) {
        display: none !important;
      }

      #grbGalleryFinal {
        width: 100%;
        box-sizing: border-box;
        padding: 18px 4px 110px;
        color: #ffe0a0;
      }

      #grbGalleryFinal h2 {
        font-size: clamp(28px, 7vw, 38px);
        margin: 10px 0;
        color: #ffdb91;
      }

      #grbGalleryFinal input {
        width: 100%;
        box-sizing: border-box;
        padding: 15px;
        border: 1px solid #e8bb70;
        border-radius: 14px;
        background: #301723;
        color: #fff1cf;
        font-size: 16px;
      }

      #grbPhotoGrid {
        display: grid;
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-top: 18px;
      }

      .grb-photo-card {
        overflow: hidden;
        border: 1px solid #815339;
        border-radius: 14px;
        background: #391c2b;
        min-width: 0;
      }

      .grb-photo-card img {
        display: block;
        width: 100%;
        aspect-ratio: 1 / 1;
        object-fit: contain;
        background: #211018;
      }

      .grb-photo-info {
        padding: 10px;
        overflow-wrap: anywhere;
        font-size: 13px;
      }

      .grb-photo-info a {
        display: inline-block;
        color: #ffda8d;
        margin-top: 8px;
      }

      #grbGalleryFinal button {
        padding: 10px 16px;
        margin: 12px 0;
        border: 0;
        border-radius: 12px;
        background: linear-gradient(
          120deg, #ffdc91, #ff9978
        );
        color: #351323;
        font-weight: bold;
      }

      #grbPhotoStatus {
        margin-top: 14px;
        font-size: 14px;
        color: #d9b8ad;
      }

      @media(min-width: 800px) {
        #grbPhotoGrid {
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
        }
      }
    `;

    document.head.append(style);

    const root = document.createElement("div");
    root.id = "grbGalleryFinal";

    root.innerHTML = `
      <small>SACRED MOMENTS</small>
      <h2>Divine Gallery</h2>
      <p>Guru Ravidas Ji Photos</p>
      <input id="grbPhotoSearch"
        placeholder="Search Guru Ravidas Ji photos..."
        autocomplete="off">
      <button id="grbPhotoRefresh">
        Refresh Photos
      </button>
      <div id="grbPhotoStatus">
        Loading photos...
      </div>
      <div id="grbPhotoGrid"></div>
      <button id="grbPhotoMore" hidden>
        Load More Photos
      </button>
    `;

    section.append(root);

    const search = root.querySelector("#grbPhotoSearch");
    const grid = root.querySelector("#grbPhotoGrid");
    const status = root.querySelector("#grbPhotoStatus");
    const refresh = root.querySelector("#grbPhotoRefresh");
    const more = root.querySelector("#grbPhotoMore");

    let limit = 40;
    let busy = false;
    let failed = false;

    function render() {
      const query = normalize(search.value)
        .replace(/\b(guru|sant|satguru|ji|photos?|images?)\b/g, "")
        .trim();

      const all = [...photos.values()]
        .sort((a, b) =>
          b.published.localeCompare(a.published)
        );

      const items = all.filter(p => {
        if (!query || query === "ravidas")
          return true;

        return normalize(
          p.title + " " + p.artist
        ).includes(query);
      });

      grid.replaceChildren();

      status.textContent =
        items.length + " photos available" +
        (busy ? " · Searching..." : "") +
        (failed ? " · Some sources unavailable" : "");

      if (!items.length && !busy)
        status.textContent =
          "No matching photos. Try clearing search or Refresh Photos.";

      for (const p of items.slice(0, limit)) {
        const card = document.createElement("article");
        card.className = "grb-photo-card";

        const imageLink = document.createElement("a");
        imageLink.href = p.source;
        imageLink.target = "_blank";
        imageLink.rel = "noopener noreferrer";

        const img = document.createElement("img");
        img.src = p.image;
        img.alt = p.title;
        img.loading = "lazy";

        img.onerror = () => {
          img.hidden = true;
          const message = document.createElement("p");
          message.textContent = "Open original photo";
          imageLink.append(message);
        };

        imageLink.append(img);

        const info = document.createElement("div");
        info.className = "grb-photo-info";

        const title = document.createElement("strong");
        title.textContent = p.title;

        const credit = document.createElement("p");
        credit.textContent =
          (p.artist || "See source for author") +
          " · " + p.license;

        const source = document.createElement("a");
        source.href = p.source;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        source.textContent = "Original Source";

        info.append(title, credit, source);

        if (p.licenseUrl) {
          const license = document.createElement("a");
          license.href = p.licenseUrl;
          license.target = "_blank";
          license.rel = "noopener noreferrer";
          license.textContent = " · License";
          info.append(license);
        }

        card.append(imageLink, info);
        grid.append(card);
      }

      more.hidden = items.length <= limit;
    }

    async function update() {
      if (busy) return;

      busy = true;
      failed = false;
      refresh.disabled = true;
      render();

      try {
        await loadSaved();
      } catch {
        failed = true;
      }

      render();

      for (const name of names) {
        try {
          await searchCommons(name);
        } catch {
          failed = true;
        }
        render();
      }

      busy = false;
      refresh.disabled = false;
      render();
    }

    search.addEventListener("input", () => {
      limit = 40;
      render();
    });

    refresh.addEventListener("click", update);

    more.addEventListener("click", () => {
      limit += 40;
      render();
    });

    update();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

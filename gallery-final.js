(() => {
  "use strict";

  const start = () => {
    const page = document.getElementById("photos");
    if (!page || page.dataset.galleryReady) return;
    page.dataset.galleryReady = "true";

    const css = document.createElement("style");
    css.textContent = `
      #grb-gallery {
        width:100%;
        color:#ffe3a2;
        padding:12px;
        box-sizing:border-box;
      }
      #grb-gallery * {
        box-sizing:border-box;
      }
      #grb-gallery h2 {
        font-size:26px;
        margin:10px 0;
      }
      #grb-search {
        width:100%;
        padding:14px;
        border:1px solid #cda45c;
        border-radius:15px;
        background:#321b29;
        color:#fff0cb;
        font-size:16px;
        outline:none;
      }
      #grb-chips {
        display:flex;
        gap:8px;
        overflow-x:auto;
        padding:14px 0;
        scrollbar-width:none;
      }
      #grb-gallery button {
        cursor:pointer;
        font:inherit;
      }
      #grb-chips button {
        flex-shrink:0;
        padding:9px 14px;
        border:1px solid #936746;
        border-radius:12px;
        background:#482337;
        color:#ffe3a2;
      }
      #grb-grid {
        columns:2;
        column-gap:9px;
      }
      .grb-photo {
        display:inline-block;
        width:100%;
        margin:0 0 14px;
        break-inside:avoid;
        overflow:hidden;
      }
      .grb-photo img {
        display:block;
        width:100%;
        height:auto;
        border-radius:13px;
        cursor:pointer;
        background:#422536;
      }
      .grb-photo-title {
        font-size:12px;
        line-height:1.4;
        margin:6px 2px 3px;
        overflow-wrap:anywhere;
      }
      .grb-photo a {
        color:#d4b79d;
        font-size:11px;
        text-decoration:none;
        overflow-wrap:anywhere;
      }
      #grb-status {
        text-align:center;
        font-size:13px;
        padding:12px;
      }
      #grb-more {
        display:block;
        width:100%;
        padding:13px;
        margin:12px 0 35px;
        border:0;
        border-radius:12px;
        background:linear-gradient(120deg,#ffdc91,#f18b98);
        color:#321526;
        font-weight:bold;
      }
      #grb-preview {
        position:fixed;
        inset:0;
        z-index:2147483647;
        background:rgba(0,0,0,.96);
        display:none;
        align-items:center;
        justify-content:center;
        flex-direction:column;
        padding:20px;
        gap:12px;
        color:#fff;
      }
      #grb-preview img {
        max-width:100%;
        max-height:72vh;
        object-fit:contain;
      }
      #grb-preview a {
        color:#ffe3a2;
      }
      #grb-close {
        position:absolute;
        top:20px;
        right:20px;
        background:#333;
        color:white;
        border:0;
        border-radius:50%;
        width:44px;
        height:44px;
        font-size:25px;
      }
      @media(min-width:600px) {
        #grb-grid {columns:3}
      }
      @media(min-width:1000px) {
        #grb-grid {columns:4}
      }
    `;
    document.head.append(css);

    page.innerHTML = `
      <div id="grb-gallery">
        <h2>Divine Gallery</h2>
        <input id="grb-search"
          placeholder="Search Guru Ravidas Ji Photos..."
          autocomplete="off">
        <div id="grb-chips"></div>
        <div id="grb-grid"></div>
        <div id="grb-status" aria-live="polite"></div>
        <button id="grb-more">Load More Photos</button>
      </div>
    `;

    const preview = document.createElement("div");
    preview.id = "grb-preview";
    preview.innerHTML = `
      <button id="grb-close" aria-label="Close">×</button>
      <img alt="Photo preview">
      <div id="grb-preview-title"></div>
      <a target="_blank" rel="noopener noreferrer">
        Original Website
      </a>
    `;
    document.body.append(preview);

    const $ = id => document.getElementById(id);
    const grid = $("grb-grid");
    const status = $("grb-status");
    const input = $("grb-search");
    const more = $("grb-more");

    $("grb-close").onclick = () => {
      preview.style.display = "none";
      preview.querySelector("img").removeAttribute("src");
    };

    let seen = new Set();
    let continuation = null;
    let busy = false;
    let finished = false;
    let generation = 0;
    let query = "Guru Ravidas";
    let timer;

    function safeURL(value) {
      try {
        const url = new URL(value, location.href);
        return url.protocol === "https:" ||
          url.protocol === "http:" ? url.href : "";
      } catch {
        return "";
      }
    }

    function clean(value) {
      return String(value || "")
        .replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .trim();
    }

    function add(item) {
      const image = safeURL(item.thumbnail);
      const source = safeURL(item.url);
      if (!image || !source || seen.has(source)) return;

      seen.add(source);

      const card = document.createElement("article");
      card.className = "grb-photo";

      const img = document.createElement("img");
      img.src = image;
      img.alt = clean(item.title);
      img.loading = "lazy";
      img.decoding = "async";

      img.onerror = () => {
        card.remove();
        seen.delete(source);
        status.textContent =
          grid.children.length + " Photos";
      };

      const title = document.createElement("div");
      title.className = "grb-photo-title";
      title.textContent = clean(item.title)
        .replace(/\.(jpg|jpeg|png|webp)$/i, "");

      const link = document.createElement("a");
      link.href = source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = item.source || "Original Source";

      const credit = document.createElement("div");
      credit.className = "grb-photo-title";
      credit.textContent = [
        clean(item.artist),
        clean(item.license)
      ].filter(Boolean).join(" · ");

      const license = document.createElement("a");
      const licenseURL = item.licenseUrl
        ? safeURL(item.licenseUrl) : "";

      if (licenseURL) {
        license.href = licenseURL;
        license.target = "_blank";
        license.rel = "noopener noreferrer";
        license.textContent = "View License";
      }

      img.onclick = () => {
        preview.querySelector("img").src = image;
        $("grb-preview-title").textContent =
          title.textContent;
        preview.querySelector("a").href = source;
        preview.style.display = "flex";
      };

      card.append(img, title, link, credit);
      if (licenseURL) card.append(license);
      grid.append(card);
    }

    async function localPhotos(token) {
      try {
        const response = await fetch(
          "data/photos.json?v=" + Date.now()
        );
        if (!response.ok) return;

        const data = await response.json();
        if (token !== generation) return;

        const items = Array.isArray(data)
          ? data : data.items || [];

        items.filter(item =>
          /ravidas|ravidass|raidas|रविदास|ਰਵਿਦਾਸ/i
            .test(item.title || "")
        ).forEach(add);
      } catch {}
    }

    async function loadMore() {
      if (busy || finished) return;

      const token = generation;
      busy = true;
      more.disabled = true;
      status.textContent = "Loading photos...";

      try {
        const params = new URLSearchParams({
          action:"query",
          generator:"search",
          gsrsearch:query,
          gsrnamespace:"6",
          gsrlimit:"40",
          prop:"imageinfo",
          iiprop:"url|mime|extmetadata",
          iiurlwidth:"600",
          format:"json",
          origin:"*"
        });

        if (continuation) {
          Object.entries(continuation)
            .forEach(([k,v]) => params.set(k,v));
        }

        const response = await fetch(
          "https://commons.wikimedia.org/w/api.php?" +
          params
        );

        if (!response.ok) throw new Error("HTTP error");

        const data = await response.json();
        if (token !== generation) return;
        if (data.error) throw new Error("API error");

        const pages = Object.values(
          data.query?.pages || {}
        );

        for (const p of pages) {
          const info = p.imageinfo?.[0];
          if (!info || !info.mime?.startsWith("image/"))
            continue;

          const meta = info.extmetadata || {};
          const license =
            meta.LicenseShortName?.value || "";

          if (!/^(CC BY|CC0|Public domain)/i.test(license))
            continue;

          add({
            title:p.title.replace(/^File:/,""),
            thumbnail:info.thumburl || info.url,
            url:info.descriptionurl,
            source:"Wikimedia Commons",
            artist:meta.Artist?.value || "",
            license,
            licenseUrl:meta.LicenseUrl?.value || ""
          });
        }

        continuation = data.continue || null;
        finished = !continuation;

        status.textContent =
          grid.children.length + " Photos" +
          (finished ? " · All available results" : "");

      } catch {
        if (token === generation) {
          status.textContent =
            "Photo source unavailable. Tap Load More to retry.";
        }
      } finally {
        if (token === generation) {
          busy = false;
          more.disabled = false;
          more.hidden = finished;
        }
      }
    }

    async function search(value) {
      generation++;
      const token = generation;
      query = value.trim() || "Guru Ravidas";

      if (!/ravidas|ravidass|raidas|रविदास|ਰਵਿਦਾਸ/i.test(query))
        query = "Guru Ravidas " + query;

      grid.replaceChildren();
      seen.clear();
      continuation = null;
      busy = false;
      finished = false;
      more.hidden = false;

      if (query === "Guru Ravidas") {
        await localPhotos(token);
      }

      if (token === generation) loadMore();
    }

    const categories = [
      ["All","Guru Ravidas"],
      ["Maharaj","Guru Ravidas Maharaj"],
      ["Wallpaper","Guru Ravidas wallpaper"],
      ["Portrait","Guru Ravidas painting"],
      ["Jayanti","Guru Ravidas Jayanti"],
      ["Mandir","Guru Ravidas temple"],
      ["ਸਤਿਗੁਰੂ ਰਵਿਦਾਸ","ਗੁਰੂ ਰਵਿਦਾਸ"],
      ["संत रविदास","संत रविदास"]
    ];

    categories.forEach(([label,value]) => {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = () => {
        clearTimeout(timer);
        input.value = value;
        search(value);
      };
      $("grb-chips").append(button);
    });

    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => search(input.value), 650);
    });

    more.onclick = loadMore;

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting &&
            page.getClientRects().length &&
            grid.children.length &&
            !finished && !busy) {
          loadMore();
        }
      }, {rootMargin:"200px"});
      observer.observe(more);
    }

    search("Guru Ravidas");
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

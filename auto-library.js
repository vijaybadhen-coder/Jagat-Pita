(() => {
  "use strict";

  const TYPES = {
    music: "🎧 Gurbani Music",
    videos: "🎬 Gurbani Videos",
    photos: "🖼️ Divine Gallery"
  };

  const FAV_KEY = "grb-media-favourites-v3";

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function safe(value, hosts) {
    try {
      const u = new URL(value);
      return u.protocol === "https:" &&
        hosts.includes(u.hostname) ? u.href : null;
    } catch {
      return null;
    }
  }

  function favourites() {
    try {
      const value = JSON.parse(
        localStorage.getItem(FAV_KEY) || "[]"
      );
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function toggleFav(id) {
    let list = favourites();

    list = list.includes(id)
      ? list.filter(x => x !== id)
      : [...list, id];

    localStorage.setItem(FAV_KEY, JSON.stringify(list));
    return list.includes(id);
  }

  function button(text, action) {
    const b = el("button", text);
    b.type = "button";
    b.addEventListener("click", action);
    return b;
  }

  function sourceLink(text, url) {
    const a = el("a", text);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  function count(n) {
    return new Intl.NumberFormat("en", {
      notation: "compact"
    }).format(Number(n) || 0);
  }

  function date(value) {
    const d = new Date(value);
    return value && !Number.isNaN(d.getTime())
      ? d.toLocaleDateString()
      : "";
  }

  function closePlayer() {
    document.querySelectorAll(".grb-media-modal")
      .forEach(node => node.remove());
  }

  function openPlayer(item, photo) {
    closePlayer();

    const modal = el("div", null, "grb-media-modal");
    const inner = el("div", null, "grb-media-modal-inner");

    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", item.title || "Media");

    const close = button("✕ Close", closePlayer);
    close.className = "grb-media-close";

    inner.append(close);

    if (photo) {
      const url = safe(item.thumbnail, [
        "upload.wikimedia.org"
      ]);

      if (!url) return;

      const img = el("img");
      img.src = url;
      img.alt = item.title || "";
      inner.append(img);
    } else {
      if (!/^[A-Za-z0-9_-]{11}$/.test(item.id)) return;

      const frame = el("iframe");
      frame.src =
        "https://www.youtube-nocookie.com/embed/" +
        item.id;

      frame.title = item.title || "YouTube video";
      frame.allowFullscreen = true;
      frame.allow =
        "encrypted-media; picture-in-picture; fullscreen";

      frame.referrerPolicy =
        "strict-origin-when-cross-origin";

      inner.append(frame);
    }

    inner.append(el("h3", item.title));

    modal.append(inner);

    modal.addEventListener("click", event => {
      if (event.target === modal) closePlayer();
    });

    document.body.append(modal);
    close.focus();
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closePlayer();
  });

  async function share(item, url) {
    try {
      if (navigator.share) {
        await navigator.share({
          title: item.title,
          url
        });
      } else {
        await navigator.clipboard.writeText(url);
        alert("Link copied");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        alert("Share unavailable");
      }
    }
  }

  async function load(type) {
    const section = document.getElementById(type);

    if (!section || section.querySelector(".grb-media")) {
      return;
    }

    const photo = type === "photos";
    const root = el("div", null, "grb-media");

    const title = el("h2", TYPES[type]);
    const status = el("p", "Loading...", "grb-media-meta");

    const search = el("input", null, "grb-media-search");
    search.type = "search";
    search.placeholder = "Search " + type + "...";

    const tabs = el("div", null, "grb-media-tabs");

    const list = el(
      "div", null, photo ? "grb-photo-grid" : ""
    );

    const more = button("Load more", () => {
      limit += 24;
      render();
    });

    let mode = "Latest";
    let items = [];
    let limit = 24;

    root.append(title, status, search, tabs, list, more);
    section.append(root);

    const modes = photo
      ? ["Latest", "Oldest", "Favourites"]
      : ["Latest", "Popular", "Oldest", "Favourites"];

    modes.forEach(name => {
      const tab = button(name, () => {
        mode = name;
        limit = 24;

        tabs.querySelectorAll("button").forEach(b => {
          b.classList.toggle("selected", b === tab);
        });

        render();
      });

      if (name === mode) tab.classList.add("selected");
      tabs.append(tab);
    });

    function render() {
      list.replaceChildren();

      const q = search.value.trim().toLowerCase();
      const fav = favourites();

      let filtered = items.filter(item => {
        const text = [
          item.title,
          item.channel,
          item.artist
        ].join(" ").toLowerCase();

        return text.includes(q);
      });

      if (mode === "Favourites") {
        filtered = filtered.filter(item =>
          fav.includes(type + ":" + item.id)
        );
      }

      filtered.sort((a, b) => {
        if (mode === "Popular") {
          return Number(b.views || 0) -
            Number(a.views || 0);
        }

        const first = String(a.published || "");
        const second = String(b.published || "");

        return mode === "Oldest"
          ? first.localeCompare(second)
          : second.localeCompare(first);
      });

      more.hidden = filtered.length <= limit;

      if (!filtered.length) {
        list.append(el("p", "No content found"));
        return;
      }

      for (const item of filtered.slice(0, limit)) {
        const url = safe(item.url, photo
          ? ["commons.wikimedia.org"]
          : ["www.youtube.com"]
        );

        if (!url) continue;

        const card = el("div", null,
          photo ? "grb-photo-card" : "grb-media-row"
        );

        const thumb = button("", () =>
          openPlayer(item, photo)
        );

        thumb.className = "grb-media-thumb";
        thumb.setAttribute("aria-label", item.title || "Open");

        const imageUrl = safe(item.thumbnail, photo
          ? ["upload.wikimedia.org"]
          : ["i.ytimg.com"]
        );

        if (imageUrl) {
          const img = el("img");
          img.src = imageUrl;
          img.alt = item.title || "";
          img.loading = "lazy";
          thumb.append(img);
        } else {
          thumb.textContent = "Open media";
        }

        if (!photo && item.duration) {
          thumb.append(
            el("span", item.duration, "grb-duration")
          );
        }

        const info = el("div");

        info.append(
          el("h3", item.title, "grb-media-title")
        );

        if (photo) {
          info.append(
            el("p", item.artist || "", "grb-media-meta"),
            el("p", item.license || "", "grb-media-meta")
          );

          const license = safe(item.licenseUrl, [
            "creativecommons.org"
          ]);

          if (license) {
            info.append(sourceLink("License", license));
          }
        } else {
          info.append(
            el("div", item.channel, "grb-media-meta"),
            el("div",
              count(item.views) + " views • " +
              date(item.published),
              "grb-media-meta"
            )
          );
        }

        const actions = el(
          "div", null, "grb-media-actions"
        );

        const id = type + ":" + item.id;

        const favourite = button(
          fav.includes(id) ? "♥ Saved" : "♡ Save",
          () => {
            try {
              const saved = toggleFav(id);

              favourite.textContent = saved
                ? "♥ Saved" : "♡ Save";

              if (mode === "Favourites") render();
            } catch {
              alert("Unable to save favourite");
            }
          }
        );

        actions.append(
          favourite,
          button("Share", () => share(item, url))
        );

        info.append(actions);
        info.append(sourceLink(
          photo ? "Original photo" : "Watch on YouTube",
          url
        ));

        card.append(thumb, info);
        list.append(card);
      }
    }

    search.addEventListener("input", () => {
      limit = 24;
      render();
    });

    try {
      const response = await fetch(
        "./data/" + type + ".json",
        {cache: "no-store"}
      );

      if (!response.ok) throw new Error("Unavailable");

      const data = await response.json();

      items = Array.isArray(data.items)
        ? data.items : [];

      status.textContent =
        items.length + " items • " +
        (data.updated
          ? "Updated " + new Date(data.updated).toLocaleString()
          : "Waiting for first sync");

      render();

    } catch {
      status.textContent =
        "Library temporarily unavailable. Refresh later.";

      more.hidden = true;
    }
  }

  function start() {
    Object.keys(TYPES).forEach(load);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

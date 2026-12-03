(() => {
  "use strict";

  const sections = {
    music: "🎧 Latest Shabad & Music",
    videos: "🎬 Latest Videos",
    photos: "🖼️ Latest Photos"
  };

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function safeUrl(value, hosts) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" &&
        hosts.includes(url.hostname) ? url.href : null;
    } catch {
      return null;
    }
  }

  function link(text, url) {
    const a = element("a", text);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  const style = element("style");
  style.textContent = `
    .auto-library {
      margin: 24px 0;
      padding: 14px;
      border: 1px solid #b89542;
      border-radius: 18px;
    }
    .auto-grid {
      display: grid;
      grid-template-columns:
        repeat(auto-fit,minmax(min(100%,220px),1fr));
      gap: 14px;
    }
    .auto-card {
      background: #19140c;
      color: #e8bd58;
      padding: 12px;
      border-radius: 14px;
      overflow-wrap: anywhere;
    }
    .auto-card img {
      width: 100%;
      aspect-ratio: 16/9;
      object-fit: contain;
      border-radius: 10px;
    }
    .auto-card iframe {
      width: 100%;
      aspect-ratio: 16/9;
      border: 0;
    }
    .auto-card a {
      color: #e8bd58;
      display: block;
      margin-top: 8px;
    }
    .auto-library input {
      width: 100%;
      margin: 12px 0;
      padding: 12px;
    }
    .auto-card button {
      margin: 10px 0;
      padding: 10px;
      cursor: pointer;
    }
    .auto-status {
      font-size: 12px;
      opacity: .8;
    }
  `;
  document.head.append(style);

  async function load(type) {
    const section = document.getElementById(type);
    if (!section) return;

    const box = element("div");
    box.className = "auto-library";

    const heading = element("h2", sections[type]);
    const status = element("p", "Loading automatic library...");
    status.className = "auto-status";

    const search = element("input");
    search.type = "search";
    search.placeholder = "Search " + type + "...";

    const grid = element("div");
    grid.className = "auto-grid";

    box.append(heading, status, search, grid);
    section.append(box);

    try {
      const response = await fetch(
        "./data/" + type + ".json",
        {cache: "no-store"}
      );

      if (!response.ok) throw new Error("Unavailable");

      const data = await response.json();
      const items = Array.isArray(data.items)
        ? data.items : [];

      status.textContent = "Last sync: " +
        new Date(data.updated).toLocaleString();

      function render() {
        grid.replaceChildren();

        const query = search.value.toLowerCase();

        const filtered = items.filter(item =>
          String(item.title || "").toLowerCase().includes(query)
        );

        if (!filtered.length) {
          grid.append(element("p", "No matching content"));
          return;
        }

        for (const item of filtered) {
          const photo = type === "photos";

          const source = safeUrl(item.url, photo
            ? ["commons.wikimedia.org"]
            : ["www.youtube.com"]);

          if (!source) continue;

          const card = element("div");
          card.className = "auto-card";

          const thumbnail = safeUrl(item.thumbnail, photo
            ? ["upload.wikimedia.org"]
            : ["i.ytimg.com"]);

          if (thumbnail) {
            const img = element("img");
            img.src = thumbnail;
            img.alt = item.title || "";
            img.loading = "lazy";
            card.append(img);
          }

          card.append(element("h3", item.title));

          if (photo) {
            card.append(element("p", item.artist || ""));
            card.append(element("p", item.license || ""));

            const license = safeUrl(item.licenseUrl, [
              "creativecommons.org"
            ]);

            if (license) {
              card.append(link("License details", license));
            }
          } else {
            card.append(element("p", item.channel));

            if (/^[A-Za-z0-9_-]{11}$/.test(item.id)) {
              const play = element("button", "▶ Play");

              play.onclick = () => {
                document.querySelectorAll(
                  ".auto-card iframe"
                ).forEach(frame => frame.remove());

                const frame = element("iframe");

                frame.src =
                  "https://www.youtube-nocookie.com/embed/" +
                  item.id;

                frame.title = item.title;
                frame.allowFullscreen = true;
                frame.referrerPolicy =
                  "strict-origin-when-cross-origin";

                card.append(frame);
              };

              card.append(play);
            }
          }

          card.append(link("Original Source", source));

          const share = element("button", "Share");

          share.onclick = async () => {
            try {
              if (navigator.share) {
                await navigator.share({
                  title: item.title,
                  url: source
                });
              } else {
                await navigator.clipboard.writeText(source);
                share.textContent = "Link copied!";
              }
            } catch {
              share.textContent = "Share unavailable";
            }
          };

          card.append(share);
          grid.append(card);
        }
      }

      search.addEventListener("input", render);
      render();

    } catch {
      status.textContent =
        "Automatic library is not available yet.";
    }
  }

  function start() {
    Object.keys(sections).forEach(load);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

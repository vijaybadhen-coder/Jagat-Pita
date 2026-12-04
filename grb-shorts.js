
(() => {
  "use strict";

  const KEY = "grb-shorts-preferences";
  let prefs = {};

  try {
    prefs = JSON.parse(
      localStorage.getItem(KEY) || "{}"
    );
  } catch {}

  let autoplay = prefs.autoplay !== false;
  let muted = true;
  let active = null;
  let player = null;
  let apiPromise = null;
  let track;
  let root;
  let home;
  let timer;
  let generation = 0;

  function savePrefs() {
    try {
      localStorage.setItem(
        KEY, JSON.stringify(prefs)
      );
    } catch {}
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function videoId(item) {
    const direct = item.videoId ||
      item.youtubeId ||
      (typeof item.id === "object"
        ? item.id.videoId : item.id);

    if (/^[\w-]{11}$/.test(direct || "")) {
      return direct;
    }

    try {
      const u = new URL(
        item.url || item.link || item.embedUrl
      );

      const host = u.hostname.toLowerCase();

      if (host === "youtu.be") {
        return u.pathname.split("/")[1];
      }

      if (
        host === "youtube.com" ||
        host.endsWith(".youtube.com") ||
        host === "youtube-nocookie.com" ||
        host.endsWith(".youtube-nocookie.com")
      ) {
        return u.searchParams.get("v") ||
          u.pathname.match(
            /\/(?:shorts|embed)\/([\w-]{11})/
          )?.[1];
      }
    } catch {}

    return null;
  }

  function durationSeconds(value) {
    if (typeof value === "number") return value;

    const s = String(value || "");

    if (/^\d+$/.test(s)) return Number(s);

    if (/^\d+(?::\d+){1,2}$/.test(s)) {
      return s.split(":").reduce(
        (n, v) => n * 60 + Number(v), 0
      );
    }

    const m = s.match(
      /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/
    );

    if (!m) return Infinity;

    return Number(m[1] || 0) * 3600 +
      Number(m[2] || 0) * 60 +
      Number(m[3] || 0);
  }

  function isShort(item) {
    const text = [
      item.title,
      item.url,
      item.link,
      item.type
    ].join(" ");

    const seconds = durationSeconds(
      item.durationSeconds ??
      item.duration ??
      item.contentDetails?.duration
    );

    if (Number.isFinite(seconds) && seconds > 180) {
      return false;
    }

    return item.isShort === true ||
      /\/shorts\/|#shorts\b|\bshorts\b/i.test(text);
  }

  function youtubeAPI() {
    if (window.YT?.Player) {
      return Promise.resolve(window.YT);
    }

    if (apiPromise) return apiPromise;

    apiPromise = new Promise((resolve, reject) => {
      let attempts = 0;

      if (!document.querySelector(
        'script[src*="youtube.com/iframe_api"]'
      )) {
        const s = document.createElement("script");
        s.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(s);
      }

      const check = setInterval(() => {
        if (window.YT?.Player) {
          clearInterval(check);
          resolve(window.YT);
        } else if (++attempts > 100) {
          clearInterval(check);
          apiPromise = null;
          reject(new Error("YouTube unavailable"));
        }
      }, 200);
    });

    return apiPromise;
  }

  function stop() {
    generation++;

    try {
      player?.destroy();
    } catch {}

    player = null;

    if (active) {
      active.querySelector(".grb-reel-player,iframe")?.remove();
      active.classList.remove("grb-playing");
    }

    active = null;
  }

  async function play(card, manual = false) {
    if ((!autoplay && !manual) || document.hidden) {
      return;
    }

    if (active === card) return;
    if (!manual && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    stop();

    active = card;
    const current = generation;
    const id = card.dataset.videoId;

    try {
      const YT = await youtubeAPI();

      if (
        current !== generation ||
        active !== card ||
        document.hidden
      ) return;

      card.classList.add("grb-playing");
      const holder = el("div", "grb-reel-player");
      card.insertBefore(
        holder,
        card.querySelector(".grb-reel-caption")
      );

      player = new YT.Player(holder, {
        videoId: id,
        playerVars: {
          autoplay: 1,
          mute: 1,
          playsinline: 1,
          controls: 1,
          loop: 1,
          playlist: id,
          rel: 0,
          origin: location.origin
        },

        events: {
          onReady(event) {
            if (current !== generation) return;

            if (muted) event.target.mute();
            else event.target.unMute();

            event.target.playVideo();
          },

          onStateChange(event) {
            if (
              current === generation &&
              event.data === YT.PlayerState.ENDED
            ) {
              event.target.seekTo(0);
              event.target.playVideo();
            }
          },

          onError() {
            if (current !== generation) return;
            card.dataset.failed = "true";
            stop();
            chooseVisible();
          }
        }
      });

    } catch {
      if (current === generation) stop();
    }
  }

  function visibleArea(node) {
    const r = node.getBoundingClientRect();
    const t = track.getBoundingClientRect();

    const w = Math.max(0,
      Math.min(r.right, t.right, innerWidth) -
      Math.max(r.left, t.left, 0)
    );

    const h = Math.max(0,
      Math.min(r.bottom, innerHeight) -
      Math.max(r.top, document.getElementById("grb-social-header")?.getBoundingClientRect().bottom || 0)
    );

    return (w * h) /
      Math.max(1, r.width * r.height);
  }

  function chooseVisible() {
    if (
      !autoplay ||
      document.hidden ||
      document.querySelector("dialog[open]") ||
      !root?.getClientRects().length ||
      !home?.getClientRects().length
    ) {
      stop();
      return;
    }

    const cards = [...track.children].filter(
      c => c.dataset.videoId &&
        c.dataset.failed !== "true"
    );

    cards.sort(
      (a,b) => visibleArea(b) - visibleArea(a)
    );

    if (cards[0] && visibleArea(cards[0]) >= .6) {
      play(cards[0]);
    } else {
      stop();
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(chooseVisible, 200);
  }

  function action(parent, text, title, fn) {
    const b = el("button", "", text);
    b.type = "button";
    b.title = title;
    b.setAttribute("aria-label", title);

    b.addEventListener("click", e => {
      e.stopPropagation();
      fn(b);
    });

    parent.appendChild(b);
    return b;
  }

  function createCard(item, id) {
    const card = el("article", "grb-reel");
    card.dataset.videoId = id;

    const img = el("img");
    img.src =
      "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    img.loading = "lazy";
    img.alt = item.title || "Guru Ravidas Shorts";

    const caption = el(
      "div",
      "grb-reel-caption",
      item.title || "जय गुरु रविदास जी"
    );

    const actions = el("div", "grb-reel-actions");

    card.append(img, caption, actions);

    action(actions, "▶", "Play", () => {
      delete card.dataset.failed;
      play(card, true);
    });

    action(actions, "🔇", "Sound", b => {
      muted = !muted;

      if (active === card && player) {
        if (muted) player.mute?.();
        else player.unMute?.();
      } else {
        play(card, true);
      }

      b.textContent = muted ? "🔇" : "🔊";
    });

    const saved = prefs.saved || [];

    action(
      actions,
      saved.includes(id) ? "★" : "☆",
      "Save Short",
      b => {
        const list = new Set(prefs.saved || []);

        if (list.has(id)) list.delete(id);
        else list.add(id);

        prefs.saved = [...list];
        savePrefs();

        b.textContent = list.has(id) ? "★" : "☆";
      }
    );

    action(actions, "♡", "Like", b => {
      const list = new Set(prefs.liked || []);

      if (list.has(id)) list.delete(id);
      else list.add(id);

      prefs.liked = [...list];
      savePrefs();

      b.textContent = list.has(id) ? "♥" : "♡";
    });

    action(actions, "↗", "Share", async () => {
      const url = "https://www.youtube.com/watch?v=" + id;

      try {
        if (navigator.share) {
          await navigator.share({
            title: item.title,
            url
          });
        } else {
          await navigator.clipboard.writeText(url);
        }
      } catch {}
    });

    action(actions, "⛶", "Fullscreen", () => {
      if (card.requestFullscreen) {
        card.requestFullscreen().catch(() => {});
      } else {
        window.open(
          "https://www.youtube.com/watch?v=" + id,
          "_blank",
          "noopener"
        );
      }
    });

    return card;
  }

  async function loadVideos() {
    const results = await Promise.allSettled(
      ["data/videos.json", "data/music.json"]
        .map(async path => {
          const r = await fetch(path, {
            cache: "no-store"
          });

          if (!r.ok) throw new Error("Unavailable");

          const data = await r.json();

          return Array.isArray(data)
            ? data
            : data.items || data.videos || [];
        })
    );

    const items = results.flatMap(r =>
      r.status === "fulfilled" ? r.value : []
    );

    const seen = new Set();
    track.replaceChildren();

    for (const item of items) {
      if (!item || !isShort(item)) continue;

      const id = videoId(item);

      if (
        !/^[\w-]{11}$/.test(id || "") ||
        seen.has(id)
      ) continue;

      seen.add(id);
      track.appendChild(createCard(item, id));
    }

    if (!seen.size) {
      track.appendChild(el(
        "div",
        "grb-shorts-message",
        "नए गुरु रविदास जी Shorts उपलब्ध होने की प्रतीक्षा है।"
      ));
    }

    schedule();
  }

  function init() {
    home = document.getElementById("home");

    if (!home || document.getElementById("grbShorts")) {
      return;
    }

    root = el("section");
    root.id = "grbShorts";

    const header = el("div", "grb-shorts-header");

    header.appendChild(el(
      "div",
      "grb-shorts-title",
      "▶ Guru Ravidas Shorts"
    ));

    const toggle = action(
      header,
      autoplay ? "Auto Play ON" : "Auto Play OFF",
      "Toggle autoplay",
      b => {
        autoplay = !autoplay;
        prefs.autoplay = autoplay;
        savePrefs();

        b.textContent = autoplay
          ? "Auto Play ON"
          : "Auto Play OFF";

        if (autoplay) schedule();
        else stop();
      }
    );

    toggle.className = "grb-shorts-toggle";

    track = el("div", "grb-shorts-track");

    root.append(header, track);

    const oldStories = home.querySelector(
      ".grb-stories, .grb-story-row, " +
      ".grb-stories-row, .grb-social-stories, " +
      ".grb-story-strip, .stories-row, " +
      ".stories-strip, .stories, " +
      '[class*="stories"]'
    );

    if (oldStories) {
      const quick = home.querySelector(".gu-shortcuts");
      (quick || oldStories).after(root);
    } else {
      home.prepend(root);
    }

    track.addEventListener("scroll", schedule, {
      passive: true
    });

    window.addEventListener("scroll", schedule, {
      passive: true,
      capture: true
    });

    window.addEventListener("resize", schedule);

    document.addEventListener(
      "visibilitychange", chooseVisible
    );

    document.addEventListener(
      "click", schedule
    );

    window.addEventListener("pagehide", stop);

    new MutationObserver(schedule).observe(home, {
      attributes: true,
      attributeFilter: ["class", "style", "hidden"]
    });

    new IntersectionObserver(schedule, {
      threshold: [0, .6, 1]
    }).observe(root);

    loadVideos();
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded", () => setTimeout(init, 700)
    );
  } else {
    setTimeout(init, 700);
  }

})();

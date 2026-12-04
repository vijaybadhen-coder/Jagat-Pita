(() => {
  "use strict";

  if (window.GRB_DASHBOARD_FIX) return;
  window.GRB_DASHBOARD_FIX = true;

  let scheduled = false;

  function fixComposer() {
    const home = document.querySelector("#grb-home");
    const old = home?.querySelector(".grb-welcome");

    if (!home || !old) return;

    const buttons = [...document.querySelectorAll("button")];

    const status = buttons.find(b =>
      /status/i.test(b.textContent) &&
      !b.closest("dialog")
    );

    if (!status) return;

    let composer = status.parentElement;

    while (composer && composer !== document.body) {
      const actions = [...composer.querySelectorAll("button")];

      const photo = actions.find(b =>
        /photo/i.test(b.textContent)
      );

      const video = actions.find(b =>
        /video/i.test(b.textContent)
      );

      if (photo && video &&
          status.parentElement === photo.parentElement &&
          status.parentElement === video.parentElement) {

        const group = status.parentElement;
        const card = group.parentElement;

        if (!card || card.contains(old) ||
            card.contains(home) ||
            card.querySelector("article, video")) return;

        group.classList.add("grb-unified-actions");
        card.classList.add("grb-unified-composer");

        if (card.nextElementSibling !== old) {
          old.before(card);
        }

        old.classList.add("grb-duplicate-composer");

        return;
      }

      composer = composer.parentElement;
    }
  }

  const observed = new WeakSet();

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const video = entry.target;

      if (
        entry.isIntersecting &&
        entry.intersectionRatio >= 0.65 &&
        !document.hidden &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        if (video.dataset.grbAutoStarted !== "1") {
          video.muted = true;
          video.dataset.grbAutoStarted = "1";
        }

        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
  }, { threshold: [0, 0.65, 1] });

  function fixVideos() {
    document.querySelectorAll(
      "#grb-home video, .grb-local-post video"
    ).forEach(video => {
      if (observed.has(video)) return;
      if (video.closest("dialog")) return;

      observed.add(video);
      video.muted = true;
      video.playsInline = true;
      video.controls = true;
      video.preload = "metadata";

      observer.observe(video);
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      document.querySelectorAll("video").forEach(v => v.pause());
    }
  });

  function update() {
    fixComposer();
    fixVideos();
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;

    requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  }

  function init() {
    update();

    new MutationObserver(schedule).observe(
      document.body,
      { childList: true, subtree: true }
    );

    setTimeout(update, 1000);
    setTimeout(update, 3000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

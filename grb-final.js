(() => {
  "use strict";

  const icons = {
    home: '<path d="M3 10 12 3l9 7v11H3z"/><path d="M9 21v-8h6v8"/>',
    music: '<path d="M9 18V5l12-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/>',
    videos: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/>',
    photos: '<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 4-5 5 5"/>',
    account: '<circle cx="12" cy="7" r="4"/><path d="M3 22v-3a9 9 0 0 1 18 0v3z"/>'
  };

  const tabs = [
    ["home","Home"],
    ["music","Music"],
    ["videos","Video"],
    ["photos","Gallery"],
    ["account","Profile"]
  ];

  function start() {
    if (
      document.querySelector(".grb-final-nav")
    ) return;

    if (
      typeof window.showPage !== "function"
    ) return;

    const oldNav = new Set();

    document.querySelectorAll(
      'button[data-page]'
    ).forEach(button => {
      const parent = button.parentElement;

      if (
        parent &&
        parent.querySelectorAll(
          'button[data-page]'
        ).length >= 3
      ) {
        oldNav.add(parent);
      }
    });

    const nav = document.createElement("nav");

    nav.className = "grb-final-nav";
    nav.setAttribute(
      "aria-label",
      "Main navigation"
    );

    function select(id) {
      nav.querySelectorAll("button")
        .forEach(button => {
          const active =
            button.dataset.grbPage === id;

          button.classList.toggle(
            "active", active
          );

          if (active) {
            button.setAttribute(
              "aria-current", "page"
            );
          } else {
            button.removeAttribute(
              "aria-current"
            );
          }
        });
    }

    for (const [id,label] of tabs) {
      const button =
        document.createElement("button");

      button.type = "button";
      button.dataset.grbPage = id;

      button.innerHTML =
        '<svg viewBox="0 0 24 24" ' +
        'aria-hidden="true">' +
        icons[id] +
        '</svg>';

      const text =
        document.createElement("span");

      text.textContent = label;
      button.append(text);

      button.onclick = () => {
        document.querySelectorAll(
          ".grb-media-modal"
        ).forEach(node => node.remove());

        if (id === "account") {
          location.href = "./portal.html";
          return;
        }

        window.showPage(id);
        select(id);

        window.scrollTo({
          top: 0,
          behavior: "instant"
        });
      };

      nav.append(button);
    }

    document.body.append(nav);

    oldNav.forEach(node => {
      node.style.setProperty(
        "display","none","important"
      );
    });

    const original = window.showPage;

    window.showPage = function(id,...args) {
      const result =
        original.call(this,id,...args);

      select(id);
      return result;
    };

    select("home");
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",start
    );
  } else {
    start();
  }
})();

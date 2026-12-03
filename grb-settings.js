(() => {
  "use strict";

  const KEY = "grb-user-settings-v1";

  const defaults = {
    theme: "light",
    accent: "#0866ff",
    font: "default",
    size: "16",
    photo: "medium",
    layout: "grid",
    language: "en",
    saver: false,
    autoplay: false
  };

  const colours = [
    ["Blue", "#0866ff"],
    ["Golden", "#b77912"],
    ["Maroon", "#8b2346"],
    ["Green", "#16865a"],
    ["Purple", "#8549cf"],
    ["Black", "#202124"]
  ];

  const fonts = {
    default: "Arial, sans-serif",
    modern: "system-ui, sans-serif",
    classic: "Georgia, serif",
    clean: "Verdana, sans-serif"
  };

  const words = {
    en: {
      settings: "Settings",
      account: "Account",
      appearance: "Appearance",
      theme: "App Theme",
      colour: "Theme Colour",
      font: "Font Style",
      size: "Font Size",
      photo: "Gallery Photo Size",
      layout: "Gallery Layout",
      preferences: "App Preferences",
      language: "Settings Language",
      saver: "Data Saver",
      autoplay: "Video Autoplay",
      help: "Help & Information",
      reset: "Reset Settings",
      profile: "My Profile",
      login: "Login / Register",
      saved: "Saved Content",
      install: "Install App",
      share: "Share App",
      refresh: "Refresh Content",
      about: "About App",
      credits: "Content Credits",
      feedback: "Feedback / Report Issue"
    },
    hi: {
      settings: "सेटिंग्स",
      account: "खाता",
      appearance: "ऐप का डिजाइन",
      theme: "ऐप थीम",
      colour: "थीम का रंग",
      font: "अक्षरों की शैली",
      size: "अक्षरों का आकार",
      photo: "फोटो का आकार",
      layout: "गैलरी डिजाइन",
      preferences: "ऐप प्राथमिकताएँ",
      language: "सेटिंग्स की भाषा",
      saver: "डेटा बचत",
      autoplay: "वीडियो ऑटोप्ले",
      help: "सहायता और जानकारी",
      reset: "सेटिंग्स रीसेट करें",
      profile: "मेरी प्रोफाइल",
      login: "लॉगिन / रजिस्टर",
      saved: "सेव किया गया कंटेंट",
      install: "ऐप इंस्टॉल करें",
      share: "ऐप शेयर करें",
      refresh: "कंटेंट रिफ्रेश करें",
      about: "ऐप के बारे में",
      credits: "कंटेंट स्रोत",
      feedback: "सुझाव / समस्या बताएं"
    },
    pa: {
      settings: "ਸੈਟਿੰਗਾਂ",
      account: "ਖਾਤਾ",
      appearance: "ਐਪ ਦਾ ਡਿਜ਼ਾਈਨ",
      theme: "ਐਪ ਥੀਮ",
      colour: "ਥੀਮ ਦਾ ਰੰਗ",
      font: "ਅੱਖਰਾਂ ਦੀ ਸ਼ੈਲੀ",
      size: "ਅੱਖਰਾਂ ਦਾ ਆਕਾਰ",
      photo: "ਫੋਟੋ ਦਾ ਆਕਾਰ",
      layout: "ਗੈਲਰੀ ਡਿਜ਼ਾਈਨ",
      preferences: "ਐਪ ਪਸੰਦਾਂ",
      language: "ਸੈਟਿੰਗਾਂ ਦੀ ਭਾਸ਼ਾ",
      saver: "ਡਾਟਾ ਬਚਤ",
      autoplay: "ਵੀਡੀਓ ਆਟੋਪਲੇ",
      help: "ਮਦਦ ਅਤੇ ਜਾਣਕਾਰੀ",
      reset: "ਸੈਟਿੰਗਾਂ ਰੀਸੈਟ ਕਰੋ",
      profile: "ਮੇਰੀ ਪ੍ਰੋਫਾਈਲ",
      login: "ਲਾਗਇਨ / ਰਜਿਸਟਰ",
      saved: "ਸੇਵ ਕੀਤਾ ਕੰਟੈਂਟ",
      install: "ਐਪ ਇੰਸਟਾਲ ਕਰੋ",
      share: "ਐਪ ਸ਼ੇਅਰ ਕਰੋ",
      refresh: "ਕੰਟੈਂਟ ਰਿਫ੍ਰੈਸ਼ ਕਰੋ",
      about: "ਐਪ ਬਾਰੇ",
      credits: "ਕੰਟੈਂਟ ਸਰੋਤ",
      feedback: "ਸੁਝਾਅ / ਸਮੱਸਿਆ"
    }
  };

  let state = {...defaults};

  try {
    state = {
      ...defaults,
      ...JSON.parse(localStorage.getItem(KEY) || "{}")
    };
  } catch {}

  let installPrompt = null;
  let drawer, overlay, previousFocus;
  let toastTimer;

  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    installPrompt = e;
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
  });

  const systemDark =
    matchMedia("(prefers-color-scheme: dark)");

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }

  function apply() {
    const root = document.documentElement;

    const dark = state.theme === "dark" ||
      (state.theme === "system" && systemDark.matches);

    root.dataset.gsReady = "true";
    root.dataset.gsTheme = dark ? "dark" : "light";
    root.dataset.gsLayout = state.layout;

    root.style.setProperty(
      "--gs-accent", state.accent
    );

    root.style.setProperty(
      "--gs-font", fonts[state.font] || fonts.default
    );

    root.style.setProperty(
      "--gs-size", `${Number(state.size) || 16}px`
    );

    root.style.setProperty(
      "--gs-columns",
      state.photo === "small" ? "3" :
      state.photo === "large" ? "1" : "2"
    );

    document.querySelectorAll(
      'meta[name="theme-color"]'
    ).forEach(meta => {
      meta.content = dark ? "#101114" : "#ffffff";
    });

    applyMedia(document);
  }

  function applyMedia(root) {
    if (!root.querySelectorAll) return;

    root.querySelectorAll("img").forEach(img => {
      if (state.saver &&
          !img.closest("#grb-social-header,#gs-drawer")) {
        img.loading = "lazy";
        img.decoding = "async";
      }
    });

    root.querySelectorAll("video").forEach(video => {
      video.autoplay = Boolean(state.autoplay);

      if (state.saver) {
        video.preload = "none";
      } else {
        video.preload = "metadata";
      }
    });
  }

  function update(key, value) {
    state[key] = value;
    save();
    apply();
  }

  function toast(message) {
    document.getElementById("gs-toast")?.remove();

    const el = document.createElement("div");
    el.id = "gs-toast";
    el.setAttribute("role", "status");
    el.textContent = message;
    document.body.append(el);

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 3500);
  }

  function closeMenu() {
    drawer.hidden = true;
    overlay.hidden = true;
    document.body.style.overflow = oldOverflow;
    previousFocus?.focus();
  }

  let oldOverflow = "";

  function openMenu() {
    previousFocus = document.activeElement;
    oldOverflow = document.body.style.overflow;
    render();
    drawer.hidden = false;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    drawer.querySelector(".gs-close")?.focus();
  }

  function portal() {
    closeMenu();
    location.href = "./portal.html";
  }

  function navigate(page) {
    closeMenu();

    const header = document.getElementById(
      "grb-social-header"
    );

    const labels = {
      home: "home",
      music: "music",
      videos: "video",
      photos: "gallery",
      account: "profile",
      saved: "saved"
    };

    const target = [...(
      header?.querySelectorAll("button,a") || []
    )].find(el =>
      el.textContent.trim().toLowerCase() === labels[page]
    );

    if (target) {
      target.click();
    } else if (document.getElementById(page) &&
               typeof window.showPage === "function") {
      window.showPage(page);
    } else if (page === "account") {
      location.href = "./portal.html";
    } else {
      toast("This section is not available yet.");
    }
  }

  async function share() {
    const url = new URL("./", location.href).href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Guru Ravidas Bani",
          text: "जय गुरु रविदास जी 🙏",
          url
        });
      } else {
        await navigator.clipboard.writeText(url);
        toast("App link copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") {
        prompt("Copy app link", url);
      }
    }
  }

  async function install() {
    if (installPrompt) {
      await installPrompt.prompt();
      installPrompt = null;
    } else {
      alert(
        "Open your browser menu and select " +
        "Install app or Add to Home screen."
      );
    }
  }

  async function refresh() {
    closeMenu();

    try {
      if ("serviceWorker" in navigator) {
        const reg =
          await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
    } catch {}

    const url = new URL(location.href);
    url.searchParams.set("refresh", Date.now());
    location.replace(url.href);
  }

  function render() {
    const t = words[state.language] || words.en;

    drawer.innerHTML = `
      <div class="gs-head">
        <img src="./guru.jpg" alt="">
        <div>
          <strong>Guru Ravidas Bani</strong>
          <div class="gs-note">${t.settings}</div>
        </div>
        <button class="gs-close"
          aria-label="Close settings">×</button>
      </div>
    `;

    drawer.querySelector(".gs-close").onclick = closeMenu;

    function group(title) {
      const box = document.createElement("section");
      box.className = "gs-group";

      const h = document.createElement("h3");
      h.textContent = title;
      box.append(h);
      drawer.append(box);
      return box;
    }

    function action(box, label, fn) {
      const button = document.createElement("button");
      button.className = "gs-action";
      button.textContent = label;
      button.onclick = fn;
      box.append(button);
    }

    function select(box, label, key, options) {
      const lab = document.createElement("label");
      lab.textContent = label;
      lab.htmlFor = "gs-" + key;

      const input = document.createElement("select");
      input.id = lab.htmlFor;

      options.forEach(([value, name]) => {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = name;
        input.append(opt);
      });

      input.value = String(state[key]);

      input.onchange = () => {
        update(key, input.value);
        if (key === "language") render();
      };

      box.append(lab, input);
    }

    function toggle(box, label, key) {
      const lab = document.createElement("label");
      lab.className = "gs-switch";

      const text = document.createElement("span");
      text.textContent = label;

      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = Boolean(state[key]);

      input.onchange = () =>
        update(key, input.checked);

      lab.append(text, input);
      box.append(lab);
    }

    function note(box, message) {
      const p = document.createElement("p");
      p.className = "gs-note";
      p.textContent = message;
      box.append(p);
    }

    const account = group(t.account);

    action(account, "👤  " + t.profile,
      () => navigate("account"));

    action(account, "🔐  " + t.login, portal);

    action(account, "🔖  " + t.saved,
      () => navigate("saved"));

    const appearance = group(t.appearance);

    select(appearance, t.theme, "theme", [
      ["light","☀ Light"],
      ["dark","☾ Dark"],
      ["system","System Default"]
    ]);

    const colourLabel = document.createElement("label");
    colourLabel.textContent = t.colour;
    appearance.append(colourLabel);

    const palette = document.createElement("div");
    palette.className = "gs-colours";

    colours.forEach(([name, value]) => {
      const b = document.createElement("button");
      b.className = "gs-swatch";
      b.style.background = value;
      b.title = name;
      b.setAttribute("aria-label", name);

      if (state.accent === value) {
        b.classList.add("selected");
        b.textContent = "✓";
      }

      b.onclick = () => {
        update("accent", value);
        palette.querySelectorAll("button").forEach(x => {
          x.classList.remove("selected");
          x.textContent = "";
        });
        b.classList.add("selected");
        b.textContent = "✓";
      };

      palette.append(b);
    });

    appearance.append(palette);

    select(appearance, t.font, "font", [
      ["default","Default"],
      ["modern","Modern"],
      ["classic","Classic"],
      ["clean","Clean"]
    ]);

    select(appearance, t.size, "size", [
      ["14","Small"],
      ["16","Normal"],
      ["18","Large"],
      ["21","Extra Large"]
    ]);

    select(appearance, t.photo, "photo", [
      ["small","Small – 3 columns"],
      ["medium","Medium – 2 columns"],
      ["large","Large – 1 column"]
    ]);

    select(appearance, t.layout, "layout", [
      ["grid","Grid"],
      ["masonry","Masonry / Google Images style"]
    ]);

    const preview = document.createElement("div");
    preview.className = "gs-preview";
    preview.innerHTML = `
      <strong style="color:var(--gs-accent)">
        Guru Ravidas Bani
      </strong>
      <p>धन धन सतगुरु रविदास महाराज जी 🙏</p>
      <span>ਧੰਨ ਧੰਨ ਸਤਿਗੁਰੂ ਰਵਿਦਾਸ ਮਹਾਰਾਜ ਜੀ</span>
    `;
    appearance.append(preview);

    const prefs = group(t.preferences);

    select(prefs, t.language, "language", [
      ["en","English"],
      ["hi","हिंदी"],
      ["pa","ਪੰਜਾਬੀ"]
    ]);

    toggle(prefs, t.saver, "saver");
    toggle(prefs, t.autoplay, "autoplay");

    note(prefs,
      "Data Saver uses lazy image loading and reduces " +
      "native video preloading. Embedded players may " +
      "have separate playback settings."
    );

    action(prefs, "📲  " + t.install, install);
    action(prefs, "↻  " + t.refresh, refresh);

    const help = group(t.help);

    action(help, "↗  " + t.share, share);

    action(help, "💬  " + t.feedback, () => {
      window.open(
        "https://github.com/vijaybadhen-coder/Jagat-Pita/issues",
        "_blank",
        "noopener,noreferrer"
      );
    });

    action(help, "©  " + t.credits, () => {
      alert(
        "Content belongs to its respective creators. " +
        "Check original source links and individual " +
        "licences before reusing media."
      );
    });

    action(help, "ⓘ  " + t.about, () => {
      alert(
        "Guru Ravidas Bani\nVersion 6.0\n\n" +
        "A devotional platform for Guru Ravidas Ji's " +
        "teachings, music, videos and photographs."
      );
    });

    action(help, "↺  " + t.reset, () => {
      if (!confirm("Restore default settings?")) return;
      state = {...defaults};
      save();
      apply();
      render();
      toast("Settings reset successfully");
    });

    const footer = document.createElement("div");
    footer.className = "gs-footer";
    footer.textContent =
      "Guru Ravidas Bani • Version 6.0";
    drawer.append(footer);
  }

  function bindMenu() {
    const header = document.getElementById(
      "grb-social-header"
    );

    if (!header) return;

    const buttons = [...header.querySelectorAll("button")];

    const menu = buttons.find(b => {
      const text = [
        b.id, b.className, b.title,
        b.getAttribute("aria-label"),
        b.textContent
      ].join(" ");

      return /menu|hamburger|☰|≡/i.test(text);
    }) || buttons[0];

    if (!menu || menu.dataset.gsBound) return;

    menu.dataset.gsBound = "true";
    menu.setAttribute("aria-label", "Open settings");
    menu.setAttribute("aria-haspopup", "dialog");

    menu.addEventListener("click", e => {
      e.preventDefault();
      e.stopImmediatePropagation();
      openMenu();
    }, true);
  }

  function init() {
    if (document.getElementById("gs-drawer")) return;

    overlay = document.createElement("div");
    overlay.id = "gs-overlay";
    overlay.hidden = true;
    overlay.onclick = closeMenu;

    drawer = document.createElement("aside");
    drawer.id = "gs-drawer";
    drawer.hidden = true;
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-label", "App settings");

    document.body.append(overlay, drawer);

    document.addEventListener("keydown", e => {
      if (drawer.hidden) return;

      if (e.key === "Escape") closeMenu();

      if (e.key === "Tab") {
        const controls = [...drawer.querySelectorAll(
          "button,select,input,a[href]"
        )];

        const first = controls[0];
        const last = controls[controls.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey &&
                   document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    });

    apply();
    bindMenu();

    systemDark.addEventListener?.("change", apply);

    const observer = new MutationObserver(records => {
      bindMenu();

      records.forEach(record => {
        record.addedNodes.forEach(node => {
          if (node.nodeType !== 1) return;

          if (node.matches?.("img") && state.saver) {
            node.loading = "lazy";
          }

          if (node.matches?.("video")) {
            node.autoplay = Boolean(state.autoplay);
            node.preload = state.saver ? "none" : "metadata";
          }

          applyMedia(node);
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

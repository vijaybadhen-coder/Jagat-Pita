(() => {
  "use strict";

  const icons = {
    home:'<path d="M3 10l9-7 9 7v11h-6v-7H9v7H3z"/>',
    music:'<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>',
    videos:'<rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 8l6 4-6 4z"/>',
    photos:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="M3 18l6-6 4 4 3-3 5 5"/>',
    account:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0116 0v2"/>',
    community:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-3a7 7 0 0114 0v3M16 5a3 3 0 010 6M18 14a5 5 0 014 5"/>',
    search:'<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>',
    menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
    share:'<path d="M12 3v13M7 8l5-5 5 5M4 14v7h16v-7"/>'
  };

  const svg = name =>
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    icons[name] + '</svg>';

  const sections = [
    ["home","Home"],
    ["music","Music"],
    ["videos","Video"],
    ["photos","Gallery"],
    ["account","Profile"],
    ["community","Community"]
  ];

  function el(tag,cls,text) {
    const node = document.createElement(tag);
    if(cls) node.className = cls;
    if(text) node.textContent = text;
    return node;
  }

  function safeURL(value) {
    try {
      if(!value) return "";
      const url = new URL(value,location.href);
      return /^https?:$/.test(url.protocol)
        ? url.href : "";
    } catch {
      return "";
    }
  }

  async function share(url,title) {
    try {
      if(navigator.share) {
        await navigator.share({title,url});
      } else {
        await navigator.clipboard.writeText(url);
        alert("Link copied!");
      }
    } catch {}
  }

  function init() {
    const home = document.getElementById("home");
    if(!home || document.getElementById("grb-social-header"))
      return;

    document.body.classList.add("grb-social");

    const oldButtons = Array.from(
      document.querySelectorAll("[data-page]")
    );

    const oldNav = document.querySelector(
      ".bottom-nav,.bottomNav"
    );

    if(oldNav) oldNav.style.setProperty(
      "display","none","important"
    );

    const oldHeader = document.querySelector(
      "body > header,.app-header,.topbar,.top-bar"
    );

    if(oldHeader && !oldHeader.contains(home)) {
      oldHeader.style.setProperty(
        "display","none","important"
      );
    }

    const header = el("div");
    header.id = "grb-social-header";

    header.innerHTML = `
      <div class="grb-top">
        <img class="grb-brand-logo" src="guru.jpg" alt="App logo">
        <div class="grb-brand">Guru Ravidas Bani</div>
        <button class="grb-icon-btn"
          id="grb-search-btn" aria-label="Search">
          ${svg("search")}
        </button>
        <button class="grb-icon-btn"
          id="grb-share-btn" aria-label="Share">
          ${svg("share")}
        </button>
        <button class="grb-icon-btn" id="grb-menu" aria-label="Menu">${svg("menu")}</button>
      </div>
      <div class="grb-tabs"></div>
    `;

    document.body.prepend(header);

    const tabs = header.querySelector(".grb-tabs");

    function navigate(id) {
      if(id === "community") { const b=document.getElementById("grbCommunityOpen"); if(b)b.click(); else alert("Online community unavailable. Try again when connected."); return; }
      const page = id === "account" ? "profile" : id;
      const old = oldButtons.find(
        b => b.dataset.page === id
      );

      if(typeof window.showPage === "function") {
        window.showPage(page);
      } else if(old) {
        old.click();
      } else {
        document.querySelectorAll(".page")
          .forEach(p => {
            p.classList.toggle("active",p.id===id);
            p.style.display = p.id===id ? "" : "none";
          });
      }

      tabs.querySelectorAll("button").forEach(b => {
        const active = b.dataset.target === id;
        b.classList.toggle("selected",active);
        b.setAttribute("aria-selected",String(active));
      });

      window.scrollTo(0,0);
    }

    sections.forEach(([id,label]) => {
      const b = el("button","grb-tab");
      b.dataset.target = id;
      b.innerHTML = svg(id);
      b.append(el("span","",label));
      b.onclick = () => navigate(id);
      tabs.append(b);
    });

    header.querySelector("#grb-menu").onclick =
      () => navigate("account");

    header.querySelector("#grb-search-btn").onclick =
      () => {
        navigate("photos");
        setTimeout(() => {
          document.querySelector(
            "#photos input"
          )?.focus();
        },200);
      };

    header.querySelector("#grb-share-btn").onclick =
      () => share(location.href,"Guru Ravidas Bani");

    // Preserve the original Home DOM as a backup.
    const original = el("div");
    original.hidden = true;
    original.style.setProperty(
      "display","none","important"
    );

    while(home.firstChild) {
      original.append(home.firstChild);
    }

    home.append(original);

    const root = el("div");
    root.id = "grb-home";

    root.innerHTML = `
      <div class="grb-welcome">
        <img class="grb-avatar" src="guru.jpg"
          alt="Guru Ravidas Ji">
        <div class="grb-greeting">
          जय गुरु रविदास जी 🙏
        </div>
        <button class="grb-icon-btn"
          id="grb-open-gallery" aria-label="Gallery">
          ${svg("photos")}
        </button>
      </div>
      <div class="grb-stories"></div>
      <div id="grb-feed"></div>
      <button id="grb-feed-more">Load More</button>
    `;

    home.append(root);

    root.querySelector("#grb-open-gallery").onclick =
      () => navigate("photos");

    const stories = root.querySelector(".grb-stories");
    const feed = root.querySelector("#grb-feed");
    const more = root.querySelector("#grb-feed-more");

    let items = [];
    let cursor = 0;
    let previousLikes = [];
    try { previousLikes = JSON.parse(localStorage.getItem("grb-feed-likes") || "[]"); } catch {}
    const liked = new Set(Array.isArray(previousLikes) ? previousLikes : []);

    const welcome = {
      id:"welcome",
      title:"धन धन सतगुरु रविदास महाराज जी",
      thumbnail:"guru.jpg",
      url:"./",
      source:"Guru Ravidas Bani"
    };

    function story(item) {
      const image = safeURL(item.thumbnail);
      if(!image) return;

      const b = el("button","grb-story");
      const img = el("img");
      img.src = image;
      img.alt = item.title || "Devotional photo";
      img.loading = "lazy";
      img.onerror = () => b.remove();

      b.append(img,el("span","",
        item.title || "Guru Ravidas Ji"
      ));

      b.onclick = () => {
        const d = document.createElement("dialog");
        d.className = "grb-story-view";
        const close = el("button", "", "Close ×");
        close.onclick = () => d.close();
        const photo = el("img"); photo.src = image; photo.alt = img.alt;
        d.append(close,photo,el("p","",item.title || "Guru Ravidas Ji"));
        const link = el("a","","Original source"); link.href = safeURL(item.url) || image;
        link.target="_blank"; link.rel="noopener noreferrer"; d.append(link);
        document.body.append(d); d.addEventListener("close",()=>d.remove(),{once:true}); d.showModal();
      };
      stories.append(b);
    }

    function post(item) {
      const image = safeURL(item.thumbnail);
      if(!image) return;

      const card = el("article","grb-post");
      const head = el("div","grb-post-head");

      const avatar = el("img","grb-avatar");
      avatar.src = "guru.jpg";
      avatar.alt = "App logo";

      const info = el("div");
      info.append(
        el("div","grb-post-name","Guru Ravidas Bani"),
        el("div","grb-post-meta",
          item.source || "Devotional Gallery"
        )
      );

      head.append(avatar,info);

      const caption = el(
        "div","grb-post-caption",
        item.title || "जय गुरु रविदास जी"
      );

      const img = el("img","grb-post-image");
      img.src = image;
      img.alt = caption.textContent;
      img.loading = "lazy";
      img.onerror = () => card.remove();

      const credit = el("div","grb-post-meta",
        [item.artist,item.license]
          .filter(Boolean)
          .map(s => String(s).replace(/<[^>]*>/g,""))
          .join(" · ")
      );

      credit.style.padding = "6px 12px";

      const actions = el("div","grb-actions");
      const like = el("button","","♡ Like");

      const key = String(item.id || image);

      if(liked.has(key)){ like.classList.add("liked"); like.textContent="♥ Liked"; }
      like.onclick = () => {
        if(liked.has(key)) liked.delete(key);
        else liked.add(key);

        try { localStorage.setItem("grb-feed-likes",JSON.stringify([...liked])); } catch {}
        like.classList.toggle("liked",liked.has(key));
        like.textContent = liked.has(key)
          ? "♥ Liked" : "♡ Like";
      };

      const source = safeURL(item.url);
      const link = el("a","","Source");

      link.href = source || image;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      const shareButton = el("button","","↗ Share");
      shareButton.onclick = () =>
        share(source || image,caption.textContent);

      const note = el("button","","Private note");
      note.onclick=()=>{
        const k="grb-note:"+key;
        try { const value=prompt("Private note (only this device)",localStorage.getItem(k)||"");
          if(value!==null)localStorage.setItem(k,value.slice(0,1000)); } catch { alert("Storage unavailable"); }
      };
      actions.append(like,note,link,shareButton);

      const licenseURL = safeURL(item.licenseUrl);
      if(licenseURL) {
        const licenseLink = el("a","","License");
        licenseLink.href = licenseURL;
        licenseLink.target = "_blank";
        licenseLink.rel = "noopener noreferrer";
        actions.append(licenseLink);
      }

      card.append(head,caption,img,credit,actions);
      feed.append(card);
    }

    function loadMore() {
      items.slice(cursor,cursor+8).forEach(post);
      cursor += 8;
      more.hidden = cursor >= items.length;
    }

    more.onclick = loadMore;

    story(welcome);
    post(welcome);

    fetch("data/photos.json?v="+Date.now())
      .then(r => {
        if(!r.ok) throw new Error("Photo data unavailable");
        return r.json();
      })
      .then(data => {
        const list = Array.isArray(data)
          ? data : data.items || [];

        items = list.filter(item =>
          item.thumbnail &&
          /ravidas|ravidass|raidas|रविदास|ਰਵਿਦਾਸ/i
            .test(item.title || "")
        );

        items.slice(0,15).forEach(story);
        loadMore();
      })
      .catch(() => {
        more.hidden = true;
        feed.append(el("div","grb-welcome",
          "More devotional photos are currently unavailable."
        ));
      });

    navigate("home");
  }

  if(document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded",init);
  } else {
    init();
  }
})();

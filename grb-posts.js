(()=>{
"use strict";

const $=id=>document.getElementById(id);
let selected=null;
let previewURL=null;
let mediaURLs=[];
let db;

function element(tag,cls,text){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text)e.textContent=text;
  return e;
}

function openDB(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open("GRB_LOCAL_POSTS",1);
    r.onupgradeneeded=()=>{
      r.result.createObjectStore("posts",{
        keyPath:"id"
      });
    };
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error);
  });
}

function store(mode,action){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("posts",mode);
    const request=action(tx.objectStore("posts"));
    tx.oncomplete=()=>resolve(request.result);
    tx.onerror=()=>reject(tx.error);
    tx.onabort=()=>reject(tx.error);
  });
}

function media(blob,type,urls){
  const url=URL.createObjectURL(blob);
  urls.push(url);
  const e=element(
    type.startsWith("video/")?"video":"img",
    "grbp-media"
  );
  e.src=url;
  if(e.tagName==="VIDEO"){
    e.controls=true;
    e.playsInline=true;
    e.preload="metadata";
  }else{
    e.loading="lazy";
    e.alt="Devotional post";
  }
  return e;
}

function message(text){
  $("grbPostMessage").textContent=text;
}

function clearPreview(){
  if(previewURL)URL.revokeObjectURL(previewURL);
  previewURL=null;
  selected=null;
  $("grbPostPreview").replaceChildren();
  $("grbPostFile").value="";
}

function openComposer(type){
  $("grbPostDialog").showModal();
  if(type){
    $("grbPostFile").accept=type+"/*";
    $("grbPostFile").click();
  }
}

async function render(){
  const posts=await store(
    "readonly",s=>s.getAll()
  );

  mediaURLs.forEach(u=>URL.revokeObjectURL(u));
  mediaURLs=[];

  const feed=$("grbLocalFeed");
  feed.replaceChildren();

  posts.sort((a,b)=>b.created-a.created);

  for(const p of posts){
    const card=element("article","grbp-post");
    const row=element("div","grbp-row");
    const avatar=element("img","grbp-avatar");
    avatar.src="guru.jpg";
    avatar.alt="Guru Ravidas Bani";

    const info=element("div");
    info.append(
      element("strong","","My devotional post"),
      element("div","grbp-time",
        new Date(p.created).toLocaleString())
    );

    row.append(avatar,info);
    card.append(row);

    if(p.text){
      card.append(element("p","",p.text));
    }

    if(p.blob){
      card.append(media(p.blob,p.type,mediaURLs));
    }

    const actions=element("div","grbp-actions");
    const like=element("button","grbp-button",
      p.liked?"🙏 Liked":"🙏 Like");

    like.onclick=async()=>{
      p.liked=!p.liked;
      await store("readwrite",s=>s.put(p));
      await render();
    };

    const del=element("button","grbp-button","Delete");
    del.onclick=async()=>{
      if(confirm("Delete this post?")){
        await store("readwrite",s=>s.delete(p.id));
        await render();
      }
    };

    actions.append(like,del);
    card.append(actions);
    feed.append(card);
  }
}

async function init(){
  const home=$("home");
  if(!home||$("grbPostComposer"))return;

  const composer=element("div");
  composer.id="grbPostComposer";

  composer.innerHTML=`
    <div class="grbp-row">
      <img class="grbp-avatar" src="guru.jpg"
           alt="Guru Ravidas Bani">
      <button id="grbOpenPost"
        class="grbp-button grbp-open">
        जय गुरु रविदास जी 🙏
      </button>
      <button id="grbQuickPhoto"
        class="grbp-button" aria-label="Add photo">
        🖼️
      </button>
    </div>
    <div class="grbp-actions">
      <button id="grbTextPost" class="grbp-button">
        ✍️ Status
      </button>
      <button id="grbPhotoPost" class="grbp-button">
        📷 Photo
      </button>
      <button id="grbVideoPost" class="grbp-button">
        🎥 Video
      </button>
    </div>
  `;

  const feed=element("div");
  feed.id="grbLocalFeed";

  const dialog=element("dialog");
  dialog.id="grbPostDialog";

  dialog.innerHTML=`
    <div class="grbp-row">
      <h2 style="flex:1">Create Post</h2>
      <button id="grbClosePost"
        class="grbp-button">✕</button>
    </div>
    <p>Guru Ravidas Bani</p>
    <textarea id="grbPostText" maxlength="5000"
      placeholder="आप क्या साझा करना चाहते हैं?">
    </textarea>
    <input id="grbPostFile" type="file"
      accept="image/*,video/*" hidden>
    <div id="grbPostPreview"></div>
    <div class="grbp-actions">
      <button id="grbChoosePhoto"
        class="grbp-button">📷 Photo</button>
      <button id="grbChooseVideo"
        class="grbp-button">🎥 Video</button>
      <button id="grbRemoveMedia"
        class="grbp-button">Remove media</button>
    </div>
    <p id="grbPostMessage" role="status"></p>
    <p style="font-size:12px">
      Posts are saved privately on this device.
    </p>
    <button id="grbPublishPost"
      class="grbp-button grbp-blue"
      style="width:100%">Post</button>
  `;

  home.prepend(feed);
  home.prepend(composer);
  document.body.append(dialog);

  $("grbPostText").value="";

  // Connect the existing devotional composer.
  for(const e of home.querySelectorAll("button,a")){
    if(composer.contains(e))continue;
    if(e.textContent.trim()==="जय गुरु रविदास जी 🙏"){
      e.addEventListener("click",event=>{
        event.preventDefault();
        event.stopImmediatePropagation();
        openComposer();
      },true);
    }
  }

  $("grbOpenPost").onclick=()=>openComposer();
  $("grbTextPost").onclick=()=>openComposer();
  $("grbPhotoPost").onclick=()=>openComposer("image");
  $("grbQuickPhoto").onclick=()=>openComposer("image");
  $("grbVideoPost").onclick=()=>openComposer("video");

  $("grbClosePost").onclick=()=>dialog.close();

  $("grbChoosePhoto").onclick=()=>{
    $("grbPostFile").accept="image/*";
    $("grbPostFile").click();
  };

  $("grbChooseVideo").onclick=()=>{
    $("grbPostFile").accept="video/*";
    $("grbPostFile").click();
  };

  $("grbRemoveMedia").onclick=clearPreview;

  $("grbPostFile").onchange=e=>{
    const f=e.target.files[0];
    if(!f)return;

    clearPreview();

    if(!/^(image|video)\//.test(f.type)){
      message("Select a photo or video.");
      return;
    }

    if(f.size>50*1024*1024){
      message("Maximum file size: 50 MB");
      return;
    }

    selected=f;
    const urls=[];
    $("grbPostPreview").append(
      media(f,f.type,urls)
    );
    previewURL=urls[0];
    message("");
  };

  $("grbPublishPost").onclick=async()=>{
    const text=$("grbPostText").value.trim();

    if(!text&&!selected){
      message("Write a status or select media.");
      return;
    }

    const btn=$("grbPublishPost");
    btn.disabled=true;

    try{
      await store("readwrite",s=>s.put({
        id:crypto.randomUUID(),
        text,
        blob:selected,
        type:selected?.type||"",
        created:Date.now(),
        liked:false
      }));

      $("grbPostText").value="";
      clearPreview();
      message("");
      dialog.close();
      await render();

    }catch(e){
      message("Unable to save. Check device storage.");
    }finally{
      btn.disabled=false;
    }
  };

  try{
    db=await openDB();
    await render();
  }catch(e){
    $("grbPublishPost").disabled=true;
    message("Local storage unavailable.");
  }
}

if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded",()=>{
    setTimeout(init,500);
  });
}else{
  setTimeout(init,500);
}

})();

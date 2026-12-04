(() => {
"use strict";

const VERSION = "7.0";
const $ = (s,r=document) => r.querySelector(s);
const read = (k,d=[]) => {
  try {return JSON.parse(localStorage.getItem(k)) ?? d}
  catch {return d}
};
const save = (k,v) => {
  try {
    localStorage.setItem(k,JSON.stringify(v));
    return true;
  } catch {
    alert("Device storage unavailable");
    return false;
  }
};

const node = (tag,text="",cls="") => {
  const e=document.createElement(tag);
  e.textContent=text;
  e.className=cls;
  return e;
};

const safeURL = value => {
  try {
    if(!value)return "";
    const u=new URL(value,location.href);
    return /^https?:$/.test(u.protocol)?u.href:"";
  } catch {return ""}
};

let panel,body,title,timer,oldOverflow;
let library=[];

const button=(label,fn)=>{
  const b=node("button",label,"gu-btn");
  b.type="button";
  b.onclick=fn;
  return b;
};

function close(){
  panel.hidden=true;
  document.body.style.overflow=oldOverflow||"";
}

function open(name){
  if(panel.hidden)oldOverflow=document.body.style.overflow;
  panel.hidden=false;
  document.body.style.overflow="hidden";
  title.textContent=name;
  body.replaceChildren();
  panel.scrollTop=0;
}

function card(name,text){
  const c=node("article","","gu-card");
  c.append(node("h3",name));
  if(text)c.append(node("p",text));
  body.append(c);
  return c;
}

async function load(){
  const groups=["music","videos","photos"];
  const results=await Promise.all(groups.map(async type=>{
    try{
      const r=await fetch("./data/"+type+".json");
      if(!r.ok)throw Error("Unavailable");
      const d=await r.json();
      const list=Array.isArray(d)?d:d.items||[];
      return list.map(x=>({...x,type}));
    }catch{return []}
  }));
  library=results.flat();
  return library;
}

function remember(item){
  const list=read("gu-history");
  save("gu-history",[item,...list.filter(
    x=>x.type!==item.type||x.id!==item.id
  )].slice(0,100));
}

function favourite(item){
  const list=read("gu-saved");
  if(!list.some(x=>x.id===item.id&&x.type===item.type)){
    list.unshift(item);
    if(save("gu-saved",list.slice(0,300)))
      alert("Saved on this device");
  }else alert("Already saved");
}

function renderItem(item,removable=false){
  const c=card(item.title||"Guru Ravidas Ji");
  const image=safeURL(item.thumbnail);
  if(image){
    const img=node("img");
    img.src=image;
    img.alt=item.title||"Devotional image";
    img.loading="lazy";
    img.onerror=()=>img.remove();
    c.append(img);
  }
  c.append(node("p",[
    item.type,item.artist,item.source,item.license
  ].filter(Boolean).join(" · ")));
  const url=safeURL(item.url)||image;
  if(url)c.append(button("Open",()=>{
    remember(item);
    window.open(url,"_blank","noopener,noreferrer");
  }));
  c.append(button("Save",()=>favourite(item)));
  if(removable)c.append(button("Remove",()=>{
    save("gu-saved",read("gu-saved").filter(
      x=>x.id!==item.id||x.type!==item.type
    ));
    c.remove();
  }));
  const license=safeURL(item.licenseUrl);
  if(license)c.append(button("License",()=>{
    window.open(license,"_blank","noopener,noreferrer");
  }));
}

async function search(){
  open("Universal Search");
  const input=node("input","","gu-input");
  input.placeholder="Search music, videos, photos...";
  const filter=node("select","","gu-input");
  for(const [v,t] of [
    ["all","All content"],
    ["music","Music"],
    ["videos","Videos"],
    ["photos","Photos"]
  ]){
    const o=node("option",t);
    o.value=v;
    filter.append(o);
  }
  const results=node("div");
  body.append(input,filter);
  const voice=window.SpeechRecognition||
    window.webkitSpeechRecognition;
  if(voice)body.append(button("Voice Search",()=>{
    const r=new voice();
    r.lang="hi-IN";
    r.onresult=e=>{
      input.value=e.results[0][0].transcript;
      update();
    };
    r.onerror=()=>alert("Voice search unavailable");
    r.start();
  }));
  body.append(results);
  await load();
  function update(){
    results.replaceChildren();
    const q=input.value.toLowerCase().trim();
    const items=library.filter(x=>
      (filter.value==="all"||x.type===filter.value)&&
      String(x.title||"").toLowerCase().includes(q)
    );
    const old=body;
    body=results;
    items.slice(0,100).forEach(x=>renderItem(x));
    if(!items.length)card("No matching content");
    body=old;
  }
  input.oninput=filter.onchange=update;
  update();
  input.focus();
}

function saved(){
  open("Favourites");
  const items=read("gu-saved");
  items.forEach(x=>renderItem(x,true));
  if(!items.length)card("No saved content yet");
}

function history(){
  open("Recently Viewed");
  body.append(button("Clear History",()=>{
    save("gu-history",[]);
    history();
  }));
  read("gu-history").forEach(x=>renderItem(x));
}

function bani(){
  open("Daily Bani");
  card("प्रभु जी तुम चंदन हम पानी",
    "गुरु रविदास जी की वाणी का आरंभिक पद।");
  card("भावार्थ",
    "ईश्वर और भक्त के बीच प्रेम, भक्ति और समर्पण का संबंध।");
  card("Source",
    "Guru Granth Sahib, Ang 694");
}

function darshan(){
  open("Daily Darshan");
  const c=card("धन धन सतगुरु रविदास महाराज जी");
  const img=node("img");
  img.src="./guru.jpg";
  img.alt="Guru Ravidas Ji devotional artwork";
  c.append(img);
}

function thought(){
  open("Daily Suvichar");
  const thoughts=[
    "सभी मनुष्यों का सम्मान करें।",
    "सेवा और करुणा को जीवन में अपनाएँ।",
    "समानता और भाईचारे को बढ़ावा दें।",
    "सत्य और विनम्रता का मार्ग अपनाएँ।",
    "भेदभाव से दूर रहें।"
  ];
  const day=Math.floor(Date.now()/86400000);
  card("आज का विचार",thoughts[day%thoughts.length]);
  card("Note","गुरु रविदास जी की शिक्षाओं से प्रेरित विचार।");
}

function calendar(){
  open("Religious Calendar");
  card(new Date().toLocaleDateString("hi-IN",{
    dateStyle:"full"
  }));
  card("Guru Ravidas Jayanti",
    "माघ पूर्णिमा के अवसर पर मनाई जाती है।");
  card("Events",
    "स्थानीय धार्मिक कार्यक्रमों की तारीख आयोजकों से सत्यापित करें।");
}

function biography(){
  open("Guru Ravidas Ji History");
  card("संत शिरोमणि गुरु रविदास जी",
    "गुरु रविदास जी भक्ति आंदोलन के प्रमुख संत थे। उनकी शिक्षाओं में समानता, प्रेम, भक्ति और मानव सम्मान का विशेष महत्व है।");
  card("Begampura",
    "एक ऐसे समाज की कल्पना जहाँ भेदभाव और दुःख न हो।");
}

function places(){
  open("Holy Places");
  for(const name of [
    "Shri Guru Ravidas Janam Asthan, Seer Govardhanpur, Varanasi",
    "Shri Guru Ravidas Temple, Varanasi"
  ]){
    const c=card(name);
    c.append(button("View Map",()=>window.open(
      "https://www.google.com/maps/search/?api=1&query="+
      encodeURIComponent(name),"_blank","noopener"
    )));
  }
}

function music(){
  close();
  document.querySelector(
    '#grb-social-header [data-target="music"]'
  )?.click();
}

function sleep(){
  open("Sleep Timer");
  const c=card("Stop local audio and video");
  [15,30,45,60].forEach(min=>{
    c.append(button(min+" minutes",()=>{
      clearTimeout(timer);
      timer=setTimeout(()=>{
        document.querySelectorAll("audio,video")
          .forEach(x=>x.pause());
      },min*60000);
      alert("Timer set for "+min+" minutes");
    }));
  });
  c.append(button("Cancel Timer",()=>{
    clearTimeout(timer);
    alert("Timer cancelled");
  }));
  card("Compatibility",
    "External YouTube players and background tabs may not support this timer.");
}

function offline(){
  open("Offline Library");
  const c=card("Offline Bani & Darshan",
    "Local devotional content can be accessed after the app cache is ready.");
  c.append(button("Read Bani",bani));
  c.append(button("View Darshan",darshan));
  card("Media",
    "External music and videos require internet. Saved links are not downloaded media.");
}

function appearance(){
  open("Advanced Appearance");
  const c=card("AMOLED Black");
  c.append(button("Enable",()=>{
    document.documentElement.dataset.guBlack="true";
    save("gu-black",true);
  }));
  c.append(button("Disable",()=>{
    delete document.documentElement.dataset.guBlack;
    save("gu-black",false);
  }));
  const color=node("input");
  color.type="color";
  color.value="#0866ff";
  color.oninput=()=>{
    document.documentElement.style.setProperty(
      "--gs-accent",color.value
    );
    const s=read("grb-user-settings-v1",{});
    s.accent=color.value;
    save("grb-user-settings-v1",s);
  };
  c.append(node("p","Custom Accent Colour"),color);
}

function account(){
  location.href="./portal.html";
}

function privacy(){
  open("Privacy & Security");
  card("Local Preferences",
    "This update stores preferences, favourites and viewing history on your device.");
  body.append(button("Clear Local History",()=>{
    save("gu-history",[]);
    alert("Local history cleared");
  }));
  body.append(button("Clear Favourites",()=>{
    if(confirm("Remove local favourites?"))
      save("gu-saved",[]);
  }));
  body.append(button("Account Portal",account));
}

function report(){
  open("Report Content");
  const c=card("Prepare a report");
  const input=node("textarea","","gu-input");
  input.placeholder="Describe the issue and content link";
  c.append(input,button("Copy Report",async()=>{
    try{
      await navigator.clipboard.writeText(input.value);
      alert("Report copied. Send it to the app administrator.");
    }catch{alert("Copy the text manually")}
  }));
}

function about(){
  open("About App");
  card("Guru Ravidas Bani","GRB "+VERSION);
  card("Content",
    "Devotional content with source and licence information where available.");
}

function notifications(){
  open("Notifications");
  const c=card("Notification Permission");
  c.append(button("Enable",async()=>{
    if(!("Notification" in window)){
      alert("Notifications unsupported");
      return;
    }
    const p=await Notification.requestPermission();
    alert("Permission: "+p);
  }));
  card("Daily reminders",
    "Automatic background notifications require a push messaging backend.");
}

const groups=[
 ["Devotional Features",[
  ["📖 Daily Bani",bani],
  ["🌅 Daily Darshan",darshan],
  ["🙏 Daily Suvichar",thought],
  ["📅 Religious Calendar",calendar],
  ["📚 Guru Ravidas Ji History",biography],
  ["📍 Holy Places",places],
  ["🎵 Bhajan Player",music]
 ]],
 ["Smart Features",[
  ["🔍 Universal Search",search],
  ["⭐ Favourites",saved],
  ["🕒 Recently Viewed",history],
  ["⏱ Sleep Timer",sleep],
  ["📥 Offline Library",offline],
  ["🔔 Notifications",notifications]
 ]],
 ["Advanced Settings",[
  ["🎨 AMOLED & Custom Colour",appearance],
  ["🔐 Account Management",account],
  ["🛡 Privacy & Security",privacy],
  ["🚩 Report Content",report],
  ["ℹ App Version",about]
 ]]
];

function extendMenu(){
  const drawer=$("#gs-drawer");
  if(!drawer||$("#gu-menu",drawer))return;
  const root=node("div");
  root.id="gu-menu";
  for(const [name,items] of groups){
    const section=node("section","","gs-group");
    section.append(node("h3",name));
    for(const [label,fn] of items){
      const b=node("button",label,"gs-action");
      b.onclick=()=>{
        drawer.querySelector(".gs-close")?.click();
        fn();
      };
      section.append(b);
    }
    root.append(section);
  }
  drawer.append(root);
}

function init(){
  if($("#gu-panel"))return;
  panel=node("div");
  panel.id="gu-panel";
  panel.hidden=true;
  const head=node("div","","gu-head");
  title=node("strong");
  head.append(button("←",close),title);
  body=node("div","","gu-body");
  panel.append(head,body);
  document.body.append(panel);

  if(read("gu-black",false))
    document.documentElement.dataset.guBlack="true";

  const home=$("#grb-home");
  if(home){
    const shortcuts=node("div","","gu-shortcuts");
    for(const [icon,label,fn] of [
      ["📖","Daily Bani",bani],
      ["🌅","Darshan",darshan],
      ["📅","Calendar",calendar],
      ["🎵","Bhajan",music],
      ["📚","History",biography],
      ["⭐","Saved",saved],
      ["👥","Community",()=>{const b=document.getElementById("grbCommunityOpen");if(b)b.click();else alert("Online community unavailable. Try again when connected.");}],
      ["▦","See All",()=>document.getElementById("grb-menu")?.click()]
    ]){
      const b=node("button");
      b.append(node("span",icon),node("div",label));
      b.onclick=fn;
      shortcuts.append(b);
    }
    const stories=home.querySelector(".grb-stories");
    if(stories){
      stories.after(shortcuts);
      const covers=[["Daily Bani",bani,"1764596798247.jpg"],["Darshan",darshan,"guru.jpg"],["Bhajan",music,"1773680201128.png"]];
      for(const [label,fn,image] of covers.reverse()){
        const b=node("button","","grb-story");
        const img=node("img"); img.src=image; img.alt=label;
        b.append(img,node("span",label)); b.onclick=fn; stories.prepend(b);
      }
    } else home.prepend(shortcuts);
  }

  const searchButton=$("#grb-search-btn");
  if(searchButton)searchButton.onclick=search;

  extendMenu();
  new MutationObserver(extendMenu).observe(
    document.body,{childList:true,subtree:true}
  );

  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!panel.hidden)close();
  });
}

if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init);
else init();

})();

(()=>{
'use strict';

const $=id=>document.getElementById(id);

let library={pages:[]};
let pages=[];
let current=0;
let lang='hi';
let font=24;
let saved=new Set();

function read(key,fallback){
 try{
  return JSON.parse(
   localStorage.getItem('grb-bani-'+key)
  )??fallback;
 }catch(e){return fallback}
}

function write(key,value){
 try{
  localStorage.setItem(
   'grb-bani-'+key,JSON.stringify(value)
  );
 }catch(e){}
}

saved=new Set(read('bookmarks',[]));
font=Math.min(42,Math.max(16,Number(read('font',24))||24));
lang=read('language','hi')==='pa'?'pa':'hi';

document.body.classList.toggle(
 'night',read('night',false)
);

function status(text){
 $('status').textContent=text;
}

function textOf(page){
 return page[lang]||'';
}

function titleOf(page){
 return page[lang==='pa'?'title_pa':'title_hi']||
 page.title||'पृष्ठ '+page.page;
}

function languageUI(){
 $('hindi').classList.toggle('active',lang==='hi');
 $('punjabi').classList.toggle('active',lang==='pa');
 $('baniText').style.fontSize=font+'px';
}

function empty(){
 status('प्रामाणिक आदि प्रकाश ग्रंथ अभी जोड़ा नहीं गया है।');
}

function list(items){
 $('reader').hidden=true;
 $('list').hidden=false;
 $('list').replaceChildren();

 if(!items.length){
  status(pages.length?
   'कोई बाणी नहीं मिली।':
   'प्रामाणिक ग्रंथ अभी उपलब्ध नहीं है।'
  );
  return;
 }

 status(items.length+' पृष्ठ उपलब्ध');

 for(const page of items){
  const b=document.createElement('button');
  b.className='entry';

  const title=document.createElement('strong');
  title.textContent=titleOf(page);

  const detail=document.createElement('small');
  detail.textContent='पृष्ठ '+page.page+
   (saved.has(String(page.page))?' • Saved':'');

  b.append(title,detail);

  b.onclick=()=>openPage(pages.indexOf(page));
  $('list').append(b);
 }
}

function openPage(index){
 if(!pages.length)return empty();

 current=Math.max(0,Math.min(pages.length-1,index));
 const page=pages[current];

 $('list').hidden=true;
 $('reader').hidden=false;

 $('pageNumber').textContent=
  'पृष्ठ '+page.page+' • '+(current+1)+' / '+pages.length;

 $('baniTitle').textContent=titleOf(page);

 $('baniText').textContent=textOf(page)||
  'इस भाषा का प्रामाणिक संस्करण अभी उपलब्ध नहीं है।';

 $('baniText').lang=lang;

 $('bookmark').textContent=
  saved.has(String(page.page))?'★ Saved':'☆ Save';

 $('prev').disabled=current===0;
 $('next').disabled=current===pages.length-1;

 write('lastPage',String(page.page));

 languageUI();
 status('');
 $('reader').scrollIntoView({block:'start'});
}

$('readBook').onclick=()=>openPage(0);
$('contents').onclick=()=>list(pages);

$('bookmarks').onclick=()=>{
 list(pages.filter(p=>saved.has(String(p.page))));
};

$('resume').onclick=()=>{
 const last=read('lastPage','');
 const i=pages.findIndex(p=>String(p.page)===last);
 openPage(Math.max(0,i));
};

$('bookmark').onclick=()=>{
 if(!pages.length)return;

 const id=String(pages[current].page);

 if(saved.has(id))saved.delete(id);
 else saved.add(id);

 write('bookmarks',[...saved]);
 $('bookmark').textContent=
  saved.has(id)?'★ Saved':'☆ Save';
};

$('prev').onclick=()=>openPage(current-1);
$('next').onclick=()=>openPage(current+1);

function setLang(value){
 lang=value;
 write('language',lang);
 languageUI();

 if(!$('reader').hidden)openPage(current);
 else search();
}

$('hindi').onclick=()=>setLang('hi');
$('punjabi').onclick=()=>setLang('pa');

$('larger').onclick=()=>{
 font=Math.min(42,font+2);
 write('font',font);
 languageUI();
};

$('smaller').onclick=()=>{
 font=Math.max(16,font-2);
 write('font',font);
 languageUI();
};

$('theme').onclick=()=>{
 const enabled=document.body.classList.toggle('night');
 write('night',enabled);
};

function search(){
 const q=$('search').value.trim().toLowerCase();

 list(pages.filter(p=>
  [
   p.title,p.title_hi,p.title_pa,
   p.hi,p.pa,p.page
  ].join(' ').toLowerCase().includes(q)
 ));
}

$('search').oninput=search;

$('audio').onclick=()=>{
 location.href='./music.html?category=Bani';
};

$('offline').onclick=async()=>{
 if(!pages.length)return empty();

 try{
  if(!('caches' in window)){
   throw Error('Offline cache unsupported');
  }

  const cache=await caches.open('grb-bani-offline-v1');

  await cache.addAll([
   './bani.html',
   './grb-bani-master.css',
   './grb-bani-master.js',
   './data/bani-library.json',
   './guru.jpg'
  ]);

  status('बाणी इस डिवाइस पर Offline Reading के लिए सेव हुई।');
 }catch(e){
  status('Offline save नहीं हो पाया।');
 }
};

async function load(){
 const url='./data/bani-library.json';

 try{
  let response;

  try{
   response=await fetch(url,{cache:'no-store'});
   if(!response.ok)throw Error('Network unavailable');
  }catch(e){
   response=await caches.match(url);
   if(!response)throw e;
  }

  library=await response.json();

  pages=(Array.isArray(library.pages)?library.pages:[])
   .filter(p=>
    p&&p.page!==undefined&&
    (typeof p.hi==='string'||typeof p.pa==='string')
   );

  $('sourceText').textContent=
   [library.source,library.edition]
    .filter(Boolean).join(' • ')||
   'प्रामाणिक ग्रंथ का स्रोत अभी नहीं जोड़ा गया है।';

  if(library.pdf){
   const url=new URL(library.pdf,location.href);

   if(url.protocol==='https:'){
    $('pdf').href=url.href;
    $('pdf').hidden=false;
   }
  }

  languageUI();
  list(pages);

 }catch(e){
  status('ग्रंथ लोड नहीं हो पाया।');
 }
}

if('serviceWorker' in navigator){
 navigator.serviceWorker.register(
  './bani-sw.js',{scope:'./bani.html'}
 ).catch(()=>{});
}

load();
})();

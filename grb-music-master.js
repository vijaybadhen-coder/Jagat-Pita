(()=>{
'use strict';

const $=id=>document.getElementById(id);
const audio=$('audio');

const categories=[
 'All Music','Bani','Gurbani','Shabad',
 'Kirtan','Shalok','Katha','Bhajan','Saved Music'
];

let tracks=[];
let selected='All Music';
const requestedCategory=new URLSearchParams(
 location.search
).get('category');

if(categories.includes(requestedCategory)){
 selected=requestedCategory;
}
let current=null;
let shuffle=false;
let repeat=false;
let saved=new Set();

try{
 saved=new Set(JSON.parse(
  localStorage.getItem('grb-saved-audio')||'[]'
 ));
}catch(e){}

function persist(){
 try{
  localStorage.setItem(
   'grb-saved-audio',
   JSON.stringify([...saved])
  );
 }catch(e){
  $('status').textContent='Saved music storage unavailable.';
 }
}

function visible(){
 const q=$('search').value.trim().toLowerCase();

 return tracks.filter(t=>{
  const categoryOK=
   selected==='All Music'||
   (selected==='Saved Music'&&saved.has(t.url))||
   t.category===selected;

  const text=[
   t.title,t.category,t.artist||'',t.tags||''
  ].join(' ').toLowerCase();

  return categoryOK&&text.includes(q);
 });
}

function button(text,label,fn){
 const b=document.createElement('button');
 b.textContent=text;
 b.setAttribute('aria-label',label);
 b.onclick=fn;
 return b;
}

function toggleSave(t){
 if(!t)return;

 if(saved.has(t.url))saved.delete(t.url);
 else saved.add(t.url);

 persist();
 render();
}

function render(){
 const list=visible();
 $('tracks').replaceChildren();
 $('categoryTitle').textContent=selected;
 $('count').textContent=list.length+' Audio';

 for(const t of list){
  const row=document.createElement('div');
  row.className='track';

  if(current?.url===t.url){
   row.classList.add('selected');
  }

  const icon=document.createElement('div');
  icon.className='track-icon';
  icon.textContent='♫';

  const info=document.createElement('div');
  info.className='track-info';

  const title=document.createElement('strong');
  title.textContent=t.title;

  const sub=document.createElement('small');
  sub.textContent=t.category+' • Audio';

  info.append(title,sub);

  const play=button(
   current?.url===t.url&&!audio.paused?'Ⅱ':'▶',
   'Play '+t.title,
   ()=>playTrack(t)
  );

  const heart=button(
   saved.has(t.url)?'♥':'♡',
   'Save '+t.title,
   ()=>toggleSave(t)
  );

  row.append(icon,info,play,heart);
  $('tracks').append(row);
 }

 $('saveCurrent').textContent=
  current&&saved.has(current.url)?'♥':'♡';

 $('status').textContent=list.length?'':(
  tracks.length?
  'इस Category में अभी कोई Audio नहीं है।':
  'अभी अधिकृत MP3 Audio उपलब्ध नहीं है।'
 );
}

for(const category of categories){
 const b=button(category,category,()=>{
  selected=category;

  document.querySelectorAll('#categories button')
   .forEach(x=>x.classList.toggle(
    'active',x===b
   ));

  render();
 });

 if(category===selected)b.classList.add('active');
 $('categories').append(b);
}

async function playTrack(t){
 if(!t)return;

 try{
  if(current?.url===t.url&&!audio.paused){
   audio.pause();
   return;
  }

  if(current?.url!==t.url){
   current=t;
   audio.src=t.url;
  }

  $('nowTitle').textContent=t.title;
  $('nowCategory').textContent=t.category;

  if('mediaSession' in navigator&&
     'MediaMetadata' in window){
   navigator.mediaSession.metadata=
    new MediaMetadata({
     title:t.title,
     artist:t.artist||'Guru Ravidas Music',
     album:t.category,
     artwork:[{
      src:new URL('./guru.jpg',location.href).href
     }]
    });
  }

  await audio.play();

 }catch(e){
  $('status').textContent=
   'Audio नहीं चल पाया। Source URL जांचें।';
 }
}

function step(direction){
 let list=visible();

 if(!list.length||
    !list.some(t=>t.url===current?.url)){
  list=tracks;
 }

 if(!list.length)return;

 const index=list.findIndex(
  t=>t.url===current?.url
 );

 let n=index<0?0:
  (index+direction+list.length)%list.length;

 if(shuffle&&list.length>1){
  n=(index+1+Math.floor(
   Math.random()*(list.length-1)
  ))%list.length;
 }

 if(list[n]?.url===current?.url){
  audio.currentTime=0;
  audio.play().catch(()=>{});
 }else{
  playTrack(list[n]);
 }
}

function time(n){
 if(!Number.isFinite(n))return '0:00';

 return Math.floor(n/60)+':'+
  String(Math.floor(n%60)).padStart(2,'0');
}

$('play').onclick=()=>{
 if(current)playTrack(current);
 else playTrack(visible()[0]||tracks[0]);
};

$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);

$('shuffle').onclick=()=>{
 shuffle=!shuffle;
 $('shuffle').classList.toggle('enabled',shuffle);
};

$('repeat').onclick=()=>{
 repeat=!repeat;
 audio.loop=repeat;
 $('repeat').classList.toggle('enabled',repeat);
};

$('saveCurrent').onclick=()=>toggleSave(current);
$('search').oninput=render;

$('seek').oninput=()=>{
 if(Number.isFinite(audio.duration)){
  audio.currentTime=
   audio.duration*Number($('seek').value)/100;
 }
};

audio.addEventListener('timeupdate',()=>{
 $('elapsed').textContent=time(audio.currentTime);
 $('duration').textContent=time(audio.duration);

 if(Number.isFinite(audio.duration)&&audio.duration>0){
  $('seek').value=
   audio.currentTime/audio.duration*100;
 }
});

audio.addEventListener('play',()=>{
 $('play').textContent='Ⅱ';
 render();
});

audio.addEventListener('pause',()=>{
 $('play').textContent='▶';
 render();
});

audio.addEventListener('ended',()=>step(1));

audio.addEventListener('error',()=>{
 $('status').textContent=
  'Audio unavailable. Source may have changed.';
});

if('mediaSession' in navigator){
 const handlers={
  play:()=>audio.play().catch(()=>{}),
  pause:()=>audio.pause(),
  previoustrack:()=>step(-1),
  nexttrack:()=>step(1)
 };

 for(const [action,handler] of Object.entries(handlers)){
  try{
   navigator.mediaSession.setActionHandler(action,handler);
  }catch(e){}
 }
}

async function load(){
 try{
  const response=await fetch(
   './data/audio-library.json',
   {cache:'no-store'}
  );

  if(!response.ok)throw Error('Library unavailable');

  const data=await response.json();

  tracks=(Array.isArray(data)?data:[])
   .filter(t=>
    t.title&&t.url&&
    /^https:\/\//i.test(t.url)&&
    /\.(mp3|m4a|ogg|wav|aac|flac|opus)(?:[?#].*)?$/i
     .test(t.url)
   );

  render();

 }catch(e){
  $('status').textContent=
   'Audio Library load नहीं हुई।';
 }
}

load();
})();

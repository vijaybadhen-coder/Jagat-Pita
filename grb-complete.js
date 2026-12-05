
const $=id=>document.getElementById(id);

const body=$('gcm-content');
const status=$('gcm-status');

const el=(tag,text='')=>{
 const n=document.createElement(tag);
 n.textContent=text;
 return n
};

const btn=(text,fn)=>{
 const b=el('button',text);
 b.type='button';
 b.onclick=()=>Promise.resolve()
 .then(fn)
 .catch(e=>status.textContent=e.message);
 return b
};

const get=(key,d)=>{
 try{
  return JSON.parse(localStorage.getItem(key))??d
 }catch{return d}
};

const put=(key,value)=>
 localStorage.setItem(key,JSON.stringify(value));

const url=v=>{
 try{
  const u=new URL(v,location.href);
  return ['https:','http:'].includes(u.protocol)?u.href:''
 }catch{return ''}
};

function a(text,href){

 const n=el('a',text);
 n.href=url(href)||'./index.html';

 if(n.origin!==location.origin){
  n.target='_blank';
  n.rel='noopener noreferrer'
 }

 return n
}

function card(title,text=''){

 const c=el('article');
 c.className='gcm-card';
 c.append(el('h3',title));

 if(text)c.append(el('p',text));

 body.append(c);
 return c
}

const savedKey='grb-complete-saved-v1';

const views={
 search:'Search',
 saved:'Saved',
 notifications:'Notifications',
 stories:'Darshan Stories',
 reels:'Reels',
 calendar:'Calendar',
 history:'History',
 settings:'Settings',
 live:'Live'
};

let view=new URLSearchParams(location.search)
.get('view')||'search';

if(!views[view])view='search';

for(const [k,t] of Object.entries(views)){
 const n=btn(t,()=>{
  location.search='?view='+k
 });
 n.setAttribute('aria-current',String(k===view));
 $('gcm-nav').append(n)
}

$('gcm-title').textContent=views[view];

if(get('grb-complete-dark',false)){
 document.body.classList.add('gcm-dark')
}

async function load(file){

 try{
  const r=await fetch('./data/'+file+'.json');
  if(!r.ok)throw Error();
  return await r.json()
 }catch{return null}

}

const items=(d,...keys)=>
 Array.isArray(d)?d:
 keys.map(k=>d?.[k]).find(Array.isArray)||[];

const audioURL=x=>{

 const u=url(x.audioUrl||x.audio||x.src||x.url);

 return u&&
 /\.(mp3|m4a|ogg|wav|aac|flac)(\?|#|$)/i.test(u)&&
 !/(youtube\.com|youtu\.be)/i.test(u)?u:''
};

const secs=v=>{

 if(typeof v==='number')return v;

 if(!/^\d+(?::\d+){1,2}$/.test(v||'')){
  return Infinity
 }

 return v.split(':').reduce((a,b)=>a*60+Number(b),0)
};

async function library(){

 const [audio,vid,photo,bani]=await Promise.all(
  ['audio-library','videos','photos','bani-library'].map(load)
 );

 return [

 ...items(audio,'tracks','items')
 .filter(audioURL)
 .map(x=>({...x,type:'Music',url:audioURL(x)})),

 ...items(vid,'items','videos')
 .map(x=>({...x,type:'Video'})),

 ...items(photo,'items','photos')
 .map(x=>({...x,type:'Gallery'})),

 ...items(bani,'pages','items')
 .map((x,i)=>({
  id:i,
  type:'Bani',
  title:x.title||'Bani • '+(i+1),
  description:[x.hindi,x.gurmukhi,x.text]
   .filter(x=>typeof x==='string').join(' '),
  url:'./bani.html'
 }))

 ]
}

const key=x=>x.type+':'+(x.id??x.url??x.title);

function render(x,remove=false){

 const c=card(
  String(x.title||'Guru Ravidas Bani'),
  [x.type,x.channel,x.artist,x.license]
  .filter(Boolean).join(' • ')
 );

 if(url(x.thumbnail)){

  const im=el('img');
  im.src=url(x.thumbnail);
  im.alt='';
  im.loading='lazy';
  im.referrerPolicy='no-referrer';
  c.prepend(im)

 }

 if(x.description&&x.type==='Bani'){
  c.append(el('p',String(x.description).slice(0,180)))
 }

 if(x.type==='Music'&&audioURL(x)){

  const au=el('audio');
  au.controls=true;
  au.preload='none';
  au.src=audioURL(x);
  c.append(au)

 }else if(url(x.url)){
  c.append(a('Open',x.url))
 }

 if(x.type==='Video'&&Number.isFinite(x.views)){
  c.append(el('small',
   x.views.toLocaleString('en-IN')+' views (source data)'
  ))
 }

 c.append(btn(remove?'Remove':'Save',()=>{

  let list=get(savedKey,[]).filter(y=>key(y)!==key(x));

  if(!remove)list.unshift(x);

  put(savedKey,list.slice(0,300));

  status.textContent=remove?'Removed':'Saved on this device';

  if(remove)c.remove()

 }));

}

async function accountUpdates(){

 const c=card(
  'Account updates',
  'Login करके अपनी Community posts का वास्तविक approval status देखें।'
 );

 const {firebaseConfig}=await import('./firebase-config.js');

 const {initializeApp,getApps}=await import(
  'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js'
 );

 const {getAuth,onAuthStateChanged}=await import(
  'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js'
 );

 const {
  getFirestore,
  collection,
  query,
  where,
  limit,
  getDocs
 }=await import(
  'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js'
 );

 const app=getApps()[0]||initializeApp(firebaseConfig);

 let generation=0;

 onAuthStateChanged(getAuth(app),async user=>{

  const run=++generation;
  body.replaceChildren(c);
  c.replaceChildren(el('h3','Account updates'));

  if(!user){
   c.append(a('Login / Register','./portal.html'));
   return
  }

  try{

   const snap=await getDocs(query(
    collection(getFirestore(app),'socialPosts'),
    where('uid','==',user.uid),
    limit(50)
   ));

   if(run!==generation)return;

   c.append(el('p',snap.empty?
    'कोई Community post नहीं है।':
    'आपकी posts का status:'
   ));

   for(const doc of snap.docs){

    const d=doc.data();

    c.append(el('p',
     (d.approved?'Approved: ':'Approval pending: ')+
     String(d.text||'').slice(0,100)
    ))

   }

  }catch{

   c.append(el('p',
    'Status पढ़ा नहीं जा सका। Internet और Firestore permissions जांचें।'
   ))

  }

 });

}

async function main(){

 if(view==='settings'){

  const c=card(
   'Appearance & privacy',
   'ये settings इसी device पर रहती हैं।'
  );

  c.append(

   btn('Toggle dark mode',()=>{

    const on=document.body.classList.toggle('gcm-dark');
    put('grb-complete-dark',on)

   }),

   a('Account / Login / Admin','./portal.html'),
   a('My Profile','./profile.html'),

   btn('Clear this library’s saved items',()=>{

    if(confirm('Saved items हटाएँ?')){
     localStorage.removeItem(savedKey);
     status.textContent='Cleared'
    }

   })

  );

  return
 }

 if(view==='calendar'){

  card(
   new Date().toLocaleDateString('hi-IN',{dateStyle:'full'}),
   'गुरु रविदास जयंती माघ पूर्णिमा पर मनाई जाती है। स्थानीय आयोजन की तारीख आयोजक से जांचें।'
  );

  return
 }

 if(view==='history'){

  card(
   'गुरु रविदास जी',
   'भक्ति आंदोलन के प्रमुख संत, जिनकी शिक्षाओं में समानता, भक्ति और मानव सम्मान का महत्व है।'
  );

  card(
   'बेगमपुरा',
   'भेदभाव और दुःख से मुक्त समाज की कल्पना।'
  );

  card('अमृत बाणी').append(
   a('Open Bani reader','./bani.html')
  );

  return
 }

 if(view==='notifications'){
  await accountUpdates();
  return
 }

 if(view==='live'){

  card(
   'Live streaming',
   'कोई सत्यापित live stream source configured नहीं है। इस app में broadcasting चालू नहीं है।'
  );

  return
 }

 if(view==='saved'){

  const list=get(savedKey,[]);

  if(!list.length){
   card(
    'No saved items',
    'Search, Story या Reels से सामग्री Save करें।'
   )
  }

  list.forEach(x=>render(x,true));

  card('Existing saved collections').append(
   a('Music','./music.html?category=Saved'),
   a('Bani bookmarks','./bani.html')
  );

  return
 }

 status.textContent='Library loading…';

 const all=await library();

 status.textContent='';

 if(view==='stories'||view==='reels'){

  const rows=all.filter(x=>
   view==='stories'?
    x.type==='Gallery':
    x.type==='Video'&&secs(x.duration)<=60
  );

  if(!rows.length)card('Content unavailable');

  rows.slice(0,80).forEach(x=>render(x));

  return
 }

 const input=el('input');
 input.type='search';
 input.placeholder='Bani, MP3, video, photo खोजें';

 body.before(input);

 const select=el('select');

 for(const v of ['All','Music','Bani','Video','Gallery']){
  const o=el('option',v);
  o.value=v;
  select.append(o)
 }

 input.after(select);

 function filter(){

  body.replaceChildren();

  const q=input.value.trim().toLowerCase();

  const rows=all.filter(x=>
   (select.value==='All'||x.type===select.value)&&
   [x.title,x.description,x.channel,x.artist,x.category]
   .join(' ').toLowerCase().includes(q)
  );

  status.textContent=rows.length+' results';

  rows.slice(0,100).forEach(x=>render(x));

  if(!rows.length)card('No matching content');

 }

 input.oninput=select.onchange=filter;

 filter();

}

main().catch(e=>
 status.textContent='Unavailable: '+e.message
);

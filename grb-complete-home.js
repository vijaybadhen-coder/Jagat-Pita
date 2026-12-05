(()=>{
const link=page=>
 location.assign('./grb-complete.html?view='+page);

const go=file=>location.assign('./'+file);

const norm=e=>e.textContent.trim().toLowerCase();

function fix(){

 const header=document.querySelector('#grb-social-header');

 if(header){

  const tabs=header.querySelector('.grb-tabs');

  if(tabs){

   let bani=tabs.querySelector('[data-gcm-bani]')||
   [...tabs.querySelectorAll('button,a')].find(e=>
    ['community','bani'].includes(norm(e))||
    e.dataset.target==='community'
   );

   if(!bani){
    bani=document.createElement('button');
    bani.type='button';
    bani.className='grb-tab';
    bani.textContent='📖 Bani';
    tabs.append(bani)
   }

   bani.dataset.gcmBani='1';

   if(!/bani/i.test(bani.textContent)){
    const s=bani.querySelector('span');
    if(s)s.textContent='Bani';
    else bani.textContent='📖 Bani'
   }

   for(const e of tabs.querySelectorAll('button,a')){
    if(e!==bani&&(
     ['profile','account','community','bani'].includes(norm(e))||
     ['account','profile','community','bani'].includes(e.dataset.target)
    ))e.dataset.gcmHidden='1'
   }
  }
 }

 const root=document.querySelector('#grb-home');

 if(root&&!root.querySelector('.gcm-home-tools')){

  const bar=document.createElement('div');
  bar.className='gcm-home-tools';

  for(const [name,view] of [
   ['Search','search'],
   ['Saved','saved'],
   ['Notifications','notifications'],
   ['Story','stories'],
   ['Reels','reels'],
   ['Calendar','calendar'],
   ['History','history'],
   ['Settings','settings']
  ]){
   const a=document.createElement('a');
   a.textContent=name;
   a.href='./grb-complete.html?view='+view;
   bar.append(a)
  }

  const c=document.createElement('a');
  c.href='#community';
  c.dataset.gcmCommunity='1';
  c.textContent='Community';
  bar.append(c);

  const anchor=root.querySelector(
   '#grbPostComposer,.gu-shortcuts'
  );

  if(anchor)anchor.after(bar);
  else root.prepend(bar)
 }

 const avatar=document.querySelector(
  '#grbPostComposer .grbp-avatar,#grb-home .grb-welcome .grb-avatar'
 );

 if(avatar){
  avatar.tabIndex=0;
  avatar.setAttribute('role','button');
  avatar.setAttribute('aria-label','My profile')
 }
}

function openCommunity(){

 const b=document.querySelector('#grbCommunityOpen');

 if(b)b.click();
 else alert('Community अभी उपलब्ध नहीं है। Internet और Login जांचें।')
}

window.addEventListener('click',e=>{

 const t=e.target.closest?.('button,a,img,[data-gcm-bani]');

 if(!t)return;

 let action;

 if(t.matches(
  '#grbPostComposer .grbp-avatar,#grb-home .grb-welcome .grb-avatar'
 )){
  action=()=>go('profile.html')
 }

 else if(t.closest('[data-gcm-bani]')){
  action=()=>go('bani.html')
 }

 else if(t.closest('#grb-social-header')&&(
  t.dataset.target==='music'||norm(t)==='music'
 )){
  action=()=>go('music.html')
 }

 else if(t.id==='grb-search-btn'){
  action=()=>link('search')
 }

 else if(t.dataset.gcmCommunity){
  action=openCommunity
 }

 else if(t.closest('.gu-shortcuts')){

  const label=norm(t);

  if(label.includes('community'))action=openCommunity;
  else if(label.includes('daily bani'))action=()=>go('bani.html');
  else if(label.includes('bhajan'))action=()=>go('music.html');
  else if(label.includes('saved'))action=()=>link('saved');
  else if(label.includes('calendar'))action=()=>link('calendar');
  else if(label.includes('history'))action=()=>link('history');

 }

 if(action){
  e.preventDefault();
  e.stopImmediatePropagation();
  action()
 }

},true);

window.addEventListener('keydown',e=>{

 if(['Enter',' '].includes(e.key)&&e.target.matches?.(
  '#grbPostComposer .grbp-avatar,#grb-home .grb-welcome .grb-avatar'
 )){
  e.preventDefault();
  go('profile.html')
 }

});

function start(){
 fix();
 new MutationObserver(fix).observe(
  document.body,{childList:true,subtree:true}
 )
}

if(document.readyState==='loading'){
 document.addEventListener('DOMContentLoaded',start)
}else start();

})();

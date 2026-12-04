(()=>{
'use strict';

function updateNav(){
 const header=document.getElementById('grb-social-header');
 if(!header)return;

 const items=header.querySelectorAll(
  'button,a,[role="button"]'
 );

 for(const el of items){
  const label=el.textContent.trim().toLowerCase();

  if(label==='profile'){
   el.style.setProperty('display','none','important');
   el.setAttribute('aria-hidden','true');
   el.tabIndex=-1;
  }

  if(label==='community'&&!el.dataset.baniNav){
   el.dataset.baniNav='1';
   el.replaceChildren();

   const icon=document.createElement('span');
   icon.textContent='📖';
   icon.style.cssText=
    'display:block;font-size:26px;line-height:1.2';

   const text=document.createElement('span');
   text.textContent='Bani';

   el.append(icon,text);
   el.setAttribute('aria-label','Bani');

   if(el.tagName==='A'){
    el.href='./bani.html';
   }
  }
 }
}

document.addEventListener('click',e=>{
 const item=e.target.closest('[data-bani-nav="1"]');

 if(item){
  e.preventDefault();
  e.stopImmediatePropagation();
  location.href='./bani.html';
 }
},true);

updateNav();

new MutationObserver(updateNav).observe(
 document.body,{
  childList:true,
  subtree:true
 }
);
})();

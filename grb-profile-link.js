(()=>{
 const go=()=>location.href='./profile.html';

 function connect(){
  const root=document.getElementById('grb-home');
  if(!root)return;

  const composer=root.querySelector(
   '.grb-unified-composer,.grb-composer,[class*="composer"]'
  );

  const avatar=composer?.querySelector('img');

  if(avatar&&!avatar.dataset.profileLink){
   avatar.dataset.profileLink='1';
   avatar.style.cursor='pointer';
   avatar.tabIndex=0;
   avatar.setAttribute('role','button');
   avatar.setAttribute('aria-label','My Profile');

   avatar.addEventListener('click',e=>{
    e.preventDefault();
    e.stopImmediatePropagation();
    go();
   },true);

   avatar.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){
     e.preventDefault();
     go();
    }
   });
  }
 }

 document.addEventListener('click',e=>{
  const target=e.target.closest(
   '#grb-social-header button,#grb-social-header a'
  );
  if(target&&target.textContent.trim().toLowerCase()==='profile'){
   e.preventDefault();
   e.stopImmediatePropagation();
   go();
  }
 },true);

 connect();

 new MutationObserver(connect).observe(
  document.body,{childList:true,subtree:true}
 );
})();

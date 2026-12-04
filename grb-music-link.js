(()=>{
 document.addEventListener('click',e=>{
  const el=e.target.closest(
   'button,a,[role="button"]'
  );

  if(!el)return;

  const label=(
   el.getAttribute('aria-label')||
   el.textContent||''
  ).trim();

  if(/^(?:🎵\s*)?(music|audio|bhajan|संगीत|भजन)$/i.test(label)){
   e.preventDefault();
   e.stopImmediatePropagation();
   location.href='./music.html';
  }
 },true);
})();

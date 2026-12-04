import {firebaseConfig} from './firebase-config.js?v=3';

import {
 initializeApp
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';

import {
 getAuth,onAuthStateChanged,updateProfile,signOut
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';

import {
 getFirestore,doc,getDoc,collection,query,
 where,getDocs,limit
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=getFirestore(app);
const $=id=>document.getElementById(id);

let user=null;
let data={};
let registeredName='';
let currentTab='posts';
let generation=0;

function key(){
 return 'grb-private-profile-v1:'+user.uid;
}

function read(){
 try{return JSON.parse(localStorage.getItem(key())||'{}')}
 catch{return {}}
}

function store(){
 localStorage.setItem(key(),JSON.stringify(data));
}

function message(text){
 $('message').textContent=text;
 $('message').hidden=!text;
}

function paint(){
 $('name').textContent=user.displayName||registeredName||'My Profile';
 $('bio').textContent=data.bio||'जय गुरुदेव • धन गुरुदेव';
 $('avatar').src=data.photo||'./guru.jpg';
 $('cover').src=data.cover||'./guru.jpg';
}

function paragraph(text){
 const p=document.createElement('p');
 p.textContent=text;
 return p;
}

async function render(tab){
 currentTab=tab;
 const token=++generation;
 const box=$('content');
 box.replaceChildren();

 document.querySelectorAll('[data-tab]').forEach(b=>{
  b.classList.toggle('active',b.dataset.tab===tab);
 });

 if(!user)return;

 if(tab==='about'){
  box.append(
   paragraph('About Me'),
   paragraph(data.bio||'जय गुरुदेव • धन गुरुदेव'),
   paragraph('Guru Ravidas Bani Member')
  );
  return;
 }

 if(tab==='photos'){
  for(const src of [data.photo,data.cover].filter(Boolean)){
   const img=document.createElement('img');
   img.src=src;
   img.style.cssText='width:48%;border-radius:12px;margin:1%';
   box.append(img);
  }
  if(!box.children.length)box.append(paragraph('No personal photos yet.'));
  return;
 }

 box.append(paragraph('Loading your posts...'));

 try{
  const result=await getDocs(query(
   collection(db,'socialPosts'),
   where('uid','==',user.uid),
   limit(50)
  ));

  if(token!==generation)return;

  box.replaceChildren();

  const posts=result.docs.map(d=>d.data());
  posts.sort((a,b)=>
   (b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)
  );

  if(!posts.length){
   box.append(paragraph('आपकी कोई पोस्ट अभी उपलब्ध नहीं है।'));
  }

  for(const post of posts){
   const article=document.createElement('article');
   article.className='post';

   const status=paragraph(
    post.approved?'Published':'Pending approval'
   );
   status.className='muted';

   article.append(status,paragraph(post.text||''));
   box.append(article);
  }
 }catch(e){
  if(token===generation){
   box.replaceChildren(paragraph('Posts load नहीं हुईं: '+e.code));
  }
 }
}

onAuthStateChanged(auth,async u=>{
 const token=++generation;
 user=u;
 data={};
 registeredName='';

 $('profile').hidden=true;
 $('guest').hidden=!!u;
 $('settings').hidden=!u;

 if(!u){
  $('content').replaceChildren();
  message('');
  return;
 }

 data=read();

 try{
  const snap=await getDoc(doc(db,'users',u.uid));
  if(token!==generation)return;
  registeredName=snap.data()?.name||'';
 }catch(e){
  if(token!==generation)return;
 }

 paint();
 $('profile').hidden=false;
 message('');
 render('posts');
});

$('login').onclick=()=>{
 location.href='./portal.html';
};

$('account').onclick=()=>{
 location.href='./portal.html';
};

$('dashboard').onclick=()=>{
 location.href='./portal.html';
};

$('edit').onclick=()=>{
 if(!user)return;
 $('editName').value=user.displayName||registeredName;
 $('editBio').value=data.bio||'';
 $('editor').showModal();
};

$('cancel').onclick=()=>$('editor').close();

$('save').onclick=async()=>{
 if(!user)return;
 const name=$('editName').value.trim();
 if(!name)return alert('Name लिखें।');

 $('save').disabled=true;
 try{
  await updateProfile(user,{displayName:name});
  data.bio=$('editBio').value.trim();
  store();
  paint();
  $('editor').close();
  render(currentTab);
 }catch(e){
  alert('Save failed: '+e.message);
 }finally{
  $('save').disabled=false;
 }
};

async function upload(file,field){
 if(!user||!file)return;
 const uid=user.uid;

 if(!file.type.startsWith('image/')){
  return alert('Image file चुनें।');
 }

 if(file.size>15*1024*1024){
  return alert('15 MB से छोटी फोटो चुनें।');
 }

 const url=URL.createObjectURL(file);

 try{
  const img=new Image();
  img.src=url;
  await img.decode();

  const max=field==='photo'?400:1000;
  const ratio=Math.min(1,max/Math.max(img.width,img.height));

  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.width*ratio));
  canvas.height=Math.max(1,Math.round(img.height*ratio));

  canvas.getContext('2d').drawImage(
   img,0,0,canvas.width,canvas.height
  );

  if(!user||user.uid!==uid)return;

  data[field]=canvas.toDataURL('image/jpeg',0.8);
  store();
  paint();
  render(currentTab);
 }catch(e){
  alert('Photo save नहीं हुई: '+e.message);
 }finally{
  URL.revokeObjectURL(url);
 }
}

$('photoBtn').onclick=()=>$('photoFile').click();
$('coverBtn').onclick=()=>$('coverFile').click();

$('photoFile').onchange=e=>upload(e.target.files[0],'photo');
$('coverFile').onchange=e=>upload(e.target.files[0],'cover');

$('settings').onclick=()=>{
 if(user)$('menu').showModal();
};

$('closeMenu').onclick=()=>$('menu').close();

$('removePhotos').onclick=()=>{
 if(!user)return;
 if(!confirm('Reset personal photos?'))return;
 delete data.photo;
 delete data.cover;
 store();
 paint();
 render(currentTab);
};

$('logout').onclick=async()=>{
 try{
  await signOut(auth);
  location.replace('./index.html');
 }catch(e){
  alert(e.message);
 }
};

document.querySelectorAll('[data-tab]').forEach(b=>{
 b.onclick=()=>render(b.dataset.tab);
});

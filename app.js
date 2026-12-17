'use strict';
const $ = selector => document.querySelector(selector);
const icons = {
  discord:'<path fill="currentColor" stroke="none" d="M20 4.6a18 18 0 0 0-4.6-1.4l-.6 1.3a18 18 0 0 0-5.6 0l-.6-1.3A18 18 0 0 0 4 4.6C1 9 0 13 .5 17.3a19 19 0 0 0 5.7 3l1.2-2-1.9-.9.5-.4c3.8 1.8 8.2 1.8 12 0l.5.4-1.9.9 1.2 2a19 19 0 0 0 5.7-3C24 13 23 9 20 4.6ZM8.2 15c-2.6 0-2.6-4.7 0-4.7s2.6 4.7 0 4.7Zm7.6 0c-2.6 0-2.6-4.7 0-4.7s2.6 4.7 0 4.7Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 19l-1.5-1.5M5 19l1.5-1.5M19 5l-1.5 1.5"/>',
  moon:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  heart:'<path d="M12 21 3.8 13A6 6 0 0 1 12 4.8 6 6 0 0 1 20.2 13Z"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2"/>',
  sort:'<path d="M3 6h18M3 12h13M3 18h8"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  cross:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>'
};
function icon(key){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>';
}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
function get(key,fallback){
  try {return JSON.parse(localStorage.getItem('alta-eventos:'+key))??fallback} catch {return fallback}
}
function save(key,value){
  try {localStorage.setItem('alta-eventos:'+key,JSON.stringify(value))}
  catch {notify('Preferência válida só nesta página.')}
}
let noticeTimer;
function notify(message){
  const el=$('#notice');
  clearTimeout(noticeTimer);
  el.hidden=false;
  el.textContent=message;
  noticeTimer=setTimeout(()=>el.hidden=true,3000);
}
const cards=$('#cards'), query=$('#query'), viewer=$('#viewer'), full=$('#full');
const saved=new Set(get('favoritos',[]));
let favorites=false, selected;
function theme(light){
  document.body.classList.toggle('light',light);
  $('#theme').innerHTML=icon(light?'moon':'sun');
  $('#theme').ariaLabel='Ativar tema '+(light?'escuro':'claro');
}
theme(get('claro',false));
$('#theme').onclick=()=>{const light=!document.body.classList.contains('light');theme(light);save('claro',light)};
function view(list){
  cards.classList.toggle('rows',list);
  $('#grid').ariaPressed=String(!list);
  $('#list').ariaPressed=String(list);
}
view(get('lista',false));
$('#grid').onclick=()=>{view(false);save('lista',false)};
$('#list').onclick=()=>{view(true);save('lista',true)};
const normalize=str=>str.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,'');
const label=str=>str.toLowerCase().replace(/(^|[ -])(\p{L}+)/gu,(match,space,word,offset)=>{
  if (offset && ['do','da','de'].includes(word)) return match;
  return space+(['cs','go','tr'].includes(word)?word.toUpperCase():word[0].toUpperCase()+word.slice(1));
});
const copyText=icon('copy')+'Copiar';
const timers=new WeakMap();
async function copy(item,btn){
  let ok=false;
  try{await navigator.clipboard.writeText(item.coords);ok=true}catch{
    const field=document.createElement('textarea');
    field.value=item.coords;
    field.className='sr';
    (viewer.open?viewer:document.body).append(field);
    field.select();
    try {ok=document.execCommand('copy')}catch{}
    field.remove();
    btn.focus({preventScroll:true});
  }
  clearTimeout(timers.get(btn));
  btn.innerHTML=ok?icon('check')+'Copiado!':'Selecione o texto';
  if(!ok){
    const range=document.createRange();
    range.selectNodeContents(btn.parentElement.querySelector('code'));
    const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
  }
  timers.set(btn,setTimeout(()=>btn.innerHTML=copyText,1700));
}
function openImage(item){
  selected=item;
  $('#caption').textContent=item.nome;
  $('#position').textContent=item.coords;
  clearTimeout(timers.get($('#copyFull')));
  $('#copyFull').innerHTML=copyText;
  $('#photo').classList.remove('zoom');
  $('#photo').style.backgroundImage='url("miniaturas/'+item.id+'.webp")';
  full.style.visibility='hidden';
  full.onload=()=>{
    full.style.visibility='visible';
    $('#photo').style.backgroundImage='none';
  };
  full.onerror=()=>{
    $('#caption').textContent=item.nome+' • Apenas miniatura disponível';
  };
  full.alt=item.nome;
  full.src='imagens/'+item.id+'.png';
  viewer.showModal();
}
viewer.onclose=()=>{
  if(viewer.open)return;
  full.onload=full.onerror=null;
  full.removeAttribute('src');
};
$('#copyFull').onclick=()=>copy(selected,$('#copyFull'));
$('#close').onclick=()=>viewer.close();
viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
full.onclick=e=>{
  const photo=$('#photo'), rect=full.getBoundingClientRect();
  if(photo.classList.toggle('zoom')){
    photo.scrollLeft=(e.clientX-rect.left)/rect.width*full.width-photo.clientWidth/2;
    photo.scrollTop=(e.clientY-rect.top)/rect.height*full.height-photo.clientHeight/2;
  }
};
const opening=[32,31,39,26,21,14,38,41,11,24,5,23].map(i=>locais[i-1]);
const standard=[...new Set([...opening,...locais])];
const collator=new Intl.Collator('pt-BR',{numeric:true,sensitivity:'base'});
const sorts={
  az:(a,b)=>collator.compare(a.nome,b.nome),
  za:(a,b)=>collator.compare(b.nome,a.nome),
  new:(a,b)=>b.id.localeCompare(a.id),
  old:(a,b)=>a.id.localeCompare(b.id)
};
function counts(){
  const n=locais.filter(p=>saved.has(p.id)).length;
  $('#nFav').textContent=n;
  $('#nFav').hidden=!n;
  $('#total').textContent=locais.length;
}
function card(p,index){
  const el=document.createElement('article'), name=label(p.nome);
  el.innerHTML='<div class="preview"><button class="pic"><img><span>'+icon('expand')+'</span></button><button class="overlay like">'+icon('heart')+'</button></div>'+
   '<div class="detail"><div><h2></h2><div class="coords">'+icon('cross')+'<code></code></div></div><button class="copy">'+copyText+'</button></div>';
  const find=s=>el.querySelector(s), img=find('img'), like=find('.like');
  img.alt=name;
  img.loading=index<6?'eager':'lazy';
  img.src='miniaturas/'+p.id+'.webp';
  find('h2').textContent=name;
  find('code').textContent=p.coords;
  find('.pic').ariaLabel='Ampliar imagem de '+name;
  find('.pic').onclick=()=>openImage(p);
  find('.copy').ariaLabel='Copiar coordenadas de '+name;
  find('.copy').onclick=e=>copy(p,e.currentTarget);
  like.ariaLabel='Favoritar '+name;
  like.ariaPressed=String(saved.has(p.id));
  like.onclick=()=>{
    if(saved.has(p.id))saved.delete(p.id);else saved.add(p.id);
    save('favoritos',[...saved]);
    like.ariaPressed=String(saved.has(p.id));
    if(favorites)render();else counts();
  };
  return el;
}
function render(){
  const term=normalize(query.value);
  $('#all').ariaPressed=String(!favorites);
  $('#fav').ariaPressed=String(favorites);
  counts();
  $('#clear').hidden=!query.value;
  $('kbd').hidden=!!query.value;
  const items=standard.filter(p=>(!favorites||saved.has(p.id))&&[p.nome,p.coords].some(s=>normalize(s).includes(term)));
  const sort=sorts[$('#order').value];
  if(sort)items.sort(sort);
  cards.replaceChildren(...items.map(card));
  $('#results').textContent=items.length+(items.length===1?' local':' locais');
  $('#results').className=term&&items.length?'matches':'sr';
  $('#empty').hidden=!!items.length;
  const noFav=favorites&&!saved.size;
  $('#empty h2').textContent=noFav?'Nenhum favorito ainda':'Nenhum local encontrado';
  $('#empty p').textContent=noFav?'Use o coração na imagem para salvar um local.':'Tente outro nome ou parte das coordenadas.';
}
$('#all').onclick=()=>{favorites=false;render()};
$('#fav').onclick=()=>{favorites=true;render()};
$('#order').onchange=render;
query.oninput=render;
$('#clear').onclick=()=>{query.value='';render();query.focus()};
$('#reset').onclick=()=>{favorites=false;$('#clear').click()};
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!viewer.open&&e.target!==query&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();query.focus()}
});
render();

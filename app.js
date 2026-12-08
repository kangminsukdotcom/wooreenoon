const $=id=>document.getElementById(id);let posts=[],filtered=[],active=null,lastFocus=null;const reader=$('reader');
const formatDate=p=>{const parts=new Intl.DateTimeFormat('en',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Seoul'}).formatToParts(new Date(p.date));const value=type=>parts.find(p=>p.type===type).value;return `${value('year')}-${value('month')}-${value('day')}`};
function filter(){filtered=posts;$('gallery').replaceChildren(...filtered.map(p=>{const b=document.createElement('button');b.className='tile';b.tabIndex=-1;b.setAttribute('aria-label',`${formatDate(p)} 기록 읽기`);const img=document.createElement('img');img.src='thumbs/'+p.id+'.jpg?v=20261130-fixed';img.onerror=()=>{img.onerror=null;img.src=p.images[0]+'?v=20261130-fixed'};img.alt='';img.loading='lazy';img.decoding='async';b.append(img);b.onclick=()=>open(p.id);return b}));if($('gallery').firstElementChild)$('gallery').firstElementChild.tabIndex=0;$('count').textContent=`기록 ${posts.length}개`;$('empty').hidden=filtered.length>0;$('random').disabled=!filtered.length;layout();}
function open(id){const p=posts.find(p=>p.id===id);if(!p)return;active=p;if(!reader.open){lastFocus=document.activeElement;reader.showModal();document.body.style.overflow='hidden'}$('date').textContent=formatDate(p);$('date').dateTime=p.date;$('caption').textContent=p.caption||'사진에 함께 남겨진 글이 없습니다.';$('original').href='https://www.instagram.com/p/'+encodeURIComponent(p.id)+'/';$('photos').replaceChildren(...p.images.map((src,i)=>{const img=document.createElement('img');img.src=src+'?v=20261130-fixed';img.alt=`${formatDate(p)} 사진 ${i+1}, 총 ${p.images.length}장`;return img}));const list=filtered.some(x=>x.id===id)?filtered:posts,index=list.findIndex(x=>x.id===id);$('position').textContent=`${index+1} / ${list.length}`;$('previous').disabled=index>=list.length-1;$('next').disabled=index<=0;history.replaceState(null,'','#post='+encodeURIComponent(id));reader.scrollTop=0;}
function move(delta){if(!active)return;const list=filtered.some(x=>x.id===active.id)?filtered:posts,i=list.findIndex(p=>p.id===active.id),p=list[i+delta];if(p)open(p.id)}
function close(){reader.close()}
reader.addEventListener('close',()=>{document.body.style.overflow='';history.replaceState(null,'',location.pathname+location.search);lastFocus?.focus()});reader.addEventListener('click',e=>{if(e.target===reader){const r=reader.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});$('close').onclick=close;$('previous').onclick=()=>move(1);$('next').onclick=()=>move(-1);document.addEventListener('keydown',e=>{if(reader.open&&e.key==='ArrowLeft'){e.preventDefault();move(1)}if(reader.open&&e.key==='ArrowRight'){e.preventDefault();move(-1)}});$('random').onclick=()=>open(filtered[Math.floor(Math.random()*filtered.length)].id);
fetch('data.json').then(r=>{if(!r.ok)throw Error('Archive unavailable');return r.json()}).then(data=>{posts=data.posts.filter(p=>p.images.length).sort((a,b)=>b.date.localeCompare(a.date));filter();if(!data.status.complete)$('notice').textContent=`현재 ${posts.length}개의 기록을 담고 있으며, 전체 계정의 모든 기록이 포함된 것은 아닙니다.`;const match=location.hash.match(/^#post=(.+)$/);if(match)open(decodeURIComponent(match[1]));}).catch(()=>{$('count').textContent='기록을 불러오지 못했습니다.';$('empty').hidden=false;$('empty').textContent='기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'});
// Density zoom keeps the day under the gesture anchored while the grid reflows.
let tileSize=32,columns=1,pinch=null,suppressClickUntil=0;
const gallery=$('gallery');
function layout(size=tileSize,anchorY=innerHeight/2,anchorX=innerWidth/2){
 const oldWidth=gallery.clientWidth,oldCell=oldWidth/columns;
 const relativeY=Math.max(0,scrollY+anchorY-gallery.offsetTop);
 const index=Math.min(Math.max(0,filtered.length-1),Math.floor(relativeY/oldCell)*columns+Math.floor(anchorX/oldCell));
 const fraction=(relativeY%oldCell)/oldCell;
 tileSize=Math.max(24,Math.min(128,size));columns=Math.max(1,Math.floor(oldWidth/tileSize));
 gallery.style.setProperty('--columns',columns);
 const cell=oldWidth/columns;
 $('zoom-reset').textContent=Math.round(tileSize);$('zoom-reset').setAttribute('aria-label',`사진 크기 ${Math.round(tileSize)}픽셀. 누르면 32픽셀로 초기화`);
 $('zoom-out').disabled=tileSize<=24;$('zoom-in').disabled=tileSize>=128;
 if(filtered.length)scrollTo(0,Math.max(0,gallery.offsetTop+(Math.floor(index/columns)+fraction)*cell-anchorY));
}
$('zoom-in').onclick=()=>layout(tileSize*1.25);$('zoom-out').onclick=()=>layout(tileSize/1.25);$('zoom-reset').onclick=()=>layout(32);
window.addEventListener('resize',()=>layout());
gallery.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();layout(tileSize*Math.exp(-e.deltaY*.008),e.clientY,e.clientX)}},{passive:false});
const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
gallery.addEventListener('touchstart',e=>{if(e.touches.length===2){pinch={distance:distance(e.touches),size:tileSize};suppressClickUntil=Date.now()+500;e.preventDefault()}},{passive:false});
gallery.addEventListener('touchmove',e=>{if(pinch&&e.touches.length===2){e.preventDefault();layout(pinch.size*distance(e.touches)/pinch.distance,(e.touches[0].clientY+e.touches[1].clientY)/2,(e.touches[0].clientX+e.touches[1].clientX)/2);suppressClickUntil=Date.now()+500}},{passive:false});
gallery.addEventListener('touchend',e=>{if(e.touches.length<2)pinch=null});gallery.addEventListener('touchcancel',()=>{pinch=null});
gallery.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('keydown',e=>{if(reader.open||$('about').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.ctrlKey||e.metaKey)return;if(e.key==='+'||e.key==='='){e.preventDefault();layout(tileSize*1.25)}if(e.key==='-'){e.preventDefault();layout(tileSize/1.25)}if(e.target.classList.contains('tile')){const all=[...gallery.children],i=all.indexOf(e.target),delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns}[e.key];if(delta!==undefined&&all[i+delta]){e.preventDefault();all[i+delta].focus()}}});
layout();

gallery.addEventListener('focusin',e=>{const b=e.target.closest('.tile');if(b){gallery.querySelectorAll('.tile[tabindex="0"]').forEach(x=>x.tabIndex=-1);b.tabIndex=0}});

const about=$('about');
$('about-open').onclick=()=>{about.showModal();about.scrollTop=0};
$('about-close').onclick=()=>about.close();
about.addEventListener('close',()=>$('about-open').focus());
about.addEventListener('click',e=>{if(e.target===about){const r=about.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)about.close()}});

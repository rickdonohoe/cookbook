'use strict';
const el=document.querySelector('#rating-app');
const status=document.querySelector('#rating-status'),dialog=document.querySelector('#export-ratings'),output=document.querySelector('#ratings-text');
const base=new URL(/\/charlotte(?:\/index\.html|\/)$/.test(location.pathname)?'../':'./',location.href);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='ricks-cookbook-household-rating-v1';
let recipes=[],sizes={},state={entries:{},current:null},idx=0,storageOK=true;
try{const old=JSON.parse(localStorage.getItem(key)||'null');if(old&&typeof old.entries==='object'&&old.entries)state={entries:old.entries,current:old.current||null}}catch{storageOK=false}
const valid=n=>Number.isInteger(n)&&n>=0&&n<=10;
const record=r=>state.entries[r.id];
const ratings=()=>recipes.filter(r=>valid(record(r)?.rating));
const skipped=()=>recipes.filter(r=>record(r)?.skipped===true);
const completed=()=>ratings().length+skipped().length;
function save(){try{localStorage.setItem(key,JSON.stringify(state));storageOK=true}catch{storageOK=false;status.textContent='This browser could not save your progress. Copy your ratings before closing the page.'}}
function setIndex(index){idx=Math.min(recipes.length,Math.max(0,index));state.current=recipes[idx]?.id||'finished';save();render();const heading=el.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}
function settlePhoto(img){if(!(img instanceof HTMLImageElement)||!img.complete)return;const frame=img.closest('.photo-frame');if(!frame)return;frame.classList.toggle('photo-ready',img.naturalWidth>0);frame.classList.toggle('photo-failed',!img.naturalWidth)}
el.addEventListener('load',e=>settlePhoto(e.target),true);
el.addEventListener('error',e=>settlePhoto(e.target),true);
function render(){
 const total=recipes.length,done=completed(),r=recipes[idx];
 const progress='<div class="rating-progress"><div><strong>'+done+' of '+total+' reviewed</strong><span>'+ratings().length+' rated'+(skipped().length?', '+skipped().length+' skipped':'')+'</span></div><progress aria-label="Recipes reviewed" max="'+total+'" value="'+done+'"></progress></div>';
 if(!r){el.innerHTML=progress+'<section class="rating-finished"><h1>'+ (done===total?'All recipes reviewed':'End of the list')+'</h1><p>'+ratings().length+' ratings ready to copy. '+(skipped().length?'Skipped recipes keep their existing cookbook ratings.':'')+'</p><div class="rating-actions"><button data-action="copy" class="primary">Copy ratings</button><button data-action="back">Previous recipe</button><button data-action="unreviewed">Review unreviewed recipes</button><button data-action="review">Review from the beginning</button></div></section>'+(!storageOK?'<p>Progress could not be saved. Copy your ratings before closing.</p>':'');return}
 const entry=record(r);const rating=valid(entry?.rating)?entry.rating:undefined;const saved=valid(r.rickRating)?r.rickRating:null;
 const selected=rating??saved;
 const ratingLabel=rating!==undefined?'Saved on this device: '+rating+'/10'+(saved!==null&&saved!==rating?' (cookbook: '+saved+'/10)':''):saved!==null?'Existing cookbook rating: '+saved+'/10':'Not rated yet';
 const currentRating=ratingLabel+(entry?.skipped?' (skipped in this review)':'');
 const wh=r.image&&sizes[r.image.src],orientation=wh&&wh[0]/wh[1]<.9?'portrait':'landscape';
 const known=wh&&Number.isFinite(wh[0])&&wh[0]>0&&Number.isFinite(wh[1])&&wh[1]>0;
 const img=r.image?'<img src="'+esc(new URL(r.image.src,base).href)+'" alt="'+esc(r.title)+'" '+(known?'width="'+wh[0]+'" height="'+wh[1]+'" ':'')+'decoding="async">':'';
 const photo=r.image?'<figure class="rating-photo '+orientation+'">'+(known?'<span class="photo-frame" style="--photo-ratio:'+wh[0]+' / '+wh[1]+';--photo-ratio-number:'+(wh[0]/wh[1])+'">'+img+'</span>':img)+'</figure>':'';
 const categories={chicken:'Chicken',beef:'Beef',vegetarian:'Vegetarian',seafood:'Seafood',salads:'Salads',soups:'Soups',sides:'Sides',sauces:'Sauces',desserts:'Baking & sweets'};
 const info='<section class="rating-info"><p class="rating-position">Recipe '+(idx+1)+' of '+total+' / '+esc(categories[r.category]||'Recipe')+'</p><h1>'+esc(r.title)+'</h1><a class="rating-recipe-link" target="_blank" rel="noopener noreferrer" href="'+esc(new URL('#recipe/'+encodeURIComponent(r.id),base).href)+'">View recipe ↗</a>'+'<h2>How much did you enjoy it?</h2><p id="current-rating" class="current-rating'+(selected!==null?' saved-indicator':'')+'">'+esc(currentRating)+'</p><div class="score-grid" role="group" aria-label="Rate out of 10" aria-describedby="current-rating">'+Array.from({length:11},(_,n)=>'<button type="button" data-score="'+n+'" aria-label="Rate '+n+' out of 10" aria-pressed="'+String(selected===n)+'">'+n+'</button>').join('')+'</div><div class="score-labels"><span>Not for us</span><span>Loved it</span></div><button type="button" class="skip-button" data-action="skip">Skip / never tried it</button></section>';
 el.innerHTML=progress+'<article class="rating-card '+(r.image?orientation:'no-photo')+'">'+photo+info+'</article><div class="rating-actions"><button data-action="back" '+(idx===0?'disabled':'')+'>← Previous</button><button data-action="next">Next →</button></div><p class="local-note">One household rating. Saved in this browser only. Copy your ratings to send them to your cookbook assistant.</p>'+(!storageOK?'<p>Progress could not be saved. Copy your ratings before closing.</p>':'');
 el.querySelectorAll('.photo-frame img').forEach(settlePhoto);
}
function summary(){
 const actual=ratings();
 return ['Cookbook household ratings (out of 10)',...actual.map(r=>r.title+': '+record(r).rating+'/10 ['+r.id+']'),'',actual.length+' rated, '+skipped().length+' skipped (do not change skipped recipe ratings).'].join('\n');
}
async function copyRatings(){
 output.value=summary();if(typeof dialog.showModal==='function'&&!dialog.open)dialog.showModal();else if(!dialog.open)dialog.setAttribute('open','');output.focus();output.select();
 try{await navigator.clipboard.writeText(output.value);status.textContent='Ratings copied. Paste them into your cookbook chat.'}catch{status.textContent='Select and copy the ratings from the text box.'}
}
document.querySelector('#copy-rating').addEventListener('click',copyRatings);
document.querySelector('#copy-summary').addEventListener('click',copyRatings);
el.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const r=recipes[idx],action=b.dataset.action;
 if(b.dataset.score!==undefined&&r){state.entries[r.id]={rating:Number(b.dataset.score)};setIndex(idx+1);return}
 if(action==='skip'&&r){state.entries[r.id]={skipped:true};setIndex(idx+1);return}
 if(action==='back')setIndex(idx-1);
 if(action==='next')setIndex(idx+1);
 if(action==='review')setIndex(0);
 if(action==='unreviewed'){const next=recipes.findIndex(r=>!record(r));setIndex(next<0?0:next)}
 if(action==='copy')copyRatings();
});
Promise.all([fetch(new URL('recipes.json',base),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Recipes unavailable');return r.json()}),fetch(new URL('photo-sizes.json',base)).then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([r,s])=>{
 recipes=r.slice().sort((a,b)=>a.title.localeCompare(b.title,'en-GB'));sizes=s;
 const current=recipes.findIndex(r=>r.id===state.current);
 idx=state.current==='finished'?recipes.length:current>=0?current:Math.max(0,recipes.findIndex(r=>!record(r)));
 render();
}).catch(()=>{el.innerHTML='<p>Could not load recipes. Please refresh to try again.</p>'});

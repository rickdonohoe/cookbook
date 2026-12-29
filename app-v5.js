'use strict';
const browser=typeof document!=='undefined';
const app=browser?document.querySelector('#app'):null;
const cats={chicken:'Chicken',beef:'Beef',vegetarian:'Vegetarian',seafood:'Seafood',salads:'Salads',soups:'Soups',sides:'Sides',sauces:'Sauces',desserts:'Baking & sweets'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=id=>recipes.find(r=>r.id===id);
let recipes=[],sizes={},query='',category='all',timing='all',active=null,design=browser?(document.body.dataset.design||'market'):'market',checks={},timer,ready=false;
try{checks=JSON.parse(localStorage.getItem('ricks-cookbook-checks')||'{}')||{}}catch{}
const saveChecks=()=>{try{localStorage.setItem('ricks-cookbook-checks',JSON.stringify(checks))}catch{}};
const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>';
const source=r=>r.source?.name?'<span class="source">'+(r.source.links?.length?external(r.source.links[0].url,r.source.name):esc(r.source.name))+'</span>':'';
const owner=r=>typeof r.rickRating==='number'||r.rickFavourite===true?'<span class="owner-mark">'+esc([r.rickFavourite===true?'Our favourite':'',typeof r.rickRating==='number'?'Our rating: '+r.rickRating+'/10':''].filter(Boolean).join(' / '))+'</span>':'';
const formatTime=n=>n===0?'No cooking':n<60?n+' min':Math.floor(n/60)+' hr'+(n%60?' '+n%60+' min':'');
const time=r=>r.totalLabel||(r.totalMinutes!=null?formatTime(r.totalMinutes):'');
const shortTime=r=>time(r).length>35?'Slow cooker':time(r);
const score=r=>typeof r.rickRating==='number'?r.rickRating:5;
const count=c=>c==='all'?recipes.length:recipes.filter(r=>r.category===c).length;
const route=r=>'#recipe/'+encodeURIComponent(r.id);
const orientation=wh=>!wh||!wh[1]?'unknown':wh[0]/wh[1]<.90?'portrait':wh[0]/wh[1]>1.25?'landscape':'square';
const orientationFor=r=>r.image?orientation(sizes[r.image.src]):'none';
// Reserve the loaded photo's exact geometry before any image bytes arrive.
function photoFrame(img,w,h){return '<span class="photo-frame" style="--photo-ratio:'+w+' / '+h+';--photo-ratio-number:'+(w/h)+'">'+img+'</span>'}
function settlePhoto(img){if(!(img instanceof HTMLImageElement)||!img.complete)return;const frame=img.closest('.photo-frame');if(!frame)return;frame.classList.toggle('photo-ready',img.naturalWidth>0);frame.classList.toggle('photo-failed',!img.naturalWidth)}
function settlePhotos(root){root.querySelectorAll('.photo-frame img').forEach(settlePhoto)}
if(browser){
 app.addEventListener('load',e=>settlePhoto(e.target),true);
 app.addEventListener('error',e=>settlePhoto(e.target),true);
}
function imageTag(r,eager=false,preview=false){
 if(!r.image)return '';
 const wh=sizes[r.image.src],thumb=preview&&wh?.length>=4,src=thumb?'thumb-'+r.image.src:r.image.src,w=wh?.[thumb?2:0],h=wh?.[thumb?3:1];
 const known=Number.isFinite(w)&&w>0&&Number.isFinite(h)&&h>0;
 // Width descriptors correspond to the actual files. The frame continues to reserve the medium photo's ratio.
 const responsive=thumb&&design==='market'&&wh.length>=6&&wh[4]<w
  ?' srcset="'+esc('small-'+r.image.src)+' '+wh[4]+'w, '+esc(src)+' '+w+'w" sizes="(max-width:365px) calc(100vw - 34px), (max-width:700px) calc((100vw - 46px) / 2), (max-width:1050px) calc((100vw - 84px) / 3), (max-width:1360px) calc((100vw - 100px) / 3), 420px"':'';
 const img='<img src="'+esc(src)+'"'+responsive+' alt="'+esc(r.title)+'" '+(known?'width="'+w+'" height="'+h+'" ':'')+'loading="'+(eager?'eager':'lazy')+'" decoding="async"'+(eager?' fetchpriority="high"':'')+'>';
 return design==='market'&&known?photoFrame(img,w,h):img;
}
function imageLink(r,className='thumb',eager=false){return r.image?'<a class="'+className+' '+orientationFor(r)+'" href="'+route(r)+'" tabindex="-1" aria-hidden="true">'+imageTag(r,eager,!eager)+'</a>':''}
function detailPhoto(r){if(!r.image)return '';const sameCredit=r.image.url===r.source.links?.[0]?.url||r.image.credit===r.source.name||r.image.credit?.startsWith(r.source.name+' · ');return '<figure class="recipe-photo '+orientationFor(r)+'">'+imageTag(r,true)+(sameCredit?'':'<figcaption>Photo: '+(r.image.url?external(r.image.url,r.image.credit):esc(r.image.credit))+'</figcaption>')+'</figure>'}
function titleLink(r){return '<a class="recipe-link" href="'+route(r)+'">'+esc(r.title)+'</a>'}
function meta(r){return '<div class="meta">'+(shortTime(r)?'<span>'+esc(shortTime(r))+'</span>':'')+'<span>'+esc(r.yield)+'</span>'+(r.nutrition.protein!=null?'<span>'+esc(r.nutrition.protein)+'g protein</span>':'')+'</div>'}
const searchText=r=>[r.title,cats[r.category],r.source.name,...r.tags,...r.ingredients.flatMap(g=>g.items)].join(' ').toLowerCase();
function matches(r){return (category==='all'||r.category===category)&&(timing==='all'||(r.totalMinutes!=null&&r.totalMinutes<=Number(timing)))&&query.trim().toLowerCase().split(/\s+/).every(x=>searchText(r).includes(x))}
function getItems(){return recipes.filter(matches).sort((a,b)=>score(b)-score(a)||a.title.localeCompare(b.title,'en-GB'))}
function controls(){return '<div class="search-controls"><input id="search" type="search" value="'+esc(query)+'" aria-label="Search recipes and ingredients" placeholder="Find a recipe or ingredient"><select id="category" aria-label="Recipe category"><option value="all" '+(category==='all'?'selected':'')+'>All categories</option>'+Object.entries(cats).map(([k,v])=>'<option value="'+k+'" '+(k===category?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select><select id="timing" aria-label="Cooking time">'+[['all','Any cooking time'],['20','20 min or less'],['30','30 min or less'],['60','1 hour or less']].map(([k,v])=>'<option value="'+k+'" '+(k===timing?'selected':'')+'>'+v+'</option>').join('')+'</select></div>'}
const resetState=()=>{query='';category='all';timing='all'};
function contents(){
 return '<nav class="chapter-contents" aria-label="Category contents"><div class="contents-head"><h1>Contents</h1><span>'+recipes.length+' recipes</span></div><div class="contents-list">'+Object.entries(cats).filter(([k])=>count(k)>0).map(([k,v])=>'<div class="contents-row"><a class="chapter-jump" href="#chapter/'+k+'" aria-label="Jump to '+esc(v)+' recipes"><span class="chapter-name">'+esc(v)+'</span><span class="leader"></span><span class="chapter-count">'+count(k)+'</span></a><a class="chapter-browse" href="#category/'+k+'" aria-label="Browse all '+esc(v)+' recipes">Browse <span aria-hidden="true">↗</span></a></div>').join('')+'</div></nav>';
}
function feature(r,cl='feature-recipe'){return r?'<article class="'+cl+' '+orientationFor(r)+'">'+imageLink(r,'feature-image',true)+'<div class="feature-caption"><h2>'+titleLink(r)+'</h2>'+meta(r)+source(r)+owner(r)+'</div></article>':''}
function landing(){
 if(design==="market")return '<section class="landing">'+contents()+'</section>';
 const laksa=byId('fragrant-chicken-laksa')||recipes.find(r=>r.image),salad=byId('thai-glass-noodle-salad-with-chicken')||recipes.find(r=>r.image&&orientationFor(r)==='portrait');
 return '<section class="landing"><div class="landing-feature">'+feature(laksa)+'</div>'+contents()+'<div class="landing-duo">'+feature(laksa,'duo-wide')+feature(salad,'duo-tall')+'</div></section>';
}
function card(r,level=4){
 const imag=imageLink(r);
 return '<article class="recipe-card '+orientationFor(r)+(r.image?'':' no-image')+'">'+imag+'<div class="card-details"><h'+level+'>'+titleLink(r)+'</h'+level+'>'+meta(r)+source(r)+owner(r)+'</div></article>';
}
const catalogTitle=()=>category==='all'?'Recipe index':cats[category];
const countLabel=list=>list.length+' recipe'+(list.length===1?'':'s');
const filtersActive=()=>category!=='all'||!!query.trim()||timing!=='all';
function resultsMarkup(list){
 if(!list.length)return '<p class="empty">No matching recipes. <button data-reset-filters>Clear filters</button></p>';
 if(category==='all')return Object.entries(cats).filter(([k])=>list.some(r=>r.category===k)).map(([k,v])=>'<section class="recipe-chapter" id="chapter-'+k+'"><div class="chapter-heading"><h3 tabindex="-1">'+esc(v)+'</h3><a href="#category/'+k+'">Browse all '+count(k)+' ↗</a></div><div class="cards">'+list.filter(r=>r.category===k).map(r=>card(r,4)).join('')+'</div><a class="back-contents" href="#recipes" data-home>Back to contents ↑</a></section>').join('');
 return '<div class="cards flat-list">'+list.map(r=>card(r,3)).join('')+'</div>';
}
function homeMarkup(){
 const list=getItems();
 return '<div class="container home-layout">'+landing()+'<section class="catalog" id="catalog"><header class="catalog-head"><div class="catalog-heading"><h2 id="catalog-title" tabindex="-1">'+esc(catalogTitle())+'</h2><div class="result-info"><span id="result-count" aria-live="polite">'+countLabel(list)+'</span><button id="reset-filters" data-reset-filters'+(filtersActive()?'':' hidden')+'>Clear filters</button></div></div>'+controls()+'</header><div id="results" aria-label="Recipes">'+resultsMarkup(list)+'</div></section></div>';
}
function renderResults(){
 const el=document.querySelector('#results');if(!el)return;const list=getItems();
 document.querySelector('#result-count').textContent=countLabel(list);
 document.querySelector('#catalog-title').textContent=catalogTitle();
 document.querySelector('#reset-filters').hidden=!filtersActive();
 el.innerHTML=resultsMarkup(list);settlePhotos(el);
}
function renderHome(){
 active=null;app.innerHTML=homeMarkup();delete app.dataset.snapshot;document.title='Rick’s Cookbook';settlePhotos(app);
}
// This is a freshness check, not a security hash. If the recipe JSON is updated
// independently, the live renderer still shows the newest data.
function dataFingerprint(r,s){
 let h=2166136261;const value=JSON.stringify([r,s]);
 for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);
 return (h>>>0).toString(16);
}
function detail(r){
 active=r;document.title=r.title+' | Rick’s Cookbook';let i=0;const selected=new Set(checks[r.id]||[]),fact=[['Yield',r.yield,'']];
 if(time(r))fact.push(['Total time',time(r),'']);
 if(r.prepLabel||r.prepMinutes!=null)fact.push(['Prep time',r.prepLabel||formatTime(r.prepMinutes),'']);
 if(r.cookLabel||r.cookMinutes!=null)fact.push(['Cook time',r.cookLabel||formatTime(r.cookMinutes),'']);
 if(r.nutrition.kcal!=null)fact.push(['Energy',r.nutrition.kcal+' kcal',r.nutrition.label]);
 if(r.nutrition.protein!=null)fact.push(['Protein',r.nutrition.protein+' g','Per portion']);
 const groups=r.ingredients.map(g=>'<section class="ingredient-group">'+(g.name?'<h3>'+esc(g.name)+'</h3>':'')+g.items.map(text=>{const n=i++;return '<label class="ingredient"><input type="checkbox" data-ingredient="'+n+'" '+(selected.has(n)?'checked':'')+'><span>'+esc(text)+'</span></label>'}).join('')+'</section>').join('');
 const credit='<p class="credit-line">'+source(r)+'</p>';
 app.innerHTML='<article class="container recipe-page" data-recipe-id="'+esc(r.id)+'"><div class="recipe-nav"><a href="#category/'+esc(r.category)+'">‹ '+esc(cats[r.category])+' recipes</a><div><button data-copy>Copy recipe link</button><button data-print>Print recipe</button></div></div><header class="recipe-top '+orientationFor(r)+'"><div class="recipe-intro"><a class="category-label" href="#category/'+esc(r.category)+'">'+esc(cats[r.category])+'</a><h1 tabindex="-1">'+esc(r.title)+'</h1>'+owner(r)+credit+'<div class="facts">'+fact.map(([k,v,n])=>'<div class="fact"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong>'+(n?'<small>'+esc(n)+'</small>':'')+'</div>').join('')+'</div></div>'+detailPhoto(r)+'</header>'+(r.nutrition.basis?'<aside class="nutrition">'+esc(r.nutrition.basis)+'</aside>':'')+'<div class="recipe-body"><section class="ingredients"><div class="ingredient-head"><h2>Ingredients</h2><button data-reset-checks>Clear</button></div><p class="progress" id="ingredient-progress">'+selected.size+' of '+i+' checked</p>'+groups+'</section><section class="method"><h2>Method</h2><ol>'+r.method.map(s=>'<li><span>'+esc(s)+'</span></li>').join('')+'</ol>'+notes(r)+'</section></div></article>';
 settlePhotos(app);
 const img=app.querySelector('.recipe-photo img');if(img){const adapt=()=>{if(img.naturalWidth&&img.naturalHeight){const cls=orientation([img.naturalWidth,img.naturalHeight]);const top=img.closest('.recipe-top');if(!top)return;top.classList.remove('portrait','landscape','square','unknown');top.classList.add(cls);img.closest('.recipe-photo').classList.remove('portrait','landscape','square','unknown');img.closest('.recipe-photo').classList.add(cls)}};if(img.complete)adapt();img.addEventListener('load',adapt)}
}
function notes(r){return (r.servingIdeas.length?'<section class="notes"><h3>Serving ideas</h3><ul>'+r.servingIdeas.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></section>':'')+(r.notes.length?'<section class="notes"><h3>Recipe notes</h3><ul>'+r.notes.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></section>':'')}
function focusHeading(el){if(!el)return;el.tabIndex=-1;el.focus({preventScroll:true})}
function scrollToId(id,moveFocus=false){
 requestAnimationFrame(()=>{const target=document.getElementById(id);if(!target)return;if(moveFocus)focusHeading(target.querySelector('h2,h3')||target);target.scrollIntoView({block:'start',behavior:'instant'})});
}
function navigate(moveFocus=false,reuseHome=false){
 if(!ready)return;
 const h=location.hash||'#recipes';
 if(h.startsWith('#recipe/')){let r;try{r=byId(decodeURIComponent(h.slice(8)))}catch{}if(r){detail(r);if(moveFocus)focusHeading(app.querySelector('h1'));window.scrollTo({top:0,behavior:'instant'});return}}
 resetState();
 if(h.startsWith('#category/')){const c=h.slice(10);if(cats[c]){category=c;renderHome();scrollToId('catalog',moveFocus);return}}
 const showHome=()=>{if(!reuseHome)renderHome();else{active=null;document.title='Rick’s Cookbook';settlePhotos(app)}};
 if(h.startsWith('#chapter/')){const c=h.slice(9);if(cats[c]){showHome();scrollToId('chapter-'+c,moveFocus);return}}
 showHome();if(h==='#all')scrollToId('catalog',moveFocus);else{if(moveFocus)focusHeading(app.querySelector('h1'));window.scrollTo({top:0,behavior:'instant'})}
}
function gotoHash(hash){if(location.hash===hash)navigate(true);else location.hash=hash}
if(browser){
document.body.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(a&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){const href=a.getAttribute('href');if(href==='#app'){e.preventDefault();app.focus();app.scrollIntoView({block:'start',behavior:'instant'});return}if(href){e.preventDefault();gotoHash(href);return}}
 const b=e.target.closest('[data-design-choice]');if(b&&ready){design=b.dataset.designChoice;document.body.dataset.design=design;document.querySelectorAll('[data-design-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(active)detail(active);else renderHome();window.scrollTo(0,0);return}
 if(e.target.closest('[data-reset-filters]')&&ready){resetState();renderHome();scrollToId('catalog',true);return}
 if(e.target.closest('[data-print]')){window.print();return}
 if(e.target.closest('[data-copy]')){const url=new URL(location.href);url.pathname=url.pathname.replace(/contents-designs\.html$/,'');url.hash=location.hash;const msg=document.querySelector('#toast');(navigator.clipboard?.writeText(url.href)||Promise.reject()).then(()=>{msg.textContent='Recipe link copied';msg.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>msg.classList.remove('show'),2200)}).catch(()=>window.prompt('Copy recipe link',url.href));return}
 if(e.target.closest('[data-reset-checks]')&&active){delete checks[active.id];saveChecks();app.querySelectorAll('[data-ingredient]').forEach(x=>x.checked=false);document.querySelector('#ingredient-progress').textContent='0 of '+app.querySelectorAll('[data-ingredient]').length+' checked'}
});
app.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;if(ready)renderResults()}});
app.addEventListener('change',e=>{
 if(e.target.id==='category'){category=e.target.value;if(ready)renderResults()}
 if(e.target.id==='timing'){timing=e.target.value;if(ready)renderResults()}
 if(e.target.matches('[data-ingredient]')&&active){const set=new Set(checks[active.id]||[]),n=Number(e.target.dataset.ingredient);if(e.target.checked)set.add(n);else set.delete(n);checks[active.id]=[...set];saveChecks();document.querySelector('#ingredient-progress').textContent=set.size+' of '+app.querySelectorAll('[data-ingredient]').length+' checked'}
});
window.addEventListener('hashchange',()=>navigate(true));
Promise.all([fetch('recipes.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Recipes unavailable');return r.json()}),fetch('photo-sizes.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([r,s])=>{
 recipes=r;sizes=s;ready=true;
 const h=location.hash||'#recipes',canReuse=design==='market'&&app.dataset.snapshot===dataFingerprint(r,s)&&!!app.querySelector('#results')&&!(h.startsWith('#recipe/')||h.startsWith('#category/'));
 document.documentElement.classList.remove('route-pending');
 if(canReuse&&h==='#recipes'&&filtersActive()){renderResults();settlePhotos(app)}
 else navigate(false,canReuse);
}).catch(err=>{console.error(err);document.documentElement.classList.remove('route-pending');if(!app.dataset.snapshot)app.innerHTML='<p class="loading">Could not load recipes. Please refresh to try again.</p>';else{const msg=document.querySelector('#toast');msg.textContent='Could not refresh recipe details. Please reload to try again.';msg.classList.add('show')}});
}else if(typeof module!=='undefined'){
 module.exports={buildHome(r,s){recipes=r;sizes=s;resetState();return {markup:homeMarkup(),fingerprint:dataFingerprint(r,s)}}};
}

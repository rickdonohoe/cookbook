'use strict';
const app=document.querySelector('#app');
const cats={chicken:'Chicken',beef:'Beef',vegetarian:'Vegetarian',seafood:'Seafood',salads:'Salads',soups:'Soups',sides:'Sides',sauces:'Sauces',desserts:'Baking & sweets'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=id=>recipes.find(r=>r.id===id);
let recipes=[],sizes={},query='',category='all',sort='title',timing='all',active=null,design='book',checks={},timer;
try{checks=JSON.parse(localStorage.getItem('ricks-cookbook-checks')||'{}')||{}}catch{}
const saveChecks=()=>{try{localStorage.setItem('ricks-cookbook-checks',JSON.stringify(checks))}catch{}};
const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>';
const source=r=>'<span class="source">'+(r.source.links.length?external(r.source.links[0].url,r.source.name):esc(r.source.name))+'</span>';
const owner=r=>typeof r.rickRating==='number'||r.rickFavourite===true?'<span class="owner-mark">'+esc([r.rickFavourite===true?'Rick’s favourite':'',typeof r.rickRating==='number'?'Rick’s rating: '+r.rickRating+'/10':''].filter(Boolean).join(' · '))+'</span>':'';
const time=r=>r.totalMinutes!=null?(r.totalMinutes<60?r.totalMinutes+' min':Math.floor(r.totalMinutes/60)+' hr'+(r.totalMinutes%60?' '+r.totalMinutes%60+' min':'')):(r.timing||'');
const shortTime=r=>time(r).length>35?'Slow cooker':time(r);
const count=c=>c==='all'?recipes.length:recipes.filter(r=>r.category===c).length;
const route=r=>'#recipe/'+encodeURIComponent(r.id);
const orientation=wh=>!wh||!wh[1]?'unknown':wh[0]/wh[1]<.90?'portrait':wh[0]/wh[1]>1.25?'landscape':'square';
const orientationFor=r=>r.image?orientation(sizes[r.image.src]):'none';
function imageTag(r,eager=false){if(!r.image)return '';const wh=sizes[r.image.src];return '<img src="'+esc(r.image.src)+'" alt="'+esc(r.title)+'" '+(wh?'width="'+wh[0]+'" height="'+wh[1]+'" ':'')+'loading="'+(eager?'eager':'lazy')+'" decoding="async">'}
function imageLink(r,className='thumb',eager=false){return r.image?'<a class="'+className+' '+orientationFor(r)+'" href="'+route(r)+'" tabindex="-1" aria-hidden="true">'+imageTag(r,eager)+'</a>':''}
function detailPhoto(r){return r.image?'<figure class="recipe-photo '+orientationFor(r)+'">'+imageTag(r,true)+'<figcaption>Photo: '+(r.image.url?external(r.image.url,r.image.credit):esc(r.image.credit))+'</figcaption></figure>':''}
function titleLink(r){return '<a class="recipe-link" href="'+route(r)+'">'+esc(r.title)+'</a>'}
function meta(r){return '<div class="meta">'+(shortTime(r)?'<span>'+esc(shortTime(r))+'</span>':'')+'<span>'+esc(r.yield)+'</span>'+(r.nutrition.protein!=null?'<span>'+esc(r.nutrition.protein)+'g protein</span>':'')+'</div>'}
const searchText=r=>[r.title,cats[r.category],r.source.name,...r.tags,...r.ingredients.flatMap(g=>g.items)].join(' ').toLowerCase();
function matches(r){return (category==='all'||r.category===category)&&(timing==='all'||(r.totalMinutes!=null&&r.totalMinutes<=Number(timing)))&&query.trim().toLowerCase().split(/\s+/).every(x=>searchText(r).includes(x))}
function getItems(){return recipes.filter(matches).sort((a,b)=>sort==='time'?(a.totalMinutes??99999)-(b.totalMinutes??99999)||a.title.localeCompare(b.title):sort==='protein'?(b.nutrition.protein??-1)-(a.nutrition.protein??-1)||a.title.localeCompare(b.title):sort==='calories'?(a.nutrition.kcal??99999)-(b.nutrition.kcal??99999)||a.title.localeCompare(b.title):a.title.localeCompare(b.title))}
function controls(){return '<div class="search-controls"><input id="search" type="search" value="'+esc(query)+'" aria-label="Search recipes and ingredients" placeholder="Find a recipe or ingredient"><select id="category" aria-label="Recipe category"><option value="all" '+(category==='all'?'selected':'')+'>All categories</option>'+Object.entries(cats).map(([k,v])=>'<option value="'+k+'" '+(k===category?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select><select id="timing" aria-label="Cooking time">'+[['all','Any cooking time'],['20','20 min or less'],['30','30 min or less'],['60','1 hour or less']].map(([k,v])=>'<option value="'+k+'" '+(k===timing?'selected':'')+'>'+v+'</option>').join('')+'</select><select id="sort" aria-label="Sort recipes">'+[['title','Name A–Z'],['time','Quickest first'],['protein','Highest protein'],['calories','Lowest calories']].map(([k,v])=>'<option value="'+k+'" '+(k===sort?'selected':'')+'>'+v+'</option>').join('')+'</select></div>'}
const resetState=()=>{query='';category='all';sort='title';timing='all'};
function contents(){
 return '<nav class="chapter-contents" aria-label="Category contents"><div class="contents-head"><h1>Contents</h1><span>'+recipes.length+' recipes</span></div><div class="contents-list">'+Object.entries(cats).filter(([k])=>count(k)>0).map(([k,v])=>'<div class="contents-row"><a class="chapter-jump" href="#chapter/'+k+'" aria-label="Jump to '+esc(v)+' recipes"><span class="chapter-name">'+esc(v)+'</span><span class="leader"></span><span class="chapter-count">'+count(k)+'</span></a><a class="chapter-browse" href="#category/'+k+'" aria-label="Browse all '+esc(v)+' recipes">Browse <span aria-hidden="true">↗</span></a></div>').join('')+'</div></nav>';
}
function feature(r,cl='feature-recipe'){return r?'<article class="'+cl+' '+orientationFor(r)+'">'+imageLink(r,'feature-image',true)+'<div class="feature-caption"><h2>'+titleLink(r)+'</h2>'+meta(r)+source(r)+owner(r)+'</div></article>':''}
function landing(){
 const laksa=byId('fragrant-chicken-laksa')||recipes.find(r=>r.image),salad=byId('thai-glass-noodle-salad-with-chicken')||recipes.find(r=>r.image&&orientationFor(r)==='portrait');
 return '<section class="landing"><div class="landing-feature">'+feature(laksa)+'</div>'+contents()+'<div class="landing-duo">'+feature(laksa,'duo-wide')+feature(salad,'duo-tall')+'</div></section>';
}
function card(r){
 const imag=imageLink(r);
 return '<article class="recipe-card '+orientationFor(r)+(r.image?'':' no-image')+'">'+imag+'<div class="card-details"><h3>'+titleLink(r)+'</h3>'+meta(r)+source(r)+owner(r)+'</div></article>';
}
function renderResults(){
 const el=document.querySelector('#results');if(!el)return;const list=getItems();
 document.querySelector('#result-count').textContent=list.length+' recipe'+(list.length===1?'':'s');
 document.querySelector('#catalog-title').textContent=category==='all'?'Recipe index':cats[category];
 const reset=document.querySelector('#reset-filters');reset.hidden=category==='all'&&!query.trim()&&sort==='title'&&timing==='all';
 if(!list.length){el.innerHTML='<p class="empty">No matching recipes. <button data-reset-filters>Clear filters</button></p>';return}
 if(category==='all'&&sort==='title'){
  el.innerHTML=Object.entries(cats).filter(([k])=>list.some(r=>r.category===k)).map(([k,v])=>'<section class="recipe-chapter" id="chapter-'+k+'"><div class="chapter-heading"><h2>'+esc(v)+'</h2><a href="#category/'+k+'">Browse all '+count(k)+' ↗</a></div><div class="cards">'+list.filter(r=>r.category===k).map(card).join('')+'</div><a class="back-contents" href="#recipes" data-home>Back to contents ↑</a></section>').join('');
 }else{
  el.innerHTML='<div class="cards flat-list">'+list.map(card).join('')+'</div>';
 }
}
function renderHome(){
 active=null;app.innerHTML='<div class="container home-layout">'+landing()+'<section class="catalog" id="catalog"><header class="catalog-head"><div class="catalog-heading"><h1 id="catalog-title">Recipe index</h1><div class="result-info"><span id="result-count" aria-live="polite"></span><button id="reset-filters" data-reset-filters hidden>Clear filters</button></div></div>'+controls()+'</header><div id="results" aria-label="Recipes"></div></section></div>';document.title='Rick’s Cookbook';renderResults();
}
function detail(r){
 active=r;document.title=r.title+' | Rick’s Cookbook';let i=0;const selected=new Set(checks[r.id]||[]),fact=[['Yield',r.yield,''],['Timing',time(r)||'Not specified',r.totalMinutes==null&&r.timing?'Original timing':''],['Energy',r.nutrition.kcal==null?'Not specified':r.nutrition.kcal+' kcal',r.nutrition.label],['Protein',r.nutrition.protein==null?'Not specified':r.nutrition.protein+' g','Per portion']];
 const groups=r.ingredients.map(g=>'<section class="ingredient-group">'+(g.name?'<h3>'+esc(g.name)+'</h3>':'')+g.items.map(text=>{const n=i++;return '<label class="ingredient"><input type="checkbox" data-ingredient="'+n+'" '+(selected.has(n)?'checked':'')+'><span>'+esc(text)+'</span></label>'}).join('')+'</section>').join('');
 const credit='<p class="credit-line">Adapted from <strong>'+esc(r.source.name)+'</strong>'+(r.source.detail?' · '+esc(r.source.detail):'')+'</p><div class="credit-links">'+r.source.links.map(l=>external(l.url,l.label)).join('')+'</div>';
 app.innerHTML='<article class="container recipe-page" data-recipe-id="'+esc(r.id)+'"><div class="recipe-nav"><a href="#category/'+esc(r.category)+'">‹ '+esc(cats[r.category])+' recipes</a><div><button data-copy>Copy recipe link</button><button data-print>Print recipe</button></div></div><header class="recipe-top '+orientationFor(r)+'"><div class="recipe-intro"><a class="category-label" href="#category/'+esc(r.category)+'">'+esc(cats[r.category])+'</a><h1>'+esc(r.title)+'</h1>'+owner(r)+credit+'<div class="facts">'+fact.map(([k,v,n])=>'<div class="fact"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong>'+(n?'<small>'+esc(n)+'</small>':'')+'</div>').join('')+'</div></div>'+detailPhoto(r)+'</header><aside class="nutrition"><strong>'+esc(r.nutrition.label)+':</strong> '+esc(r.nutrition.basis)+'</aside><div class="recipe-body"><section class="ingredients"><div class="ingredient-head"><h2>Ingredients</h2><button data-reset-checks>Clear</button></div><p class="progress" id="ingredient-progress">'+selected.size+' of '+i+' checked</p>'+groups+'</section><section class="method"><h2>Method</h2><ol>'+r.method.map(s=>'<li><span>'+esc(s)+'</span></li>').join('')+'</ol>'+notes(r)+'</section></div><section class="recipe-credit"><h2>Recipe credit</h2>'+credit+'<p>Ingredients and directions adapted for this collection.</p></section></article>';
 const img=app.querySelector('.recipe-photo img');if(img){const adapt=()=>{if(img.naturalWidth&&img.naturalHeight){const cls=orientation([img.naturalWidth,img.naturalHeight]);const top=img.closest('.recipe-top');if(!top)return;top.classList.remove('portrait','landscape','square','unknown');top.classList.add(cls);img.closest('.recipe-photo').classList.remove('portrait','landscape','square','unknown');img.closest('.recipe-photo').classList.add(cls)}};if(img.complete)adapt();img.addEventListener('load',adapt)}
}
function notes(r){return (r.servingIdeas.length?'<section class="notes"><h3>Serving ideas</h3><ul>'+r.servingIdeas.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></section>':'')+(r.notes.length?'<section class="notes"><h3>Recipe notes</h3><ul>'+r.notes.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></section>':'')}
function scrollToId(id){requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}))}
function navigate(){
 const h=location.hash||'#recipes';
 if(h.startsWith('#recipe/')){const r=byId(decodeURIComponent(h.slice(8)));if(r){detail(r);window.scrollTo(0,0);return}}
 resetState();if(h.startsWith('#category/')){const c=h.slice(10);if(cats[c]){category=c;renderHome();scrollToId('catalog');return}}
 if(h.startsWith('#chapter/')){const c=h.slice(9);if(cats[c]){renderHome();scrollToId('chapter-'+c);return}}
 renderHome();if(h==='#all')scrollToId('catalog');else window.scrollTo(0,0);
}
function gotoHash(hash){if(location.hash===hash)navigate();else location.hash=hash}
document.body.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(a){const href=a.getAttribute('href');if(href){e.preventDefault();gotoHash(href);return}}
 const b=e.target.closest('[data-design-choice]');if(b){design=b.dataset.designChoice;document.body.dataset.design=design;document.querySelectorAll('[data-design-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(active)detail(active);else renderHome();window.scrollTo(0,0);return}
 if(e.target.closest('[data-reset-filters]')){resetState();renderHome();scrollToId('catalog');return}
 if(e.target.closest('[data-print]')){window.print();return}
 if(e.target.closest('[data-copy]')){const url=new URL(location.href);url.pathname=url.pathname.replace(/contents-designs\.html$/,'');url.hash=location.hash;const msg=document.querySelector('#toast');(navigator.clipboard?.writeText(url.href)||Promise.reject()).then(()=>{msg.textContent='Recipe link copied';msg.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>msg.classList.remove('show'),2200)}).catch(()=>window.prompt('Copy recipe link',url.href));return}
 if(e.target.closest('[data-reset-checks]')&&active){delete checks[active.id];saveChecks();app.querySelectorAll('[data-ingredient]').forEach(x=>x.checked=false);document.querySelector('#ingredient-progress').textContent='0 of '+app.querySelectorAll('[data-ingredient]').length+' checked'}
});
app.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;renderResults()}});
app.addEventListener('change',e=>{
 if(e.target.id==='category'){category=e.target.value;renderResults()}
 if(e.target.id==='timing'){timing=e.target.value;renderResults()}
 if(e.target.id==='sort'){sort=e.target.value;renderResults()}
 if(e.target.matches('[data-ingredient]')&&active){const set=new Set(checks[active.id]||[]),n=Number(e.target.dataset.ingredient);if(e.target.checked)set.add(n);else set.delete(n);checks[active.id]=[...set];saveChecks();document.querySelector('#ingredient-progress').textContent=set.size+' of '+app.querySelectorAll('[data-ingredient]').length+' checked'}
});
window.addEventListener('hashchange',navigate);
Promise.all([fetch('recipes.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Recipes unavailable');return r.json()}),fetch('photo-sizes.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([r,s])=>{recipes=r;sizes=s;navigate()}).catch(err=>{console.error(err);app.innerHTML='<p class="loading">Could not load recipes. Please refresh to try again.</p>'});

const $=s=>document.querySelector(s), countryIndex=0, t=(a,b)=>countryIndex?b:a
const stores=t(['E.Leclerc','Carrefour','Auchan','Intermarché'],['Biedronka','Lidl','Auchan','Carrefour'])
const cats=t(['Tous','Fruits & légumes','Produits frais','Épicerie','Boissons','Maison'],['Wszystko','Owoce i warzywa','Nabiał i jaja','Spiżarnia','Napoje','Dom'])
const txt=(id,v)=>$('#'+id).textContent=v
const money=c=>(c/100).toFixed(2).replace('.',',')+t(' €',' zł')
function price(i,j,week=0){
 const base=products[i][6+countryIndex]
 const delta=(i*17+j*11+countryIndex*7)%23-10
 return Math.round(base*(100+delta+(window.zonePrice?.(i,j)||0)+(week?((i+j+week*5)%13-5):0)))
}
function pack(i){const [,,,,n,u]=products[i];return n<1?n*1000+' '+(u==='kg'?'g':'ml'):n+' '+(u==='u'?t('pièces','szt.'):u)}
const nameOf=i=>products[i][countryIndex],min=i=>Math.min(...stores.map((_,j)=>price(i,j)))
const mark='<svg width="35" height="35" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h30l-4 16H7zM10 14l6-9m10 9-6-9M13 20l1 5m9-5-1 5M18 20v5"/></svg>'
document.documentElement.lang=t('fr','pl')
document.title=t('Mon Panier Juste','Cena Koszyka')
$('#brand').innerHTML=mark+document.title
$('#country').selectedIndex=countryIndex
$('#country').onchange=e=>location.href=new URL((/\/(fr|pl)\/$/.test(location.pathname)?'../':'./')+(e.target.selectedIndex?'pl/':'fr/'),location.href)
let tab=0,cat=0,shop=-1
const nav=t(['Comparateur','Baisses de prix','Favoris'],['Porównywarka','Obniżki','Ulubione'])
txt('intro',t('France','Polska'))
$('#title').innerHTML=t('Comparez les prix<br>de vos courses','Porównaj ceny<br>zakupów')
$('#query').placeholder=t('Produit ou marque…','Produkt lub marka…')
$('#query').ariaLabel=$('#query').placeholder
txt('go',t('Comparer','Porównaj'))
$('#sort').innerHTML=t(['Sélection','Prix croissant','Prix à l’unité','Nom A–Z'],['Wybrane','Od najtańszych','Cena jednostkowa','Nazwa A–Z']).map(s=>'<option>'+s+'</option>').join('')
$('#sort').ariaLabel=t('Trier','Sortuj')
$('#sort').onchange=render
const normalize=s=>s.toLowerCase().replaceAll('œ','oe').replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function reset(){cat=0;shop=-1;$('#query').value='';render()}
function selectTab(v){tab=v;reset()}
$('#query').oninput=()=>{cat=0;tab=0;render()}
$('#form').onsubmit=e=>{e.preventDefault();render();$('.line').scrollIntoView({behavior:'smooth'})}
$('#bag').onclick=()=>showBag()
$('#brand').onclick=()=>selectTab(0)
function modal(html){$('article').innerHTML=html;if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0}
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{if(e.target===$('dialog')&&e.clientX<$('dialog').getBoundingClientRect().left)$('dialog').close()}
function render(){
 txt('intro',t('France','Polska'))

 $('#bag').innerHTML=t('Ma liste','Lista')+' <b>'+products.reduce((a,_,i)=>a+quantity(i),0)+'</b>'
 $('#nav').innerHTML=nav.map((n,k)=>'<button class="'+(k===tab?'active':'')+'" onclick="selectTab('+k+')">'+n+'</button>').join('')+'<button onclick="showStores()">'+t('Magasins','Sklepy')+' '+(window.zoneLabel?.()||'')+'</button><button onclick="showGuides()">'+t('Guides','Poradniki')+'</button>'
 const q=normalize($('#query').value.trim())
 const val=i=>shop<0?min(i):price(i,shop)
 const old=i=>shop<0?Math.min(...stores.map((_,j)=>price(i,j,1))):price(i,shop,1)
 const ids=products.map((_,i)=>i).filter(i=>(!cat||products[i][3]+1===cat)&&q.split(/\s+/).every(w=>normalize(nameOf(i)+' '+products[i][2]+' '+pack(i)).includes(w))&&(tab===0|| (tab===1?val(i)<old(i):isFavorite(i))))
 const order=$('#sort').selectedIndex
 if(order)ids.sort((a,b)=>order===1?val(a)-val(b):order===2?val(a)/products[a][4]-val(b)/products[b][4]:nameOf(a).localeCompare(nameOf(b)))
 txt('heading',tab?nav[tab]:q?t('Résultats','Wyniki'):t('Les essentiels','Podstawowe produkty'))
 $('#filters').innerHTML=cats.map((c,k)=>'<button class="'+(k===cat?'chosen':'')+'" onclick="cat='+k+';render()">'+c+'</button>').join('')
 $('#notice').innerHTML='<span>'+ids.length+t(' produits · Prix fictifs de démonstration',' produktów · Przykładowe ceny')+'</span><select aria-label="Supermarket" onchange="shop=this.selectedIndex-1;render()">'+[t('Toutes les enseignes','Wszystkie sklepy'),...stores].map((s,k)=>'<option '+(shop===k-1?'selected':'')+'>'+s+'</option>').join('')+'</select>'
 const columns=shop<0?[0,1,2,3]:[shop]
 const table=$('#results')
 table.style.setProperty('--cols',columns.length)
 table.innerHTML=ids.map(i=>{
 const p=products[i],v=val(i),j=shop<0?stores.findIndex((_,k)=>price(i,k)===v):shop,n=quantity(i)
 return '<div class="row"><button class="item" onclick="openProduct('+i+')"><span class="desc"><strong>'+nameOf(i)+'</strong><span>'+(p[2]?p[2]+' · ':'')+pack(i)+'</span></span>'+columns.map(k=>'<span class="quote '+(price(i,k)===min(i)?'best':'')+'"><span>'+money(price(i,k))+'</span></span>').join('')+'<span class="store">'+stores[j]+'</span><span class="cost"><strong>'+money(v)+'</strong><span>'+(tab===1?'<s>'+money(old(i))+'</s>':money(Math.round(v/p[4]))+'/'+(p[5]==='u'?t('u','szt.'):p[5]))+'</span></span></button><button class="add" aria-label="'+t('Ajouter ','Dodaj ')+nameOf(i)+'" onclick="change('+i+',1)">'+(n?n+' +':'+')+'</button></div>'
 }).join('')||'<p>'+t('Aucun produit ici.','Brak produktów.')+' <button onclick="selectTab(0)">'+nav[0]+'</button></p>'
 if(ids.length)table.insertAdjacentHTML('afterbegin','<div class="columns"><span>'+t("Produit","Produkt")+'</span>'+columns.map(k=>'<span>'+stores[k]+'</span>').join('')+'<span>'+t("Prix unitaire","Cena jednostkowa")+'</span></div>')
}
$('footer').textContent=document.title+t(' · Démonstration. Les prix et leur historique sont simulés.',' · Wersja demonstracyjna. Ceny i ich historia są symulowane.')
function openProduct(i){
 history.pushState(null,'','#'+t('produit','produkt')+'/'+i)
 detail(i)
}
function followLink(){
 const m=location.hash.match(/^#(?:produit|produkt)\/(\d{1,2})$/)
 if(m&&products[+m[1]])detail(+m[1])
 else $('dialog').close()
}
window.addEventListener('load',followLink)
window.addEventListener('popstate',followLink)
$('dialog').addEventListener('close',()=>{if(location.hash)history.replaceState(null,'',location.pathname+location.search)})



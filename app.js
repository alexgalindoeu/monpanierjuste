const $=s=>document.querySelector(s), countryIndex=0, t=(a,b)=>countryIndex?b:a
const stores=marketNames[countryIndex]
const cats=t(['Tous','Fruits & légumes','Produits frais','Épicerie','Boissons','Maison'],['Wszystko','Owoce i warzywa','Nabiał i jaja','Spiżarnia','Napoje','Dom'])
const txt=(id,v)=>$('#'+id).textContent=v
const money=c=>(c/100).toFixed(2).replace('.',',')+t(' €',' zł')
function price(i,j,week=0){return samplePrice(i,j,countryIndex,week,window.zonePrice?.(i,j)||0)}
function pack(i){const [,,,,n,u]=products[i];return n<1?n*1000+' '+(u==='kg'?'g':'ml'):String(n).replace('.',',')+' '+(u==='u'?(n===1?'pièce':'pièces'):u)}
const nameOf=i=>products[i][countryIndex],min=i=>Math.min(...stores.map((_,j)=>price(i,j)))
const mark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="36" height="36"> <rect width="64" height="64" rx="14" fill="#faf8ef"/> <path d="M16 24 24 9Q25 7 28 7H39Q42 7 43 10L50 24" fill="none" stroke="#103e35" stroke-width="6" stroke-linejoin="round"/> <path fill="#103e35" d="M5 19H59Q62 19 61 23L60 27H57L52 51Q51 56 46 56H18Q13 56 12 51L7 27H4L3 23Q2 19 5 19Z"/> <path fill="#103e35" d="M16 50H48L47 63 39 59 32 63 25 59 17 63Z"/> <path fill="#faf8ef" d="M17 26H47L44 56 38 53 32 57 26 53 20 56Z"/> <path fill="#103e35" d="M23 30H41L40.5 34H23.5Z"/> <path fill="#ffca3b" d="M14 41 49 36 48 39 51 39 50 46 15 51 16 48 13 48Z"/> <path fill="none" stroke="#103e35" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" d="M26 43 31 47 39 39"/> </svg>'
const icon=document.createElement('link'); icon.rel='icon'; icon.href='data:image/svg+xml,'+encodeURIComponent(mark);document.head.append(icon)
document.documentElement.lang=t('fr','pl')
document.title=t('Mon Panier Juste','Cena Koszyka')
$('#brand').innerHTML=mark+document.title
let tab=0,cat=0,shop=-1
const nav=t(['Comparateur','Baisses de prix','Favoris'],['Porównywarka','Obniżki','Ulubione'])
txt('intro',t('France','Polska'))
$('#title').innerHTML=t('On achète quoi<br><mark>aujourd’hui ?</mark>','Co dziś<br><mark>kupujemy?</mark>')
$('#query').placeholder=t('Du lait, des pommes, du café…','Mleko, jabłka, kawa…')
$('#query').ariaLabel=$('#query').placeholder
txt('go',t('Comparer','Porównaj'))
$('#sort').innerHTML=t(['Sélection','Prix croissant','Prix à l’unité','Nom A–Z'],['Wybrane','Od najtańszych','Cena jednostkowa','Nazwa A–Z']).map(s=>'<option>'+s+'</option>').join('')
$('#sort').ariaLabel=t('Trier','Sortuj')
$('#sort').onchange=render
const findFrench=Courses.create(products,groups,cats)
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
 txt('intro',t('Comparez les prix dans 4 enseignes','Porównaj ceny w 4 sklepach'))

 $('#bag').innerHTML=t('Ma liste','Lista')+' <b>'+products.reduce((a,_,i)=>a+quantity(i),0)+'</b>'
 $('#views').innerHTML=nav.map((n,k)=>'<button aria-pressed="'+(k===tab)+'" onclick="selectTab('+k+')">'+(k?n:'Tous les produits')+'</button>').join('')
 $('#nav').innerHTML='<a href="catalogue/">Catalogue</a><a href="enseignes/">Enseignes</a><a href="prix/">Prix</a><a href="methode/">Comment ça marche</a>'
 $('#zone').textContent=window.zoneLabel?.()||'Ma zone'

 const q=$('#query').value.trim()
 const val=i=>shop<0?min(i):price(i,shop)
 const old=i=>shop<0?Math.min(...stores.map((_,j)=>price(i,j,1))):price(i,shop,1)
 const ids=findFrench(q).filter(i=>(!cat||products[i][3]+1===cat)&&(tab===0|| (tab===1?val(i)<old(i):isFavorite(i))))
 const matched=groups.filter(g=>g.ids.some(i=>ids.includes(i)))
 $('#equivalents').innerHTML=tab||!q||!matched.length?'':t('Comparer au litre, au kilo ou à la pièce','Porównaj za litr, kilogram lub sztukę')+' '+matched.map(g=>'<a href="'+comparisonPath(g,countryIndex)+'">'+g.names[countryIndex]+' →</a>').join(' ')
 const order=$('#sort').selectedIndex
 if(order)ids.sort((a,b)=>order===1?val(a)-val(b):order===2?val(a)/products[a][4]-val(b)/products[b][4]:nameOf(a).localeCompare(nameOf(b)))
 const featured=ids[0]??0
 const high=Math.max(...stores.map((_,j)=>price(featured,j)))
 $('#snapshot').innerHTML='<small>'+t('En rayon','Na półce')+'   /   '+pack(featured)+'</small><strong>'+nameOf(featured)+' ↗</strong>'+stores.map((s,j)=>{
   const v=price(featured,j)
   return '<span>'+brandIcon(s)+s+'<i style="width:'+Math.round(100*v/high)+'%"></i><b class="'+(v===min(featured)?'lowest':'')+'">'+money(v)+'</b></span>'
 }).join('')
 $('#snapshot').onclick=()=>openProduct(featured)
 $('#snapshot').hidden=!q||!ids.length
 $('#hero').classList.toggle('searching',!!q&&!!ids.length)
 txt('heading',tab?nav[tab]:q?t('Résultats','Wyniki'):t('Les indispensables','Na co dzień'))
 $('#chains').href=t('enseignes/','sklepy/')
 $('#chains').textContent=t('Enseignes →','Sklepy →')
 $('#catalog').textContent=t('Catalogue →','Katalog →')
 $('#catalog').href=t('produit/','produkt/')
 $('#filters').innerHTML=cats.map((c,k)=>'<button class="'+(k===cat?'chosen':'')+'" onclick="cat='+k+';render()">'+c+'</button>').join('')
 $('#notice').innerHTML='<span>'+ids.length+t(' produits · Prix fictifs de démonstration',' produktów · Przykładowe ceny')+''+'</span><select aria-label="Supermarket" onchange="shop=this.selectedIndex-1;render()">'+[t('Toutes les enseignes','Wszystkie sklepy'),...stores].map((s,k)=>'<option '+(shop===k-1?'selected':'')+'>'+s+'</option>').join('')+'</select>'
 const columns=shop<0?[0,1,2,3]:[shop]
 const table=$('#results')
 table.style.setProperty('--cols',columns.length)
 table.innerHTML=ids.map(i=>{
 const p=products[i],v=val(i),j=shop<0?stores.findIndex((_,k)=>price(i,k)===v):shop,n=quantity(i)
 return '<div class="row"><button class="item" onclick="openProduct('+i+')"><span class="desc"><strong>'+nameOf(i)+'</strong><span>'+(p[2]?p[2]+' · ':'')+pack(i)+'</span></span>'+columns.map(k=>'<span class="quote '+(price(i,k)===min(i)?'best':'')+'"><span>'+money(price(i,k))+'</span></span>').join('')+'<span class="store">'+stores[j]+'</span><span class="cost"><strong>'+money(v)+'</strong><span>'+(tab===1?'<s>'+money(old(i))+'</s>':money(Math.round(v/p[4]))+'/'+(p[5]==='u'?t('u','szt.'):p[5]))+'</span></span></button><button class="add" aria-label="'+t('Ajouter ','Dodaj ')+nameOf(i)+'" onclick="change('+i+',1)">'+(n?n+' +':'+')+'</button></div>'
 }).join('')||'<p>'+t('Aucun produit ici.','Brak produktów.')+' <button onclick="selectTab(0)">'+nav[0]+'</button></p>'
 if(ids.length)table.insertAdjacentHTML('afterbegin','<div class="columns"><span>'+t("Produit","Produkt")+'</span>'+columns.map(k=>'<a href="'+storePath(stores[k],countryIndex)+'">'+brandIcon(stores[k])+stores[k]+'</a>').join('')+'<span>'+t("Prix unitaire","Cena jednostkowa")+'</span></div>')
}
$('#demo-note').textContent=document.title+t(' · Démonstration. Les prix et leur historique sont simulés.',' · Wersja demonstracyjna. Ceny i ich historia są symulowane.')
function openProduct(i){
 history.pushState(null,'','#'+t('produit','produkt')+'/'+i)
 detail(i)
}
function followLink(){
 if(location.hash==='#liste'){showBag();return}
 const m=location.hash.match(/^#(?:produit|produkt)\/(\d{1,2})$/)
 if(m&&products[+m[1]])detail(+m[1])
 else $('dialog').close()
}
window.addEventListener('load',followLink)
window.addEventListener('popstate',followLink)
$('dialog').addEventListener('close',()=>{if(location.hash)history.replaceState(null,'',location.pathname+location.search)})


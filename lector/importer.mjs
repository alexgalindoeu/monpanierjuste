// Importación local de observaciones públicas Open Prices. No copiar los JSONL originales al repositorio.
import { readFileSync, writeFileSync } from 'node:fs'
const [file,today=new Date().toISOString().slice(0,10)] = process.argv.slice(2)
if(!file) throw Error('node lector/importer.mjs archivo.jsonl [AAAA-MM-DD]')
const zones=JSON.parse(readFileSync(new URL('../zonas/zonas.json',import.meta.url)))
const aliases={'Intermarché Hyper':'Intermarché','Centre Commercial E. Leclerc':'E.Leclerc','Centre Commercial E.Leclerc':'E.Leclerc','E. Leclerc':'E.Leclerc','E.Leclerc Express':'E.Leclerc',ALDI:'Aldi','Intermarché Express':'Intermarché','Intermarché Super':'Intermarché','My Auchan':'Auchan','Auchan Drive':'Auchan'}
const accept=new Set("E.Leclerc|Super U|Intermarché|Carrefour City|Biocoop|Monoprix|Naturalia|Mix Markt|U Express|Carrefour Market|Carrefour|Franprix|Bio C' Bon|Lidl|Tang Frères|Auchan|Netto|Aldi|Carrefour Express|Grand Frais|NOUS anti-gaspi|Picard|L'Eau Vive|Match|Satoriz|Leader Price|Paris Store|La Vie Claire".split('|'))
const valid=s=>typeof s==='string' && /^(?:\d{8}|\d{13})$/.test(s) && [...s].reverse().reduce((a,c,i)=>a+Number(c)*(i%2?3:1),0)%10===0
const clean=s=>String(s||'').replace(/\s+/g,' ').trim()
const vrac={
 apples:'Pommes',aubergines:'Aubergines',avocados:'Avocats',bananas:'Bananes',beetroot:'Betteraves','biscuits-or-cookies-perishable':'Biscuits frais','black-radishes':'Radis noirs',broccoli:'Brocoli',candies:'Bonbons',carrots:'Carottes',cauliflowers:'Choux-fleurs','champignon-mushrooms':'Champignons de Paris',clementines:'Clémentines','clementines-from-corsica':'Clémentines de Corse',cods:'Cabillaud','conference-pears':'Poires Conférence','corn-salad':'Mâche',eggs:'Œufs',garlics:'Ail',ginger:'Gingembre','green-cabbage':'Chou vert','green-seedless-grapes':'Raisin blanc sans pépins','green-sweet-peppers':'Poivrons verts','grenaille-potatoes':'Pommes de terre grenaille','hass-avocados':'Avocats Hass',kakis:'Kakis',leeks:'Poireaux',lemons:'Citrons',lettuces:'Laitues',limes:'Citrons verts',mangoes:'Mangues',mushrooms:'Champignons',oranges:'Oranges',parsley:'Persil',parsnip:'Panais',pears:'Poires',peppers:'Poivrons',pineapples:'Ananas',potatoes:'Pommes de terre',pumpkins:'Citrouilles','raw-beetroot':'Betteraves crues','red-bell-peppers':'Poivrons rouges','red-kuri-squash':'Potimarrons','red-onions':'Oignons rouges',rocket:'Roquette','saint-nectaire':'Saint-nectaire',shallots:'Échalotes',spinachs:'Épinards','sweet-potatoes':'Patates douces',tomatoes:'Tomates','williams-bon-chretien-pears':'Poires Williams','yellow-kiwis':'Kiwis jaunes','yellow-onions':'Oignons jaunes',zucchini:'Courgettes'
}
const observations=new Map()
const commerces=new Set(['convenience','supermarket','mall','organic','frozen_food','greengrocer','grocery'])
const independants=new Set(['3 ptits pois','Supermarché International','Super Panda','Audema (Bio)','Chen Market','Supercoop','Istanbul Market','La Louve','BioDici','Miyam','Le Cours des Halles','La Cours des Halles'])
for(const line of readFileSync(file,'utf8').trim().split(/\r?\n/)){
 const x=JSON.parse(line)
 const magasin=x.brand_loc || (commerces.has(x.kind) ? clean(x.shop_name) : '')
 const n=magasin==='Satoriz Échirolles'?'Satoriz':aliases[magasin]||magasin
 const frais= x.cat?.startsWith('en:') && ['UNIT','KILOGRAM'].includes(x.per) && vrac[x.cat.slice(3)]
 if(frais){
   // La tienda forma parte de la clave: una categoría no identifica el mismo producto en dos comercios.
   x.code='vrac-'+x.cat.slice(3)+'-'+x.per.toLowerCase()+'-'+x.loc
   x.name=frais
   x.brand=''
   x.unit=x.per==='UNIT'?'piece':'g'
   x.qty=x.per==='UNIT'?1:1000
 }
 const age=(Date.parse(today)-Date.parse(x.date))/86400000
 if(!commerces.has(x.kind)||(!accept.has(n)&&!independants.has(n))||!(age>=0&&age<30)||(!frais&&!valid(x.code))||!x.city||!Number.isInteger(x.loc)||x.discounted!==false||(x.per&&!frais)||!(x.price>=0.05&&x.price<=150))continue
 let name=clean(x.name)
 if(name.length>6&&name===name.toUpperCase())name=name[0]+name.slice(1).toLowerCase()
 if(name.length<3||name.length>130||/[<>]/.test(name+x.city)||!/[a-zÀ-ÿ]/i.test(name)||/^(produit inconnu|test|unknown|sans nom)$/i.test(name))continue
 const key=x.code+'|'+x.loc,prev=observations.get(key)
 if(prev&&(prev.date>x.date||prev.date===x.date&&prev.loc<=x.loc))continue
 const photo=/^https:\/\/images\.openfoodfacts\.org\/images\/products\/[\w./-]+\.jpg$/.test(x.photo)?x.photo:''
 observations.set(key,{n,name,frais,photo,id:x.id,dep:zones.codes[x.pc]||'',lat:x.lat,lon:x.lon,date:x.date,loc:x.loc,city:clean(x.city),code:x.code,price:Math.round(100*x.price),qty:x.qty,unit:x.unit,brand:clean(x.brand).split(',')[0]})
}
const rows=[...observations.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.code.localeCompare(b.code))
if(!rows.length)throw Error('Sin observaciones válidas')
const counts=new Map()
for(const x of rows)counts.set(x.n,(counts.get(x.n)||0)+1)
const cadenas=[...counts].sort((a,b)=>b[1]-a[1]).map(([n])=>({n}))
if(cadenas.length>256)throw Error('Demasiadas cadenas para la máscara de búsqueda')
const groups=[
 ['Boissons','Eaux et jus',/\b(eau|eaux|jus|nectar|soda|limonade|cola|boisson|sirop|smoothie)\b/i],
 ['Boissons','Cafés et thés',/café|thé |infusion|tisane/i],
 ['Boissons','Vins et bières',/bière|champagne|bordeaux|\bvin\b|cidre/i],
 ['Rayon frais','Desserts et yaourts',/yaourt|yogourt|skyr|dessert|fromage blanc|kéfir/i],
 ['Rayon frais','Lait, beurre et fromages',/fromage|beurre|\blait\b|emmental|camembert|comté|crème fraîche|mozzarella|chèvre|oeuf|œuf/i],
 ['Rayon frais','Viandes et poissons',/jambon|poulet|steak|saumon|thon|sardine|bœuf|boeuf|lardon|sauciss|porc|dinde/i],
 ['Épicerie','Pâtes et céréales',/\briz\b|spaghet|pâtes|penne|farine|céréale|muesli|flocon|quinoa/i],
 ['Épicerie','Sauces et condiments',/sauce|vinaigre|huile|moutarde|poivre|ketchup|mayonnaise|\bsel\b/i],
 ['Épicerie','Biscuits et gourmandises',/chocolat|biscuit|cookie|gâteau|confiture|bonbon|miel|sucre|galette/i],
 ['Épicerie','Pain et viennoiseries',/pain|brioche|croissant|baguette/i],
 ['Maison','Hygiène et entretien',/savon|lessive|papier|vaisselle|shamp|dentifrice|douche|déodorant|nettoyant/i],
 ['Autres produits','Autres références',/.*/]]
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-')
const cats=[],items=new Map()
for(const x of rows){
 if(!items.has(x.code)){
 const [a,b]=x.frais?['Vente au poids et à la pièce',x.unit==='piece'?'À la pièce':'Au kilo']:groups.find(g=>g[2].test(x.name))
 let cat=cats.find(c=>c.n===a)
 if(!cat){cat={n:a,s:slug(a),subs:[]};cats.push(cat)}
 if(!cat.subs.some(s=>s.n===b))cat.subs.push({n:b,s:slug(b)})
 const u=x.frais&&x.unit==='piece'?'piece':x.qty>0&&x.qty<=30000?({ml:'l',g:'kg'}[x.unit]||''):''
 const q=x.frais?(u==='kg'?'1 kg':'1 pièce')+' · '+x.n+' · '+x.city:u?(x.qty>=1000?(x.qty/1000).toLocaleString('fr-FR')+' '+u:x.qty+' '+x.unit):''
 const brand=x.brand.length<=35&&!/[<>]/.test(x.brand)&&!x.name.toLowerCase().includes(x.brand.toLowerCase())?x.brand:''
 items.set(x.code,[x.name,[brand,q].filter(Boolean).join(' · '),cats.indexOf(cat),cat.subs.findIndex(s=>s.n===b),u,{},x.code,x.frais?'':x.code,x.photo])
 }
 const p=items.get(x.code),k=cadenas.findIndex(c=>c.n===x.n)
 const prix=[x.price,x.frais?x.price:p[4]&&x.qty>0&&x.unit===(p[4]==='kg'?'g':'ml')?Math.round(x.price*1000/x.qty):0,0,'',x.date,x.city,x.loc,x.id,x.dep]
 // La ficha conserva cada punto de venta. Para la vista por enseña, usar solo el último precio.
 if(!p[5][k]) p[5][k]=prix
 if(!p[9]) p[9]=[]
 p[9].push([k,prix])
}
const productos=[...items.values()]
const magasins={}
for(const x of rows){
 if(!magasins[x.loc])magasins[x.loc]={n:x.n,ville:x.city,dep:x.dep,lat:x.lat,lon:x.lon,date:x.date,total:0}
 magasins[x.loc].total++
}
const dataset={magasins,fecha:rows[0].date,desde:rows.at(-1).date,cadenas,cats,productos,marki:[],basicos:[],source:'Open Prices / Open Food Facts — ODbL 1.0'}
console.log(cadenas.map(c=>c.n),productos.length,rows.length,productos.filter(p=>Object.keys(p[5]).length>1).length)
writeFileSync(new URL('../katalog/katalog.json',import.meta.url),JSON.stringify(dataset))


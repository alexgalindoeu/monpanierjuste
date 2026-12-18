// Pruebas del buscador de productos (recherche.js + buscador.mjs): node test-buscador.mjs
// El motor se prueba con un índice de mentira (el catálogo real puede estar vacío); el índice real solo se comprueba si hay productos.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {indiceBuscador,paginaBuscador} from './buscador.mjs'
import {KATALOG,RUTA} from './katalog.mjs'
const S=createRequire(import.meta.url)('./recherche.js')
let n=0;const t=(titulo,fn)=>{fn();n++;console.log('ok',titulo)}

// Índice de mentira con la misma forma que recherche/index.txt.
const precios=(...l)=>l.map(([c,g])=>g*256+c).sort((a,b)=>a-b)
const d={fecha:'2026-12-14',c:['Enseigne A','Enseigne B','Enseigne C'],l:['','',''],
 k:[['cremerie-oeufs',['lait','beurre']],['epicerie',['cafe']]],
 n:['Lait demi-écrémé 1 l','Lait entier bio 1 l','Beurre doux 250 g','Café en grains 1 kg','Café moulu 250 g','Crème fraîche épaisse'],
 t:['','','','','',''],kk:[0,0,1,32,32,0],r:['a1','a2','b1','c1','c2','=creme-fraiche-x'],
 p:[precios([0,99],[1,105],[2,110]),precios([1,149]),precios([0,229],[2,239]),precios([0,1199],[1,1299]),precios([2,349]),precios([0,189])]}
const eng=S.silnik(d)
const nombres=(q,f=0)=>eng.szukaj(q,f).map(i=>d.n[i])

t('normalización francesa',()=>{
 assert.equal(S.norm('Crème Brûlée ŒUFS Ça'),'creme brulee oeufs ca')
 assert.deepEqual(S.tokeny('Lait 1 l demi-écrémé'),['lait','1','l','demi','ecreme','1l'])
})
t('sin acentos y mayúsculas: cafe = CAFÉ',()=>{
 assert.deepEqual(eng.szukaj('cafe'),eng.szukaj('CAFÉ'))
 assert.equal(eng.szukaj('cafe').length,2)
})
t('varias palabras: AND y prefijos',()=>{
 assert.deepEqual(nombres('cafe grain'),['Café en grains 1 kg'])
 assert.deepEqual(nombres('lait bio'),['Lait entier bio 1 l'])
})
t('ranking: más enseignes primero a igualdad de coincidencia',()=>{
 assert.equal(nombres('lait')[0],'Lait demi-écrémé 1 l')
})
t('filtro por enseigne (máscara)',()=>{
 assert.deepEqual(nombres('lait',1<<0),['Lait demi-écrémé 1 l'])
 assert.deepEqual(nombres('cafe',1<<2),['Café moulu 250 g'])
})
t('precio mínimo, con y sin filtro',()=>{
 assert.equal(eng.cena(0,0),99)
 assert.equal(eng.cena(0,1<<2),110)
})
t('plural: «beurres» encuentra «Beurre» (recorte de final)',()=>{assert.deepEqual(nombres('beurres'),['Beurre doux 250 g'])})
t('consulta sin resultados y consulta vacía',()=>{
 assert.deepEqual(eng.szukaj('qqqzzzxx'),[])
 assert.deepEqual(eng.szukaj('  %% '),[])
})
t('rutas de ficha',()=>{
 assert.equal(S.sciezka(d,0),'produits/cremerie-oeufs/lait/lait-demi-ecreme-1-l-a1/')
 assert.equal(S.sciezka(d,3),'produits/epicerie/cafe/cafe-en-grains-1-kg-c1/')
 assert.equal(S.sciezka(d,5),'produits/cremerie-oeufs/lait/creme-fraiche-x/')
})
t('formato de precio y plural',()=>{
 assert.equal(S.zl(1234),'12,34 €')
 assert.equal(S.liczba(0,'produit','produits'),'produit')
 assert.equal(S.liczba(2,'produit','produits'),'produits')
})

// Índice real generado desde katalog/katalog.json.
const ib=indiceBuscador()
const real=JSON.parse(ib.indeks)
t('índice real: la ruta reconstruida coincide con la ficha',()=>{
 const total=KATALOG?KATALOG.productos.length:0
 assert.equal((real.n||[]).length,total)
 const reales=new Set([...RUTA.values()])
 for(let i=0;i<total;i++){const r=S.sciezka(real,i);assert.ok(reales.has(r),r)}
})
t('página registrada con los campos esperados',()=>{
 const p=paginaBuscador()
 assert.equal(p.path,'recherche/');assert.equal(p.section,'recherche');assert.equal(p.realne,true)
 assert.ok(p.title&&p.description&&p.html.includes('role="combobox"'))
 assert.ok(p.html.includes('recherche/index.txt')&&p.html.includes('recherche/photos.txt'))
})
t('tamaño del índice razonable',()=>{
 console.log('  index.txt',ib.indeks.length,'photos.txt',ib.fotos.length)
 assert.ok(ib.indeks.length<6e6) // ~50 000 productos: ~5 MB sin comprimir; se carga solo al buscar
})


const liste = createRequire(import.meta.url)('./liste.js')
t('partage des articles libres et des quantités', () => {
  const contenu = [{id:'libre_Cr%C3%A8me%20fra%C3%AEche',n:'Crème fraîche',q:2}]
  assert.deepEqual(liste.dekodujLink('#'+liste.kodujLink(contenu)),contenu)
  assert.deepEqual(liste.dekodujLink('#l=libre_%zz:3'),[])
  assert.equal(liste.parsujTekst('2 x pain')[0].q,2)
  assert.equal(liste.parsujTekst('1 L de lait')[0].tekst,'1 L de lait')
})
t('comparaison des formats',()=>{
  assert.deepEqual(S.rozmiar('6 x 25 cl'),{u:'l',q:1.5})
  assert.deepEqual(S.rozmiar('500 g'),{u:'kg',q:0.5})
})

t('prix différenciés au-delà de seize enseignes',()=>{
 const j=JSON.parse(ib.indeks)
 const byPath=new Map(KATALOG.productos.map(p=>[RUTA.get(p),p]))
 for(let i=0;i<j.n.length;i++){
   const ref=byPath.get(S.sciezka(j,i))
   assert.ok(ref)
   for(const e of j.p[i]){
     const v=ref[5][e & 255]
     assert.equal(e>>8,v[0])
     assert.equal((j.dep[i]||{})[e&255]||'',v[8]||'')
   }
 }
})


t('même enseigne, deux magasins et une quantité multiple',()=>{
 const d={magasins:{1:{n:'A',ville:'Nice'},2:{n:'A',ville:'Lyon'}},local:[[['06',100*256+35,1],['69',125*256+35,2]],[['69',50*256+35,2]]]}
 const l=[{id:'a',q:2},{id:'b',q:1}], idx=new Map([['a',0],['b',1]])
 assert.deepEqual(liste.parMagasin(d,l,idx).map(x=>[x.id,x.n,x.total]),[[2,2,300],[1,1,200]])
 assert.equal(liste.parMagasin(d,l,idx,'06').length,1)
})

t('indices de magasins, départements et montants par point de vente',()=>{
 const j=JSON.parse(ib.indeks), parId=new Map()
 for(const rows of j.local){
   const visites = new Set()
   for(const [dep,offre,id] of rows){
     assert.ok(!visites.has(id))
     visites.add(id)
     assert.equal(j.magasins[id].dep,dep)
     assert.equal(j.c[offre&255],j.magasins[id].n)
     assert.ok((offre>>8)>0)
     parId.set(id,(parId.get(id)||0)+1)
   }
 }
 assert.equal(parId.size,Object.keys(j.magasins||{}).length)
 for(const [id,n] of parId) assert.equal(n,j.magasins[id].total)
})


t('los productos al peso no se cruzan entre tiendas',()=>{
 for (const p of KATALOG.productos.filter(p=>String(p[6]).startsWith('vrac-'))){
   assert.equal(p[7],'')
   assert.equal(p[9].length,1)
   assert.ok(['kg','piece'].includes(p[4]))
   assert.equal(p[9][0][1][0],p[9][0][1][1])
 }
})


t('comparaciones por familia con trazabilidad hasta el precio de tienda',()=>{
 const articles=new Map();for(const p of KATALOG.productos){const c=p[7]||p[11]?.ean;if(c)articles.set(c,[...(articles.get(c)||[]),p])}
 for(const familles of [KATALOG.basicos,KATALOG.marki]){
  for(const famille of familles){
   assert.ok(Object.keys(famille.cadenas).length>=2)
   for(const [k,[pu,,prix,propre,code,date,ville,magasin]] of Object.entries(famille.cadenas)){
    const v=articles.get(code).filter(p=>p[4]===famille.unidad).map(p=>p[5][k]).find(v=>v&&v[0]===prix&&v[1]===pu)
    assert.ok(v)
    assert.deepEqual([prix,pu,date,ville,magasin],[v[0],v[1],v[4],v[5],v[6]])
    if(familles===KATALOG.marki)assert.equal(propre,1)
   }
  }
 }
})


t('las rebajas del histórico no se usan como precios ordinarios',()=>{
 const ordinaires=new Set(KATALOG.productos.flatMap(p=>(p[9]||[]).map(([,v])=>v[7])))
 for(const promo of KATALOG.promotions||[]){
  assert.ok(promo.prix>0 && promo.habituel>promo.prix)
  assert.ok(!ordinaires.has(promo.id))
 }
})


t('grandes enseignes et traçabilité des tarifs officiels',()=>{
 const proximite='www.mescoursesdeproximite.com'
 const sites={'E.Leclerc':'www.e.leclerc',Aldi:'www.aldi.fr',Lidl:'www.lidl.fr',Picard:'www.picard.fr',Netto:'www.netto.fr',Chronodrive:'www.chronodrive.com',Houra:'www.houra.fr',Spar:proximite,Vival:proximite,'Petit Casino':proximite,Naturalia:'www.naturalia.fr','La Vie Claire':'www.lavieclaire.com',Thiriet:'livraison.thiriet.com'}
 // Cadenas que solo se leen a mano (lector/consola.js)
 const manuales={'Système U':'www.coursesu.com','Intermarché':'www.intermarche.com',Carrefour:'www.carrefour.fr',Auchan:'www.auchan.fr',Monoprix:'courses.monoprix.fr',Franprix:'www.franprix.fr'}
 Object.assign(sites,manuales)
 const autorisees=new Set([...Object.keys(sites),'Carrefour','Intermarché','Système U','Monoprix','Auchan','Franprix','Grand Frais','Netto'])
 const j=JSON.parse(ib.indeks)
 for(const n of j.c) assert.ok(autorisees.has(n),n)
 for(const p of KATALOG.productos.filter(p=>p[11])){
   const x=p[11],v=p[5][j.c.indexOf(x.chain)]
   assert.equal(new URL(x.url).hostname,sites[x.chain])
   assert.equal(new URL(x.origin).hostname,sites[x.chain])
   assert.equal(v[0],x.price)
   assert.equal(v[1],x.unit)
   const micro=Math.round(S.rozmiar(p[1]).q*1e6)
   assert.equal(v[1],Math.round(v[0]*1e6/micro),x.sku)
   assert.equal(v[3],x.url)
   if(x.image){
     assert.equal(new URL(x.image).protocol,'https:')
     assert.ok(!/\s/.test(x.image))
     if(['Picard','E.Leclerc'].includes(x.chain))assert.ok(x.image.includes(x.sku.split('-').at(-1)))
   }
   assert.equal(p[9].length,0)
   assert.ok(x.price>0 && x.unit>0)
 }
 assert.equal(j.direct.filter(Boolean).length,KATALOG.productos.filter(p=>p[11]||p[13]).length)
 // Fichas compartidas: cada precio oficial lleva su enlace, su origen y el precio por unidad del mismo tamaño.
 for(const p of KATALOG.productos.filter(p=>p[13])){
   assert.ok(p[7]||/^casino-\d+$/.test(p[6]))
   const q=S.rozmiar(p[1]).q
   for(const o of p[13]){
     const v=p[5][j.c.indexOf(o.chain)]
     assert.equal(new URL(v[3]).hostname,sites[o.chain])
     assert.equal(v[7],o.sku)
     assert.ok(Math.abs(v[0]/q/v[1]-1)<0.02||Math.abs(v[0]/q-v[1])<=2,o.sku)
   }
 }
})
if(KATALOG) t('marca en el nombre y cantidad legible por el buscador',()=>{
 for(const p of KATALOG.productos){
   if(p[12]) assert.equal(p[0],p[12].brand+' '+p[12].name)
   if(p[11] || (p[7] && p[4])) assert.equal(S.rozmiar(p[1])?.u,p[4]==='piece'?'pièce':p[4],p[1])
 }
 assert.equal(S.rozmiar('6 × 25 cl').q,1.5)
})
console.log(n,'pruebas')

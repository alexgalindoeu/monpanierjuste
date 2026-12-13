// Datos de demostración. Los precios en euros y eslotis son ficticios.
const products = [
  ["Lait demi-écrémé UHT", "Mleko UHT 1,5%", "", 1, 1, "l", 1.09, 3.79, "🥛", "demo-001", "lait-demi-ecreme-uht-1-l", "mleko-uht-1-5-1-l"],
  ["Œufs de plein air", "Jaja z wolnego wybiegu", "", 1, 10, "u", 3.25, 11.99, "🥚", "demo-002", "oeufs-de-plein-air-10-u", "jaja-z-wolnego-wybiegu-10-u"],
  ["Spaghetti n° 5", "Makaron spaghetti nr 5", "Barilla", 2, 0.5, "kg", 1.89, 7.49, "🍝", "demo-003", "spaghetti-n-5-barilla-0-5-kg", "makaron-spaghetti-nr-5-barilla-0-5-kg"],
  ["Huile d’olive vierge extra", "Oliwa z oliwek extra virgin", "Bertolli", 2, 0.75, "l", 8.95, 39.99, "🫒", "demo-004", "huile-dolive-vierge-extra-bertolli-0-75-l", "oliwa-z-oliwek-extra-virgin-bertolli-0-75-l"],
  ["Beurre doux", "Masło niesolone", "", 1, 0.25, "kg", 2.69, 9.79, "🧈", "demo-005", "beurre-doux-0-25-kg", "maslo-niesolone-0-25-kg"],
  ["Tomates en grappe", "Pomidory gałązkowe", "", 0, 1, "kg", 2.99, 9.99, "🍅", "demo-006", "tomates-en-grappe-1-kg", "pomidory-galazkowe-1-kg"],
  ["Bananes", "Banany", "", 0, 1, "kg", 1.89, 6.49, "🍌", "demo-007", "bananes-1-kg", "banany-1-kg"],
  ["Pommes Gala", "Jabłka Gala", "", 0, 1, "kg", 2.35, 4.49, "🍎", "demo-008", "pommes-gala-1-kg", "jablka-gala-1-kg"],
  ["Pommes de terre", "Ziemniaki", "", 0, 2.5, "kg", 3.79, 7.99, "🥔", "demo-009", "pommes-de-terre-2-5-kg", "ziemniaki-2-5-kg"],
  ["Carottes", "Marchew", "", 0, 1, "kg", 1.49, 3.49, "🥕", "demo-010", "carottes-1-kg", "marchew-1-kg"],
  ["Concombre", "Ogórek szklarniowy", "", 0, 1, "u", 1.19, 3.29, "🥒", "demo-011", "concombre-1-u", "ogorek-szklarniowy-1-u"],
  ["Avocat Hass", "Awokado Hass", "", 0, 1, "u", 1.59, 5.49, "🥑", "demo-012", "avocat-hass-1-u", "awokado-hass-1-u"],
  ["Oranges à jus", "Pomarańcze na sok", "", 0, 2, "kg", 4.29, 12.99, "🍊", "demo-013", "oranges-a-jus-2-kg", "pomarancze-na-sok-2-kg"],
  ["Brocoli", "Brokuł", "", 0, 0.5, "kg", 1.79, 5.99, "🥦", "demo-014", "brocoli-0-5-kg", "brokul-0-5-kg"],
  ["Yaourt nature", "Jogurt naturalny", "Danone", 1, 0.4, "kg", 1.49, 3.99, "🥣", "demo-015", "yaourt-nature-danone-0-4-kg", "jogurt-naturalny-danone-0-4-kg"],
  ["Mozzarella", "Mozzarella", "Galbani", 1, 0.125, "kg", 1.69, 5.99, "🧀", "demo-016", "mozzarella-galbani-0-125-kg", "mozzarella-galbani-0-125-kg"],
  ["Lait entier UHT", "Mleko UHT pełnotłuste", "", 1, 1, "l", 1.29, 4.19, "🥛", "demo-017", "lait-entier-uht-1-l", "mleko-uht-pelnotluste-1-l"],
  ["Crème liquide 30 %", "Śmietanka 30%", "", 1, 0.2, "l", 1.39, 3.89, "🥛", "demo-018", "creme-liquide-30-0-2-l", "smietanka-30-0-2-l"],
  ["Gouda en tranches", "Ser gouda w plastrach", "", 1, 0.2, "kg", 2.29, 6.99, "🧀", "demo-019", "gouda-en-tranches-0-2-kg", "ser-gouda-w-plastrach-0-2-kg"],
  ["Riz basmati", "Ryż basmati", "", 2, 1, "kg", 3.29, 12.49, "🍚", "demo-020", "riz-basmati-1-kg", "ryz-basmati-1-kg"],
  ["Farine de blé", "Mąka pszenna", "", 2, 1, "kg", 0.99, 3.19, "🌾", "demo-021", "farine-de-ble-1-kg", "maka-pszenna-1-kg"],
  ["Sucre blanc", "Cukier biały", "", 2, 1, "kg", 1.45, 3.79, "🧂", "demo-022", "sucre-blanc-1-kg", "cukier-bialy-1-kg"],
  ["Flocons d’avoine", "Płatki owsiane", "", 2, 0.5, "kg", 1.49, 4.49, "🥣", "demo-023", "flocons-davoine-0-5-kg", "platki-owsiane-0-5-kg"],
  ["Pâte à tartiner", "Krem orzechowo-kakaowy", "Nutella", 2, 0.35, "kg", 3.69, 15.99, "🍫", "demo-024", "pate-a-tartiner-nutella-0-35-kg", "krem-orzechowo-kakaowy-nutella-0-35-kg"],
  ["Thon au naturel égoutté", "Tuńczyk w sosie własnym po odsączeniu", "", 2, 0.14, "kg", 2.49, 9.99, "🐟", "demo-025", "thon-au-naturel-egoutte-0-14-kg", "tunczyk-w-sosie-wlasnym-po-odsaczeniu-0-14-kg"],
  ["Tomates concassées", "Pomidory krojone", "Mutti", 2, 0.4, "kg", 1.65, 6.79, "🥫", "demo-026", "tomates-concassees-mutti-0-4-kg", "pomidory-krojone-mutti-0-4-kg"],
  ["Pain de mie complet", "Chleb tostowy pełnoziarnisty", "", 2, 0.5, "kg", 1.99, 6.99, "🍞", "demo-027", "pain-de-mie-complet-0-5-kg", "chleb-tostowy-pelnoziarnisty-0-5-kg"],
  ["Café moulu Qualità Oro", "Kawa mielona Qualità Oro", "Lavazza", 3, 0.25, "kg", 5.99, 24.99, "☕", "demo-028", "cafe-moulu-qualita-oro-lavazza-0-25-kg", "kawa-mielona-qualita-oro-lavazza-0-25-kg"],
  ["Eau minérale plate", "Woda mineralna niegazowana", "", 3, 1.5, "l", 0.59, 1.99, "💧", "demo-029", "eau-minerale-plate-1-5-l", "woda-mineralna-niegazowana-1-5-l"],
  ["Eau gazeuse", "Woda gazowana", "", 3, 1, "l", 0.69, 2.29, "🫧", "demo-030", "eau-gazeuse-1-l", "woda-gazowana-1-l"],
  ["Pur jus d’orange", "Sok pomarańczowy 100%", "", 3, 1, "l", 2.49, 8.99, "🧃", "demo-031", "pur-jus-dorange-1-l", "sok-pomaranczowy-100-1-l"],
  ["Jus de pomme", "Sok jabłkowy", "", 3, 1, "l", 1.79, 4.99, "🧃", "demo-032", "jus-de-pomme-1-l", "sok-jablkowy-1-l"],
  ["Cola original", "Cola Original Taste", "Coca-Cola", 3, 1.5, "l", 2.09, 8.49, "🥤", "demo-033", "cola-original-coca-cola-1-5-l", "cola-original-taste-coca-cola-1-5-l"],
  ["Thé noir en sachets", "Herbata czarna w torebkach", "Lipton", 3, 25, "u", 2.39, 7.99, "🍵", "demo-034", "the-noir-en-sachets-lipton-25-u", "herbata-czarna-w-torebkach-lipton-25-u"],
  ["Papier toilette, rouleaux", "Papier toaletowy, rolki", "", 4, 8, "u", 4.19, 15.99, "🧻", "demo-035", "papier-toilette-rouleaux-8-u", "papier-toaletowy-rolki-8-u"],
  ["Liquide vaisselle", "Płyn do mycia naczyń", "", 4, 0.5, "l", 1.69, 5.49, "🧽", "demo-036", "liquide-vaisselle-0-5-l", "plyn-do-mycia-naczyn-0-5-l"],
  ["Lessive en capsules", "Kapsułki do prania", "Ariel", 4, 20, "u", 9.99, 39.99, "🧺", "demo-037", "lessive-en-capsules-ariel-20-u", "kapsulki-do-prania-ariel-20-u"],
  ["Savon liquide", "Mydło w płynie", "", 4, 0.3, "l", 1.49, 5.99, "🧴", "demo-038", "savon-liquide-0-3-l", "mydlo-w-plynie-0-3-l"],
  ["Sacs poubelle 35 L", "Worki na śmieci 35 l", "", 4, 20, "u", 2.79, 8.99, "🗑️", "demo-039", "sacs-poubelle-35-l-20-u", "worki-na-smieci-35-l-20-u"],
  ["Éponges à récurer", "Gąbki kuchenne", "", 4, 5, "u", 1.59, 4.99, "🧽", "demo-040", "eponges-a-recurer-5-u", "gabki-kuchenne-5-u"],
  ["Lait demi-écrémé UHT", "Mleko UHT 1,5%", "Démo", 1, 2, "l", 2.1, 7.5, "🥛", "demo-041", "lait-demi-ecreme-demo", "mleko-15-demo"],
  ["Lait entier UHT", "Mleko UHT pełnotłuste", "Démo", 1, 2, "l", 2.4, 8.5, "🥛", "demo-042", "lait-entier-demo", "mleko-pelne-demo"],
  ["Œufs de plein air", "Jaja z wolnego wybiegu", "Démo", 1, 6, "u", 1.98, 7, "🥚", "demo-043", "oeufs-plein-air-demo", "jaja-wolny-wybieg-demo"],
  ["Yaourt nature", "Jogurt naturalny", "Démo", 1, 0.5, "kg", 1.6, 4, "🥣", "demo-044", "yaourt-nature-demo", "jogurt-naturalny-demo"],
  ["Spaghetti n° 5", "Makaron spaghetti nr 5", "Démo", 2, 1, "kg", 3.8, 14, "🍝", "demo-045", "spaghetti-demo", "spaghetti-demo"],
  ["Eau minérale plate", "Woda mineralna niegazowana", "Démo", 3, 1, "l", 0.65, 2.1, "💧", "demo-046", "eau-plate-demo", "woda-niegazowana-demo"]
];
const marketNames=[['E.Leclerc','Carrefour','Auchan','Intermarché'],['Biedronka','Lidl','Auchan','Carrefour']]
function samplePrice(i,j,c,week=0,zone=0){
 const delta=(i*17+j*11+c*7)%23-10
 return Math.round(products[i][6+c]*(100+delta+zone+(week?((i+j+week*5)%13-5):0)))
}
function productPath(i,c){
 const p=products[i]
 return (c?'produkt/':'produit/')+p[10+c]+'/'
}
const brandFiles={'E.Leclerc':'leclerc.ico',Carrefour:'carrefour.png',Auchan:'auchan.svg','Intermarché':'intermarche.png',Biedronka:'biedronka.png',Lidl:'lidl.svg'}
function storePath(s,c){return (c?'sklepy/':'enseignes/')+brandFiles[s].split('.')[0]+'/'}
function brandIcon(s,base=''){return '<img class="chain" width="22" height="22" alt="" src="'+base+'brands/'+brandFiles[s]+'">'}
if(typeof module!=='undefined')module.exports={products,marketNames,samplePrice,productPath,brandFiles,storePath,brandIcon}
// Solo referencias aprobadas. Los nombres de búsqueda no autorizan equivalencias.
const groups=[
 [['Lait','Mleko'],['Lait demi-écrémé UHT','Mleko UHT 1,5%'],['lait-demi-ecreme','mleko-15'],['demo-001','demo-041']],
 [['Lait','Mleko'],['Lait entier UHT','Mleko UHT pełnotłuste'],['lait-entier','mleko-pelne'],['demo-017','demo-042']],
 [['Œufs','Jaja'],['Œufs de plein air','Jaja z wolnego wybiegu'],['oeufs-plein-air','jaja-wolny-wybieg'],['demo-002','demo-043']],
 [['Yaourts','Jogurty'],['Yaourt nature','Jogurt naturalny'],['yaourt-nature','jogurt-naturalny'],['demo-015','demo-044']],
 [['Pâtes','Makaron'],['Spaghetti n° 5','Spaghetti nr 5'],['spaghetti','spaghetti'],['demo-003','demo-045']],
 [['Eau','Woda'],['Eau minérale plate','Woda mineralna niegazowana'],['eau-plate','woda-niegazowana'],['demo-029','demo-046']]
].map(([family,names,slugs,keys])=>{
 const ids=keys.map(key=>products.findIndex(p=>p[9]===key))
 const base=products[ids[0]]
 if(ids.some(i=>!products[i]||products[i][3]!==base[3]||products[i][5]!==base[5]||!(products[i][4]>0)))throw Error('Grupo incompatible')
 return {family,names,slugs,ids}
})
function comparisonPath(g,c){return (c?'porownaj/':'comparer/')+g.slugs[c]+'/'}
function bestFormats(g,c,read){
 return marketNames[c].flatMap((store,j)=>{
  const candidates=g.ids.map(i=>({i,store,total:read(i,j),qty:products[i][4]}))
   .filter(x=>Number.isSafeInteger(x.total)&&x.total>0)
   .sort((a,b)=>a.total*b.qty-b.total*a.qty||a.total-b.total)
  return candidates.slice(0,1)
 }).sort((a,b)=>a.total*b.qty-b.total*a.qty||a.total-b.total)
}
if(typeof module!=='undefined')Object.assign(module.exports,{groups,comparisonPath,bestFormats})

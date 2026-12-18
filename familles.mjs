/** Selección editorial de referencias francesas por familia. No une sus códigos de barras.
 * Una fila por enseña, con el mínimo unitario entre referencias admitidas y el origen del precio.
 */
export const familles = [
 ['lait-demi-ecreme','Lait demi-écrémé','du lait demi-écrémé',1,'Comparez les bouteilles et les lots au litre. Un pack de six bouteilles de 1 l représente 6 l.','l','3248340060392 3564707000246 3270190204374 3760121213952 3596710405305'],
 ['beurre-doux','Beurre doux','du beurre doux',1,'Vérifiez le poids de la plaquette. Deux paquets de 125 g correspondent à une plaquette de 250 g.','kg','3199242018014 3254550021658 3564707174008 3228020481150'],
 ['beurre-demi-sel','Beurre demi-sel','du beurre demi-sel',1,'La teneur en sel varie. Les spécialités allégées sont exclues de cette sélection.','kg','3199242018021 3564707001175 3564707174046 3523230057974 3523230030793'],
 ['coquillettes','Coquillettes','des coquillettes',2,'Cette sélection porte sur les pâtes sèches nature. Les plats préparés avec sauce ou jambon sont exclus.','kg','3560071016876 3038350333001 3250392065003 3564700769089'],
 ['riz-basmati','Riz basmati','du riz basmati',2,'Vérifiez la variété et la cuisson. Le riz complet et le riz blanc ne cuisent pas à la même vitesse.','kg','4002359040245 3560071254179 3760341070465 3250392260279 3250393112492'],
 ['farine-de-ble','Farine de blé','de la farine de blé',2,'Le type de farine (T45, T55, T65…) et la mouture peuvent changer le résultat de votre recette.','kg','3068110703232 3068110703249 3162780362048 3560071192259 3760130560498 3700036900271 3450970120302 3068110702235 3252971500318'],
 ['huile-olive-vierge-extra','Huile d’olive vierge extra','de l’huile d’olive vierge extra',2,'Comparez le prix au litre. Vérifiez aussi l’origine et le volume de la bouteille que vous utiliserez avant la date conseillée.','l','3265479432005 5200101804582 8001060044227 3178050000725 6191509907175 8007270127897 8007270127903 8002802103011 3265472382000 3178050000749 3265472383007 6191509910984 8002470023727 3250390006411 3265470063260'],
 ['flocons-avoine','Flocons d’avoine','des flocons d’avoine',2,'Les mélanges de céréales avec fruits ou graines sont exclus. Regardez la taille des flocons pour adapter le temps de cuisson.','kg','02957968 3229820796857 3229820019307'],
 ['cafe-moulu','Café moulu','du café moulu',3,'Vérifiez que la mouture convient à votre cafetière. Les capsules, les dosettes et le café soluble sont exclus.','kg','3700110003706 8000070000698 8711000523575 3564700010310 3564700010358 3564700010433 3564700127940 8000070023970 8711000892114 3700214617106 3187570015447 3259234231002']
].map(([slug,name,gen,cat,tip,unidad,ean])=>({slug,name,gen,cat,tip,unidad,codes:ean.split(' ')}))

// Solo marcas identificadas en el envase y vendidas por su propia enseña.
const marques = new Map([
 ['E.Leclerc', /^(?:marque repère|eco\+|bio village|leclerc biovillage|délisse)$/i],
 ['Intermarché', /^(?:fiorini|saint eloi|bouton d'or)$/i],
 ['Lidl',/^crownfield$/i]
])
function propre(chaine,format) {
 const marque=format.split(' · ')[0].trim()
 return marque.toLowerCase()===chaine.toLowerCase() ||
   (/^Carrefour(?: City| Market| Express)?$/.test(chaine) && /^carrefour(?: bio)?$/i.test(marque)) ||
   !!marques.get(chaine)?.test(marque)
}
export function comparerFamilles(produits,enseignes) {
 // Un mismo EAN puede estar en la ficha compartida y en la de una enseña que no se pudo unir.
 const parCode=new Map()
 for(const p of produits){const c=p[7]||p[11]?.ean;if(c)parCode.set(c,[...(parCode.get(c)||[]),p])}
 const basicos=[],marki=[]
 for(const f of familles){
  const candidats=[]
  for(const code of f.codes){
   for(const p of parCode.get(code)||[]){
   if(p[4]!==f.unidad) continue
   for(const [k,v] of Object.entries(p[5])){
    if(!(v[1]>0)||v[2]>v[0])continue
    const nom=[p[0],p[1]].filter(Boolean).join(' · ')
    candidats.push([Number(k),nom,v[0],v[1],code,v[4],v[5],v[6],+propre(enseignes[k].n,p[12]?.brand ?? p[1])])
   }}
  }
  candidats.sort((a,b)=>a[3]-b[3]||a[2]-b[2]||a[0]-b[0])
  const cadenas={},propres={}
  for(const [k,nom,prix,unitaire,code,date,ville,magasin,mdd] of candidats){
   const ligne=[unitaire,nom,prix,mdd,code,date,ville,magasin]
   cadenas[k]??=ligne
   if(mdd) propres[k]??=ligne
  }
  if(Object.keys(cadenas).length<2) continue
  const base={slug:f.slug,nombre:f.name,unidad:f.unidad}
  basicos.push({...base,cadenas,top:candidats.slice(0,12)})
  if(Object.keys(propres).length>=2)marki.push({...base,cadenas:propres})
 }
 return {basicos,marki}
}

// Marcas de distribuidor (MDD): qué marcas son propias de cada grupo y comparación por tipo de producto.
// Todo sale del nombre del producto en katalog.json (empieza por la marca) y de la cadena que lo vende:
// una marca solo cuenta como propia cuando la vende una cadena de su grupo.
// Carrefour, Intermarché y U todavía no tienen precios en el catálogo: aparecerán solos cuando los haya.

export const norm = s => String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, ' ').replace(/[^a-z0-9%+!]+/g, ' ').trim()

// Grupo → cadenas del catálogo que venden sus marcas y lista de marcas propias (como empiezan los nombres).
export const FAMILLES = [
  { n: 'E.Leclerc', mdd: 'Marque Repère', cadenas: ['E.Leclerc'], marques: ['Marque Repère', 'Eco+', 'Bio Village', 'Delisse', 'Turini', 'Tokapi', 'Jafaden', 'Notre Jardin', 'Rustica', "P'tit Deli", 'Pêche Océan', 'Douceur du Verger', "Épi d'Or", "Mots d'Enfants", 'Manava', 'Nos Régions ont du Talent', 'Les Tables du Monde', 'Entracte'] },
  { n: 'Auchan', mdd: 'Auchan', cadenas: ['Chronodrive', 'Houra', 'Auchan'], marques: ['Auchan', 'Mmm!', 'Pouce', 'Cosmia'] },
  { n: 'Casino', mdd: 'Casino', cadenas: ['Petit Casino', 'Spar', 'Vival', 'Casino'], marques: ['Casino', 'Tous les Jours', 'Leader Price', 'Monoprix', 'Club des Sommeliers'] },
  { n: 'Carrefour', mdd: 'Carrefour', cadenas: ['Carrefour', 'Carrefour Market', 'Carrefour City'], marques: ['Carrefour', 'Simpl', 'Reflets de France'] },
  { n: 'Intermarché', mdd: 'Les Mousquetaires', cadenas: ['Intermarché'], marques: ['Pâturages', 'Chabrior', 'Top Budget', 'Labell', 'Itinéraires des Saveurs', 'Monique Ranou', 'Look'] },
  { n: 'U', mdd: 'U', cadenas: ['Super U', 'Hyper U', 'U Express', 'Système U'], marques: ['U', 'Bien Vu', 'U Saveurs', 'U Bio'] },
  { n: 'Aldi', mdd: 'Aldi', cadenas: ['Aldi'], marques: ['Milsani', 'Lacura', 'Gourmet Finest Cuisine', 'Le Marsigny', 'Daylicious', 'Cucina', 'Les Printanières', 'Mannapain', 'Golden Seafood'] },
  { n: 'Lidl', mdd: 'Lidl', cadenas: ['Lidl'], marques: ['Deluxe', 'Milbona', "Chêne d'Argent", 'Cien', 'Envia', 'Favorina', "L'Étal du Boucher"] },
  { n: 'Netto', mdd: 'Netto', cadenas: ['Netto'], marques: ['Netto'] },
].map(f => ({ ...f, prefijos: f.marques.map(m => norm(m) + ' ') }))

// Grupo cuya marca propia es este producto vendido en la cadena «cadena»; null si es una marca nacional.
export function familiaDe(nombre, cadena) {
  const x = norm(nombre) + ' '
  return FAMILLES.find(f => f.cadenas.includes(cadena) && f.prefijos.some(m => x.startsWith(m))) || null
}
// Nombre sin la marca, para clasificar por tipo.
const sinMarca = (nombre, f) => { const x = norm(nombre); const m = f?.prefijos.find(m => (x + ' ').startsWith(m)); return m ? x.slice(m.length) : x }

// Tipos de producto comparables: nombre normalizado (sin marca) que cumple «si» y no cumple «no». La unidad es la más frecuente.
export const TYPES = [
  ['lait-demi-ecreme', 'Lait demi-écrémé', /\blait\b.*\bdemi ?ecreme/, /chocolat|poudre|croissance|infanti|bebe|vegetal|soja|avoine|amande|riz|coco|concentre|ribot|fermente|sans lactose/],
  ['beurre-doux', 'Beurre doux', /^(plaquette de )?beurre\b/, /haricot|\b[46]0 ?%|\bsel\b|cacahuete|biscuit|cookie|sable|brioche|croissant|galette|pate|sauce|\bail\b|escargot|cacao|karite|corps|allege|clarifie/],
  ['emmental-rape', 'Emmental râpé', /emmental.*rape/, /mozzarella|mélange|melange/],
  ['yaourt-nature', 'Yaourts nature', /yaourts?\b.*nature|nature.*yaourts?/, /sucre|aromatise|fruit|vanille|grec|brebis|chevre|soja|vegetal|coco|boire|bifidus|0 %|skyr/],
  ['creme-fraiche', 'Crème fraîche épaisse', /^creme fraiche.*epaisse|^creme epaisse/, /glace|dessert|allege|legere|\b15 ?%|\bail\b|ciboulette/],
  ['oeufs', 'Œufs frais', /^(\d+ )?(gros |moyens |extra frais )?oeufs\b/, /lompe|caille|chocolat|paques|pate|nouille|truite|saumon|poisson|dur|brouill/],
  ['pates', 'Pâtes sèches (spaghetti, penne…)', /\b(spaghetti|penne|coquillettes|fusilli|torsades|macaroni|tagliatelles?|farfalle|rigatoni)\b/, /sauce|bolognaise|carbonara|plat|salade|cuisine|fraiche|farci|gratin|quinoa|lentille|pois|sans gluten|complete|bio|oeufs frais/],
  ['riz-long', 'Riz long', /\briz\b.*\b(long|basmati|thai|parfume)/, /gateau|galette|souffle|lait|boisson|dessert|cuisine|salade|vinaigre|pudding|creme|poulet|sachets cuisson express|micro/],
  ['farine-ble', 'Farine de blé', /farine.*\bble\b|farine (t ?45|t ?55|fluide|patissiere)/, /sarrasin|complete|epeautre|seigle|levure|pain|crepe|gateau/],
  ['sucre-poudre', 'Sucre en poudre', /sucre (en )?poudre|sucre (blanc|semoule)|sucre de canne en poudre/, /glace|vanill|gelifiant|morceaux/],
  ['huile-tournesol', 'Huile de tournesol', /^huile.*tournesol/, /olive|colza|melange|friture/],
  ['huile-olive', 'Huile d’olive vierge extra', /^huile d olive vierge extra/, /aromatisee|basilic|\bail\b|piment|truffe|citron/],
  ['cafe-moulu', 'Café moulu', /cafe.*moulu/, /capsule|dosette|soluble|grain|decafeine|filtres/],
  ['confiture-fraise', 'Confiture de fraises', /confiture.*fraises?\b/, /rhubarbe|framboise|cerise|fruits rouges|allege|sans sucre/],
  ['pate-a-tartiner', 'Pâte à tartiner cacao noisettes', /pate a tartiner/, /speculoos|caramel|pistache|sans huile de palme bio/],
  ['chips-nature', 'Chips nature', /\bchips\b.*(nature|sel|salees|ondulees|classique|craquantes)/, /lentille|crevette|tortilla|legume|vinaigre|bacon|barbecue|paprika|fromage|poulet|pois|mais|cacahuete|truffe|poivre/],
  ['jus-orange', 'Pur jus d’orange', /pur jus.*orange|jus d orange/, /multifruit|pomme|mangue|carotte|citron|nectar|cocktail|ananas|pamplemousse|sanguine|boisson|concentre|vitamine/],
  ['ketchup', 'Ketchup', /\bketchup\b/, /chips|barbecue|curry|piment/],
  ['mayonnaise', 'Mayonnaise', /^mayonnaise\b/, /thon|salade|oeuf|cesar|taboule|sandwich|poulet|piment|wasabi|ail|allege/],
  ['moutarde-dijon', 'Moutarde de Dijon', /^moutarde.*dijon/, /graines|vinaigrette|sauce|cornichon|miel|ancienne/],
  ['thon-naturel', 'Thon au naturel', /\bthon\b.*naturel|miettes de thon/, /salade|riz|pates|sandwich|huile|tomate|sauce/],
  ['pulpe-tomate', 'Tomates pelées ou pulpe', /pulpe de tomates?|tomates? (entieres )?pelees|chair de tomates?/, /sauce|basilic|piment|\bail\b|oignon|herbes/],
  ['petits-pois', 'Petits pois en conserve', /petits pois/, /carotte|lardon|cuisine|jardiniere|surgel|oignon|chips|soupe/],
  ['sauce-bolognaise', 'Sauce bolognaise', /^sauce bolognaise/, /pates|lasagne|spaghetti/],
  ['compote-pomme', 'Compote de pommes', /^(compote|puree).*pommes?\b/, /terre|poire|fraise|abricot|banane|peche|framboise|mangue|cassis|multi|coing|rhubarbe|gourde/],
  ['biscottes', 'Biscottes', /\bbiscottes?\b/, /chapelure|sans sel|complete|cereales/],
  ['papier-toilette', 'Papier toilette', /papier toilette/, /humide/],
  ['essuie-tout', 'Essuie-tout', /essuie ?tout/, /lingette/],
  ['lessive-liquide', 'Lessive liquide', /lessive.*liquide/, /capsule|dose|poudre|main|laine|delicat/],
  ['liquide-vaisselle', 'Liquide vaisselle', /liquide vaisselle/, /lave ?vaisselle|tablette|recharge/],
  ['gel-douche', 'Gel douche', /gel douche/, /recharge|bebe|enfant/],
  ['shampooing', 'Shampooing', /shampo+ing/, /\bsec\b|bebe|chien|chat|apres|recharge/],
  ['croquettes-chat', 'Croquettes pour chat', /croquettes.*chat/, /chaton|friandise/],
  ['litiere-chat', 'Litière pour chat', /litiere/, /rongeur|lapin/],
].map(([slug, nombre, si, no]) => ({ slug, nombre, si, no }))

const BIO = /\bbio\b|biologique/
export function tipoDe(nombre, f = null) {
  const x = sinMarca(nombre, f)
  if (BIO.test(x)) return null // se comparan las gamas estándar; el bio va aparte
  return TYPES.find(t => t.si.test(x) && !t.no.test(x)) || null
}

const mediana = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0 }

// Para cada tipo: el producto MDD más barato por unidad de cada grupo.
// Devuelve [{ slug, nombre, unidad, fam: { <grupo>: { p, k, jedn, cena } } }] con al menos dos grupos presentes.
export function compararMarques(D) {
  if (!D) return []
  const porTipo = new Map()
  for (const p of D.productos) {
    if (p[10] || !p[4]) continue
    for (const [k, v] of Object.entries(p[5])) {
      if (!(v[1] > 0)) continue
      const f = familiaDe(p[0], D.cadenas[k].n)
      if (!f) continue
      const t = tipoDe(p[0], f)
      if (!t) continue
      if (!porTipo.has(t)) porTipo.set(t, [])
      porTipo.get(t).push({ p, k: +k, f: f.n, jedn: v[1], cena: v[0], u: p[4] })
    }
  }
  const out = []
  for (const t of TYPES) {
    let l = porTipo.get(t) || []
    if (!l.length) continue
    // Unidad más frecuente del tipo; se descartan los precios por unidad absurdos (datos mal leídos, otro formato).
    const cuenta = {}; for (const x of l) cuenta[x.u] = (cuenta[x.u] || 0) + 1
    const unidad = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0][0]
    l = l.filter(x => x.u === unidad)
    const med = mediana(l.map(x => x.jedn))
    l = l.filter(x => x.jedn >= med * 0.3 && x.jedn <= med * 3)
    const fam = {}
    for (const x of l) if (!fam[x.f] || x.jedn < fam[x.f].jedn) fam[x.f] = x
    if (Object.keys(fam).length >= 2) out.push({ slug: t.slug, nombre: t.nombre, unidad, fam })
  }
  return out
}

// Resumen: grupos presentes, victorias y diferencia media con el más barato (en %, solo tipos donde el grupo está).
export function resumenMarques(tabla) {
  const grupos = FAMILLES.map(f => f.n).filter(n => tabla.some(t => t.fam[n]))
  const r = Object.fromEntries(grupos.map(n => [n, { gana: 0, tipos: 0, sobre: 0 }]))
  for (const t of tabla) {
    const min = Math.min(...Object.values(t.fam).map(x => x.jedn))
    for (const [n, x] of Object.entries(t.fam)) { r[n].tipos++; r[n].sobre += x.jedn / min - 1; if (x.jedn === min) r[n].gana++ }
  }
  for (const n of grupos) r[n].ecart = r[n].tipos ? Math.round(r[n].sobre / r[n].tipos * 100) : 0
  return { grupos, r }
}

// Tipo de un producto cualquiera (también de marca nacional): se prueba quitando de una a tres palabras iniciales (la marca).
export function tipoProducto(nombre) {
  const w = norm(nombre).split(' ')
  if (BIO.test(w.join(' '))) return null
  for (let i = 0; i <= Math.min(3, w.length - 1); i++) {
    const x = w.slice(i).join(' ')
    const t = TYPES.find(t => t.si.test(x) && !t.no.test(x))
    if (t) return t
  }
  return null
}
